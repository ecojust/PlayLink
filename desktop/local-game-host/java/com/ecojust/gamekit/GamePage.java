package com.ecojust.gamekit;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.BindException;
import java.net.URI;
import java.net.URLConnection;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/** Serve only this APK's assets, via a real loopback HTTP origin in the WebView. */
final class GamePage {
    private final LanGameServer.AssetSource assets;
    private final LanGameServer server = new LanGameServer(this::serve);
    private final String cookie = "puretv_game=" + UUID.randomUUID();
    private volatile String socketUrl, policy;
    private int port;
    private boolean closed;

    GamePage(LanGameServer.AssetSource assets) { this.assets = assets; }

    synchronized int start(int preferredPort, String socketUrl) throws IOException {
        if (closed) throw new IOException("Game closed");
        this.socketUrl = socketUrl;
        String socketOrigin = socketUrl.substring(0, socketUrl.lastIndexOf('/'));
        policy = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; "
            + "style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob: " + socketOrigin
            + "; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'none'";
        try { port = server.start(preferredPort); }
        catch (BindException occupied) { port = server.start(0); }
        return port;
    }
    synchronized String origin() { return "http://127.0.0.1:" + port; }
    synchronized void close() { closed = true; server.stop(); }

    private void serve(URI uri, Map<String, String> headers, boolean headOnly, OutputStream out) throws IOException {
        String path = uri.getPath();
        boolean entry = "/index.html".equals(path) && ("puretvSocket=" + socketUrl).equals(uri.getQuery());
        boolean authorized = entry;
        String cookies = headers.get("cookie");
        if (cookies != null) {
            for (String value : cookies.split(";")) if (cookie.equals(value.trim())) authorized = true;
        }
        if (!authorized) { error(out, "403 Forbidden"); return; }
        if (path == null || !path.startsWith("/") || path.indexOf('\\') >= 0 || path.indexOf('\0') >= 0) {
            error(out, "404 Not Found"); return;
        }
        if (path.endsWith("/")) path += "index.html";
        for (String part : path.substring(1).split("/", -1)) {
            if (part.isEmpty() || part.equals(".") || part.equals("..")) { error(out, "404 Not Found"); return; }
        }
        InputStream data;
        try { data = assets.open(path.substring(1)); }
        catch (IOException missing) { error(out, "404 Not Found"); return; }
        try (InputStream file = data) {
            // Android AssetInputStream.available() is the remaining exact APK asset length.
            long size = file.available(), start = 0, end = size - 1;
            String range = headers.get("range"), status = "200 OK", extra = "";
            if (range != null) {
                long[] slice = range(range, size);
                if (slice == null) { error(out, "416 Range Not Satisfiable", "Content-Range: bytes */" + size + "\r\n"); return; }
                start = slice[0]; end = slice[1];
                status = "206 Partial Content";
                extra = "Content-Range: bytes " + start + "-" + end + "/" + size + "\r\n";
                for (long left = start; left > 0;) {
                    long skipped = file.skip(left);
                    if (skipped == 0) { if (file.read() < 0) throw new IOException("Truncated asset"); skipped = 1; }
                    left -= skipped;
                }
            }
            long count = end - start + 1;
            String head = "HTTP/1.1 " + status + "\r\nConnection: close\r\nContent-Type: " + mime(path)
                + "\r\nContent-Length: " + count + "\r\nAccept-Ranges: bytes\r\n" + extra
                + "Cache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\n"
                + "Content-Security-Policy: " + policy + "\r\n"
                + (entry ? "Set-Cookie: " + cookie + "; Path=/; HttpOnly; SameSite=Strict\r\n" : "") + "\r\n";
            out.write(head.getBytes(StandardCharsets.US_ASCII));
            if (headOnly) return;
            byte[] buffer = new byte[16384];
            while (count > 0) {
                int n = file.read(buffer, 0, (int)Math.min(count, buffer.length));
                if (n < 0) throw new IOException("Truncated asset");
                out.write(buffer, 0, n);
                count -= n;
            }
        }
    }

    private static long[] range(String header, long size) {
        if (!header.startsWith("bytes=") || size == 0) return null;
        String[] parts = header.substring(6).split("-", -1);
        if (parts.length != 2) return null;
        try {
            long start = parts[0].isEmpty() ? Math.max(0, size - Long.parseLong(parts[1])) : Long.parseLong(parts[0]);
            long end = parts[0].isEmpty() || parts[1].isEmpty() ? size - 1 : Math.min(size - 1, Long.parseLong(parts[1]));
            return start >= 0 && start <= end ? new long[] {start, end} : null;
        } catch (NumberFormatException bad) { return null; }
    }
    private static void error(OutputStream out, String status) throws IOException { error(out, status, ""); }
    private static void error(OutputStream out, String status, String extra) throws IOException {
        out.write(("HTTP/1.1 " + status + "\r\nConnection: close\r\n" + extra + "Content-Length: 0\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
    }
    private static String mime(String path) {
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "html": case "htm": return "text/html; charset=utf-8";
            case "js": case "mjs": return "application/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "wasm": return "application/wasm";
            case "gltf": return "model/gltf+json";
            case "glb": return "model/gltf-binary";
            case "woff": return "font/woff";
            case "woff2": return "font/woff2";
            case "svg": return "image/svg+xml";
            case "avif": return "image/avif";
            default:
                String type = URLConnection.guessContentTypeFromName(path);
                return type == null ? "application/octet-stream" : type;
        }
    }
}
