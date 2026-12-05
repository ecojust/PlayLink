package com.ecojust.playlink.mobile;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Set;
import java.util.Arrays;
import java.util.HashSet;

/** The shell and the hosted game documents have deliberately separate origins. */
final class NavigationPolicy {
    static final String HOME = "https://localhost/index.html";
    private static final Set<String> ASSETS = new HashSet<>(Arrays.asList(
            "/index.html", "/app.js", "/controls.js", "/styles.css", "/catalog.json"));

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

    private static boolean safeGamePath(String path) {
        if (path == null || !path.startsWith("/PlayLink/games/") || path.contains("\\")) return false;
        for (String segment : path.split("/")) if (segment.equals("..") || segment.equals(".")) return false;
        return true;
    }

    static boolean allowNavigation(String url, boolean mainFrame) {
        URI uri = parse(url);
        if (mainFrame) return isShell(url);
        // Hosted games may open their own same-site documents, never local shell assets.
        return uri != null && "https".equals(uri.getScheme())
                && "ecojust.github.io".equals(uri.getHost())
                && uri.getRawUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443)
                && safeGamePath(uri.getPath());
    }
}
