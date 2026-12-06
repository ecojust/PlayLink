package com.ecojust.playlink.mobile;

import org.junit.Test;
import java.util.Map;
import static org.junit.Assert.*;

public class GameLoadFailureTest {
    private static final String ENTRY = "https://games.playlink.local/neon-rush/web/neon-rush/tv.html";

    @Test public void preservesAttemptUrlAndNativeErrorCode() {
        String url = ENTRY + "?lang=zh&playlinkAttempt=phone-123-2";
        Map<String, Object> error = GameLoadFailure.message(url, "network", -2);
        assertNotNull(error);
        assertEquals(3, error.size());
        assertEquals(url, error.get("url"));
        assertEquals("network", error.get("kind"));
        assertEquals(-2, error.get("code"));
        assertNotEquals(error.get("url"), GameLoadFailure.message(
                ENTRY + "?lang=zh&playlinkAttempt=phone-123-3", "network", -2).get("url"));
    }

    @Test public void recognizesOnlySupportedFailures() {
        assertNotNull(GameLoadFailure.message(ENTRY, "http", 404));
        assertNotNull(GameLoadFailure.message(ENTRY, "http", 503));
        assertNotNull(GameLoadFailure.message(ENTRY, "tls", 0));
        assertNotNull(GameLoadFailure.message(ENTRY, "tls", 5));
        assertNull(GameLoadFailure.message(ENTRY, "http", 200));
        assertNull(GameLoadFailure.message(ENTRY, "http", 302));
        assertNull(GameLoadFailure.message(ENTRY, "http", 600));
        assertNull(GameLoadFailure.message(ENTRY, "network", 0));
        assertNull(GameLoadFailure.message(ENTRY, "tls", -1));
        assertNull(GameLoadFailure.message(ENTRY, "tls", 6));
        assertNull(GameLoadFailure.message(ENTRY, "other", -2));
        assertNull(GameLoadFailure.message(ENTRY, null, -2));
    }

    @Test public void ignoresSubresourcesAndOtherDocuments() {
        for (String path : new String[]{"thumb.png", "game.js", "style.css", "index.html",
                "assets/tv.html", "tv.html/more", "%74v.html"}) {
            assertNull(path, GameLoadFailure.message(ENTRY.replace("tv.html", path), "http", 404));
        }
        assertNull(GameLoadFailure.message("https://games.playlink.local/PlayLink/games/pc-bridge.js", "http", 404));
        assertNull(GameLoadFailure.message("https://localhost/index.html", "network", -2));
    }

    @Test public void rejectsUntrustedAndAmbiguousEntryUrls() {
        for (String url : new String[]{null, "broken url", ENTRY.replace("https:", "http:"),
                ENTRY.replace("games.playlink.local", "evil.test"),
                ENTRY.replace("games.playlink.local", "games.playlink.local.evil.test"),
                ENTRY.replace("games.playlink.local", "user@games.playlink.local"),
                ENTRY.replace("games.playlink.local", "games.playlink.local:8443"),
                ENTRY.replace("neon-rush", "../neon-rush"),
                ENTRY.replace("neon-rush", "%2e%2e/neon-rush"),
                ENTRY.replace("neon-rush", "neon-rush%2fother")}) {
            assertNull(url, GameLoadFailure.message(url, "network", -2));
        }
    }
}
