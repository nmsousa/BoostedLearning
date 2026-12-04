package com.boostedlearning.app;

import android.content.Context;
import android.media.AudioManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Reports the media (music) volume so the app can warn when audio would be inaudible. */
@CapacitorPlugin(name = "DeviceVolume")
public class DeviceVolumePlugin extends Plugin {
    @PluginMethod
    public void getMusicVolume(PluginCall call) {
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (audio == null) {
            call.reject("AudioManager unavailable");
            return;
        }
        int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        int current = audio.getStreamVolume(AudioManager.STREAM_MUSIC);
        JSObject result = new JSObject();
        result.put("level", max > 0 ? (double) current / max : 0.0);
        result.put("muted", current == 0);
        call.resolve(result);
    }
}
