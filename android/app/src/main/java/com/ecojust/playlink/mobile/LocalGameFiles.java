package com.ecojust.playlink.mobile;

import java.io.File;
import java.io.IOException;

/** Maps isolated game URLs to already installed files; it never initiates a download. */
final class LocalGameFiles {
    private LocalGameFiles() { }

    /** directory is the exact installed version directory, containing the manifest's web/ paths. */
    static File resolve(File directory, String url) {
        if (directory == null) return null;
        String path = NavigationPolicy.localGamePath(url);
        if (path == null) return null;
        try {
            File root = directory.getCanonicalFile();
            String manifestPath = path.substring(path.indexOf('/') + 1);
            File file = new File(root, manifestPath).getCanonicalFile();
            // The caller chooses the version directory for NavigationPolicy.gameId(url).
            // Canonical containment also rejects symlinks escaping that installed version.
            if (!file.getPath().startsWith(root.getPath() + File.separator)) return null;
            return file.isFile() ? file : null;
        } catch (IOException | SecurityException ignored) {
            return null;
        }
    }
}
