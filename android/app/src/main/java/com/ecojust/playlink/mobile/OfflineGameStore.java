package com.ecojust.playlink.mobile;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/** App-private, verified game packages. No game is exposed until every asset is committed. */
public final class OfflineGameStore {
    public interface Source { InputStream open(String url) throws IOException; }
    public interface Cancellation { boolean isCancelled(); }
    public interface Listener { void onProgress(Progress progress); }

    public static final class Progress {
        public final String stage, path;
        public final long downloaded, total;
        public final int completedFiles, totalFiles;
        Progress(String stage, String path, long downloaded, long total, int completed, int count) {
            this.stage = stage; this.path = path; this.downloaded = downloaded;
            this.total = total; this.completedFiles = completed; this.totalFiles = count;
        }
    }

    public static final class CancelledException extends IOException {
        private static final long serialVersionUID = 1L;
        public CancelledException() { super("已取消下载"); }
    }

    private static final Pattern ID = Pattern.compile("[a-z0-9]+(?:-[a-z0-9]+)*");
    private static final Pattern SHA = Pattern.compile("[a-f0-9]{64}");
    private static final Pattern VERSION = Pattern.compile("[a-f0-9]{64}-[a-f0-9-]{36}");
    private static final Pattern SEGMENT = Pattern.compile("[A-Za-z0-9_() @+,.-]+");
    private static final int MAX_FILES = 10000;
    private static final long MAX_FILE_BYTES = 1024L * 1024 * 1024;
    private static final long MAX_GAME_BYTES = 4L * 1024 * 1024 * 1024;
    private static final Cancellation NEVER_CANCEL = () -> false;
    private static final Listener NO_PROGRESS = progress -> { };
    private final File root, installed, staging;
    private final Map<String, Manifest> games;
    private final Source source;
    private final String sourceCommit;

    private static final class Asset {
        final String path, sha256;
        final long bytes;
        Asset(String path, long bytes, String sha) { this.path = path; this.bytes = bytes; this.sha256 = sha; }
    }

    private static final class Manifest {
        final String id, digest;
        final List<Asset> assets;
        final long bytes;
        Manifest(String id, List<Asset> assets) throws IOException {
            this.id = id;
            this.assets = Collections.unmodifiableList(assets);
            long total = 0;
            MessageDigest hash = sha256();
            for (Asset asset : assets) {
                total += asset.bytes;
                if (total > MAX_GAME_BYTES) throw invalid("游戏资源总量过大");
                hash.update((asset.path + "\n" + asset.bytes + "\n" + asset.sha256 + "\n").getBytes(StandardCharsets.UTF_8));
            }
            this.bytes = total;
            this.digest = hex(hash.digest());
        }
    }

    public OfflineGameStore(File directory, JSONObject catalog, Source source) throws IOException {
        if (directory == null || catalog == null || source == null) throw invalid("缺少游戏目录");
        this.root = directory.getCanonicalFile();
        this.installed = new File(root, "installed");
        this.staging = new File(root, "staging");
        this.source = source;
        try {
            if (catalog.getInt("version") != 1) throw invalid("目录版本不支持");
            sourceCommit = catalog.optString("sourceCommit", "");
            if (!sourceCommit.isEmpty() && !sourceCommit.matches("[a-f0-9]{40}")) throw invalid("目录来源版本无效");
            List<Asset> shared = readAssets(catalog.getJSONArray("shared"), null);
            JSONArray list = catalog.getJSONArray("games");
            if (list.length() > 500) throw invalid("游戏条目过多");
            Map<String, Manifest> parsed = new LinkedHashMap<>();
            Set<String> retired = new HashSet<>();
            Set<String> identifiers = new HashSet<>();
            JSONArray retiredIds = catalog.optJSONArray("retiredIds");
            if (retiredIds != null) for (int i = 0; i < retiredIds.length(); i++) retired.add(retiredIds.getString(i));
            for (int i = 0; i < list.length(); i++) {
                JSONObject game = list.getJSONObject(i);
                String id = game.getString("id");
                if (!validId(id) || !identifiers.add(id)) throw invalid("游戏标识无效或重复");
                List<Asset> own = readAssets(game.getJSONArray("files"), id);
                if (own.stream().noneMatch(asset -> asset.path.equals("web/" + id + "/tv.html"))) {
                    throw invalid("缺少游戏入口");
                }
                List<Asset> all = new ArrayList<>(shared);
                all.addAll(own);
                if (all.size() > MAX_FILES) throw invalid("游戏资源数量过多");
                if (!retired.contains(id)) parsed.put(id, new Manifest(id, all));
            }
            games = Collections.unmodifiableMap(parsed);
        } catch (JSONException | ArithmeticException error) {
            throw new IOException("游戏目录格式无效", error);
        }
        mkdir(root); mkdir(installed); mkdir(staging);
    }

    public static Source networkSource() { return GameDownloadSource.networkSource(); }

    /** Status is inexpensive; prepare() hashes every file again before allowing play. */
    public Set<String> installedIds() {
        Set<String> ids = new HashSet<>();
        for (String id : games.keySet()) {
            try {
                File directory = installedDirectory(id);
                if (directory == null || !directory.getName().startsWith(games.get(id).digest + "-")) continue;
                boolean complete = true;
                for (Asset asset : games.get(id).assets) {
                    File file = contained(directory, asset.path);
                    if (!regularFile(file) || file.length() != asset.bytes) { complete = false; break; }
                }
                if (complete) ids.add(id);
            } catch (IOException ignored) { /* An incomplete or damaged package is not advertised. */ }
        }
        return ids;
    }

    /** Returns only a committed installation; never exposes a staging directory. */
    public File installedDirectory(String id) throws IOException {
        if (!validId(id) || !games.containsKey(id)) return null;
        File game = new File(installed, id);
        File pointer = new File(game, "current");
        if (!regularFile(pointer) || pointer.length() > 128) return null;
        String name = new String(Files.readAllBytes(pointer.toPath()), StandardCharsets.UTF_8).trim();
        if (!VERSION.matcher(name).matches()) return null;
        File version = contained(game, name);
        if (!Files.isDirectory(version.toPath(), LinkOption.NOFOLLOW_LINKS)
                || !regularFile(new File(version, "receipt.json"))) return null;
        return version;
    }

    /** Verifies a complete cached package or downloads a new version without changing the old one. */
    public synchronized File prepare(String id, Cancellation cancel, Listener listener) throws IOException {
        Manifest manifest = games.get(id);
        if (manifest == null) throw new IOException("游戏不在当前游戏库中");
        cancel = cancel == null ? NEVER_CANCEL : cancel;
        listener = listener == null ? NO_PROGRESS : listener;
        checkCancel(cancel);
        File previous = installedDirectory(id);
        listener.onProgress(progress(manifest, "checking", "", 0, 0));
        if (previous != null && previous.getName().startsWith(manifest.digest + "-")
                && verify(previous, manifest, cancel, listener)) {
            listener.onProgress(progress(manifest, "ready", "", manifest.bytes, manifest.assets.size()));
            return previous;
        }
        File pending = new File(staging, id + "-" + manifest.digest);
        mkdir(pending);
        long retained = 0;
        for (Asset asset : manifest.assets) {
            File file = contained(pending, asset.path);
            if (regularFile(file) && file.length() == asset.bytes) retained += asset.bytes;
        }
        checkSpace(manifest.bytes - retained);
        long completed = 0;
        int files = 0;
        try {
            listener.onProgress(progress(manifest, "downloading", "", 0, 0));
            for (Asset asset : manifest.assets) {
                checkCancel(cancel);
                File target = contained(pending, asset.path);
                mkdir(target.getParentFile());
                if (!matches(target, asset, cancel)) {
                    Files.deleteIfExists(target.toPath());
                    File cached = previous == null ? null : contained(previous, asset.path);
                    File partial = File.createTempFile(".download-", ".partial", target.getParentFile());
                    try {
                        if (cached != null && matches(cached, asset, cancel)) {
                            copyCached(cached, partial, cancel);
                        } else {
                            download(asset, partial, manifest, completed, files, cancel, listener);
                        }
                        checkCancel(cancel);
                        Files.move(partial.toPath(), target.toPath(), StandardCopyOption.ATOMIC_MOVE,
                                StandardCopyOption.REPLACE_EXISTING);
                    } finally { Files.deleteIfExists(partial.toPath()); }
                }
                completed += asset.bytes;
                files++;
                listener.onProgress(progress(manifest, "downloading", asset.path, completed, files));
            }
            checkCancel(cancel);
            writeReceipt(pending, manifest);
            File game = new File(installed, id);
            mkdir(game);
            String version = manifest.digest + "-" + UUID.randomUUID();
            File destination = contained(game, version);
            Files.move(pending.toPath(), destination.toPath(), StandardCopyOption.ATOMIC_MOVE);
            // The pointer is the commit. A crash before this atomic replacement leaves the
            // previous complete version playable and only an unreferenced version on disk.
            File pointer = new File(game, "current.pending-" + UUID.randomUUID());
            try {
                writeBytes(pointer, (version + "\n").getBytes(StandardCharsets.UTF_8));
                checkCancel(cancel);
                Files.move(pointer.toPath(), new File(game, "current").toPath(),
                        StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException error) {
                try { Files.move(destination.toPath(), pending.toPath(), StandardCopyOption.ATOMIC_MOVE); }
                catch (IOException cleanup) { error.addSuppressed(cleanup); }
                throw error;
            } finally { Files.deleteIfExists(pointer.toPath()); }
            listener.onProgress(progress(manifest, "ready", "", manifest.bytes, files));
            return destination;
        } catch (IOException error) {
            // Only complete, hash-verified files remain in this private staging directory.
            // A retry resumes them; the active installation pointer is unchanged.
            throw error;
        }
    }

    private void download(Asset asset, File target, Manifest manifest, long completed, int files,
            Cancellation cancel, Listener listener) throws IOException {
        IOException last = null;
        for (String url : GameDownloadSource.urlsFor(asset.path, sourceCommit)) {
            checkCancel(cancel);
            long read = 0;
            MessageDigest digest = sha256();
            try (InputStream input = source.open(url); FileOutputStream output = new FileOutputStream(target)) {
                byte[] buffer = new byte[64 * 1024];
                long lastReport = 0;
                for (;;) {
                    checkCancel(cancel);
                    int count = input.read(buffer);
                    if (count < 0) break;
                    if (count == 0) continue;
                    read += count;
                    if (read > asset.bytes) throw new IOException("游戏文件大小与清单不符");
                    digest.update(buffer, 0, count);
                    output.write(buffer, 0, count);
                    long now = System.nanoTime();
                    if (now - lastReport >= 150_000_000L || read == asset.bytes) {
                        listener.onProgress(progress(manifest, "downloading", asset.path, completed + read, files));
                        lastReport = now;
                    }
                }
                checkCancel(cancel);
                if (read != asset.bytes || !hex(digest.digest()).equals(asset.sha256)) {
                    throw new IOException("游戏文件校验失败，正在尝试备用来源");
                }
                output.getFD().sync();
                return;
            } catch (CancelledException error) {
                throw error;
            } catch (IOException error) {
                last = error;
                Files.deleteIfExists(target.toPath());
                listener.onProgress(progress(manifest, "downloading", asset.path, completed, files));
            }
        }
        throw new IOException("无法下载或校验游戏文件：" + asset.path
                + (last == null ? "" : "（" + last.getMessage() + "）"), last);
    }

    private static boolean verify(File directory, Manifest manifest, Cancellation cancel, Listener listener)
            throws IOException {
        long checked = 0;
        int files = 0;
        for (Asset asset : manifest.assets) {
            checkCancel(cancel);
            if (!matches(contained(directory, asset.path), asset, cancel)) return false;
            checked += asset.bytes;
            listener.onProgress(progress(manifest, "checking", asset.path, checked, ++files));
        }
        return true;
    }

    private static boolean matches(File file, Asset asset, Cancellation cancel) throws IOException {
        if (!regularFile(file) || file.length() != asset.bytes) return false;
        MessageDigest hash = sha256();
        try (InputStream input = new FileInputStream(file)) {
            byte[] buffer = new byte[64 * 1024];
            for (;;) {
                checkCancel(cancel);
                int count = input.read(buffer);
                if (count < 0) break;
                hash.update(buffer, 0, count);
            }
        }
        return hex(hash.digest()).equals(asset.sha256);
    }

    private static void copyCached(File from, File to, Cancellation cancel) throws IOException {
        try (InputStream input = new FileInputStream(from); FileOutputStream output = new FileOutputStream(to)) {
            byte[] buffer = new byte[64 * 1024];
            for (;;) {
                checkCancel(cancel);
                int count = input.read(buffer);
                if (count < 0) break;
                output.write(buffer, 0, count);
            }
            output.getFD().sync();
        }
    }

    private static List<Asset> readAssets(JSONArray array, String id) throws IOException, JSONException {
        if (array.length() > MAX_FILES) throw invalid("资源数量过多");
        Set<String> paths = new HashSet<>();
        List<Asset> assets = new ArrayList<>();
        for (int i = 0; i < array.length(); i++) {
            JSONObject object = array.getJSONObject(i);
            String path = object.getString("path");
            Object rawBytes = object.get("bytes");
            if (!(rawBytes instanceof Integer) && !(rawBytes instanceof Long)) {
                throw invalid("资源大小必须为整数");
            }
            long bytes = object.getLong("bytes");
            String hash = object.getString("sha256");
            if (!validPath(path, id) || !paths.add(path) || bytes <= 0 || bytes > MAX_FILE_BYTES
                    || !SHA.matcher(hash).matches()) throw invalid("资源路径、大小或校验值无效");
            assets.add(new Asset(path, bytes, hash));
        }
        assets.sort((left, right) -> left.path.compareTo(right.path));
        return assets;
    }

    private static boolean validPath(String path, String id) {
        if (path.length() > 1024 || !path.startsWith("web/")) return false;
        String[] parts = path.split("/", -1);
        if (id == null ? parts.length != 2 : parts.length < 3 || !parts[1].equals(id)) return false;
        for (String part : parts) {
            if (part.isEmpty() || part.length() > 255 || part.equals(".") || part.equals("..")
                    || part.startsWith(".") || part.endsWith(".") || part.endsWith(" ")
                    || !SEGMENT.matcher(part).matches()) return false;
        }
        return true;
    }

    private static File contained(File directory, String relative) throws IOException {
        File path = new File(directory, relative);
        String base = directory.getCanonicalPath() + File.separator;
        if (!path.getCanonicalPath().startsWith(base)) throw invalid("资源路径越界");
        return path;
    }

    private static boolean validId(String id) { return id != null && id.length() <= 100 && ID.matcher(id).matches(); }
    private static boolean regularFile(File file) { return Files.isRegularFile(file.toPath(), LinkOption.NOFOLLOW_LINKS); }
    private static void mkdir(File directory) throws IOException {
        if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("无法创建游戏存储目录");
        if (Files.isSymbolicLink(directory.toPath())) throw new IOException("游戏存储目录不可为链接");
    }
    private void checkSpace(long bytes) throws IOException {
        long available = root.getUsableSpace();
        if (available < bytes + 8L * 1024 * 1024) throw new IOException("手机存储空间不足，请至少预留 "
                + ((bytes + 1024 * 1024 - 1) / (1024 * 1024) + 8) + " MB 后重试");
    }
    private static void checkCancel(Cancellation cancel) throws CancelledException {
        if (cancel.isCancelled() || Thread.currentThread().isInterrupted()) throw new CancelledException();
    }
    private static Progress progress(Manifest manifest, String stage, String path, long done, int files) {
        return new Progress(stage, path, done, manifest.bytes, files, manifest.assets.size());
    }
    private static MessageDigest sha256() {
        try { return MessageDigest.getInstance("SHA-256"); }
        catch (NoSuchAlgorithmException impossible) { throw new AssertionError(impossible); }
    }
    private static String hex(byte[] bytes) {
        StringBuilder text = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) text.append(String.format(java.util.Locale.ROOT, "%02x", value & 0xff));
        return text.toString();
    }
    private static IOException invalid(String detail) { return new IOException("游戏目录无效：" + detail); }
    private static void writeBytes(File file, byte[] bytes) throws IOException {
        try (FileOutputStream output = new FileOutputStream(file)) { output.write(bytes); output.getFD().sync(); }
    }
    private static void writeReceipt(File directory, Manifest manifest) throws IOException {
        try {
            JSONObject receipt = new JSONObject().put("id", manifest.id).put("digest", manifest.digest);
            JSONArray assets = new JSONArray();
            for (Asset asset : manifest.assets) assets.put(new JSONObject().put("path", asset.path)
                    .put("bytes", asset.bytes).put("sha256", asset.sha256));
            writeBytes(new File(directory, "receipt.json"), receipt.put("files", assets).toString().getBytes(StandardCharsets.UTF_8));
        } catch (JSONException error) { throw new IOException("无法保存游戏校验记录", error); }
    }
}
