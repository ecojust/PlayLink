package com.ecojust.gamekit;

import android.app.Activity;
import android.hardware.input.InputManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import java.io.IOException;
import org.json.JSONException;

public final class MainActivity extends Activity implements InputManager.InputDeviceListener {
    private final Handler main = new Handler();
    private final GameInput input = new GameInput();
    private final WifiControllerServer wifi = new WifiControllerServer(2, false);
    private WifiControllerDiscovery discovery;
    private ControllerSocket socket;
    private InputManager devices;
    private WebView web;
    private volatile boolean running;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        devices = (InputManager) getSystemService(INPUT_SERVICE);
        discovery = new WifiControllerDiscovery(this, (status, name, port, error) -> {});
    }

    @Override protected void onStart() {
        super.onStart();
        running = true;
        devices.registerInputDeviceListener(this, main);
        socket = new ControllerSocket(() -> main.post(this::openGame), () -> main.post(this::showError));
        socket.start();
        // Phone and ESP32 controllers use the existing pureTV TCP service on the LAN.
        Thread startWifi = new Thread(() -> {
            try {
                int port = wifi.start();
                main.post(() -> {
                    if (running) discovery.start(getApplicationInfo().loadLabel(getPackageManager()).toString(), port);
                    else wifi.stop();
                });
            } catch (IOException unavailable) {
                android.util.Log.w("pureTV", "Wi-Fi gamepad service unavailable", unavailable);
            }
        }, "puretv-wifi-start");
        startWifi.start();
    }

    private void openGame() {
        if (!running || isFinishing()) return;
        GamePage page = new GamePage(getAssets(), socket.url());
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setSupportMultipleWindows(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return page.serve(request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !GamePage.ownOrigin(request.getUrl());
            }
        });
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                return page.serve(request);
            }
        });
        web.setFocusableInTouchMode(true);
        setContentView(web);
        web.requestFocus();
        tick.run();
        web.loadUrl(ControllerSocket.PAGE_ORIGIN + "/index.html?puretvSocket=" + Uri.encode(socket.url()));
    }

    private void showError() {
        if (!running || isFinishing()) return;
        TextView error = new TextView(this);
        error.setText("无法启动本地游戏手柄服务 / Game controller service unavailable");
        setContentView(error);
    }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!running) return;
            if (!socket.getConnections().isEmpty()) publish();
            main.postDelayed(this, 25);
        }
    };
    private void publish() {
        try { socket.publish(input.message(socket.session, wifi.gamepadSnapshot())); }
        catch (JSONException invalid) { android.util.Log.e("pureTV", "Invalid controller state", invalid); }
    }
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        int index = GameInput.keyIndex(event.getKeyCode());
        if (index < 0 || !running) return super.dispatchKeyEvent(event);
        if (event.getRepeatCount() == 0 && (event.getAction() == KeyEvent.ACTION_DOWN || event.getAction() == KeyEvent.ACTION_UP)) {
            input.key(event.getDeviceId(), index, event.getAction() == KeyEvent.ACTION_DOWN);
            publish();
        }
        return !socket.getConnections().isEmpty() || super.dispatchKeyEvent(event);
    }
    @Override public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if (running && event.isFromSource(InputDevice.SOURCE_JOYSTICK) && event.getAction() == MotionEvent.ACTION_MOVE) {
            input.motion(event);
            publish();
            if (!socket.getConnections().isEmpty()) return true;
        }
        return super.dispatchGenericMotionEvent(event);
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        input.setActive(focused);
        wifi.setInputActive(focused);
        if (running) publish();
    }
    @Override public void onInputDeviceAdded(int id) { }
    @Override public void onInputDeviceChanged(int id) { }
    @Override public void onInputDeviceRemoved(int id) { input.remove(id); if (running) publish(); }

    @Override protected void onStop() {
        running = false;
        main.removeCallbacksAndMessages(null);
        devices.unregisterInputDeviceListener(this);
        discovery.stop();
        wifi.stop();
        ControllerSocket previous = socket;
        new Thread(() -> {
            try { previous.stop(500); } catch (InterruptedException interrupted) { Thread.currentThread().interrupt(); }
        }, "puretv-game-stop").start();
        if (web != null) {
            setContentView(new View(this));
            web.destroy();
            web = null;
        }
        if (!isFinishing()) finish();
        super.onStop();
    }
}
