package com.boostedlearning.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Tells the web layer how this activity was launched.
 *
 * Android passes a saved instance state only when it recreated the activity
 * after the system killed the app in the background (taking a screenshot,
 * switching apps, memory pressure). A launch after the learner closed the app
 * starts with no saved state. The app uses that to return to the last screen
 * only in the first case.
 */
@CapacitorPlugin(name = "SessionState")
public class SessionStatePlugin extends Plugin {

    private static boolean recreated = false;

    /** Called from MainActivity.onCreate before the bridge is created. */
    public static void setRecreated(boolean value) {
        recreated = value;
    }

    @PluginMethod
    public void wasRecreated(PluginCall call) {
        JSObject result = new JSObject();
        result.put("recreated", recreated);
        call.resolve(result);
    }
}
