package com.ecojust.playlink.mobile;

import java.util.HashMap;
import java.util.Map;

/** Filters WebView's all-resource error callbacks to the game entry document only. */
final class GameLoadFailure {
    private GameLoadFailure() { }

    static Map<String, Object> message(String url, String kind, int code) {
        if (!NavigationPolicy.isGameEntry(url)
                || !NavigationPolicy.parse(url).getRawPath().endsWith("/tv.html")) return null;
        // WebView also reports image, script and stylesheet failures. These must not turn
        // an otherwise playable game into a terminal entry-page error.
        boolean validCode = "network".equals(kind) ? code < 0
                : "http".equals(kind) ? code >= 400 && code <= 599
                : "tls".equals(kind) && code >= 0 && code <= 5;
        if (!validCode) return null;
        Map<String, Object> message = new HashMap<>();
        // Retain the complete URL: the shell matches the unique attempt query to ignore
        // callbacks from a request that finished after the user retried or left the game.
        message.put("url", url);
        message.put("kind", kind);
        message.put("code", code);
        return message;
    }
}
