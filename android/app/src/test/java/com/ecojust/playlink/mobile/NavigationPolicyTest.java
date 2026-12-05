package com.ecojust.playlink.mobile;

import org.junit.Test;
import static org.junit.Assert.*;

public class NavigationPolicyTest {
    @Test public void servesOnlyPackagedShellAssets() {
        assertEquals("index.html", NavigationPolicy.assetPath("https://localhost/index.html"));
        assertEquals("catalog.json", NavigationPolicy.assetPath("https://localhost/catalog.json?v=1"));
        assertNull(NavigationPolicy.assetPath("https://localhost/private.json"));
        assertNull(NavigationPolicy.assetPath("https://localhost/../index.html"));
        assertNull(NavigationPolicy.assetPath("https://localhost/%69ndex.html"));
    }

    @Test public void rejectsOriginConfusion() {
        for (String url : new String[]{"http://localhost/index.html", "https://localhost.evil.test/index.html",
                "https://localhost@evil.test/index.html", "https://evil@localhost/index.html",
                "https://localhost:8443/index.html", "file:///index.html", "javascript:alert(1)", "broken url"}) {
            assertNull(url, NavigationPolicy.assetPath(url));
            assertFalse(url, NavigationPolicy.allowNavigation(url, true));
        }
    }

    @Test public void remotePagesCannotReplaceShell() {
        String game = "https://ecojust.github.io/PlayLink/games/tetris/tv.html?lang=zh";
        assertTrue(NavigationPolicy.allowNavigation(game, false));
        assertFalse(NavigationPolicy.allowNavigation(game, true));
        assertFalse(NavigationPolicy.allowNavigation("https://ecojust.github.io/PlayLink/games/../../other.html", false));
        assertFalse(NavigationPolicy.allowNavigation("https://ecojust.github.io/PlayLink/games/%2e%2e/%2e%2e/other.html", false));
        assertFalse(NavigationPolicy.allowNavigation("https://evil.test/PlayLink/games/tetris/tv.html", false));
        assertFalse(NavigationPolicy.allowNavigation("https://ecojust.github.io/another-project/", false));
    }

    @Test public void shellCannotBeFramedOrLaunchExternalApps() {
        assertTrue(NavigationPolicy.allowNavigation(NavigationPolicy.HOME, true));
        assertFalse(NavigationPolicy.allowNavigation(NavigationPolicy.HOME, false));
        assertFalse(NavigationPolicy.allowNavigation("intent://test", false));
        assertFalse(NavigationPolicy.allowNavigation("https://ecojust.github.io:444/PlayLink/games/tetris/", false));
    }
}
