package com.boostedlearning.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DeviceVolumePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
