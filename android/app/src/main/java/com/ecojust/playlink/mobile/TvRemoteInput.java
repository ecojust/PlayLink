package com.ecojust.playlink.mobile;

import android.view.KeyEvent;

/** Shell-only D-pad translation. Game and Gamepad API inputs must remain untouched. */
final class TvRemoteInput {
    private TvRemoteInput() { }

    static String key(int code, boolean television, boolean gameOpen, boolean gamepad) {
        if (!television || gameOpen || gamepad) return null;
        switch (code) {
            case KeyEvent.KEYCODE_DPAD_UP: return "ArrowUp";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "ArrowDown";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "ArrowLeft";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "ArrowRight";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER: return "Enter";
            default: return null;
        }
    }
}
