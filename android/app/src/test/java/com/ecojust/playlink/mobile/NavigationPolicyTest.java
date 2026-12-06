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

    @Test public void installedGamePagesCannotReplaceShell() {
        String game = "https://games.playlink.local/tetris/web/tetris/tv.html?lang=zh&attempt=2";
        assertTrue(NavigationPolicy.allowNavigation(game, false));
        assertFalse(NavigationPolicy.allowNavigation(game, true));
        assertTrue(NavigationPolicy.isGameEntry(game));
        assertEquals("tetris", NavigationPolicy.gameId(game));
        assertEquals("tetris/web/tetris/tv.html", NavigationPolicy.localGamePath(game));
        assertFalse(NavigationPolicy.allowNavigation("https://ecojust.github.io/PlayLink/games/tetris/tv.html", false));
        assertFalse(NavigationPolicy.allowNavigation("https://evil.test/tetris/web/tetris/tv.html", false));
    }

    @Test public void rejectsGameOriginConfusion() {
        for (String origin : new String[]{"http://games.playlink.local", "https://games.playlink.local.evil.test",
                "https://games.playlink.local@evil.test", "https://evil@games.playlink.local",
                "https://games.playlink.local:8443", "file://", "https://localhost"}) {
            String url = origin + "/tetris/web/tetris/tv.html";
            assertFalse(url, NavigationPolicy.allowNavigation(url, false));
            assertFalse(url, NavigationPolicy.isGameEntry(url));
            assertNull(url, NavigationPolicy.gameId(url));
        }
        assertTrue(NavigationPolicy.allowNavigation("https://games.playlink.local:443/tetris/web/tetris/tv.html", false));
        assertFalse(NavigationPolicy.gameOrigin(null));
    }

    @Test public void rejectsTraversalEncodedSeparatorsAndCrossGamePaths() {
        for (String path : new String[]{"/tetris/web/tetris/../secret", "/tetris/web/tetris/%2e%2e/secret",
                "/tetris/web/tetris/%252e%252e/secret", "/tetris/web/tetris/assets%2fsecret",
                "/tetris/web/tetris/assets%2Fsecret", "/tetris/web/tetris/assets%5csecret",
                "/tetris/web/tetris/./tv.html", "/tetris/web/tetris//tv.html",
                "/tetris/web/tetris/%00file", "/tetris/web/tetris/%0Afile",
                "/tetris/web/other-game/tv.html", "/tetris/web/catalog.json", "/tetris/web/tetris/",
                "/tetris/web/tetris", "/UPPER/web/UPPER/tv.html", "//tetris/web/tetris/tv.html"}) {
            String url = NavigationPolicy.GAME_ORIGIN + path;
            assertNull(url, NavigationPolicy.localGamePath(url));
            assertFalse(url, NavigationPolicy.allowNavigation(url, false));
        }
    }

    @Test public void permitsSharedAssetsAndEncodedFilenamesButDistinguishesEntry() {
        String shared = NavigationPolicy.GAME_ORIGIN + "/tetris/web/pc-bridge.js?v=1";
        assertEquals("tetris/web/pc-bridge.js", NavigationPolicy.localGamePath(shared));
        assertFalse(NavigationPolicy.isGameEntry(shared));
        String asset = NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/assets/menu%20image.png";
        assertEquals("tetris/web/tetris/assets/menu image.png", NavigationPolicy.localGamePath(asset));
        assertFalse(NavigationPolicy.isGameEntry(asset));
        assertFalse(NavigationPolicy.isGameEntry(NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/nested/tv.html"));
        assertFalse(NavigationPolicy.isGameEntry(NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/tv.html.js"));
    }

    @Test public void shellCannotBeFramedOrLaunchExternalApps() {
        assertTrue(NavigationPolicy.allowNavigation(NavigationPolicy.HOME, true));
        assertTrue(NavigationPolicy.isShell(NavigationPolicy.HOME + "?tv=1"));
        assertEquals("index.html", NavigationPolicy.assetPath(NavigationPolicy.HOME + "?tv=1"));
        assertFalse(NavigationPolicy.allowNavigation(NavigationPolicy.HOME, false));
        assertFalse(NavigationPolicy.allowNavigation("intent://test", false));
        assertFalse(NavigationPolicy.allowNavigation("https://games.playlink.local:444/tetris/web/tetris/tv.html", false));
    }
    @Test public void servesSensitivityModuleAndStylesOnlyFromShellOrigin() {
        for (String name : new String[]{"gamepad-settings.js", "gamepad-settings.css"}) {
            assertEquals(name, NavigationPolicy.assetPath("https://localhost/" + name));
            assertNull(NavigationPolicy.assetPath("https://evil.test/" + name));
        }
        assertNull(NavigationPolicy.assetPath("https://localhost/gamepad-settings.d.ts"));
    }
}
