# Sentinel News Intelligence 3.0

**Alpha 14.1 for Windows** · [Download the Windows ZIP](https://github.com/otisdhilll/Sentinel-News/releases/download/v3.0.0-alpha.14.1/Sentinel-News-3.0-alpha-14.1-Windows.zip) · [Release notes and checksums](https://github.com/otisdhilll/Sentinel-News/releases/tag/v3.0.0-alpha.14.1)

Sentinel brings news reports, an interactive globe, public webcams and a broadcast dock into one desktop window. Explore seven workspaces covering world news, encryption, AI, cybersecurity, orbital activity, discovery and markets.

## Try it without replacing an existing installation

1. Use Windows 10 or 11 with Microsoft Edge and Python 3.9 or newer.
2. Download the **Windows ZIP** above and extract the entire folder to a private, writable location.
3. Double-click **Run Alpha 14 Preview.cmd**. The launcher opens a separate browser profile on this PC. Current feeds and detailed maps require internet access.

**Install-or-Update.cmd** updates the standard Sentinel News installation. Back up your existing data first if you choose that option. The standalone HTML edition supports offline browsing with a limited feature set. Gesture control requires the Windows launcher.

## Optional gesture controls

In World Sentinel, choose **Gesture control** and install the free tracking engine on first use. Select **Balanced** and **Globe**, then **Start camera**. Spread two open hands to zoom in or bring them closer to zoom out. Press **Esc** to stop.

Alpha 14.1 switches to CPU tracking if GPU results repeatedly arrive too late. Performance depends on your hardware and lighting. Webcam processing stays local. No microphone is requested. The optional Windy integration uses your own key. Keep credentials, recordings and browser data out of Git.

[Windows setup and rollback](source/README.md) · [Security and privacy](source/SECURITY.md) · [Video providers](source/VIDEO-MODULE.md) · [Changes](source/CHANGELOG.md) · [Tracking implementation](source/GESTURE-SOURCE.md) · [Performance](PERFORMANCE.md)

## Build locally


Use Windows, Edge, Python 3.12 and Node.js 24 with npm. From the extracted source directory in PowerShell run

```powershell
npm ci --ignore-scripts --no-audit --no-fund
python package.py
& ".\source\Run Alpha 14 Preview.cmd"
```

The preview creates a private browser profile. Keep the working directory outside shared folders. The two distribution archives and standalone HTML appear under dist/alpha-14.1, with SHA256SUMS.txt. Rebuild with the same toolchain. The package script uses an explicit list of files, fixed archive metadata, normalized line endings and exact content checks. The HTML and README.txt are generated. Edit the components and source/README.md.

## Application structure

- source/build.py checks the bundled MapLibre version and distribution files. The npm lock pins tarballs and integrity metadata. MapLibre GL JS 5.20.2 includes upstream notices in the HTML. Playwright 1.66.1 runs development tests only.
- app.template.html owns initialization, navigation and the remaining legacy views. The build inserts ordered modules in the same closure for portable use. ui.js provides DOM helpers. storage.js manages user data. reports.js, domains.js and metrics.js handle news and structured sources. desk.js and consoles.js render the workspaces. model-releases.js handles the separate AI model evidence registry and its hourly source checks. model-releases.css styles its dedicated view.
- geo.js and cartography.js maintain the persistent map. atlas-data.js supplies offline geography. workspace.js manages the map tools and wire. live-video.js owns playback. theme.css and module styles control layout.
- launcher.pyw serves the desktop app and fixed routes. feeds.json lists permitted URLs. live_video.py handles optional providers. install.py manages the opt-in Windows update.

## Verify

Run `node tests/model-releases.cjs` for the network-free release classification, archive, and source-intake contract tests. See PERFORMANCE.md for the gesture comparison, limitations and test protocol.

Run these from the repository root in order. Keep test port 18767 free. The test server disables optional provider keys. Browser tests use disposable Edge contexts. Test images under evidence are private.

```powershell
python -m unittest discover -s source -v
node tests/gesture.cjs
node tests/gesture-pointer.cjs
node tests/storage.cjs
node tests/windy.cjs
node tests/portable.cjs
node tests/lifecycle.cjs
node tests/interaction.cjs
node tests/failure.cjs
node tests/market.cjs
node tests/orbital.cjs
node tests/frontier-control.cjs
node tests/discovery-map.cjs
node tests/progressive-feeds.cjs
node tests/model-releases.cjs
$preview = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
Expand-Archive -LiteralPath dist/alpha-14.1/Sentinel-News-3.0-alpha-14.1-Windows.zip -DestinationPath $preview
python tests/installer.py $preview
node tests/package.cjs $preview
```

The Python suite uses fixtures. Portable mode runs offline. Lifecycle, interaction, outage and package checks combine controlled news with online map checks. Run node tests/gesture-camera.cjs separately after local engine setup. Historical console suites refer to previous tab layouts. The lifecycle suite covers all seven current workspaces. Installer verification redirects the destination and shortcut to a temporary path and intercepts restart and launch.

No software license has been assigned to Sentinel. Third-party software, data and media remain subject to their respective licenses and terms.

### Alpha 14 startup
Recent retained reports are hydrated before the first render. Fresh source responses are published incrementally, and the progress display counts completed checks. Run `node tests/progressive-feeds.cjs` for the network-free slow-source and cache regression tests.
