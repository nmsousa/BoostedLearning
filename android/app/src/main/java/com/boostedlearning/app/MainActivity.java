package com.boostedlearning.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

import java.io.File;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DeviceVolumePlugin.class);
        registerPlugin(SessionStatePlugin.class);
        // A saved bundle means the system recreated this activity after killing
        // the app in the background; a fresh launch has none.
        SessionStatePlugin.setRecreated(savedInstanceState != null);
        // One-time repair for installs that accumulated OTA bundles because a
        // downloaded bundle (status 'pending') was never recognized as ready.
        // Force this cold start back to the APK's built-in web assets and remove
        // the abandoned copies. The marker makes it a one-time operation.
        if (savedInstanceState == null) recoverOtaStorage(this);
        // OTA updates are manual now, so any download cache left on disk is
        // stale. Capgo only deletes partial ZIPs older than an hour; clear them
        // once per cold start so they cannot pile up to hundreds of MB. Skip
        // activity recreation (savedInstanceState != null): a download could be
        // running in this process.
        if (savedInstanceState == null) clearUpdaterDownloadCache(this);
        super.onCreate(savedInstanceState);
    }

    /**
     * Capgo stores each downloaded web bundle under files/versions (~190 MB
     * extracted). A bug treated the finished bundle's 'pending' status as a
     * failure, so every launch downloaded another copy. Point Capacitor at the
     * built-in assets once, then delete those copies; current learner data lives
     * in IndexedDB/localStorage and is untouched.
     */
    private static void recoverOtaStorage(Context context) {
        final SharedPreferences prefs = context.getSharedPreferences("CapWebViewSettings", Context.MODE_PRIVATE);
        if (prefs.getBoolean("boostedOtaStatusFix", false)) return;
        prefs.edit()
            .putString("serverBasePath", "public")
            .putString("pastVersion", "builtin")
            .remove("nextVersion")
            .remove("previewFallbackVersion")
            .putBoolean("boostedOtaStatusFix", true)
            .commit();

        final File versions = new File(context.getFilesDir(), "versions");
        if (!versions.exists()) return;
        new Thread(() -> deleteTree(versions), "ota-storage-recovery").start();
    }

    /** Delete cache/capgo_downloads in the background; Capgo recreates it. */
    private static void clearUpdaterDownloadCache(Context context) {
        final File dir = new File(context.getCacheDir(), "capgo_downloads");
        if (!dir.exists()) return;
        new Thread(() -> deleteTree(dir), "capgo-download-cache").start();
    }

    private static void deleteTree(File file) {
        final File[] children = file.isDirectory() ? file.listFiles() : null;
        if (children != null) {
            for (File child : children) deleteTree(child);
        }
        //noinspection ResultOfMethodCallIgnored
        file.delete();
    }
}
