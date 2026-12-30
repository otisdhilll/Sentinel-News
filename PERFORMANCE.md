# Alpha 14.1 tracking performance

A slow GPU can finish every inference call successfully while delivering results too late to control the map. Sentinel discards input older than 250 ms and resets continuity across gaps longer than 220 ms. Alpha 14.1 monitors the latest five results and retries on a local CPU worker after three missed age limits or four missed continuity limits.

## Controlled regression test

A local 640 × 480 two-hand replay at 10 fps imposed a minimum 400 ms GPU response time. In the original build, all 41 GPU results expired and the offline atlas stayed still. With recovery enabled, three late GPU results triggered a CPU switch. The atlas then zoomed in and out. A second test confirmed both zoom directions on the online vector map. Both tests kept a single camera stream and released it on Escape.

These tests establish that the tracker can recover. They do not predict camera frame rate, motion accuracy or physical latency on other devices. No camera footage is distributed.

## Measuring your device

Enable Diagnostics, then run the same sequence for each configuration under consistent lighting. Start with Balanced. Stop with Escape and expand Compare recent runs. The live display covers five seconds. The comparison panel shows the whole run after the first result, including mean dispatch-to-UI time on non-stale results with a hand. This timing excludes camera exposure and display delay. Changing backend starts a fresh measurement period.

If needed, try CPU worker directly. For pointing and scrolling, the One hand preset reduces the number of tracked hands and disables two-hand zoom. See the [gesture source guide](source/GESTURE-SOURCE.md) for test instructions.
