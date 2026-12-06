package com.ecojust.playlink.mobile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;
import static org.junit.Assert.*;

public class LocalGameFilesTest {
    @Rule public TemporaryFolder temp = new TemporaryFolder();

    private File write(File directory, String path) throws IOException {
        File file = new File(directory, path);
        Files.createDirectories(file.toPath().getParent());
        Files.write(file.toPath(), new byte[]{1, 2, 3});
        return file.getCanonicalFile();
    }

    @Test public void resolvesGameAndSharedAssetsFromExactVersionDirectory() throws Exception {
        File version = temp.newFolder("version-digest");
        File entry = write(version, "web/tetris/tv.html");
        File shared = write(version, "web/pc-bridge.js");
        File image = write(version, "web/tetris/assets/menu image.png");
        assertEquals(entry, LocalGameFiles.resolve(version,
                NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/tv.html?lang=zh&attempt=2"));
        assertEquals(shared, LocalGameFiles.resolve(version,
                NavigationPolicy.GAME_ORIGIN + "/tetris/web/pc-bridge.js"));
        assertEquals(image, LocalGameFiles.resolve(version,
                NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/assets/menu%20image.png"));
    }

    @Test public void rejectsMissingFilesDirectoriesAndUntrustedUrls() throws Exception {
        File version = temp.newFolder("version-digest");
        write(version, "web/tetris/assets/music.ogg");
        for (String url : new String[]{NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/tv.html",
                NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/assets",
                NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/../../secret",
                "https://evil.test/tetris/web/tetris/assets/music.ogg"}) {
            assertNull(url, LocalGameFiles.resolve(version, url));
        }
        assertNull(LocalGameFiles.resolve(null, NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/tv.html"));
    }

    @Test public void rejectsSymlinksEscapingTheVersionDirectory() throws Exception {
        File version = temp.newFolder("version-digest");
        File outside = temp.newFolder("private-app-data");
        File secret = write(outside, "secret.txt");
        Files.createDirectories(new File(version, "web/tetris").toPath());
        Files.createSymbolicLink(new File(version, "web/tetris/tv.html").toPath(), secret.toPath());
        assertNull(LocalGameFiles.resolve(version, NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/tv.html"));
        Files.createSymbolicLink(new File(version, "web/tetris/assets").toPath(), outside.toPath());
        assertNull(LocalGameFiles.resolve(version, NavigationPolicy.GAME_ORIGIN + "/tetris/web/tetris/assets/secret.txt"));
    }
}
