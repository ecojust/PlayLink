package com.ecojust.playlink.mobile;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.Assert.*;

public class OfflineGameStoreTest {
    @Rule public TemporaryFolder temporary = new TemporaryFolder();

    private static String hash(byte[] data) throws Exception {
        StringBuilder hash = new StringBuilder();
        for (byte value : MessageDigest.getInstance("SHA-256").digest(data)) hash.append(String.format("%02x", value & 0xff));
        return hash.toString();
    }
    private static JSONObject asset(String path, byte[] data) throws Exception {
        return new JSONObject().put("path", path).put("bytes", data.length).put("sha256", hash(data));
    }
    private static final class Fixture {
        final Map<String, byte[]> files = new HashMap<>();
        final JSONObject catalog;
        Fixture(String entry) throws Exception {
            files.put("web/web-host.js", "shared bridge".getBytes(StandardCharsets.UTF_8));
            files.put("web/demo/tv.html", entry.getBytes(StandardCharsets.UTF_8));
            files.put("web/demo/game.js", "real game script".getBytes(StandardCharsets.UTF_8));
            catalog = new JSONObject().put("version", 1)
                    .put("shared", new JSONArray().put(asset("web/web-host.js", files.get("web/web-host.js"))))
                    .put("games", new JSONArray().put(new JSONObject().put("id", "demo").put("files", new JSONArray()
                            .put(asset("web/demo/tv.html", files.get("web/demo/tv.html")))
                            .put(asset("web/demo/game.js", files.get("web/demo/game.js"))))));
        }
        OfflineGameStore.Source source(AtomicInteger requests) {
            return url -> {
                requests.incrementAndGet();
                int index = url.indexOf("game-library/");
                byte[] body = index < 0 ? null : files.get(url.substring(index + "game-library/".length()));
                if (body == null) throw new IOException("not found");
                return new ByteArrayInputStream(body);
            };
        }
        long total() { return files.values().stream().mapToLong(bytes -> bytes.length).sum(); }
    }
    private static List<OfflineGameStore.Progress> progress() { return new ArrayList<>(); }

    @Test public void downloadsExactBytesThenPlaysWithNoNetwork() throws Exception {
        Fixture fixture = new Fixture("playable entry");
        AtomicInteger requests = new AtomicInteger();
        File root = temporary.newFolder();
        OfflineGameStore store = new OfflineGameStore(root, fixture.catalog, fixture.source(requests));
        List<OfflineGameStore.Progress> events = progress();
        File installed = store.prepare("demo", () -> false, events::add);
        assertEquals(3, requests.get());
        assertTrue(store.installedIds().contains("demo"));
        assertEquals(installed, store.installedDirectory("demo"));
        for (Map.Entry<String, byte[]> file : fixture.files.entrySet()) {
            assertArrayEquals(file.getValue(), Files.readAllBytes(new File(installed, file.getKey()).toPath()));
        }
        OfflineGameStore.Progress last = events.get(events.size() - 1);
        assertEquals("ready", last.stage);
        assertEquals(fixture.total(), last.downloaded);
        assertEquals(fixture.total(), last.total);
        assertEquals(3, last.completedFiles);
        assertEquals(3, last.totalFiles);
        for (OfflineGameStore.Progress event : events) {
            assertTrue(event.downloaded >= 0 && event.downloaded <= event.total);
            assertTrue(event.completedFiles >= 0 && event.completedFiles <= event.totalFiles);
        }
        OfflineGameStore offline = new OfflineGameStore(root, fixture.catalog, url -> { throw new AssertionError("offline cache fetched " + url); });
        assertEquals(installed, offline.prepare("demo", () -> false, null));
    }

    @Test public void corruptMirrorRetriesFallbackBeforeCommitting() throws Exception {
        Fixture fixture = new Fixture("entry");
        AtomicInteger requests = new AtomicInteger();
        OfflineGameStore.Source good = fixture.source(requests);
        List<String> urls = new ArrayList<>();
        OfflineGameStore store = new OfflineGameStore(temporary.newFolder(), fixture.catalog, url -> {
            urls.add(url);
            if (url.startsWith("https://apps.b14f.com/")) return new ByteArrayInputStream(new byte[]{0});
            return good.open(url);
        });
        File installed = store.prepare("demo", () -> false, null);
        assertEquals(6, urls.size());
        assertTrue(urls.get(0).startsWith("https://apps.b14f.com/"));
        assertTrue(urls.get(1).startsWith("https://raw.githubusercontent.com/"));
        assertArrayEquals(fixture.files.get("web/demo/tv.html"), Files.readAllBytes(new File(installed, "web/demo/tv.html").toPath()));
    }

    @Test public void liveProbeUsesBuildRevisionWhenPublishedSourcesAreStale() throws Exception {
        Fixture fixture = new Fixture("entry from the current branch");
        File catalogFile = temporary.newFile("catalog.json");
        Files.write(catalogFile.toPath(), fixture.catalog.toString().getBytes(StandardCharsets.UTF_8));
        JSONObject catalog = OfflineDownloadSmoke.readCatalog(catalogFile);
        List<String> urls = new ArrayList<>();
        OfflineGameStore.Source good = fixture.source(new AtomicInteger());
        String pinned = "https://raw.githubusercontent.com/ecojust/PlayLink/"
                + BuildConfig.GAME_SOURCE_REVISION + "/game-library/";
        File root = temporary.newFolder();
        OfflineGameStore store = new OfflineGameStore(root, catalog, url -> {
            urls.add(url);
            if (url.startsWith(pinned)) return good.open(url);
            return new ByteArrayInputStream(new byte[]{0}); // mirror/master still have an older release
        });
        File installed = store.prepare("demo", () -> false, null);
        assertEquals(6, urls.size());
        assertEquals(3, urls.stream().filter(url -> url.startsWith(pinned)).count());
        for (Map.Entry<String, byte[]> file : fixture.files.entrySet()) {
            assertArrayEquals(file.getValue(), Files.readAllBytes(new File(installed, file.getKey()).toPath()));
        }
        OfflineGameStore offline = new OfflineGameStore(root, catalog, url -> {
            throw new AssertionError("Pinned download cache attempted network access");
        });
        assertEquals(installed, offline.prepare("demo", () -> false, null));
    }

    @Test public void liveProbePreservesExplicitCustomCatalogRevision() throws Exception {
        Fixture fixture = new Fixture("custom entry");
        String revision = "0123456789abcdef0123456789abcdef01234567";
        fixture.catalog.put("sourceCommit", revision);
        File catalogFile = temporary.newFile("custom-catalog.json");
        Files.write(catalogFile.toPath(), fixture.catalog.toString().getBytes(StandardCharsets.UTF_8));
        assertEquals(revision, OfflineDownloadSmoke.readCatalog(catalogFile).getString("sourceCommit"));
    }

    @Test public void wrongSameLengthHashNeverBecomesInstalled() throws Exception {
        Fixture fixture = new Fixture("entry");
        File root = temporary.newFolder();
        OfflineGameStore.Source good = fixture.source(new AtomicInteger());
        OfflineGameStore store = new OfflineGameStore(root, fixture.catalog, url -> {
            if (url.endsWith("web/demo/tv.html")) return new ByteArrayInputStream(new byte[5]);
            return good.open(url);
        });
        try { store.prepare("demo", () -> false, null); fail("bad digest accepted"); }
        catch (IOException expected) { assertTrue(expected.getMessage().contains("校验")); }
        assertNull(store.installedDirectory("demo"));
        assertTrue(store.installedIds().isEmpty());
        assertNoPartialFiles(root);
    }

    @Test public void truncatedAndOversizedFilesNeverBecomeInstalled() throws Exception {
        for (int length : new int[]{1, 100000}) {
            Fixture fixture = new Fixture("entry");
            File root = temporary.newFolder();
            OfflineGameStore store = new OfflineGameStore(root, fixture.catalog, url -> new ByteArrayInputStream(new byte[length]));
            try { store.prepare("demo", () -> false, null); fail("bad size accepted"); }
            catch (IOException expected) { assertTrue(expected.getMessage().contains("校验")); }
            assertNull(store.installedDirectory("demo"));
            assertNoPartialFiles(root);
        }
    }

    @Test public void cancellationClosesStreamsAndCleansStaging() throws Exception {
        Fixture fixture = new Fixture("entry");
        File root = temporary.newFolder();
        AtomicBoolean canceled = new AtomicBoolean();
        AtomicBoolean closed = new AtomicBoolean();
        OfflineGameStore store = new OfflineGameStore(root, fixture.catalog, url -> new ByteArrayInputStream("shared bridge".getBytes(StandardCharsets.UTF_8)) {
            @Override public synchronized int read(byte[] bytes, int offset, int length) {
                int count = super.read(bytes, offset, length);
                canceled.set(true);
                return count;
            }
            @Override public void close() throws IOException { closed.set(true); super.close(); }
        });
        try { store.prepare("demo", canceled::get, null); fail("cancellation ignored"); }
        catch (OfflineGameStore.CancelledException expected) { }
        assertTrue(closed.get());
        assertNull(store.installedDirectory("demo"));
        assertNoPartialFiles(root);
    }

    @Test public void failedUpdatePreservesPriorCompleteInstall() throws Exception {
        Fixture old = new Fixture("old entry");
        File root = temporary.newFolder();
        OfflineGameStore first = new OfflineGameStore(root, old.catalog, old.source(new AtomicInteger()));
        File previous = first.prepare("demo", () -> false, null);
        Fixture newer = new Fixture("new entry with other bytes");
        AtomicInteger requests = new AtomicInteger();
        OfflineGameStore updated = new OfflineGameStore(root, newer.catalog, url -> {
            requests.incrementAndGet(); throw new IOException("offline");
        });
        try { updated.prepare("demo", () -> false, null); fail("unavailable update accepted"); }
        catch (IOException expected) { }
        assertEquals(previous, updated.installedDirectory("demo"));
        assertTrue(requests.get() > 0);
        OfflineGameStore originalOffline = new OfflineGameStore(root, old.catalog, url -> { throw new AssertionError("old install was lost"); });
        assertEquals(previous, originalOffline.prepare("demo", () -> false, null));
        assertNoPartialFiles(root);
    }

    @Test public void damagedCachedFileIsVerifiedAndRepaired() throws Exception {
        Fixture fixture = new Fixture("entry");
        File root = temporary.newFolder();
        AtomicInteger requests = new AtomicInteger();
        OfflineGameStore store = new OfflineGameStore(root, fixture.catalog, fixture.source(requests));
        File previous = store.prepare("demo", () -> false, null);
        requests.set(0);
        File entry = new File(previous, "web/demo/tv.html");
        Files.write(entry.toPath(), new byte[fixture.files.get("web/demo/tv.html").length]);
        File repaired = store.prepare("demo", () -> false, null);
        assertNotEquals(previous, repaired);
        assertEquals(1, requests.get());
        assertArrayEquals(fixture.files.get("web/demo/tv.html"), Files.readAllBytes(new File(repaired, "web/demo/tv.html").toPath()));
    }

    @Test public void rejectsTraversalDuplicatesAndMalformedReceiptsBeforeNetwork() throws Exception {
        String[] badPaths = {"../tv.html", "web/demo/../tv.html", "web/demo/%2e%2e/tv.html", "web/demo//tv.html",
                "web/other/tv.html", "web/demo\\tv.html", "/web/demo/tv.html", "web/demo/.hidden", "web/demo/game.js?evil"};
        for (String path : badPaths) {
            Fixture fixture = new Fixture("entry");
            fixture.catalog.getJSONArray("games").getJSONObject(0).getJSONArray("files").getJSONObject(0).put("path", path);
            reject(fixture.catalog);
        }
        Fixture duplicate = new Fixture("entry");
        JSONArray assets = duplicate.catalog.getJSONArray("games").getJSONObject(0).getJSONArray("files");
        assets.put(new JSONObject(assets.getJSONObject(0).toString())); reject(duplicate.catalog);
        Fixture badShared = new Fixture("entry");
        badShared.catalog.getJSONArray("shared").getJSONObject(0).put("path", "web/demo/tv.html"); reject(badShared.catalog);
        for (Object size : new Object[]{0, -1, 1024L * 1024 * 1024 + 1, 1.5, "5"}) {
            Fixture badSize = new Fixture("entry");
            badSize.catalog.getJSONArray("games").getJSONObject(0).getJSONArray("files").getJSONObject(0).put("bytes", size);
            reject(badSize.catalog);
        }
        Fixture badHash = new Fixture("entry");
        badHash.catalog.getJSONArray("shared").getJSONObject(0).put("sha256", "not-a-hash"); reject(badHash.catalog);
        Fixture badCommit = new Fixture("entry"); badCommit.catalog.put("sourceCommit", "../evil"); reject(badCommit.catalog);
    }

    @Test public void ignoresForgedCurrentPointersAndSymlinkedAssets() throws Exception {
        Fixture fixture = new Fixture("entry");
        File root = temporary.newFolder();
        OfflineGameStore store = new OfflineGameStore(root, fixture.catalog, fixture.source(new AtomicInteger()));
        File current = store.prepare("demo", () -> false, null);
        File pointer = new File(root, "installed/demo/current");
        Files.write(pointer.toPath(), "../../outside".getBytes(StandardCharsets.UTF_8));
        assertNull(store.installedDirectory("demo"));
        Files.write(pointer.toPath(), (current.getName() + "\n").getBytes(StandardCharsets.UTF_8));
        File entry = new File(current, "web/demo/tv.html");
        Files.delete(entry.toPath());
        File outside = temporary.newFile();
        Files.write(outside.toPath(), fixture.files.get("web/demo/tv.html"));
        Files.createSymbolicLink(entry.toPath(), outside.toPath());
        assertTrue(store.installedIds().isEmpty());
        try { store.prepare("demo", () -> false, null); fail("escaped cached path accepted"); }
        catch (IOException expected) { assertTrue(expected.getMessage().contains("越界")); }
    }

    @Test public void retryReusesVerifiedFilesFromFailedDownload() throws Exception {
        Fixture fixture = new Fixture("entry");
        File root = temporary.newFolder();
        AtomicInteger requests = new AtomicInteger();
        OfflineGameStore.Source good = fixture.source(requests);
        OfflineGameStore failed = new OfflineGameStore(root, fixture.catalog, url -> {
            if (url.endsWith("web/demo/tv.html")) throw new IOException("connection interrupted");
            return good.open(url);
        });
        try { failed.prepare("demo", () -> false, null); fail("failure ignored"); }
        catch (IOException expected) { }
        assertNull(failed.installedDirectory("demo"));
        assertNoPartialFiles(root);
        requests.set(0);
        OfflineGameStore retry = new OfflineGameStore(root, fixture.catalog, good);
        assertNotNull(retry.prepare("demo", () -> false, null));
        assertEquals("verified shared and game.js files should be reused", 1, requests.get());
        assertEquals(0, new File(root, "staging").list().length);
    }

    private static void assertNoPartialFiles(File root) throws IOException {
        try (java.util.stream.Stream<java.nio.file.Path> paths = Files.walk(new File(root, "staging").toPath())) {
            assertFalse(paths.anyMatch(path -> path.getFileName().toString().endsWith(".partial")));
        }
    }

    private void reject(JSONObject catalog) throws Exception {
        try {
            new OfflineGameStore(temporary.newFolder(), catalog, url -> { throw new AssertionError("invalid catalog fetched"); });
            fail("invalid catalog accepted");
        } catch (IOException expected) { assertTrue(expected.getMessage().contains("目录")); }
    }
}
