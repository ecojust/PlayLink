package com.ecojust.gamekit;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Serve only the selected project's APK assets, with a stable origin for saved scores. */
final class GamePage {
    private final AssetManager assets;
    private final String policy;

    GamePage(AssetManager assets, String socketUrl) {
        this.assets = assets;
        String socketOrigin = socketUrl.substring(0, socketUrl.lastIndexOf('/'));
        policy = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; "
            + "style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob: " + socketOrigin
            + "; object-src 'none'; base-uri 'self'; form-action 'none'";
    }

    static boolean ownOrigin(Uri uri) {
        return "http".equals(uri.getScheme()) && "127.0.0.1".equals(uri.getEncodedAuthority());
    }
    private static WebResourceResponse empty(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason, Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }
    WebResourceResponse serve(WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (!ownOrigin(uri) || !"GET".equals(request.getMethod())) return empty(403, "Forbidden");
        String path = uri.getPath();
        if (path == null || !path.startsWith("/") || path.indexOf('\\') >= 0 || path.indexOf('\0') >= 0)
            return empty(404, "Not Found");
        if (path.endsWith("/")) path += "index.html";
        for (String part : path.substring(1).split("/", -1)) {
            if (part.isEmpty() || part.equals(".") || part.equals("..")) return empty(404, "Not Found");
        }
        try {
            InputStream data = assets.open("game" + path, AssetManager.ACCESS_STREAMING);
            Map<String, String> headers = new HashMap<>();
            headers.put("Content-Security-Policy", policy);
            headers.put("X-Content-Type-Options", "nosniff");
            headers.put("Referrer-Policy", "no-referrer");
            String mime = mime(path);
            return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null, 200, "OK", headers, data);
        } catch (IOException missing) {
            return empty(404, "Not Found");
        }
    }
    private static String mime(String path) {
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "html": case "htm": return "text/html";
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
                String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                return type == null ? "application/octet-stream" : type;
        }
    }
}
