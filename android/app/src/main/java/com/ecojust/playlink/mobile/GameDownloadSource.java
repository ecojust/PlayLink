package com.ecojust.playlink.mobile;

import org.brotli.dec.BrotliInputStream;

import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.zip.GZIPInputStream;

/** Sources used by the desktop library, with streaming decoded bytes for receipt verification. */
public final class GameDownloadSource {
    private static final String MIRROR = "https://apps.b14f.com/game-library/";
    private static final String RAW = "https://raw.githubusercontent.com/ecojust/PlayLink/";
    private static final String TACHYON_SOURCE = "https://raw.githubusercontent.com/satyam-fp/race/"
            + "48623f4acf86ca3a7e1747c94b9cb25733b4ca13/v2/";
    private static final Set<String> HOSTS = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
            "apps.b14f.com", "raw.githubusercontent.com", "dylanslife.com",
            "dwotvqq4zvox.cloudfront.net")));
    private static final int MAX_REDIRECTS = 5;

    private GameDownloadSource() { }

    /** Every candidate is still checked against the same manifest hash by OfflineGameStore. */
    public static List<String> urlsFor(String path, String sourceCommit) {
        if (path == null || !path.startsWith("web/") || path.length() > 1024) {
            throw new IllegalArgumentException("Invalid game asset path");
        }
        for (String segment : path.split("/", -1)) {
            if (!segment.matches("[A-Za-z0-9_() @+,.-]+") || segment.length() > 255
                    || segment.startsWith(".") || segment.endsWith(".") || segment.endsWith(" ")) {
                throw new IllegalArgumentException("Invalid game asset path");
            }
        }
        final String encodedPath;
        try {
            // URI path encoding preserves slash boundaries and literal plus signs, unlike form encoding.
            encodedPath = new URI(null, null, "/" + path, null).getRawPath().substring(1);
        } catch (URISyntaxException error) {
            throw new IllegalArgumentException("Invalid game asset path", error);
        }
        String revision = sourceCommit == null || sourceCommit.isEmpty() ? "master" : sourceCommit;
        if (!revision.equals("master") && !revision.matches("[0-9a-f]{40}")) {
            throw new IllegalArgumentException("Invalid game source revision");
        }
        List<String> urls = new ArrayList<>();
        urls.add(MIRROR + encodedPath);
        String emberwake = "web/emberwake/original/";
        String tachyon = "web/tachyon-sprint/original/";
        if (path.startsWith(emberwake)) {
            urls.add("https://dylanslife.com/games/emberwake/" + encodedPath.substring(emberwake.length()));
        } else if (path.startsWith(tachyon)) {
            String name = encodedPath.substring(tachyon.length());
            if (name.equals("index.html") || name.equals("config.js")) {
                urls.add(TACHYON_SOURCE + name);
            } else {
                if (name.equals("assets/bc/list.1bdbd89fe6.bin")) {
                    name = "assets/bc/list.1bdbd89fe6.txt";
                }
                urls.add("https://dwotvqq4zvox.cloudfront.net/v2/" + name);
            }
        } else {
            urls.add(RAW + revision + "/game-library/" + encodedPath);
            // A release receipt can refer to a later published file; its hash still pins the bytes.
            if (!revision.equals("master")) urls.add(RAW + "master/game-library/" + encodedPath);
        }
        return Collections.unmodifiableList(urls);
    }

    public static OfflineGameStore.Source networkSource() {
        return GameDownloadSource::open;
    }

    /** No credentials, cleartext redirects, or arbitrary download hosts are accepted. */
    static URL checkedUrl(String value) throws IOException {
        try {
            URI uri = new URI(value);
            if (!"https".equals(uri.getScheme()) || uri.getHost() == null
                    || !HOSTS.contains(uri.getHost().toLowerCase(Locale.ROOT))
                    || uri.getRawUserInfo() != null || uri.getRawFragment() != null
                    || (uri.getPort() != -1 && uri.getPort() != 443)) {
                throw new IOException("游戏下载地址不受支持");
            }
            return uri.toURL();
        } catch (URISyntaxException | IllegalArgumentException | NullPointerException error) {
            throw new IOException("游戏下载地址无效", error);
        }
    }

    static URL redirectUrl(URL from, String location) throws IOException {
        if (location == null || location.trim().isEmpty()) throw new IOException("游戏下载重定向无效");
        try {
            return checkedUrl(from.toURI().resolve(location).toString());
        } catch (URISyntaxException | IllegalArgumentException error) {
            throw new IOException("游戏下载重定向无效", error);
        }
    }

    static InputStream decode(InputStream stream, String encoding) throws IOException {
        String normalized = encoding == null ? "" : encoding.trim().toLowerCase(Locale.ROOT);
        switch (normalized) {
            case "":
            case "identity": return stream;
            case "gzip": return new GZIPInputStream(stream, 32 * 1024);
            case "br": return new BrotliInputStream(stream, 32 * 1024);
            default: throw new IOException("不支持游戏服务器返回的压缩格式");
        }
    }

    public static InputStream open(String value) throws IOException {
        URL url = checkedUrl(value);
        for (int redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(20000);
            connection.setInstanceFollowRedirects(false);
            connection.setUseCaches(false);
            connection.setRequestProperty("Accept-Encoding", "identity");
            connection.setRequestProperty("User-Agent", "PlayLink-Android");
            boolean transferred = false;
            try {
                int status = connection.getResponseCode();
                if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
                    if (redirects == MAX_REDIRECTS) throw new IOException("游戏下载重定向次数过多");
                    url = redirectUrl(url, connection.getHeaderField("Location"));
                    continue;
                }
                if (status != HttpURLConnection.HTTP_OK) {
                    throw new IOException("游戏文件下载失败（HTTP " + status + "）");
                }
                InputStream raw = connection.getInputStream();
                InputStream decoded;
                try {
                    decoded = decode(raw, connection.getContentEncoding());
                } catch (IOException error) {
                    try { raw.close(); } catch (IOException ignored) { }
                    throw error;
                }
                InputStream result = new FilterInputStream(decoded) {
                    @Override public void close() throws IOException {
                        try { super.close(); }
                        finally { connection.disconnect(); }
                    }
                };
                transferred = true;
                return result;
            } finally {
                if (!transferred) {
                    InputStream error = connection.getErrorStream();
                    if (error != null) try { error.close(); } catch (IOException ignored) { }
                    connection.disconnect();
                }
            }
        }
        throw new IOException("游戏下载重定向次数过多");
    }
}
