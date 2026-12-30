# Local security and privacy

Run this application only on a trusted device. It uses Python's [local HTTP server](https://docs.python.org/3/library/http.server.html). Keep it on loopback. Never port-forward it, proxy it to a network or use it as a public site. Browser checks do not authenticate other local processes.

## Desktop boundaries

- The launcher binds 127.0.0.1 only. Installed, preview, automated test and second preview instances use ports 8766, 18766, 18767 and 18768 respectively. The Alpha 14 test window uses 18772. The server serves the app, icon, health response, fixed data routes, a Windy settings endpoint and optional gesture setup/static assets. Requests must match the expected Host. API calls also require same-origin fetch metadata and reject foreign Origin values. No cross-origin read permission is granted.
- Feed requests must match a complete URL in feeds.json. Publisher previews use an explicit hostname list. The crawler checks HTTPS, host, port, credentials, public DNS results, redirect destinations and response limits. DNS may change between validation and connection. Keep the local source list trusted. A feed being reachable says nothing about its accuracy.
- The masked Windy field sends its value in a bounded same-origin JSON POST over loopback. The local settings endpoint returns configuration status only. The field is cleared after saving. A test-only value remains in the field until you save it or leave Settings. Browser extensions and scripts running in the page must be trusted. Use WINDY_API_KEY if you prefer to keep the key entirely outside the browser.
- Settings uses [Windows DPAPI](https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata) for this Windows user. Other software running as that user may access it. The optional manual video-secrets.json is plaintext. Keep it private. Provider requests use fixed HTTPS hosts with redirects disabled. The example must remain blank. Delete or rotate exposed credentials through the provider.
- Local profiles, credentials, saved notes, exports, caches and screenshots may contain private information. They are outside the release allowlist. Use a private, writable folder and keep your backups separate.

## Browser and external services

Headlines and notes render as text. News markup is parsed separately for metadata. Media requests can reveal your IP address to publishers and their image hosts. The map requests styles and tiles from OpenFreeMap. Video playback loads external scripts or frames. YouTube's player API runs in the application page when used and must be trusted. Embedded players are governed by their providers.

The build generates a [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) with hashes for inline scripts, approved YouTube script paths and fixed frame hosts. It allows inline styling, HTTPS images and media, and [MapLibre blob workers](https://maplibre.org/maplibre-gl-js/docs/). The desktop response further limits fetch destinations to this origin, blobs and map resources. It blocks framing and disables microphone and location access. Camera permission is limited to the same origin and is requested only when the user selects Start camera in World Sentinel. Gesture setup downloads a fixed MediaPipe npm version and Google model, checks npm registry integrity, and serves only enumerated local assets. The policy permits same-origin scripts and WebAssembly compilation for this runtime. Camera frames are processed locally, not sent to the backend. The portable file allows direct browser requests to indexed feed origins, subject to publisher controls. It cannot run the Python provider services.

Before adding providers, review terms, attribution, coverage, location precision, retention and failure behavior. Keep restricted material out of the source and release archives.


## Optional gesture worker

The browser requests camera access only through Start camera. The desktop permissions policy limits capture to this origin and denies microphone access. The local worker receives transferable video frames, closes them after inference and returns landmarks and timing. It uses the same pinned local assets as the compatibility path. No frames are recorded or sent to the launcher or to outside services. Optional setup downloads the runtime and the model from fixed npm and Google Storage URLs. The release contains no camera recordings or downloaded runtime. The Content Security Policy permits same-origin workers and the map's blob workers.
