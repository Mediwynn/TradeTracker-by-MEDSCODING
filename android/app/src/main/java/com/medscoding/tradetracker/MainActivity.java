package com.medscoding.tradetracker;

// Android provides saved-state information and edge-to-edge screen support.
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
// BridgeActivity creates the WebView that hosts the shared web app.
import com.getcapacitor.BridgeActivity;

// This is the Android app's entry screen.
public class MainActivity extends BridgeActivity {

    // Android calls this method when the app screen is first created.
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Let Capacitor initialize its WebView and restore any saved activity state.
        super.onCreate(savedInstanceState);
        // Allow app content to extend behind Android system bars.
        EdgeToEdge.enable(this);
    }
}
