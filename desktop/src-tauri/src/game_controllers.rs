//! One LAN receiver for the active game. Wire format is shared with playlink-joystick.
mod websocket;

use mdns_sd::{ServiceDaemon, ServiceInfo};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use socket2::{Domain, Socket, Type};
use std::io::{self, Read, Write};
use std::net::{Ipv4Addr, SocketAddrV4, TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant};

const PORT: u16 = 63485;
pub const KEYS: [&str; 9] = ["UP", "DOWN", "LEFT", "RIGHT", "START", "A", "B", "X", "Y"];
const MAX_LINE: usize = 1024;
const IDLE_LIMIT: Duration = Duration::from_secs(15);
const SYSTEM_IDLE_LIMIT: Duration = Duration::from_secs(2);

/// Canonical browser Gamepad values, supplied only by the local client command.
/// The TCP protocol intentionally cannot impersonate this source.
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct SystemGamepad {
    pub id: String,
    pub index: u32,
    pub buttons: Vec<f64>,
    pub axes: Vec<f64>,
}

impl SystemGamepad {
    fn validate(&self) -> bool {
        !self.id.is_empty()
            && self.id.len() <= 512
            && !self.id.chars().any(char::is_control)
            && self.index <= 31
            && self.buttons.len() <= 64
            && self.axes.len() <= 8
            && self
                .buttons
                .iter()
                .all(|v| v.is_finite() && (0.0..=1.0).contains(v))
            && self
                .axes
                .iter()
                .all(|v| v.is_finite() && (-1.0..=1.0).contains(v))
    }
}

struct SystemInput {
    pad: SystemGamepad,
    connected: bool,
    blocked_buttons: Vec<bool>,
    blocked_axes: Vec<bool>,
}

impl SystemInput {
    fn new(pad: SystemGamepad) -> Self {
        Self {
            blocked_buttons: pad.buttons.iter().map(|v| *v > 0.5).collect(),
            blocked_axes: pad.axes.iter().map(|v| v.abs() > 0.2).collect(),
            pad,
            connected: true,
        }
    }

    fn update(&mut self, pad: SystemGamepad) {
        self.blocked_buttons.resize(pad.buttons.len(), false);
        self.blocked_axes.resize(pad.axes.len(), false);
        for (blocked, value) in self.blocked_buttons.iter_mut().zip(&pad.buttons) {
            *blocked &= *value > 0.5;
        }
        for (blocked, value) in self.blocked_axes.iter_mut().zip(&pad.axes) {
            *blocked &= value.abs() > 0.2;
        }
        self.pad = pad;
    }

    fn button(&self, index: usize) -> f64 {
        if self.connected && !self.blocked_buttons.get(index).copied().unwrap_or(false) {
            self.pad.buttons.get(index).copied().unwrap_or(0.0)
        } else {
            0.0
        }
    }

    fn axis(&self, index: usize) -> f64 {
        if self.connected && !self.blocked_axes.get(index).copied().unwrap_or(false) {
            self.pad.axes.get(index).copied().unwrap_or(0.0)
        } else {
            0.0
        }
    }

    fn keys(&self) -> [bool; 9] {
        let pressed = |index| self.button(index) > 0.5;
        [
            pressed(12) || self.axis(1) < -0.5,
            pressed(13) || self.axis(1) > 0.5,
            pressed(14) || self.axis(0) < -0.5,
            pressed(15) || self.axis(0) > 0.5,
            pressed(9),
            pressed(0),
            pressed(1),
            pressed(2),
            pressed(3),
        ]
    }

    fn snapshot(&self) -> Value {
        let buttons: Vec<_> = (0..self.pad.buttons.len())
            .map(|i| {
                let value = self.button(i);
                json!({"value":value,"pressed":value > 0.5})
            })
            .collect();
        let axes: Vec<_> = (0..self.pad.axes.len()).map(|i| self.axis(i)).collect();
        json!({"id":self.pad.id,"index":self.pad.index,"connected":self.connected,
            "mapping":"standard","buttons":buttons,"axes":axes})
    }
}

#[derive(Deserialize)]
struct Message {
    #[serde(rename = "type")]
    kind: String,
    seq: u64,
    controller_id: String,
    key: Option<String>,
    pressed: Option<bool>,
    action: Option<String>,
    #[serde(default, rename = "duration_ms")]
    _duration: u64,
}

#[derive(Default)]
struct Seat {
    controller: String,
    owner: Option<u64>,
    epoch: u64,
    sequence: Option<u64>,
    held: [bool; 9],
    blocked: [bool; 9],
    counts: [u64; 9],
    system: Option<SystemInput>,
}

impl Seat {
    fn connected(&self) -> bool {
        self.owner.is_some() || self.system.as_ref().is_some_and(|input| input.connected)
    }

    fn update_system(&mut self, pad: SystemGamepad) -> bool {
        let input = self.system.as_mut().expect("system seat");
        if input.pad == pad {
            return false;
        }
        input.update(pad);
        let held = input.keys();
        for (index, pressed) in held.iter().enumerate() {
            if *pressed && !self.held[index] {
                self.counts[index] += 1;
            }
        }
        self.held = held;
        true
    }

    fn disconnect_system(&mut self) {
        self.system.as_mut().expect("system seat").connected = false;
        self.held.fill(false);
        self.blocked.fill(false);
        self.epoch += 1;
    }

    fn button(&mut self, msg: &Message) -> Result<bool, &'static str> {
        let key = KEYS
            .iter()
            .position(|key| Some(*key) == msg.key.as_deref())
            .ok_or("invalid_key")?;
        let pressed = msg.pressed.ok_or("invalid_button")?;
        let action = msg.action.as_deref().ok_or("invalid_button")?;
        match (action, pressed) {
            ("sync", _)
            | ("down" | "long_press", true)
            | ("up" | "tap" | "long_release", false) => (),
            _ => return Err("invalid_button"),
        }
        if pressed == self.held[key] {
            return Ok(false);
        }
        self.held[key] = pressed;
        if action == "down" {
            self.counts[key] += 1;
        }
        // A held action observed during reconnect is not a new button press.
        self.blocked[key] = pressed && (action == "long_press" || (action == "sync" && key >= 4));
        Ok(true)
    }

    fn snapshot(&self, number: usize) -> Value {
        let mut buttons = serde_json::Map::new();
        let mut counters = serde_json::Map::new();
        for (i, key) in KEYS.iter().enumerate() {
            buttons.insert(key.to_string(), json!(self.held[i] && !self.blocked[i]));
            counters.insert(key.to_string(), json!(self.counts[i]));
        }
        let mut state = json!({
            "id": number, "connected": self.connected(), "controllerId": self.controller,
            "session": self.epoch.to_string(), "transport": if self.system.is_some() {"gamepad"} else {"wifi"},
            "inputActive": true, "cancelSeq": self.epoch, "buttons": buttons, "buttonCounters": counters
        });
        if let Some(ref input) = self.system {
            state["source"] = json!("gamepad");
            state["gamepad"] = input.snapshot();
        }
        state
    }
}

struct Room {
    session: String,
    revision: u64,
    seats: Vec<Seat>,
    system_gamepads: bool,
    system_updated: Option<Instant>,
}

impl Room {
    fn update_system_gamepads(&mut self, pads: Vec<SystemGamepad>) -> Result<(), String> {
        // Validate the whole batch before changing any seat or extending its lease.
        if pads.len() > 8
            || pads.iter().any(|pad| !pad.validate())
            || pads
                .iter()
                .enumerate()
                .any(|(i, pad)| pads[..i].iter().any(|p| p.index == pad.index))
        {
            return Err("Invalid system gamepad state".into());
        }
        self.system_updated = Some(Instant::now());
        if !self.system_gamepads {
            self.system_gamepads = true;
            self.revision += 1;
        }
        for seat in &mut self.seats {
            if seat.system.as_ref().is_some_and(|input| {
                input.connected
                    && !pads
                        .iter()
                        .any(|pad| pad.index == input.pad.index && pad.id == input.pad.id)
            }) {
                seat.disconnect_system();
                self.revision += 1;
            }
        }
        // Returning devices keep their previous seat even when browser enumeration
        // puts a newly attached controller first after a focus pause or reconnect.
        let (returning, newcomers): (Vec<_>, Vec<_>) = pads.into_iter().partition(|pad| {
            self.seats.iter().any(|seat| {
                seat.system
                    .as_ref()
                    .is_some_and(|input| input.pad.index == pad.index && input.pad.id == pad.id)
            })
        });
        for pad in returning.into_iter().chain(newcomers) {
            let existing = self.seats.iter().position(|seat| {
                seat.system
                    .as_ref()
                    .is_some_and(|input| input.pad.index == pad.index && input.pad.id == pad.id)
            });
            let Some(index) =
                existing.or_else(|| self.seats.iter().position(|seat| !seat.connected()))
            else {
                // A connected Wi-Fi or physical player owns the seat until it leaves.
                continue;
            };
            let seat = &mut self.seats[index];
            if seat.connected() {
                self.revision += u64::from(seat.update_system(pad));
            } else {
                *seat = Seat {
                    controller: format!("gamepad-{}", pad.index),
                    epoch: seat.epoch + 1,
                    system: Some(SystemInput::new(pad)),
                    ..Seat::default()
                };
                self.revision += 1;
            }
        }
        Ok(())
    }

    fn expire_system_gamepads(&mut self, now: Instant) {
        if self
            .system_updated
            .is_some_and(|last| now.saturating_duration_since(last) >= SYSTEM_IDLE_LIMIT)
        {
            for seat in &mut self.seats {
                if seat.system.as_ref().is_some_and(|input| input.connected) {
                    seat.disconnect_system();
                    self.revision += 1;
                }
            }
            self.system_updated = None;
        }
    }

    fn handle(&mut self, connection: u64, msg: &Message) -> Result<(), &'static str> {
        let id = &msg.controller_id;
        if id.is_empty()
            || id.len() > 96
            || !id.as_bytes()[0].is_ascii_alphanumeric()
            || !id
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b":._-".contains(&b))
            || msg.seq > (1u64 << 53) - 1
        {
            return Err("invalid_message");
        }
        let assigned = self
            .seats
            .iter()
            .position(|seat| seat.owner == Some(connection));
        let seat = match assigned {
            Some(index) if self.seats[index].controller == *id => &mut self.seats[index],
            Some(_) => return Err("identity_changed"),
            None if msg.kind == "hello" => {
                let index = self
                    .seats
                    .iter()
                    .position(|seat| seat.system.is_none() && seat.controller == *id)
                    .or_else(|| self.seats.iter().position(|seat| !seat.connected()))
                    .ok_or("controller_busy")?;
                let seat = &mut self.seats[index];
                *seat = Seat {
                    owner: Some(connection),
                    epoch: seat.epoch + 1,
                    controller: id.clone(),
                    ..Seat::default()
                };
                self.revision += 1;
                seat
            }
            None => return Err("hello_required"),
        };
        if seat.sequence.is_some_and(|last| msg.seq <= last) {
            return Ok(());
        }
        match msg.kind.as_str() {
            "hello" | "ping" => (),
            "button" => self.revision += u64::from(seat.button(msg)?),
            _ => return Err("invalid_message"),
        }
        seat.sequence = Some(msg.seq);
        Ok(())
    }

    fn leave(&mut self, connection: u64) {
        if let Some(seat) = self
            .seats
            .iter_mut()
            .find(|seat| seat.owner == Some(connection))
        {
            seat.owner = None;
            seat.held.fill(false);
            seat.blocked.fill(false);
            seat.epoch += 1;
            self.revision += 1;
        }
    }

    fn snapshot(&self) -> Value {
        let players: Vec<_> = self
            .seats
            .iter()
            .enumerate()
            .filter(|(_, s)| !s.controller.is_empty())
            .map(|(i, s)| s.snapshot(i + 1))
            .collect();
        json!({"session": self.session, "revision": self.revision, "inputEnabled": true,
            "systemGamepads": self.system_gamepads,
            "connections": self.seats.iter().filter(|s| s.connected()).count(), "players": players})
    }
}

struct Peer {
    id: u64,
    socket: TcpStream,
    buffer: Vec<u8>,
    last_message: Instant,
    joined: bool,
}

impl Peer {
    fn poll(&mut self, room: &mut Room) -> io::Result<()> {
        if self.last_message.elapsed() >= IDLE_LIMIT
            || (self.joined && !room.seats.iter().any(|s| s.owner == Some(self.id)))
        {
            return Err(io::ErrorKind::ConnectionAborted.into());
        }
        let mut input = [0; 2048];
        let n = match self.socket.read(&mut input) {
            Ok(0) => return Err(io::ErrorKind::UnexpectedEof.into()),
            Ok(n) => n,
            Err(e) if e.kind() == io::ErrorKind::WouldBlock => return Ok(()),
            Err(e) => return Err(e),
        };
        for part in input[..n].split_inclusive(|byte| *byte == b'\n') {
            if self.buffer.len() + part.len() > MAX_LINE {
                return Err(io::ErrorKind::InvalidData.into());
            }
            self.buffer.extend(part);
            if self.buffer.last() != Some(&b'\n') {
                continue;
            }
            let parsed: Result<Message, _> = serde_json::from_slice(&self.buffer);
            self.buffer.clear();
            let result = parsed.map_err(|_| "invalid_json").and_then(|msg| {
                room.handle(self.id, &msg)?;
                Ok(msg.seq)
            });
            match result {
                Ok(seq) => {
                    self.joined = true;
                    self.last_message = Instant::now();
                    self.socket
                        .write_all(format!("{{\"type\":\"ack\",\"seq\":{seq}}}\n").as_bytes())?;
                }
                Err(error) => {
                    writeln!(self.socket, "{}", json!({"type":"error", "message":error}))?;
                    return Err(io::ErrorKind::InvalidData.into());
                }
            }
        }
        Ok(())
    }
}

#[derive(Clone, Serialize)]
pub struct Info {
    pub port: u16,
    pub session: String,
    pub addresses: Vec<String>,
    pub discovery: bool,
    #[serde(rename = "webSocketUrl", skip_serializing_if = "Option::is_none")]
    pub web_socket_url: Option<String>,
    #[serde(rename = "localGameId", skip_serializing_if = "Option::is_none")]
    pub local_game_id: Option<String>,
}

struct Discovery {
    daemon: ServiceDaemon,
    fullname: String,
}

impl Discovery {
    fn announce(info: &Info) -> Option<Self> {
        if info.addresses.is_empty() {
            return None;
        }
        let name = format!("PlayLink-{}", &info.session[..8]);
        let svc = ServiceInfo::new(
            "_puretv._tcp.local.",
            &name,
            &format!("{name}.local."),
            info.addresses.join(","),
            info.port,
            &[("version", "1")][..],
        )
        .ok()?;
        let fullname = svc.get_fullname().to_owned();
        let daemon = ServiceDaemon::new().ok()?;
        if daemon.register(svc).is_err() {
            let _ = daemon.shutdown();
            return None;
        }
        Some(Self { daemon, fullname })
    }
}

impl Drop for Discovery {
    fn drop(&mut self) {
        let _ = self.daemon.unregister(&self.fullname);
        let _ = self.daemon.shutdown();
    }
}

pub struct Server {
    pub info: Info,
    room: Arc<Mutex<Room>>,
    browser: Option<Arc<Mutex<websocket::BrowserSocket>>>,
    stop: std::sync::mpsc::Sender<()>,
    worker: Option<JoinHandle<()>>,
    _discovery: Option<Discovery>,
}

impl Server {
    pub fn start(
        players: usize,
        addresses: Vec<String>,
        local_game: Option<(&str, &str)>,
        publish: impl Fn(Value) + Send + 'static,
    ) -> Result<Self, String> {
        Self::listen(players, addresses, PORT, local_game, publish)
    }

    fn listen(
        players: usize,
        addresses: Vec<String>,
        port: u16,
        local_game: Option<(&str, &str)>,
        publish: impl Fn(Value) + Send + 'static,
    ) -> Result<Self, String> {
        if !(1..=2).contains(&players) {
            return Err("invalid player count".into());
        }
        // Permit immediate replay after stopping. On Windows SO_REUSEADDR would allow competing listeners.
        let socket = Socket::new(Domain::IPV4, Type::STREAM, None).map_err(|e| e.to_string())?;
        #[cfg(unix)]
        socket.set_reuse_address(true).map_err(|e| e.to_string())?;
        let bind = |port| socket.bind(&SocketAddrV4::new(Ipv4Addr::UNSPECIFIED, port).into());
        if let Err(error) = bind(port) {
            // Windows also reports WSAEACCES for ports held by an exclusive listener.
            if port == 0
                || !(error.kind() == io::ErrorKind::AddrInUse
                    || (cfg!(windows) && error.raw_os_error() == Some(10013)))
            {
                return Err(format!("TCP {port}: {error}"));
            }
            bind(0).map_err(|e| e.to_string())?;
        }
        socket.listen(8).map_err(|e| e.to_string())?;
        socket.set_nonblocking(true).map_err(|e| e.to_string())?;
        let listener: TcpListener = socket.into();
        let port = listener.local_addr().map_err(|e| e.to_string())?.port();
        let mut bytes = [0u8; 8];
        getrandom::fill(&mut bytes).map_err(|e| e.to_string())?;
        let session = format!("{:016x}", u64::from_be_bytes(bytes));
        let mut info = Info {
            port,
            addresses,
            session: session.clone(),
            discovery: false,
            web_socket_url: None,
            local_game_id: local_game.map(|(id, _)| id.to_owned()),
        };
        let discovery = Discovery::announce(&info);
        info.discovery = discovery.is_some();
        let room = Arc::new(Mutex::new(Room {
            session,
            revision: 0,
            seats: (0..players).map(|_| Seat::default()).collect(),
            system_gamepads: false,
            system_updated: None,
        }));
        let browser = local_game
            .map(|(_, origin)| {
                websocket::BrowserSocket::start(origin, room.lock().unwrap().snapshot())
            })
            .transpose()?;
        info.web_socket_url = browser.as_ref().map(|b| b.url.clone());
        let browser = browser.map(|b| Arc::new(Mutex::new(b)));
        let subscribers = browser.clone();
        let state = room.clone();
        let (stop, stopping) = std::sync::mpsc::channel();
        let worker = thread::Builder::new()
            .name("game-controllers".into())
            .spawn(move || {
                let mut peers: Vec<Peer> = Vec::new();
                let mut next_id: u64 = 0;
                let mut published_revision = 0;
                loop {
                    if let Ok((socket, _)) = listener.accept() {
                        if peers.len() < 8 && socket.set_nonblocking(true).is_ok() {
                            let _ = socket.set_nodelay(true);
                            next_id += 1;
                            peers.push(Peer {
                                id: next_id,
                                socket,
                                buffer: Vec::new(),
                                last_message: Instant::now(),
                                joined: false,
                            });
                        }
                    }
                    let changed = {
                        let mut room = state.lock().unwrap();
                        room.expire_system_gamepads(Instant::now());
                        peers.retain_mut(|peer| {
                            if peer.poll(&mut room).is_ok() {
                                return true;
                            }
                            room.leave(peer.id);
                            false
                        });
                        if published_revision != room.revision {
                            published_revision = room.revision;
                            Some(room.snapshot())
                        } else {
                            None
                        }
                    };
                    if let Some(ref subscribers) = subscribers {
                        let mut subscribers = subscribers.lock().unwrap();
                        if let Some(ref snapshot) = changed {
                            subscribers.publish(snapshot.clone());
                        }
                        subscribers.poll();
                    }
                    if let Some(snapshot) = changed {
                        publish(snapshot);
                    }
                    if !matches!(
                        stopping.recv_timeout(Duration::from_millis(6)),
                        Err(std::sync::mpsc::RecvTimeoutError::Timeout)
                    ) {
                        break;
                    }
                }
            })
            .map_err(|e| e.to_string())?;
        Ok(Self {
            info,
            room,
            browser,
            stop,
            worker: Some(worker),
            _discovery: discovery,
        })
    }

    pub fn update_system_gamepads(&self, pads: Vec<SystemGamepad>) -> Result<(), String> {
        self.room
            .lock()
            .map_err(|_| "Controller state unavailable".to_string())?
            .update_system_gamepads(pads)
    }

    pub fn snapshot(&self) -> Value {
        let mut state = self.room.lock().unwrap().snapshot();
        if let Some(ref browser) = self.browser {
            state["webSocketClients"] = json!(browser.lock().unwrap().count());
            state["localGameId"] = json!(self.info.local_game_id);
        }
        state
    }

    /// Exercise the same socket, seat assignment and state broadcast as a wireless pad.
    pub fn test_button(&self, session: &str, key: &str) -> Result<Value, String> {
        use std::io::{BufRead, BufReader};
        if session != self.info.session || self.browser.is_none() {
            return Err("Local game controller session is no longer active".into());
        }
        if !KEYS.contains(&key) {
            return Err("Invalid controller key".into());
        }
        let mut random = [0u8; 16];
        getrandom::fill(&mut random).map_err(|e| e.to_string())?;
        let id = format!("mcp-test-{:032x}", u128::from_be_bytes(random));
        let timeout = Duration::from_secs(2);
        let address = SocketAddrV4::new(Ipv4Addr::LOCALHOST, self.info.port);
        let stream =
            TcpStream::connect_timeout(&address.into(), timeout).map_err(|e| e.to_string())?;
        stream
            .set_read_timeout(Some(timeout))
            .map_err(|e| e.to_string())?;
        stream
            .set_write_timeout(Some(timeout))
            .map_err(|e| e.to_string())?;
        let mut pad = BufReader::new(stream);
        let mut send = |seq: u64, mut msg: Value| -> Result<(), String> {
            msg["controller_id"] = json!(id);
            msg["seq"] = json!(seq);
            writeln!(pad.get_mut(), "{msg}").map_err(|e| e.to_string())?;
            let mut line = String::new();
            pad.read_line(&mut line).map_err(|e| e.to_string())?;
            let reply: Value = serde_json::from_str(&line).map_err(|e| e.to_string())?;
            if reply["type"] == "ack" && reply["seq"] == seq {
                Ok(())
            } else {
                Err(reply["message"]
                    .as_str()
                    .unwrap_or("Missing controller acknowledgement")
                    .into())
            }
        };
        send(1, json!({"type":"hello"}))?;
        send(
            2,
            json!({"type":"button","key":key,"pressed":true,"action":"down"}),
        )?;
        let after_press = self.snapshot();
        send(
            3,
            json!({"type":"button","key":key,"pressed":false,"action":"up"}),
        )?;
        let after_release = self.snapshot();
        Ok(
            json!({"controllerId":id,"key":key,"afterPress":after_press,"afterRelease":after_release}),
        )
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.stop.send(());
        if let Some(worker) = self.worker.take() {
            let _ = worker.join();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader};

    struct Pad(BufReader<TcpStream>);

    impl Pad {
        fn connect(port: u16) -> Self {
            let socket = TcpStream::connect((Ipv4Addr::LOCALHOST, port)).unwrap();
            socket
                .set_read_timeout(Some(Duration::from_secs(3)))
                .unwrap();
            Self(BufReader::new(socket))
        }
        fn send(&mut self, json: Value) -> Value {
            writeln!(self.0.get_mut(), "{json}").unwrap();
            let mut line = String::new();
            self.0.read_line(&mut line).unwrap();
            serde_json::from_str(&line).unwrap()
        }
        fn join(&mut self, id: &str) -> Value {
            self.send(json!({"type":"hello","seq":1,"controller_id":id}))
        }
        fn button(&mut self, seq: u64, key: &str, pressed: bool, action: &str) -> Value {
            self.send(
                json!({"type":"button","seq":seq,"controller_id":"pad-1","key":key,
                "action":action,"pressed":pressed,"duration_ms":0}),
            )
        }
    }

    #[test]
    fn two_controllers_quick_taps_reconnect_and_shutdown() {
        let (tx, events) = std::sync::mpsc::channel();
        let server = Server::listen(2, vec![], 0, None, move |state| {
            let _ = tx.send(state);
        })
        .unwrap();
        let port = server.info.port;
        let mut p1 = Pad::connect(port);
        let mut p2 = Pad::connect(port);
        assert_eq!(p1.join("pad-1"), json!({"type":"ack","seq":1}));
        assert_eq!(p2.join("pad-2")["type"], "ack");
        assert_eq!(
            Pad::connect(port).join("pad-3")["message"],
            "controller_busy"
        );
        assert_eq!(p1.button(2, "A", true, "down")["seq"], 2);
        assert_eq!(p1.button(3, "A", false, "tap")["seq"], 3);
        p1.button(2, "A", true, "down");
        let state = server.snapshot();
        assert_eq!(state["connections"], 2);
        assert_eq!(state["players"][0]["buttons"]["A"], false);
        assert_eq!(state["players"][0]["buttonCounters"]["A"], 1);
        let mut rejoined = Pad::connect(port);
        assert_eq!(rejoined.join("pad-1")["type"], "ack");
        rejoined.button(2, "A", true, "sync");
        rejoined.button(3, "RIGHT", true, "sync");
        let state = server.snapshot();
        assert_eq!(state["players"][0]["buttons"]["A"], false);
        assert_eq!(state["players"][0]["buttons"]["RIGHT"], true);
        assert_eq!(state["players"][0]["buttonCounters"]["A"], 0);
        assert_eq!(state["players"][1]["controllerId"], "pad-2");
        drop(rejoined);
        loop {
            let sample = events.recv_timeout(Duration::from_secs(3)).unwrap();
            if sample["players"][0]["connected"] == false {
                assert_eq!(sample["players"][0]["buttons"]["RIGHT"], false);
                assert_eq!(sample["players"][1]["connected"], true);
                break;
            }
        }
        drop(server);
        assert!(TcpStream::connect((Ipv4Addr::LOCALHOST, port)).is_err());
    }

    #[test]
    fn browser_receives_test_pad_over_the_real_socket() {
        use tungstenite::client::IntoClientRequest;
        let origin = "http://127.0.0.1:48735";
        let server = Server::listen(1, vec![], 0, Some(("custom", origin)), |_| {}).unwrap();
        let url = server.info.web_socket_url.clone().unwrap();
        let request = |url: &str, source: &str| {
            let mut req = url.into_client_request().unwrap();
            req.headers_mut().insert("Origin", source.parse().unwrap());
            req
        };
        assert!(tungstenite::connect(request(&url, "https://other.example")).is_err());
        assert!(tungstenite::connect(request(&(url.clone() + "x"), origin)).is_err());
        let req = request(&url, origin);
        let stream = TcpStream::connect(req.uri().authority().unwrap().as_str()).unwrap();
        stream
            .set_read_timeout(Some(Duration::from_secs(3)))
            .unwrap();
        let (mut ws, _) = tungstenite::client(req, stream).unwrap();
        let mut state = || {
            let event: Value = serde_json::from_str(ws.read().unwrap().to_text().unwrap()).unwrap();
            assert_eq!(event["type"], "puretv:controller-state");
            event["state"].clone()
        };
        assert_eq!(state()["connections"], 0);
        assert_eq!(server.snapshot()["webSocketClients"], 1);
        let session = &server.info.session;
        assert!(server.test_button("old-session", "A").is_err());
        assert!(server.test_button(session, "Z").is_err());
        let tested = server.test_button(session, "A").unwrap();
        assert_eq!(tested["afterPress"]["players"][0]["buttons"]["A"], true);
        assert_eq!(tested["afterRelease"]["players"][0]["buttons"]["A"], false);
        let joined = state();
        assert_eq!(joined["players"][0]["controllerId"], tested["controllerId"]);
        let down = state();
        assert_eq!(down["players"][0]["buttons"]["A"], true);
        let up = state();
        assert_eq!(up["players"][0]["buttons"]["A"], false);
        assert_eq!(up["players"][0]["buttonCounters"]["A"], 1);
        assert_eq!(state()["connections"], 0);
        let mut real_pad = Pad::connect(server.info.port);
        assert_eq!(real_pad.join("physical")["type"], "ack");
        assert_eq!(state()["connections"], 1);
        assert_eq!(
            server.test_button(session, "A").unwrap_err(),
            "controller_busy"
        );
        assert_eq!(server.snapshot()["players"][0]["controllerId"], "physical");
    }

    fn system_pad(index: u32) -> SystemGamepad {
        SystemGamepad {
            id: format!("Kitty controller {index}"),
            index,
            buttons: vec![0.0; 17],
            axes: vec![0.0; 4],
        }
    }

    fn room(players: usize) -> Room {
        Room {
            session: "test".into(),
            revision: 0,
            seats: (0..players).map(|_| Seat::default()).collect(),
            system_gamepads: false,
            system_updated: None,
        }
    }

    #[test]
    fn physical_inputs_keep_seats_counters_analog_and_release_on_disconnect() {
        let mut room = room(2);
        let mut pad = system_pad(4);
        // A pressed attach is a baseline, including analog values read by advanced games.
        pad.buttons[0] = 1.0;
        pad.axes[0] = -0.9;
        room.update_system_gamepads(vec![pad.clone()]).unwrap();
        let state = room.snapshot();
        assert_eq!(state["systemGamepads"], true);
        assert_eq!(state["connections"], 1);
        assert_eq!(state["players"][0]["transport"], "gamepad");
        assert_eq!(state["players"][0]["buttons"]["A"], false);
        assert_eq!(state["players"][0]["gamepad"]["buttons"][0]["value"], 0.0);
        assert_eq!(state["players"][0]["gamepad"]["axes"][0], 0.0);
        pad.buttons[0] = 0.0;
        pad.axes[0] = 0.0;
        room.update_system_gamepads(vec![pad.clone()]).unwrap();
        for _ in 0..2 {
            pad.buttons[0] = 1.0;
            room.update_system_gamepads(vec![pad.clone()]).unwrap();
            pad.buttons[0] = 0.0;
            room.update_system_gamepads(vec![pad.clone()]).unwrap();
        }
        pad.axes = vec![0.75, -0.8, 0.3, -0.4];
        pad.buttons[7] = 0.6;
        room.update_system_gamepads(vec![pad.clone(), system_pad(1)])
            .unwrap();
        // Reordering browser enumeration must not move players.
        room.update_system_gamepads(vec![system_pad(1), pad.clone()])
            .unwrap();
        let state = room.snapshot();
        let p = &state["players"][0];
        assert_eq!(p["controllerId"], "gamepad-4");
        assert_eq!(p["gamepad"]["id"], "Kitty controller 4");
        assert_eq!(p["buttonCounters"]["A"], 2);
        assert_eq!(p["buttons"]["A"], false);
        assert_eq!(p["buttons"]["RIGHT"], true);
        assert_eq!(p["buttons"]["UP"], true);
        assert_eq!(p["gamepad"]["axes"], json!([0.75, -0.8, 0.3, -0.4]));
        assert_eq!(p["gamepad"]["buttons"][7]["value"], 0.6);
        room.update_system_gamepads(vec![system_pad(1)]).unwrap();
        let state = room.snapshot();
        assert_eq!(state["players"][0]["connected"], false);
        assert_eq!(state["players"][0]["buttons"]["RIGHT"], false);
        assert_eq!(state["players"][0]["gamepad"]["connected"], false);
        assert_eq!(
            state["players"][0]["gamepad"]["axes"],
            json!([0.0, 0.0, 0.0, 0.0])
        );
        assert_eq!(state["players"][1]["connected"], true);
        let old_session = state["players"][0]["session"].clone();
        room.update_system_gamepads(vec![pad, system_pad(1)])
            .unwrap();
        let state = room.snapshot();
        assert_ne!(state["players"][0]["session"], old_session);
        assert_eq!(state["players"][0]["buttons"]["RIGHT"], false);
        assert_eq!(state["players"][0]["buttonCounters"]["A"], 0);
    }

    #[test]
    fn physical_batches_validate_atomically_and_expire_without_renderer_heartbeat() {
        let mut room = room(2);
        room.update_system_gamepads(vec![system_pad(0)]).unwrap();
        let mut pad = system_pad(0);
        pad.buttons[0] = 1.0;
        room.update_system_gamepads(vec![pad.clone()]).unwrap();
        let before = room.snapshot();
        let lease = room.system_updated;
        for value in [f64::NAN, f64::INFINITY, -1.1, 1.1] {
            let mut invalid = pad.clone();
            invalid.axes[0] = value;
            assert!(room.update_system_gamepads(vec![invalid]).is_err());
        }
        let mut invalid = pad.clone();
        invalid.buttons[0] = 1.1;
        assert!(room.update_system_gamepads(vec![invalid]).is_err());
        let mut invalid = pad.clone();
        invalid.id = "x".repeat(513);
        assert!(room.update_system_gamepads(vec![invalid]).is_err());
        let mut invalid = pad.clone();
        invalid.index = 32;
        assert!(room.update_system_gamepads(vec![invalid]).is_err());
        assert!(room.update_system_gamepads(vec![pad.clone(), pad]).is_err());
        assert_eq!(room.snapshot(), before);
        assert_eq!(room.system_updated, lease);
        room.expire_system_gamepads(lease.unwrap() + SYSTEM_IDLE_LIMIT);
        let state = room.snapshot();
        assert_eq!(state["systemGamepads"], true);
        assert_eq!(state["connections"], 0);
        assert_eq!(state["players"][0]["buttons"]["A"], false);
        assert_eq!(
            state["players"][0]["gamepad"]["buttons"][0]["pressed"],
            false
        );
    }

    #[test]
    fn physical_and_wifi_share_seats_without_network_takeover() {
        let mut room = room(2);
        room.update_system_gamepads(vec![system_pad(0)]).unwrap();
        let hello = |id: &str| Message {
            kind: "hello".into(),
            seq: 1,
            controller_id: id.into(),
            key: None,
            pressed: None,
            action: None,
            _duration: 0,
        };
        room.handle(1, &hello("wireless")).unwrap();
        assert_eq!(room.snapshot()["connections"], 2);
        assert_eq!(room.handle(2, &hello("gamepad-0")), Err("controller_busy"));
        room.update_system_gamepads(vec![system_pad(0), system_pad(1)])
            .unwrap();
        assert_eq!(room.snapshot()["players"][1]["controllerId"], "wireless");
        room.leave(1);
        room.update_system_gamepads(vec![system_pad(0), system_pad(1)])
            .unwrap();
        assert_eq!(room.snapshot()["players"][1]["controllerId"], "gamepad-1");
    }

    #[test]
    fn returning_physical_players_keep_seats_when_new_devices_enumerate_first() {
        let mut room = room(2);
        room.update_system_gamepads(vec![system_pad(4), system_pad(5)])
            .unwrap();
        room.update_system_gamepads(vec![]).unwrap();
        // Browser indexes are sparse; a new index 0 can precede both returning pads.
        room.update_system_gamepads(vec![system_pad(0), system_pad(5), system_pad(4)])
            .unwrap();
        let state = room.snapshot();
        assert_eq!(state["connections"], 2);
        assert_eq!(state["players"][0]["controllerId"], "gamepad-4");
        assert_eq!(state["players"][1]["controllerId"], "gamepad-5");
        room.update_system_gamepads(vec![system_pad(0), system_pad(5)])
            .unwrap();
        let state = room.snapshot();
        assert_eq!(state["players"][0]["controllerId"], "gamepad-0");
        assert_eq!(state["players"][1]["controllerId"], "gamepad-5");
    }

    #[test]
    fn physical_command_broadcasts_through_existing_websocket_and_event_channel() {
        use tungstenite::client::IntoClientRequest;
        let (tx, events) = std::sync::mpsc::channel();
        let origin = "http://127.0.0.1:48735";
        let server = Server::listen(1, vec![], 0, Some(("custom", origin)), move |state| {
            let _ = tx.send(state);
        })
        .unwrap();
        let mut request = server
            .info
            .web_socket_url
            .as_deref()
            .unwrap()
            .into_client_request()
            .unwrap();
        request
            .headers_mut()
            .insert("Origin", origin.parse().unwrap());
        let stream = TcpStream::connect(request.uri().authority().unwrap().as_str()).unwrap();
        stream
            .set_read_timeout(Some(Duration::from_secs(3)))
            .unwrap();
        let (mut ws, _) = tungstenite::client(request, stream).unwrap();
        let mut read = || {
            let message: Value =
                serde_json::from_str(ws.read().unwrap().to_text().unwrap()).unwrap();
            message["state"].clone()
        };
        assert_eq!(read()["connections"], 0);
        server.update_system_gamepads(vec![system_pad(0)]).unwrap();
        assert_eq!(read()["players"][0]["transport"], "gamepad");
        assert_eq!(
            events.recv_timeout(Duration::from_secs(3)).unwrap()["systemGamepads"],
            true
        );
        let mut pad = system_pad(0);
        pad.buttons[0] = 1.0;
        pad.axes[2] = 0.4;
        server.update_system_gamepads(vec![pad]).unwrap();
        let state = read();
        assert_eq!(state["players"][0]["buttons"]["A"], true);
        assert_eq!(state["players"][0]["gamepad"]["axes"][2], 0.4);
        assert_eq!(
            events.recv_timeout(Duration::from_secs(3)).unwrap()["players"][0]["buttons"]["A"],
            true
        );
        server.update_system_gamepads(vec![]).unwrap();
        assert_eq!(read()["players"][0]["connected"], false);
        assert_eq!(
            events.recv_timeout(Duration::from_secs(3)).unwrap()["connections"],
            0
        );
    }

    #[test]
    fn preferred_port_busy_reports_the_actual_listener() {
        let occupied = TcpListener::bind((Ipv4Addr::UNSPECIFIED, 0)).unwrap();
        let preferred = occupied.local_addr().unwrap().port();
        let server = Server::listen(1, vec![], preferred, None, |_| {}).unwrap();
        assert_ne!(server.info.port, preferred);
        let mut pad = Pad::connect(server.info.port);
        assert_eq!(pad.join("pad-1")["type"], "ack");
        assert_eq!(pad.button(2, "A", false, "down")["type"], "error");
        assert_eq!(server.snapshot()["connections"], 0);
    }
}
