# Sentinel Alpha 14.1 gesture source guide

## Where Google’s code ends

Sentinel uses Google’s [MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web) to estimate hand landmarks and handedness from local images. The runtime, WebAssembly files and pretrained weights are unchanged. Sentinel implements the camera scheduling, gesture decisions and actions in the application. There is no separate fork of a Google gesture application or retrained model in this release.

The optional **Install free tracking engine** action retrieves [@mediapipe/tasks-vision 0.10.21](https://registry.npmjs.org/@mediapipe/tasks-vision/0.10.21) and Google's [float16 Hand Landmarker model, version 1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). See the [upstream project](https://github.com/google-ai-edge/mediapipe) and [MediaPipe source license](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE). The runtime and model are downloaded separately and cached locally. Upstream licensing applies to the respective components. This guide grants no additional rights to Sentinel or third-party assets.

## Where to find the optimized code

In the matching **Source ZIP**, open the source folder. The same folder contains this guide. The Windows ZIP is the runnable distribution, with application modules combined into index.html.

| Source file | Responsibility |
| --- | --- |
| gesture.js | Camera settings, video callbacks, latest-frame scheduling, CPU and GPU selection, recovery, gesture classification and pointer actions |
| gesture-worker.js | Loads HandLandmarker, runs detectForVideo on the worker, releases the image and returns landmarks, handedness and timing |
| gesture-metrics.js | Rolling five-second measurements, session counters and tracked-hand timing for local comparisons |
| gesture.css | Gesture panel, cursor, hover and confirmation feedback |
| gesture_runtime.py and launcher.pyw | Optional download and local serving of pinned dependencies, model validation and preview launch |
| geo.js and app.template.html | Online globe and offline atlas pan, anchored zoom and selection |
| live-video.js | Video divider drag and reset |

For gesture tuning, start with gestureHand, gestureFilter and createGestureEngine in gesture.js. The engine maps landmarks to actions. gestureRouter resolves the intended target and cancels a hold on tracking loss. gestureInterface runs the camera and displays diagnostics. The browser receives input only inside Sentinel. External players retain their own controls.

## Build and reproduce

Extract the Source ZIP into a private writable directory. In PowerShell at its root run

```powershell
npm ci --ignore-scripts --no-audit --no-fund
python package.py
node tests/gesture.cjs
node tests/gesture-pointer.cjs
& ".\source\Run Alpha 14 Preview.cmd"
```

The pointer test needs Edge and online map access. The hand engine test uses synthetic landmarks. After the first optional engine setup, run `node tests/gesture-camera.cjs` to exercise a generated Edge camera and CPU fallback. Run these browser tests sequentially on test port 18767. Use the same preview directory for engine installation and the generated-camera test. Physical camera activation is a separate user action.

For a local replay, use a private 30 fps I420 Y4M file. Point the SENTINEL_REPLAY environment variable at it, then run `node tests/gesture-bench.cjs gpu` and `node tests/gesture-bench.cjs cpu` in sequence. Set ONE_HAND to 1 for the single-hand comparison and remove it before testing two hands. This test uses a simulated camera source, continuous map redraw and fixture feeds. The release excludes the recording.

See PERFORMANCE.md and DEV-STATUS.md in the Source ZIP for measurements and remaining hardware verification. Never distribute the working directory after first use. Build from the explicit file list in package.py to exclude profiles, cached downloads and local credentials.


## Recovering from repeated late results

The GPU can finish inference successfully while missing every gesture deadline. In gesture.js the recent five samples trigger CPU fallback after three results over 250 ms or four over the 220 ms continuity limit. This logic is independent of the worker crash watchdog. It keeps the original stream and hand-count settings. Stale samples remain ineligible for actions. Initialization outliers alone do not trigger a switch.

To reproduce locally, set SENTINEL_REPLAY to a looping Y4M file of two open palms spreading and closing. Run `node tests/gesture-replay.cjs slow` for the atlas or append `--online` for the live vector map. The test delays GPU result delivery to at least 400 ms, runs real CPU inference after recovery and checks that the map changes without a new camera request. Run `node tests/gesture-replay.cjs cpu` for the direct CPU comparison. No replay data is distributed.
