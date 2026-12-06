package com.ecojust.playlink.mobile;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

/** Serializes catalog/download work. Only the trusted shell may submit commands. */
final class GameLibraryService implements AutoCloseable {
    interface Events { void send(JSONObject value); }
    private final Context context;
    private final Events events;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Map<String, File> playing = new ConcurrentHashMap<>();
    private final File root;
    private volatile OfflineGameStore store;
    private JSONObject catalog;
    private JSONObject bundled;
    private volatile Job current;
    private volatile boolean closed;

    private static final class Job {
        final String id, requestId;
        final AtomicBoolean cancelled = new AtomicBoolean();
        Job(String id, String requestId) { this.id = id; this.requestId = requestId; }
    }
    GameLibraryService(Context context, Events events) {
        this.context = context.getApplicationContext();
        this.events = events;
        root = new File(context.getFilesDir(), "offline-games");
    }
    static JSONObject event(String type, Object... pairs) {
        JSONObject value = new JSONObject();
        try {
            value.put("type", type);
            for (int i = 0; i < pairs.length; i += 2) value.put((String)pairs[i], pairs[i + 1]);
        } catch (JSONException e) { throw new IllegalArgumentException(e); }
        return value;
    }
    private void send(JSONObject event) { if (!closed) events.send(event); }

    void command(JSONObject request) {
        String op = request.optString("op");
        if ("cancel".equals(op)) {
            Job job = current;
            if (job != null && job.requestId.equals(request.optString("requestId"))) job.cancelled.set(true);
            return;
        }
        if (closed) return;
        if ("bootstrap".equals(op) || "refresh".equals(op)) {
            worker.execute(() -> {
                try {
                    initialize();
                    if ("refresh".equals(op)) refresh();
                    sendCatalog();
                } catch (Exception e) { send(event("catalog-error", "message", readable(e))); }
            });
        } else if ("prepare".equals(op)) {
            String id = request.optString("id"), requestId = request.optString("requestId");
            if (!id.matches("[a-z0-9]+(?:-[a-z0-9]+)*") || requestId.isEmpty() || requestId.length() > 128) return;
            Job previous = current;
            if (previous != null) previous.cancelled.set(true);
            Job job = new Job(id, requestId);
            current = job;
            worker.execute(() -> prepare(job));
        }
    }
    private void initialize() throws IOException, JSONException {
        if (store != null) return;
        try (InputStream stream = context.getAssets().open("catalog.json")) {
            bundled = new JSONObject(readCatalog(stream));
            bundled.put("sourceCommit", BuildConfig.GAME_SOURCE_REVISION);
        }
        catalog = bundled;
        File saved = new File(root, "catalog.json");
        if (saved.isFile()) {
            try (InputStream stream = new FileInputStream(saved)) {
                JSONObject cached = filterRetired(new JSONObject(readCatalog(stream)));
                new OfflineGameStore(root, cached, GameDownloadSource.networkSource());
                catalog = cached;
            } catch (IOException | JSONException | IllegalArgumentException ignored) {
                // An interrupted/corrupt cached catalog must never disable the packaged library.
            }
        }
        store = new OfflineGameStore(root, catalog, GameDownloadSource.networkSource());
    }
    private JSONObject filterRetired(JSONObject value) throws JSONException {
        Set<String> retired = new HashSet<>();
        JSONArray removed = bundled.optJSONArray("retiredIds");
        if (removed != null) for (int i = 0; i < removed.length(); i++) retired.add(removed.getString(i));
        JSONArray filtered = new JSONArray(), games = value.getJSONArray("games");
        for (int i = 0; i < games.length(); i++) {
            JSONObject game = games.getJSONObject(i);
            if (!retired.contains(game.getString("id"))) filtered.put(game);
        }
        value.put("games", filtered);
        value.put("retiredIds", removed == null ? new JSONArray() : removed);
        return value;
    }
    private void refresh() throws IOException, JSONException {
        // Assets have a mirror fallback; catalog freshness comes from the authoritative source.
        JSONObject latest;
        try (InputStream stream = GameDownloadSource.networkSource().open(
                "https://raw.githubusercontent.com/ecojust/PlayLink/master/game-library/web/catalog.json")) {
            latest = filterRetired(new JSONObject(readCatalog(stream)));
        }
        OfflineGameStore replacement = new OfflineGameStore(root, latest, GameDownloadSource.networkSource());
        File temporary = new File(root, "catalog.json.tmp"), saved = new File(root, "catalog.json");
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("无法创建游戏目录，请检查存储空间。");
        try (FileOutputStream stream = new FileOutputStream(temporary)) {
            stream.write(latest.toString().getBytes(StandardCharsets.UTF_8));
            stream.getFD().sync();
        }
        if (!temporary.renameTo(saved)) throw new IOException("无法保存游戏目录，请检查存储空间。");
        catalog = latest;
        store = replacement;
    }
    private void sendCatalog() throws IOException {
        send(event("catalog", "catalog", catalog, "installed", new JSONArray(store.installedIds())));
    }
    private void prepare(Job job) {
        if (job.cancelled.get() || closed) return;
        try {
            initialize();
            File directory = store.prepare(job.id, () -> job.cancelled.get() || closed, progress -> {
                if (!job.cancelled.get() && current == job) send(event("download", "id", job.id,
                    "requestId", job.requestId, "phase", "ready".equals(progress.stage) ? "verifying" : progress.stage,
                    "downloadedBytes", progress.downloaded, "totalBytes", progress.total,
                    "completedFiles", progress.completedFiles, "totalFiles", progress.totalFiles));
            });
            if (job.cancelled.get() || closed || current != job) return;
            playing.put(job.id, directory);
            send(event("prepared", "id", job.id, "requestId", job.requestId,
                "url", "https://games.playlink.local/" + job.id + "/web/" + job.id + "/tv.html"));
        } catch (Exception e) {
            if (!job.cancelled.get() && current == job) send(event("download-error", "id", job.id,
                    "requestId", job.requestId, "message", readable(e)));
        }
    }
    File resource(String url) throws IOException {
        String id = NavigationPolicy.gameId(url);
        if (id == null) return null;
        File directory = playing.get(id);
        OfflineGameStore currentStore = store;
        if (directory == null && currentStore != null) directory = currentStore.installedDirectory(id);
        return directory == null ? null : LocalGameFiles.resolve(directory, url);
    }
    private static String readCatalog(InputStream stream) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] buffer = new byte[16384]; int length;
        while ((length = stream.read(buffer)) != -1) {
            if (output.size() + length > 4 * 1024 * 1024) throw new IOException("游戏目录过大，请更新客户端。");
            output.write(buffer, 0, length);
        }
        return output.toString(StandardCharsets.UTF_8.name());
    }
    private static String readable(Exception error) {
        String message = error.getMessage();
        if (message == null || message.trim().isEmpty()) return "下载失败，请检查网络与存储空间后重试。";
        return message.length() > 250 ? message.substring(0, 250) : message;
    }
    @Override public void close() {
        closed = true;
        if (current != null) current.cancelled.set(true);
        worker.shutdownNow();
    }
}
