package com.ecojust.playlink.mobile;

import org.junit.Test;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.zip.GZIPOutputStream;

import static org.junit.Assert.*;

public class GameDownloadSourceTest {
    private static final String REVISION = "86f268db1df1b72bea3c8c43b0131d25dc91b2f2";

    @Test public void regularAssetsTryMirrorThenPinnedAndCurrentRepository() {
        List<String> urls = GameDownloadSource.urlsFor("web/tetris/tv.html", REVISION);
        assertEquals("https://apps.b14f.com/game-library/web/tetris/tv.html", urls.get(0));
        assertEquals("https://raw.githubusercontent.com/ecojust/PlayLink/" + REVISION
                + "/game-library/web/tetris/tv.html", urls.get(1));
        assertEquals("https://raw.githubusercontent.com/ecojust/PlayLink/master/game-library/web/tetris/tv.html", urls.get(2));
        assertEquals(2, GameDownloadSource.urlsFor("web/playlink-gamepad.js", null).size());
    }

    @Test public void originalGameFilesRetainDesktopAuthorSources() {
        assertEquals("https://dylanslife.com/games/emberwake/4243102677/src/main.js",
                GameDownloadSource.urlsFor("web/emberwake/original/4243102677/src/main.js", null).get(1));
        for (String name : new String[]{"index.html", "config.js"}) {
            assertEquals("https://raw.githubusercontent.com/satyam-fp/race/"
                    + "48623f4acf86ca3a7e1747c94b9cb25733b4ca13/v2/" + name,
                    GameDownloadSource.urlsFor("web/tachyon-sprint/original/" + name, null).get(1));
        }
        assertEquals("https://dwotvqq4zvox.cloudfront.net/v2/assets/bc/list.1bdbd89fe6.txt",
                GameDownloadSource.urlsFor("web/tachyon-sprint/original/assets/bc/list.1bdbd89fe6.bin", null).get(1));
        assertEquals("https://dwotvqq4zvox.cloudfront.net/v2/car_bg.967b3e79d8.wasm",
                GameDownloadSource.urlsFor("web/tachyon-sprint/original/car_bg.967b3e79d8.wasm", null).get(1));
        assertTrue(GameDownloadSource.urlsFor("web/emberwake/tv.html", null).get(1).contains("ecojust/PlayLink/"));
    }

    @Test public void invalidManifestPathsCannotCreateArbitraryRequests() {
        for (String path : new String[]{null, "https://evil.test/file", "web/../secret", "web//a", "web/a/",
                "web/a?query", "web/%2e%2e/a", "web/a\\b", "web/./file", "web/.hidden", "web/trailing "}) {
            assertThrows(IllegalArgumentException.class, () -> GameDownloadSource.urlsFor(path, null));
        }
        assertThrows(IllegalArgumentException.class,
                () -> GameDownloadSource.urlsFor("web/tetris/tv.html", "master/../../evil"));
    }

    @Test public void safeManifestNamesUseUrlPathEncoding() throws Exception {
        String path = "web/tetris/assets/car wheel (1)+a,@2.png";
        String url = GameDownloadSource.urlsFor(path, null).get(0);
        assertEquals("https://apps.b14f.com/game-library/web/tetris/assets/car%20wheel%20(1)+a,@2.png", url);
        assertEquals("/game-library/" + path, GameDownloadSource.checkedUrl(url).toURI().getPath());
    }

    @Test public void redirectsStayOnApprovedHttpsHosts() throws Exception {
        String source = "https://apps.b14f.com/game-library/web/tetris/tv.html";
        assertEquals("https://apps.b14f.com/game-library/web/tetris/other.html",
                GameDownloadSource.redirectUrl(GameDownloadSource.checkedUrl(source), "other.html").toString());
        for (String target : new String[]{"http://apps.b14f.com/file", "https://evil.test/file",
                "https://apps.b14f.com.evil.test/file", "https://user@apps.b14f.com/file",
                "https://apps.b14f.com:444/file", "file:///etc/passwd", "//evil.test/file", ""}) {
            assertThrows(IOException.class,
                    () -> GameDownloadSource.redirectUrl(GameDownloadSource.checkedUrl(source), target));
        }
        assertEquals("raw.githubusercontent.com", GameDownloadSource.checkedUrl(
                "https://raw.githubusercontent.com/ecojust/PlayLink/master/game-library/web/catalog.json").getHost());
    }

    private static byte[] read(InputStream input) throws IOException {
        try (InputStream stream = input; ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[64];
            for (int count; (count = stream.read(buffer)) != -1;) output.write(buffer, 0, count);
            return output.toByteArray();
        }
    }

    @Test public void decodesForcedBrotliAndGzipBeforeChecksumVerification() throws Exception {
        byte[] expected = "road-data ".repeat(30).getBytes(StandardCharsets.UTF_8);
        // The same forced-Brotli fixture used by the desktop downloader regression.
        int[] compressed = {27, 43, 1, 248, 141, 212, 89, 205, 31, 155, 117, 75, 216, 155, 156, 6, 9, 35, 163, 19, 3, 134, 2, 112, 207, 200, 5};
        byte[] wire = new byte[compressed.length];
        for (int i = 0; i < wire.length; i++) wire[i] = (byte) compressed[i];
        assertArrayEquals(expected, read(GameDownloadSource.decode(new ByteArrayInputStream(wire), "br")));
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try (GZIPOutputStream gzip = new GZIPOutputStream(output)) { gzip.write(expected); }
        assertArrayEquals(expected, read(GameDownloadSource.decode(new ByteArrayInputStream(output.toByteArray()), "GZIP")));
        assertArrayEquals(expected, read(GameDownloadSource.decode(new ByteArrayInputStream(expected), "identity")));
        assertThrows(IOException.class, () -> GameDownloadSource.decode(new ByteArrayInputStream(wire), "unexpected"));
    }
}
