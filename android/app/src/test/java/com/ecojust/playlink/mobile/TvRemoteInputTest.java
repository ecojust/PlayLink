package com.ecojust.playlink.mobile;

import android.view.KeyEvent;
import org.junit.Test;
import static org.junit.Assert.*;

public class TvRemoteInputTest {
    @Test public void televisionShellReceivesDirectionsAndConfirm() {
        assertEquals("ArrowUp", TvRemoteInput.key(KeyEvent.KEYCODE_DPAD_UP, true, false, false));
        assertEquals("ArrowDown", TvRemoteInput.key(KeyEvent.KEYCODE_DPAD_DOWN, true, false, false));
        assertEquals("ArrowLeft", TvRemoteInput.key(KeyEvent.KEYCODE_DPAD_LEFT, true, false, false));
        assertEquals("ArrowRight", TvRemoteInput.key(KeyEvent.KEYCODE_DPAD_RIGHT, true, false, false));
        assertEquals("Enter", TvRemoteInput.key(KeyEvent.KEYCODE_DPAD_CENTER, true, false, false));
        assertEquals("Enter", TvRemoteInput.key(KeyEvent.KEYCODE_ENTER, true, false, false));
    }

    @Test public void phoneGameplayAndGamepadsNeverLoseTheirOriginalKeys() {
        int[] keys = {KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN,
                KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_RIGHT,
                KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER};
        for (int key : keys) {
            assertNull(TvRemoteInput.key(key, false, false, false));
            assertNull(TvRemoteInput.key(key, true, true, false));
            assertNull(TvRemoteInput.key(key, true, false, true));
        }
        assertNull(TvRemoteInput.key(KeyEvent.KEYCODE_BACK, true, false, false));
        assertNull(TvRemoteInput.key(KeyEvent.KEYCODE_BUTTON_A, true, false, false));
        assertNull(TvRemoteInput.key(KeyEvent.KEYCODE_A, true, false, false));
    }
}
