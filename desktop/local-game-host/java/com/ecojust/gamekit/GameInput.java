package com.ecojust.gamekit;

import android.view.KeyEvent;
import android.view.MotionEvent;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class GameInput {
    private static final String[] KEYS = {"UP","DOWN","LEFT","RIGHT","START","A","B","X","Y"};
    private final Map<Integer, Pad> pads = new LinkedHashMap<>();
    private final Map<String, Integer> seats = new HashMap<>();
    private boolean active = true;
    private long nextPadSession, revision;
    private String previous, message;

    private static final class Pad {
        final String session;
        final boolean[] keys = new boolean[KEYS.length], axes = new boolean[KEYS.length];
        final long[] counters = new long[KEYS.length];
        long cancelSeq;
        Pad(long session) { this.session = "android-" + session; }
        void set(int index, boolean down, boolean axis) {
            boolean wasHeld = keys[index] || axes[index];
            (axis ? axes : keys)[index] = down;
            if (!wasHeld && down) counters[index]++;
        }
        JSONObject snapshot(int device, boolean active) throws JSONException {
            JSONObject buttons = new JSONObject(), counts = new JSONObject();
            for (int i = 0; i < KEYS.length; i++) {
                buttons.put(KEYS[i], keys[i] || axes[i]);
                counts.put(KEYS[i], counters[i]);
            }
            return new JSONObject().put("controllerId", "android:" + device).put("session", session)
                .put("transport", "android").put("connected", true).put("inputActive", active)
                .put("cancelSeq", cancelSeq).put("buttons", buttons).put("buttonCounters", counts);
        }
    }

    static int keyIndex(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_DPAD_UP: return 0;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 1;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 2;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 3;
            case KeyEvent.KEYCODE_BUTTON_START: case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: return 4;
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_BUTTON_A: return 5;
            case KeyEvent.KEYCODE_BUTTON_B: return 6;
            case KeyEvent.KEYCODE_BUTTON_X: return 7;
            case KeyEvent.KEYCODE_BUTTON_Y: return 8;
            default: return -1;
        }
    }

    private Pad pad(int device) {
        Pad pad = pads.get(device);
        if (pad == null) { pad = new Pad(++nextPadSession); pads.put(device, pad); }
        return pad;
    }
    void key(int device, int index, boolean down) {
        if (active && (down || pads.containsKey(device))) pad(device).set(index, down, false);
    }
    void motion(MotionEvent event) {
        if (!active) return;
        float x = event.getAxisValue(MotionEvent.AXIS_X), y = event.getAxisValue(MotionEvent.AXIS_Y);
        float hatX = event.getAxisValue(MotionEvent.AXIS_HAT_X), hatY = event.getAxisValue(MotionEvent.AXIS_HAT_Y);
        boolean[] directions = {y < -.5 || hatY < -.5, y > .5 || hatY > .5,
                                x < -.5 || hatX < -.5, x > .5 || hatX > .5};
        int device = event.getDeviceId();
        if (!pads.containsKey(device) && !(directions[0] || directions[1] || directions[2] || directions[3])) return;
        Pad pad = pad(device);
        for (int i = 0; i < directions.length; i++) pad.set(i, directions[i], true);
    }
    void remove(int device) { pads.remove(device); }
    void setActive(boolean value) {
        if (active == value) return;
        active = value;
        for (Pad pad : pads.values()) {
            Arrays.fill(pad.keys, false);
            Arrays.fill(pad.axes, false);
            pad.cancelSeq++;
        }
    }

    String message(String session, String wifiSnapshot) throws JSONException {
        Map<String, JSONObject> sources = new LinkedHashMap<>();
        for (Map.Entry<Integer, Pad> device : pads.entrySet()) {
            JSONObject pad = device.getValue().snapshot(device.getKey(), active);
            sources.put(pad.getString("controllerId"), pad);
        }
        JSONArray wifi = new JSONObject(wifiSnapshot).getJSONArray("players");
        for (int i = 0; i < wifi.length(); i++) {
            JSONObject pad = wifi.getJSONObject(i);
            String id = pad.getString("controllerId");
            if (!id.isEmpty()) sources.put("wifi:" + id, pad);
        }
        seats.keySet().retainAll(sources.keySet());
        TreeMap<Integer, JSONObject> ordered = new TreeMap<>();
        int connections = 0;
        for (Map.Entry<String, JSONObject> source : sources.entrySet()) {
            Integer id = seats.get(source.getKey());
            if (id == null) {
                id = 1;
                while (seats.containsValue(id)) id++;
                seats.put(source.getKey(), id);
            }
            JSONObject pad = source.getValue();
            if (pad.getBoolean("connected")) connections++;
            ordered.put(id, pad.put("id", id));
        }
        JSONObject state = new JSONObject().put("session", session).put("inputEnabled", active)
            .put("connections", connections).put("players", new JSONArray(ordered.values()));
        String contents = state.toString();
        if (!contents.equals(previous)) {
            previous = contents;
            message = new JSONObject().put("type", "puretv:controller-state")
                .put("state", state.put("revision", ++revision)).toString();
        }
        return message;
    }
}
