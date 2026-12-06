package com.ecojust.playlink.mobile;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Set;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.regex.Pattern;

/** The shell and the hosted game documents have deliberately separate origins. */
final class NavigationPolicy {
    static final String HOME = "https://localhost/index.html";
    static final String GAME_ORIGIN = "https://games.playlink.local";
    private static final Pattern GAME_ID = Pattern.compile("[a-z0-9]+(?:-[a-z0-9]+)*");
    private static final Set<String> ASSETS = new HashSet<>(Arrays.asList(
            "/index.html", "/app.js", "/controls.js", "/styles.css", "/catalog.json",
            "/gamepad-settings.js", "/gamepad-settings.css"));
    private static final Set<String> SHARED_GAME_ASSETS = new HashSet<>(Arrays.asList(
            "pc-bridge.js", "playlink-gamepad.js", "web-host.css", "web-host.js"));

    private NavigationPolicy() { }

    static URI parse(String value) {
        try { return new URI(value); }
        catch (URISyntaxException | NullPointerException ignored) { return null; }
    }

    static boolean localOrigin(URI uri) {
        return uri != null && "https".equals(uri.getScheme()) && "localhost".equals(uri.getHost())
                && uri.getRawUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    static String assetPath(String url) {
        URI uri = parse(url);
        if (!localOrigin(uri) || uri.getRawPath() == null || !ASSETS.contains(uri.getRawPath())) return null;
        return uri.getRawPath().substring(1);
    }

    static boolean isShell(String url) {
        return "index.html".equals(assetPath(url));
    }

    static boolean gameOrigin(URI uri) {
        return uri != null && "https".equals(uri.getScheme()) && "games.playlink.local".equals(uri.getHost())
                && uri.getRawUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    /** Decoded URL path (<id>/web/...), or null for an untrusted URL. */
    static String localGamePath(String url) {
        URI uri = parse(url);
        if (!gameOrigin(uri) || uri.getRawPath() == null) return null;
        String raw = uri.getRawPath().toLowerCase(Locale.ROOT);
        // Reject encoded separators rather than interpreting them as directory boundaries.
        if (raw.contains("%2f") || raw.contains("%5c")) return null;
        String path = uri.getPath();
        if (path == null || path.contains("\\") || path.contains("%")) return null;
        for (int i = 0; i < path.length(); i++) {
            if (Character.isISOControl(path.charAt(i))) return null;
        }
        String[] segments = path.split("/", -1);
        if (segments.length < 4 || !segments[0].isEmpty() || !GAME_ID.matcher(segments[1]).matches()
                || !"web".equals(segments[2])) return null;
        for (int i = 1; i < segments.length; i++) {
            if (segments[i].isEmpty() || ".".equals(segments[i]) || "..".equals(segments[i])) return null;
        }
        if (segments.length == 4) {
            if (!SHARED_GAME_ASSETS.contains(segments[3])) return null;
        } else if (!segments[1].equals(segments[3])) return null;
        return path.substring(1);
    }

    static boolean isGameEntry(String url) {
        String path = localGamePath(url);
        if (path == null) return false;
        String gameId = path.substring(0, path.indexOf('/'));
        return path.equals(gameId + "/web/" + gameId + "/tv.html");
    }

    static String gameId(String url) {
        String path = localGamePath(url);
        return path == null ? null : path.substring(0, path.indexOf('/'));
    }

    static boolean allowNavigation(String url, boolean mainFrame) {
        if (mainFrame) return isShell(url);
        // Installed games stay on their isolated local origin, never local shell assets.
        return localGamePath(url) != null;
    }
}
