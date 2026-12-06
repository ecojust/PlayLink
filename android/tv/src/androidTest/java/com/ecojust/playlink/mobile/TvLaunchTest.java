package com.ecojust.playlink.mobile;

import android.app.Instrumentation;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.SystemClock;
import android.view.KeyEvent;
import android.view.KeyCharacterMap;
import android.view.InputDevice;
import android.view.View;
import android.view.ViewGroup;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import android.view.accessibility.AccessibilityNodeInfo;
import android.graphics.Rect;
import android.webkit.WebView;

import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Test;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.Assert.*;

/** Actual installed TV Activity, driven only by remote keys. JS is used for read-only assertions. */
public class TvLaunchTest {
    private final Instrumentation instrumentation = InstrumentationRegistry.getInstrumentation();
    private MainActivity activity;
    private WebView webView;

    @Test public void leanbackLaunchAndRemoteSensitivitySurviveRestart() throws Exception {
        String applicationId = instrumentation.getTargetContext().getPackageName();
        assertEquals("com.ecojust.playlink.tv", applicationId);
        PackageManager packages = instrumentation.getTargetContext().getPackageManager();
        Intent launch = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER)
                .setPackage(applicationId).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        ResolveInfo resolved = packages.resolveActivity(launch, 0);
        assertNotNull("TV launcher must discover the installed app", resolved);
        assertEquals(MainActivity.class.getName(), resolved.activityInfo.name);
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE, resolved.activityInfo.screenOrientation);
        assertTrue("TV launcher banner must be present", resolved.activityInfo.applicationInfo.banner != 0);
        launch.setClassName(applicationId, resolved.activityInfo.name);
        try {
            start(launch);
            await("document.body.classList.contains('tv-mode') && document.activeElement.id === 'stick-settings-open'");
            key(KeyEvent.KEYCODE_DPAD_CENTER);
            await("!!document.querySelector('#stick-settings[open]') && document.activeElement.dataset.stick === 'move'");

            // Reset through the real focus path, so rerunning on an existing install is deterministic.
            key(KeyEvent.KEYCODE_DPAD_DOWN); // aim
            key(KeyEvent.KEYCODE_DPAD_DOWN); // reset
            key(KeyEvent.KEYCODE_DPAD_CENTER);
            await("Array.from(document.querySelectorAll('#stick-settings input')).every(input => Number(input.value) === 1)");
            key(KeyEvent.KEYCODE_DPAD_UP);
            key(KeyEvent.KEYCODE_DPAD_UP);
            key(KeyEvent.KEYCODE_DPAD_RIGHT);
            await("Number(document.querySelector('[data-stick=move]').value) === 1.05");
            key(KeyEvent.KEYCODE_DPAD_DOWN);
            key(KeyEvent.KEYCODE_DPAD_RIGHT);
            await("Number(document.querySelector('[data-stick=aim]').value) === 1.05");
            key(KeyEvent.KEYCODE_DPAD_DOWN); // reset
            key(KeyEvent.KEYCODE_DPAD_DOWN); // save
            key(KeyEvent.KEYCODE_DPAD_CENTER);
            await("!document.querySelector('#stick-settings') && JSON.parse(localStorage.getItem('playlink.stick-sensitivity.v1')).move === 1.05");

            // Search must summon the real system keyboard from the remote, not merely focus HTML.
            await("document.activeElement.id === 'stick-settings-open'");
            key(KeyEvent.KEYCODE_DPAD_RIGHT);
            await("document.activeElement.id === 'search'");
            key(KeyEvent.KEYCODE_DPAD_CENTER);
            awaitIme(true);
            instrumentation.sendStringSync("discard");
            instrumentation.waitForIdleSync();
            key(KeyEvent.KEYCODE_BACK);
            awaitIme(false);
            assertFalse("Back from the IME must not exit the TV library", activity.isFinishing());
            key(KeyEvent.KEYCODE_BACK); // Cancel the native editor without changing the query.
            await("document.activeElement.id === 'search' && document.querySelector('#search').value === ''");
            assertFalse("Back from the search dialog must not exit the TV library", activity.isFinishing());
            key(KeyEvent.KEYCODE_DPAD_CENTER);
            awaitIme(true);
            instrumentation.sendStringSync("neon");
            instrumentation.waitForIdleSync();
            key(KeyEvent.KEYCODE_ENTER); // Native editor's search action submits the actual typed query.
            await("document.querySelector('#search').value === 'neon'"
                    + " && !!document.querySelector('#games [data-game=neon-rush]')"
                    + " && document.activeElement.dataset.game === 'neon-rush'");
            awaitIme(false);

            instrumentation.runOnMainSync(() -> activity.finish());
            instrumentation.waitForIdleSync();
            start(launch);
            await("document.activeElement.id === 'stick-settings-open'");
            key(KeyEvent.KEYCODE_DPAD_CENTER);
            await("Number(document.querySelector('[data-stick=move]')?.value) === 1.05 && Number(document.querySelector('[data-stick=aim]')?.value) === 1.05");
            key(KeyEvent.KEYCODE_DPAD_RIGHT);
            await("Number(document.querySelector('[data-stick=move]').value) === 1.1");
            key(KeyEvent.KEYCODE_BACK);
            await("!document.querySelector('#stick-settings') && JSON.parse(localStorage.getItem('playlink.stick-sensitivity.v1')).move === 1.05");
            assertFalse("Back must cancel the dialog before exiting the app", activity.isFinishing());
            key(KeyEvent.KEYCODE_BACK);
            long deadline = SystemClock.uptimeMillis() + 5000;
            while (!activity.isFinishing() && SystemClock.uptimeMillis() < deadline) SystemClock.sleep(50);
            assertTrue("Back from the library must exit normally", activity.isFinishing());
        } finally {
            if (activity != null && !activity.isFinishing()) instrumentation.runOnMainSync(() -> activity.finish());
        }
    }

    private void start(Intent intent) {
        activity = (MainActivity) instrumentation.startActivitySync(intent);
        instrumentation.runOnMainSync(() -> webView = findWebView(activity.getWindow().getDecorView()));
        assertNotNull(webView);
    }

    private static WebView findWebView(View view) {
        if (view instanceof WebView) return (WebView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView found = findWebView(group.getChildAt(i));
                if (found != null) return found;
            }
        }
        return null;
    }

    private void key(int code) {
        long time = SystemClock.uptimeMillis();
        int source = code == KeyEvent.KEYCODE_ENTER ? InputDevice.SOURCE_KEYBOARD : InputDevice.SOURCE_DPAD;
        instrumentation.sendKeySync(new KeyEvent(time, time, KeyEvent.ACTION_DOWN,
                code, 0, 0, KeyCharacterMap.VIRTUAL_KEYBOARD, 0, 0, source));
        instrumentation.sendKeySync(new KeyEvent(time, SystemClock.uptimeMillis(), KeyEvent.ACTION_UP,
                code, 0, 0, KeyCharacterMap.VIRTUAL_KEYBOARD, 0, 0, source));
        instrumentation.waitForIdleSync();
        // Native dispatch uses evaluateJavascript; wait for its frame, without mutating page state.
        SystemClock.sleep(120);
    }

    private void awaitIme(boolean shown) {
        // TV keyboards may float instead of resizing the Activity. Inspect the
        // real visible system input-method window, never just an active connection.
        AccessibilityServiceInfo service = instrumentation.getUiAutomation().getServiceInfo();
        service.flags |= AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS;
        instrumentation.getUiAutomation().setServiceInfo(service);
        long deadline = SystemClock.uptimeMillis() + 10000;
        String windows = "";
        while (SystemClock.uptimeMillis() < deadline) {
            boolean visible = false;
            StringBuilder observed = new StringBuilder();
            for (AccessibilityWindowInfo window : instrumentation.getUiAutomation().getWindows()) {
                Rect bounds = new Rect();
                window.getBoundsInScreen(bounds);
                AccessibilityNodeInfo root = window.getRoot();
                boolean onScreen = root != null && root.isVisibleToUser() && !bounds.isEmpty();
                observed.append("type=").append(window.getType()).append(" visible=")
                        .append(onScreen).append(" bounds=").append(bounds).append(';');
                if (window.getType() == AccessibilityWindowInfo.TYPE_INPUT_METHOD && onScreen) visible = true;
                if (root != null) root.recycle();
                window.recycle();
            }
            windows = observed.toString();
            if (visible == shown) {
                System.out.println("Android TV IME visible=" + visible + " " + windows);
                return;
            }
            SystemClock.sleep(100);
        }
        fail("Android TV input method visibility did not become " + shown + "; " + windows);
    }

    private void await(String expression) throws Exception {
        long deadline = SystemClock.uptimeMillis() + 20000;
        while (SystemClock.uptimeMillis() < deadline) {
            CountDownLatch done = new CountDownLatch(1);
            AtomicReference<String> answer = new AtomicReference<>();
            instrumentation.runOnMainSync(() -> webView.evaluateJavascript(
                    "Boolean(" + expression + ")", value -> { answer.set(value); done.countDown(); }));
            assertTrue("WebView assertion timed out", done.await(3, TimeUnit.SECONDS));
            if ("true".equals(answer.get())) return;
            SystemClock.sleep(100);
        }
        fail("TV page did not satisfy: " + expression);
    }
}
