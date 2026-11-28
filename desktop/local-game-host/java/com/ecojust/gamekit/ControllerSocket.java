package com.ecojust.gamekit;

import java.net.InetSocketAddress;
import java.nio.ByteBuffer;
import java.util.Collections;
import java.util.UUID;
import org.java_websocket.WebSocket;
import org.java_websocket.drafts.Draft;
import org.java_websocket.drafts.Draft_6455;
import org.java_websocket.exceptions.InvalidDataException;
import org.java_websocket.exceptions.WebsocketNotConnectedException;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.handshake.ServerHandshakeBuilder;
import org.java_websocket.server.WebSocketServer;

/** The APK exposes input only to its own game page. No Android interface is installed in JS. */
final class ControllerSocket extends WebSocketServer {
    private volatile String pageOrigin;
    final String session = UUID.randomUUID().toString();
    private final Runnable ready;
    private final Runnable failed;

    ControllerSocket(Runnable ready, Runnable failed) {
        super(new InetSocketAddress("127.0.0.1", 0), 1,
            Collections.singletonList(new Draft_6455(Collections.emptyList(), 4096)));
        this.ready = ready;
        this.failed = failed;
        setDaemon(true);
        setMaxPendingConnections(8);
    }

    void allowPage(String origin) { pageOrigin = origin; }

    String url() { return "ws://127.0.0.1:" + getPort() + "/" + session; }

    @Override public ServerHandshakeBuilder onWebsocketHandshakeReceivedAsServer(
            WebSocket socket, Draft draft, ClientHandshake request) throws InvalidDataException {
        if (pageOrigin == null || !pageOrigin.equals(request.getFieldValue("Origin"))
                || !("127.0.0.1:" + getPort()).equals(request.getFieldValue("Host"))
                || !("/" + session).equals(request.getResourceDescriptor()) || getConnections().size() >= 8) {
            throw new InvalidDataException(1008, "Unknown game session");
        }
        return super.onWebsocketHandshakeReceivedAsServer(socket, draft, request);
    }

    void publish(String message) {
        for (WebSocket peer : getConnections()) {
            if (peer.isOpen() && !peer.hasBufferedData() && !message.equals(peer.getAttachment())) {
                try {
                    peer.send(message);
                    peer.setAttachment(message);
                } catch (WebsocketNotConnectedException disconnected) {
                    // A WebView reload can close a socket while a new snapshot is being sent.
                }
            }
        }
    }

    @Override public void onStart() { ready.run(); }
    @Override public void onOpen(WebSocket socket, ClientHandshake request) { }
    @Override public void onMessage(WebSocket socket, String data) { socket.close(1008, "Read only"); }
    @Override public void onMessage(WebSocket socket, ByteBuffer data) { socket.close(1008, "Read only"); }
    @Override public void onClose(WebSocket socket, int code, String reason, boolean remote) { }
    @Override public void onError(WebSocket socket, Exception error) {
        if (socket == null && getPort() == 0) failed.run();
    }
}
