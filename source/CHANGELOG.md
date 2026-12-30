## 3.0 Alpha 14.1

Fixes persistent input suspension on slow GPU workers. The tracker retries on CPU without opening a second stream or reducing the configured hand count. A processing switch resets the active gesture and separates the diagnostic summaries.

## 3.0 Alpha 14

Adds a 640 × 480 one-hand profile and a local comparison of four camera runs. The summary separates hand-present timing from idle frames. Two-hand Balanced remains the default. Includes the gesture source guide and a dedicated preview on port 18772.

## 3.0 Alpha 14 P4

Auto mode combines control selection and map navigation. Pointer mode supports scrolling, range controls and the video divider. Two-hand zoom uses a fixed focus point. Motion settings add acceleration, drag threshold and click duration. Includes a dedicated port 18770 preview command and a source guide for the unchanged MediaPipe dependencies and Sentinel implementation.

## 3.0 Alpha 14 P3

Adaptive hand motion, elapsed pose confirmation, adjustable pinch and movement thresholds, continuity checks and safer recovery after dropped tracking. No additional model or API key required.

## 3.0 Alpha 14 P2

Interim hardware test build. Added camera modes, negotiated settings, worker inference with fallback, frame-driven scheduling, view diagnostics and independent preview and skeleton controls. The existing recognition and pointer behaviors remain in place.

## 3.0 Alpha 13.1
- Optional application-window pointer mode with pinch-to-click supported controls.

- Fix model validation to accept MediaPipe alignment padding, verify ZIP and TFLite entries, and report setup failure stages.
- Tested with synthetic padded model bundles; upstream download and webcam remain unverified.

## 3.0 Alpha 13
- Optional local webcam hand navigation in World Sentinel: aim, pinch-to-select/drag, two-hand zoom, fist lock, sensitivity and calibration.
- One-time opt-in installation of MediaPipe Tasks Vision 0.10.21 and Google Hand Landmarker v1; no API key. Camera permission is same-origin only.
- Automatically stops capture when leaving World Sentinel, closing the panel, hiding the window or pressing Escape.

## 3.0 Alpha 12
- Discovery: balanced overview, priority queue, discipline-level priority bars, direct filters, compact professional heading and thumbnail-quality guard.
- No changes to source cadence, other Sentinels, map rendering or credential storage.

## 3.0 Alpha 11

- Frontier Observatory overview, NASA Exoplanet Archive sample and observatory links.
- Improved science classification and 30-day report retention.
- Online map activity styling and automatic publisher-media callouts.

## 3.0 Alpha 10

- Discovery Sentinel: space and spacetime topics, observatory searches, astrophysics preprints, and frontier-focused overview.

## 3.0 Alpha 9
- AI Intelligence Core: report-flow visualization, focused product and venture monitoring, and a dedicated product view.
- Sentinel Control: configurable collection intervals, global pause, manual news checks and saved defaults.

## 3.0 Alpha 8

Market Sentinel rename, 16 dated FRED series, market group filters and persistent World/Market bottom tape.

# Sentinel News Intelligence changes

## 3.0 Alpha 7

- Orbital Sentinel mission ranking, expanded manifest, completed launch records, public launch theater, NASA Eyes viewer, program reference watch and revised mission-control layout.
- Existing progressive news loading preserved. Provider status is not proof of vehicle recovery.

## 3.0 Alpha 6.2

- Show retained reports on startup; fresh reports appear progressively.
- Display completed/reachable/unavailable source counts.
- Fair source scheduling with foreground preference; preserve existing map.

## 3.0 Alpha 6.1

- Fix catastrophic backtracking in model-name parsing on ordinary news sentences.
- Bound classifier inputs and defer cache recovery until after the initial interface renders.
- Regression tests cover long and ordinary headlines and populated cached feeds.

## 3.0 Alpha 6

- Replaced the AI Model Releases headline-only view with a separately retained, dated model-evidence registry (up to 90 days and 1,200 records), searchable by developer, period and evidence status.
- Added 26 dedicated model source entries: publisher-index queries, public Hugging Face organization model metadata and direct developer RSS feeds. Dedicated polling is hourly while open; the ordinary seven-day news feed remains on its existing schedule. A public model repository creation date is not a model release date.
- Broadened release and capability classification to include summaries, more model families, preview and unconfirmed mentions. Recent model evidence can appear in the daily AI feed; raw hub postings remain in the registry.
- Retained the source-health diagnostics, existing storage, map, seven consoles and Windows credential mechanisms. No API credentials or fixture records are packaged as runtime data.
- Verified the existing Python backend tests and new network-free model-registry tests. Real provider access, browser rendering and the Windows installer remain to be verified locally; this environment blocked browser navigation and external DNS.

## 3.0 Alpha 5

- Added Windy Webcams v3 connection testing, encrypted Windows storage, removal and a direct link to World Sentinel.
- Renewed signed images for grids, focused stills and visible map pins. Added region-aware updates and fallback messages for inactive cameras, denied keys, request limits and outages.
- Added isolated credential, API, map and player tests. No keys or provider footage are included.

## 3.0 Alpha 4

- Split storage, data intake, atlas, desk, metrics and styles into build inputs. Added repeatable Windows, portable and source distributions with checksums.
- Added versioned storage migration, recovery exports and warnings for unsaved changes. Version 1 data stays available for rollback.
- Added a generated script policy, tighter desktop request checks, provider key validation, isolated tests and a second preview port.
- Added migration and API contract tests, setup guidance and release documentation.

## 3.0 Alpha 3

Six specialist consoles gained dedicated overview instruments, source status, filters, ordering, saved reports and unseen controls.

## 3.0 initial preview

Persistent vector globe and offline atlas, compact navigation, combined wire, report location controls, and docked video with selectable camera markers. Preserved all seven Sentinel workspaces.
