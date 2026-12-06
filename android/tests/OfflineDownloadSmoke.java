package com.ecojust.playlink.mobile;

import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/** Opt-in live download probe. Not a unit test and never packaged in the app. */
public final class OfflineDownloadSmoke {
    private OfflineDownloadSmoke() { }

    static JSONObject readCatalog(File file) throws java.io.IOException, org.json.JSONException {
        JSONObject catalog = new JSONObject(new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8));
        // Match GameLibraryService's bundled catalog: a PR's new hashes may not
        // exist on the mirror or master yet. Keep explicitly pinned custom inputs.
        if (catalog.optString("sourceCommit", "").isEmpty()) {
            catalog.put("sourceCommit", BuildConfig.GAME_SOURCE_REVISION);
        }
        return catalog;
    }

    public static void main(String[] args) throws Exception {
        if (args.length != 3) {
            throw new IllegalArgumentException("Expected catalog.json, store directory and receipt.json paths");
        }
        JSONObject catalog = readCatalog(new File(args[0]));
        File storeRoot = new File(args[1]);
        File receiptFile = new File(args[2]).getAbsoluteFile();
        Files.createDirectories(receiptFile.getParentFile().toPath());
        // Never leave an older successful receipt when this probe fails part way through.
        Files.deleteIfExists(receiptFile.toPath());
        OfflineGameStore store = new OfflineGameStore(storeRoot, catalog, OfflineGameStore.networkSource());
        JSONObject receipt = new JSONObject();
        for (String id : new String[]{"tetris", "neon-rush"}) {
            final long[] lastReport = {0};
            File installed = store.prepare(id, () -> false, progress -> {
                long now = System.nanoTime();
                if (progress.stage.equals("ready") || now - lastReport[0] >= 3_000_000_000L) {
                    System.out.println(id + " " + progress.stage + " " + progress.downloaded + "/"
                            + progress.total + " bytes; " + progress.completedFiles + "/"
                            + progress.totalFiles + " files");
                    lastReport[0] = now;
                }
            });
            OfflineGameStore offline = new OfflineGameStore(storeRoot, catalog, url -> {
                throw new AssertionError("Cached game attempted a network request");
            });
            File cached = offline.prepare(id, () -> false, null);
            if (!cached.equals(installed)) throw new AssertionError("Offline cache path changed for " + id);
            receipt.put(id, installed.getAbsolutePath());
            System.out.println(id + " cached files verified with every network request forbidden");
        }
        Files.write(receiptFile.toPath(), (receipt.toString(2) + "\n").getBytes(StandardCharsets.UTF_8));
        System.out.println("Offline browser receipt: " + receiptFile);
    }
}
