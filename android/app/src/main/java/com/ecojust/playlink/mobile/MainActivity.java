package com.ecojust.playlink.mobile;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.hardware.input.InputManager;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.inputmethod.InputMethodManager;
import android.view.inputmethod.EditorInfo;
import android.text.InputType;
import android.widget.EditText;
import android.webkit.JsPromptResult;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.File;
import java.io.FileInputStream;
import java.util.HashMap;
import java.util.Map;

/** Offline game host; native commands are restricted to the packaged shell origin. */
public final class MainActivity extends Activity {
    private FrameLayout root;
    private WebView webView;
    private boolean gameOpen;
    private boolean backPending;
    private GameLibraryService library;
    private InputManager inputs;
    private AlertDialog searchDialog;
    private final InputManager.InputDeviceListener inputListener = new InputManager.InputDeviceListener() {
        @Override public void onInputDeviceAdded(int id) { publishControllers(); }
        @Override public void onInputDeviceRemoved(int id) { publishControllers(); }
        @Override public void onInputDeviceChanged(int id) { publishControllers(); }
    };

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (BuildConfig.IS_TV) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(16, 19, 35));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            root.setFitsSystemWindows(true);
        }
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        library = new GameLibraryService(this, this::sendNativeEvent);
        inputs = (InputManager)getSystemService(INPUT_SERVICE);
        if (inputs != null) inputs.registerInputDeviceListener(inputListener, null);
        createWebView();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void createWebView() {
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(16, 19, 35));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSafeBrowsingEnabled(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, false);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsPrompt(WebView view, String url, String message,
                    String defaultValue, JsPromptResult result) {
                // Unlike addJavascriptInterface, this checks the calling frame's origin.
                // Downloaded games run on a separate origin and cannot issue native commands.
                if (view == webView && NavigationPolicy.isShell(view.getUrl())
                        && NavigationPolicy.isShell(url) && "playlink-native".equals(defaultValue)
                        && message != null && message.length() <= 4096) {
                    try {
                        JSONObject request = new JSONObject(message);
                        if ("keyboard".equals(request.optString("op"))) {
                            if (BuildConfig.IS_TV && !gameOpen) {
                                result.confirm("ok");
                                showSearchKeyboard();
                            } else result.cancel();
                            return true;
                        }
                        library.command(request);
                        result.confirm("ok");
                        if ("bootstrap".equals(request.optString("op"))) publishControllers();
                        return true;
                    } catch (JSONException ignored) { /* Reject malformed requests. */ }
                }
                result.cancel();
                return true;
            }
            @Override public void onReceivedTitle(WebView view, String title) {
                if (NavigationPolicy.isShell(view.getUrl())) setGameOpen("PlayLink · game".equals(title));
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (NavigationPolicy.gameOrigin(NavigationPolicy.parse(url))) {
                    if (!"GET".equals(request.getMethod())) return missingAsset();
                    try {
                        File file = library.resource(url);
                        if (file == null) return missingAsset();
                        Map<String, String> headers = new HashMap<>();
                        headers.put("Cache-Control", "no-cache");
                        headers.put("Content-Length", Long.toString(file.length()));
                        headers.put("X-Content-Type-Options", "nosniff");
                        return new WebResourceResponse(gameMime(file.getName()), null, 200, "OK",
                                headers, new FileInputStream(file));
                    } catch (IOException ignored) { return missingAsset(); }
                }
                if (!NavigationPolicy.localOrigin(NavigationPolicy.parse(url))) {
                    // Library artwork may load remotely; playable documents and assets never do.
                    if (url.matches("https://ecojust\\.github\\.io/PlayLink/games/[a-z0-9-]+/thumb\\.png")) return null;
                    // Missing local files must never silently fall back to an online game.
                    if ("https".equals(request.getUrl().getScheme()) || "http".equals(request.getUrl().getScheme())) return missingAsset();
                    return null;
                }
                String asset = NavigationPolicy.assetPath(url);
                if (asset == null || !"GET".equals(request.getMethod())) return missingAsset();
                try {
                    String mime = asset.endsWith(".js") ? "application/javascript"
                            : asset.endsWith(".css") ? "text/css"
                            : asset.endsWith(".json") ? "application/json" : "text/html";
                    Map<String, String> headers = new HashMap<>();
                    headers.put("Cache-Control", "no-cache");
                    headers.put("X-Content-Type-Options", "nosniff");
                    headers.put("Permissions-Policy", "fullscreen=(), camera=(), microphone=(), geolocation=()");
                    headers.put("Content-Security-Policy", "default-src 'self'; script-src 'self'; "
                            + "style-src 'self' 'unsafe-inline'; img-src 'self' https://ecojust.github.io https://games.playlink.local data:; "
                            + "frame-src https://games.playlink.local; connect-src 'self'; object-src 'none'; "
                            + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
                    return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, getAssets().open(asset));
                } catch (IOException ignored) { return missingAsset(); }
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (view == webView && NavigationPolicy.isShell(url)) publishControllers();
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !NavigationPolicy.allowNavigation(request.getUrl().toString(), request.isForMainFrame());
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request,
                    WebResourceError error) {
                reportGameLoadFailure(view, request.getUrl().toString(), "network", error.getErrorCode());
            }

            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request,
                    WebResourceResponse response) {
                reportGameLoadFailure(view, request.getUrl().toString(), "http", response.getStatusCode());
            }

            @Override public void onReceivedSslError(WebView view, SslErrorHandler handler,
                    SslError error) {
                // Never weaken certificate validation to make a game load.
                handler.cancel();
                reportGameLoadFailure(view, error.getUrl(), "tls", error.getPrimaryError());
            }

            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                root.removeView(view);
                view.destroy();
                webView = null;
                setGameOpen(false);
                if (!isFinishing()) {
                    new AlertDialog.Builder(MainActivity.this)
                            .setMessage(R.string.renderer_stopped)
                            .setCancelable(false)
                            .setPositiveButton(R.string.return_to_library, (dialog, which) -> createWebView())
                            .show();
                }
                return true;
            }
        });
        root.addView(webView, new FrameLayout.LayoutParams(-1, -1));
        if (BuildConfig.IS_TV) {
            webView.setFocusable(true);
            webView.setFocusableInTouchMode(true);
            webView.requestFocus();
        }
        webView.loadUrl(NavigationPolicy.HOME + (BuildConfig.IS_TV ? "?tv=1" : ""));
    }

    private void sendNativeEvent(JSONObject event) {
        runOnUiThread(() -> {
            if (webView == null || !NavigationPolicy.isShell(webView.getUrl())) return;
            String payload = event.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
            webView.evaluateJavascript("window.PlayLinkMobile && window.PlayLinkMobile.nativeEvent && "
                    + "window.PlayLinkMobile.nativeEvent(" + payload + ")", null);
        });
    }

    private void showSearchKeyboard() {
        if (!BuildConfig.IS_TV || gameOpen || searchDialog != null || webView == null
                || !NavigationPolicy.isShell(webView.getUrl())) return;
        WebView source = webView;
        // A remote-confirmed web input may not own an Android InputConnection.
        // Use a normal native editor for TV search, keeping phone/web keyboard paths unchanged.
        source.evaluateJavascript("document.activeElement && document.activeElement.id === 'search'"
                        + " ? document.activeElement.value : null", value -> {
            if (source != webView || gameOpen || searchDialog != null
                    || !NavigationPolicy.isShell(source.getUrl())) return;
            String query;
            try {
                Object decoded = new JSONArray("[" + value + "]").get(0);
                if (!(decoded instanceof String)) return;
                query = (String)decoded;
            } catch (JSONException ignored) { return; }
            EditText editor = new EditText(this);
            editor.setSingleLine(true);
            editor.setInputType(InputType.TYPE_CLASS_TEXT);
            editor.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
            editor.setHint(R.string.search_game_hint);
            editor.setText(query);
            editor.setSelection(editor.length());
            int padding = Math.round(24 * getResources().getDisplayMetrics().density);
            FrameLayout content = new FrameLayout(this);
            content.setPadding(padding, padding / 2, padding, 0);
            content.addView(editor, new FrameLayout.LayoutParams(-1, -2));
            String[] submitted = {null};
            AlertDialog dialog = new AlertDialog.Builder(this)
                    .setTitle(R.string.search_games)
                    .setView(content)
                    .setPositiveButton(R.string.search_games_action,
                            (which, button) -> submitted[0] = editor.getText().toString())
                    .setNegativeButton(R.string.cancel_search, null)
                    .create();
            searchDialog = dialog;
            dialog.setOnDismissListener(ignored -> {
                searchDialog = null;
                if (source != webView || isFinishing() || gameOpen
                        || !NavigationPolicy.isShell(source.getUrl())) return;
                source.requestFocus();
                invoke("resume");
                // Restore DOM focus only after Android has returned focus to the WebView.
                if (submitted[0] == null) sendNativeEvent(GameLibraryService.event("search-cancel"));
                else submitSearch(source, submitted[0]);
            });
            editor.setOnEditorActionListener((view, action, event) -> {
                boolean enter = event != null && event.getKeyCode() == KeyEvent.KEYCODE_ENTER;
                if (action != EditorInfo.IME_ACTION_SEARCH && !enter) return false;
                if (!enter || event.getAction() == KeyEvent.ACTION_DOWN) {
                    submitted[0] = editor.getText().toString();
                    dialog.dismiss();
                }
                return true;
            });
            dialog.setOnShowListener(ignored -> {
                invoke("pause");
                editor.requestFocus();
                dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
                        | WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE);
                editor.post(() -> {
                    InputMethodManager keyboard = (InputMethodManager)getSystemService(INPUT_METHOD_SERVICE);
                    if (keyboard != null) keyboard.showSoftInput(editor, InputMethodManager.SHOW_IMPLICIT);
                });
            });
            dialog.show();
        });
    }

    private void submitSearch(WebView source, String query) {
        if (source == webView && !gameOpen && NavigationPolicy.isShell(source.getUrl())) {
            sendNativeEvent(GameLibraryService.event("search", "query", query));
        }
    }

    private void publishControllers() {
        JSONArray devices = new JSONArray();
        for (int id : InputDevice.getDeviceIds()) {
            InputDevice device = InputDevice.getDevice(id);
            if (device == null || device.isVirtual() || !(device.supportsSource(InputDevice.SOURCE_GAMEPAD)
                    || device.supportsSource(InputDevice.SOURCE_JOYSTICK))) continue;
            JSONObject value = new JSONObject();
            try {
                value.put("id", id);
                value.put("name", device.getName());
                devices.put(value);
            } catch (JSONException ignored) { /* Device observation remains best effort. */ }
        }
        sendNativeEvent(GameLibraryService.event("controllers", "devices", devices));
    }

    private static String gameMime(String name) {
        String lower = name.toLowerCase(java.util.Locale.ROOT);
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json") || lower.endsWith(".gltf")) return "application/json";
        if (lower.endsWith(".wasm")) return "application/wasm";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".ogg")) return "audio/ogg";
        if (lower.endsWith(".wav")) return "audio/wav";
        if (lower.endsWith(".mp4")) return "video/mp4";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".ttf")) return "font/ttf";
        return "application/octet-stream";
    }

    private void reportGameLoadFailure(WebView source, String url, String kind, int code) {
        if (source != webView || !NavigationPolicy.isShell(source.getUrl())) return;
        Map<String, Object> message = GameLoadFailure.message(url, kind, code);
        if (message == null) return;
        // JSONObject escapes request-controlled text before it enters the JavaScript expression.
        String payload = new JSONObject(message).toString()
                .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
        source.evaluateJavascript("window.PlayLinkMobile && window.PlayLinkMobile.loadError && "
                + "window.PlayLinkMobile.loadError(" + payload + ")", null);
    }

    private static WebResourceResponse missingAsset() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null,
                new ByteArrayInputStream(new byte[0]));
    }

    private void setGameOpen(boolean open) {
        if (gameOpen == open) return;
        gameOpen = open;
        setRequestedOrientation(BuildConfig.IS_TV ? ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
                : open ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        if (open) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if (open) controller.hide(WindowInsets.Type.systemBars());
                else controller.show(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(open
                    ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : View.SYSTEM_UI_FLAG_VISIBLE);
        }
        root.requestApplyInsets();
    }

    private void invoke(String method) {
        if (webView != null && NavigationPolicy.isShell(webView.getUrl())) {
            webView.evaluateJavascript("window.PlayLinkMobile && window.PlayLinkMobile." + method + "()", null);
        }
    }

    @Override protected void onPause() {
        invoke("pause");
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        invoke("resume");
        publishControllers();
    }

    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        InputDevice device = event.getDevice();
        boolean gamepad = event.isFromSource(InputDevice.SOURCE_GAMEPAD)
                || event.isFromSource(InputDevice.SOURCE_JOYSTICK)
                || (device != null && (device.supportsSource(InputDevice.SOURCE_GAMEPAD)
                    || device.supportsSource(InputDevice.SOURCE_JOYSTICK)));
        String key = TvRemoteInput.key(event.getKeyCode(), BuildConfig.IS_TV, gameOpen, gamepad);
        if (key != null && event.isFromSource(InputDevice.SOURCE_DPAD)
                && webView != null && NavigationPolicy.isShell(webView.getUrl())) {
            // Only shell navigation is translated. In-game key events and physical
            // gamepad events remain untouched for the game/WebView to consume.
            if (event.getAction() == KeyEvent.ACTION_DOWN) {
                webView.evaluateJavascript("window.PlayLinkMobile && window.PlayLinkMobile.remoteKey && "
                        + "window.PlayLinkMobile.remoteKey({key:" + JSONObject.quote(key)
                        + ",repeat:" + (event.getRepeatCount() > 0) + "})", null);
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    @Override public void onBackPressed() { handleBack(); }

    private void handleBack() {
        if (backPending) return;
        if (webView == null || !NavigationPolicy.isShell(webView.getUrl())) { finish(); return; }
        backPending = true;
        webView.evaluateJavascript("!!(window.PlayLinkMobile && window.PlayLinkMobile.back())", value -> {
            backPending = false;
            if (!"true".equals(value)) finish();
        });
    }

    @Override protected void onDestroy() {
        if (searchDialog != null) searchDialog.dismiss();
        if (inputs != null) inputs.unregisterInputDeviceListener(inputListener);
        if (library != null) library.close();
        if (webView != null) {
            root.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
