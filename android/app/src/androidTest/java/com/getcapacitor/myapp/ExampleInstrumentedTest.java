package com.getcapacitor.myapp;

// Assert helpers compare the expected value with the value produced by the app.
import static org.junit.Assert.*;

// Android test tools run this example on a phone or emulator.
import android.content.Context;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Starter example showing how an Android device test is structured.
 *
 * @see <a href="http://d.android.com/tools/testing">Testing documentation</a>
 */
@RunWith(AndroidJUnit4.class)
public class ExampleInstrumentedTest {

    // A test method runs automatically when the Android test suite is launched.
    @Test
    public void useAppContext() throws Exception {
        // Ask Android for the installed app's current context (package and resources).
        Context appContext = InstrumentationRegistry.getInstrumentation().getTargetContext();

        // This is the generated template's sample package name; update it if running the test.
        assertEquals("com.getcapacitor.app", appContext.getPackageName());
    }
}
