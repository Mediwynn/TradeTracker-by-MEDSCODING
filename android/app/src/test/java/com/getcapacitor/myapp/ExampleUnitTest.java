package com.getcapacitor.myapp;

// Assert helpers let a test compare an expected result with an actual result.
import static org.junit.Assert.*;

// JUnit discovers and runs methods marked with @Test.
import org.junit.Test;

/**
 * Starter example for a local test that runs on the development computer.
 *
 * @see <a href="http://d.android.com/tools/testing">Testing documentation</a>
 */
public class ExampleUnitTest {

    // This sample only demonstrates that JUnit can run; it does not test TradeTracker.
    @Test
    public void addition_isCorrect() throws Exception {
        assertEquals(4, 2 + 2);
    }
}
