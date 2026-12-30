# Sentinel News Intelligence 3.0 Alpha 14.1

Windows 10/11, Edge, Python 3.9+ and an internet connection for current feeds and detailed maps. No Python packages needed.

## Alpha 14.1 gesture recovery

If the GPU repeatedly misses the gesture deadline, the app automatically retries on the CPU worker. The panel shows the current processing path. Keep both palms in view with fingers extended. Once tracking resumes, move the hands apart and back together. For two-hand zoom choose Balanced and Globe or Auto. Pointer mode disables map gestures. If needed, stop capture, open Camera & inference, choose CPU worker under Processing, then start again. Choose One hand only if you do not need two-hand zoom.

The camera stays on during the switch and does not need a second permission request. Escape still stops capture. Switching backends clears any active pinch and saves a separate timing summary when possible. The original processing preference is retried at the next camera start.

## Alpha 14.1 preview and gesture test

Extract the entire Windows ZIP into a new private folder. Double-click **Run Alpha 14 Preview.cmd** to run on port 18772 with a separate preview profile. Edge is asked to use the right half of the screen. Capture starts off. Keep other previews off the camera. When switching folders on the same port, close the old preview and let its server exit first.

Use **Install free tracking engine** if prompted. Choose **Balanced**, **GPU worker**, **Auto**, then **Start camera**. Two hands must be enabled for zoom. Press **Esc** to stop. Leave Diagnostics on. After you stop, open **Compare recent runs**. Switch to **One hand** to prioritize pointing, clicking and dragging. This requests the same 640 × 480 at 30 fps with a single hand and disables two-hand zoom. To compare CPU and GPU, change Processing under Camera & inference while stopped.

The live panel shows rates for the last five seconds. **Compare recent runs** holds up to four completed runs in memory while the page stays open. It shows the last backend, configured hand count, elapsed seconds from the first result, camera mode, average applied results per second, percentage of results with a usable hand and mean time to UI for those results. It excludes hand data older than 250 ms from that percentage and mean. Results lasting under one second are omitted. Backend changes start a new measurement period. Choose **Clear runs** or reload to discard the summaries. No images, landmarks or device names enter the summaries.

- **Globe** limits your aim to the map. Pinch and drag to pan. A short pinch selects a map report. Open-palm pan is optional in this mode.
- **Auto** uses the whole window. Point to highlight a control. Pinch briefly and release to click. Drag a list vertically to scroll, a range control to adjust it, or the video divider to resize. A drag started on the map stays on the map. A quick second pinch at the same location zooms the map or resets the video divider. A closed fist suspends movement.
- **Pointer** operates Sentinel controls without moving the map by hand. Mouse and keyboard remain available. Gestures cannot operate the Windows desktop or embedded third-party player controls. Leaving World Sentinel, closing the panel or hiding the window stops capture.
- In Globe or Auto, center two open hands around the desired map point, then spread them apart or move them together. Focus stays at their initial midpoint. The view can be constrained near the edge of the globe or atlas.
- Under **Motion & recognition**, raise the drag threshold if clicks turn into drags. Lengthen the click window for slower releases. Reduce acceleration for finer movements. Smoothing, dead zone, pinch threshold and confirmation time are also adjustable. Reset motion restores these seven defaults. Changing mode resets aim calibration.

See [gesture implementation and dependencies](GESTURE-SOURCE.md). The portable HTML alone cannot run camera tracking.

## Other isolated preview options

If you used an earlier preview, close it and let its idle crawler exit before switching builds on the same port. Extract the entire Windows ZIP to a writable folder. Double-click **Run 3.0 Preview.cmd**. This starts the local crawler at http://127.0.0.1:18766/ and Edge with a new PreviewProfile beside this file. The preview has its own empty reading list and settings. Keep the folder private after first use. To run without launching Edge, use `python launcher.pyw --preview --serve-only` and open the address above. The server exits after four minutes without requests.

For a second preview alongside a previous release, extract into a separate folder and run `python launcher.pyw --preview --side-by-side` there. It uses http://127.0.0.1:18768/ with its own origin. Use the same folder and launch mode next time to see the same local data. A server already running on the selected port must belong to the same version. Close earlier builds and wait four minutes before reusing their port.

## Connect Windy Webcams v3

1. Open **Settings → Windy Webcams v3**. Paste your private key into the masked field. Use **Test connection** for a one-time check or **Save & connect** to verify and save it. A failed verification leaves your previous key in place.
2. Choose **View on world map**. Select a camera region in the video dock. Click a map pin or image to focus it. Open the provider's live player or timelapse when offered. The map's report filters are independent.
3. For later sessions use **World Sentinel → Cameras** or **Video → Live Webcams**. Keep Test mode off for actual provider data. A timestamp identifies the latest still when available. Unavailable feeds can be retried with Refresh.

Settings uses Windows account encryption. Alternatively, set WINDY_API_KEY before launch or put it in the private video-secrets.json next to launcher.pyw. See VIDEO-MODULE.md for precedence and removal. Never enter keys in chat or a public folder. The standalone HTML cannot store credentials or query the desktop webcam service.

## Optional update to the installed edition

**Install-or-Update.cmd modifies the installed application and shortcut.** Skip this if you want to keep 2.1 installed. Before updating, export local data from Settings and, with Sentinel closed, back up the installed folder privately. Keep the original 2.1 installer. The settings export does not include the full browser profile, source caches or provider credentials.

To update intentionally, close Sentinel and run Install-or-Update.cmd. The updater replaces managed application files under %LOCALAPPDATA%\SentinelNewsIntelligence and starts the installed launcher. Use the existing desktop shortcut or Launch Sentinel News.cmd afterward. The installed service remains on http://127.0.0.1:8766/ with BrowserProfile, video-secrets.json and backups left in place.

On first use per browser origin, the Alpha 5/6 storage mechanism copies readable version 1 preferences, saved reports, claims and history into sentinel.news.v2. The original sentinel.news.v1 stays available to older editions. An existing v2 takes priority. If the active record cannot be read, Settings offers an export of the untouched original. Changes made in recovery mode disappear when you close the page. For a full-storage warning, export your current session before closing. The reading cache and last view remain shared across versions on the same origin.

To roll back the application files, close Sentinel and run the original 2.1 updater. The older edition sees its original v1 snapshot. Subsequent changes in either edition are separate and do not merge. Never copy a preview profile over the installed one.

## Portable HTML and static hosting

Open the standalone HTML in a browser for the atlas and interface without a launcher. A static host such as [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) serves files only. Direct news requests depend on publishers allowing browser access. The crawler, publisher preview service, Windy directory and keyed broadcast discovery require the desktop launcher. Detailed maps and embedded broadcasts require connectivity and provider permission. Keep credentials off static hosts. See SECURITY.md and VIDEO-MODULE.md.

## Using the workspace

- Click the emblem to expand the navigation rail. News Desk shows the combined wire and unseen counts. Switch between priority and date or filter to one Sentinel. World Sentinel shows the past 48 hours of retained world news, newest first.
- Drag to pan and use the wheel over the point of interest. Right-drag rotates or tilts the vector map. Press N on the map controls for north and level, or the target button for a global view. Map navigation also accepts arrow and plus/minus keys when focused.
- Select a headline, marker, group or city label to filter or inspect. A label can have no reports. The Locate buttons deliberately move the map. Search accepts a listed city or a latitude, longitude pair. Use Situation room to hide the wire, and the square-corner icon for fullscreen.
- Pin numbers count reports. Color reflects the newest publication or index time, with teal for under three hours, amber for three to twelve hours and gray for older coverage. Headline text matching is approximate. City references and region centers do not establish where an event or photograph occurred. Unmatched reports stay in the wire. Priority is an aid to review. Source health measures reachability.
- The manual Offline atlas has geographic boundaries, city labels, a UTC solar boundary and 24-hour publication replay. It has no street tiles. An initial connection failure or 18 seconds without verified cartography restores the atlas. A later map error shows a partial-data warning. Use Offline atlas and Try online to reconnect.
- Open Video to browse five official channel references or public scenic webcams. Drag the dock divider or use the focused divider's arrow keys on desktop. Minimize suspends playback. Close releases the player. Test mode shows simulated camera entries only. See VIDEO-MODULE.md for optional keys and provider limits.
- For portable use open index.html directly. It includes the UI, bundled MapLibre engine and offline atlas. Browser cross-origin rules limit direct feed access, video playback and local API features. The launcher is recommended.

## Specialist workspaces

Each specialist has Overview, Report feed and Sources tabs. Choose Priority first or Newest first and combine search with topic, source type and unseen filters. Use the star to save a report. Mark seen and Mark all seen update the local counters. Status in Sources measures reachability, independent of editorial priority.

- AI uses headline and summary rules to classify model announcements and capability claims. The Model releases tab is a separate local evidence registry, with 7-, 30- and 90-day filters, developer/status/search filters, original sources, and separate diagnostics. Click Refresh model sources to check the 26 dedicated sources now; otherwise they refresh hourly while open. The first crawl is limited by what providers return, and the registry retains at most 1,200 collected records for up to 90 days. Multiple reports can describe the same release. Model hub creation timestamps are not launch dates, and provider claims are not independent validation. No extra API key is required. Select a topic in the 24-hour diagram to open matching seven-day coverage.
- Encryption keeps the review posture, claims and history under manual control. Paste an HTTPS evidence URL into the evidence field to create a clickable link. Keyword matches leave claim status unchanged.
- Cyber lists the latest 100 valid CISA entries. The 30-day count and histogram use this bounded sample. Select an entry for the published required action and references.
- Orbital lists upcoming schedules, including the provider's time precision where available. The countdown is an estimate and rolls forward as target times pass. Observed NOAA Kp is separate from launch information.
- Discovery groups reports by topic and source type. A replication mention is a keyword match. The feed metadata does not confirm peer review or reproduction of a result.
- Economic shows six dated FRED series. Select a series, choose an observation window, and hover over the chart to inspect a value. Series data provides a keyboard-accessible list. The headline arrows move through recent coverage.

## Data and attribution

Public reporting defaults to five-minute checks while open; Sentinel Control lets you configure intervals, pause automatic checks, or use manual-only mode. Some feeds can reject requests. The local crawler accepts indexed HTTPS sources and approved publisher previews only. The six specialist views retain the existing tools, including manually reviewed claims, CISA KEV, NOAA Kp, launch schedules and FRED observations. Dates and scheduled times can change. No live market prices, verified event positions or direct X timeline are implied.

MapLibre GL JS 5.20.2 is bundled with license notices in index.html. Online style and vector tiles come from OpenFreeMap, with OpenMapTiles and OpenStreetMap attribution on the map. The offline atlas uses Natural Earth public domain data. See https://maplibre.org/ , https://openfreemap.org/ , https://openmaptiles.org/ , https://www.openstreetmap.org/copyright and https://www.naturalearthdata.com/ .

Publisher content and provider footage remain with their owners. No news archive, credentials, footage or profiles ship in this ZIP. Do not publish local data or expose the launcher as a public server. No software license has been chosen for Sentinel.


### Orbital Sentinel
Ranked mission objectives, chronological manifest and recent provider outcomes. Public launch and ISS video is loaded only on selection; provider live status and embedding are not guaranteed. NASA Eyes is an external interactive simulation. Reference program links are not a live registry. Launch Library sources are cached and rate limited (45–180 minutes).

### AI Intelligence Core and Sentinel Control

Alpha 9 adds three narrowly targeted product-discovery searches, a product watch, and a clickable source/topic/priority network. Network animation reflects the presence of reports dated within the last hour, not model internals. Under System → Sentinel Control, choose individual news and structured-data intervals or manual-only mode. The global pause prevents scheduled collection, not already-running requests or explicit manual refreshes. The desktop must remain open.

Alpha 10 expands Discovery Sentinel with Space / cosmos, Physics / spacetime, new indexed observatory sources and astrophysics preprints.

## Alpha 11 — Frontier Observatory
Discovery has a 30-day retained report horizon, a cosmic atlas (up to 500 recent-by-discovery-year catalog entries from the NASA Exoplanet Archive), a dedicated observatory portal, and evidence view. The plot is an equatorial-coordinate projection, not a live sky camera. Telescope schedules and third-party 3D explorers open at the provider. The exoplanet data has a separate six-hour default cadence in Sentinel Control. World online mode now uses the same age colors and stronger pulses, with report labels and up to three visible publisher-media callouts. Locations are approximate headline locations, not verified capture locations.

## Alpha 12 — Research overview
All Discovery fields are visible on Overview with priority distribution, leading headlines and direct filters. Research highlight selects across disciplines by review priority and date. Publisher feature images are hidden until intrinsic size is known and omitted below 480 × 260 pixels; no crop or forced enlargement. Cosmic Atlas and Observatory Network remain available.

## Gesture performance preview

Use **Run Alpha 14 Preview.cmd**, then **World Sentinel → Gesture control**. You can also run `python launcher.pyw --preview --gestures` from the preview folder. This opens the panel with capture off. The first launch in a fresh folder needs **Install free tracking engine**. Select **Start camera** to request the webcam. **Escape** stops the camera and retains the last diagnostic summary until the next start or settings change.

**Balanced** requests 640 × 480 at 30 fps and supports two hands. **One hand** requests the Balanced camera mode with a single hand. **Low-latency** requests 60 fps at the same resolution. **Low-resource** requests 320 × 240 at 24 fps and caps tracking at 15 fps with one hand. Changing resolution, rate, ceiling or hand count creates a custom selection. One hand disables two-hand zoom. The browser negotiates the actual device settings and may choose a lower or different mode. Camera capabilities are reported as separate ranges, which cannot guarantee a specific combination.

Stop capture before changing **Camera & inference**. The default GPU worker can take several seconds to warm up. CPU worker is available for comparison. If worker startup or inference fails, Sentinel retries on CPU and can fall back to the original main-thread runtime. The panel identifies the active path. Restart capture to retry. Preview, skeleton and diagnostics switch independently. Minimize suppresses drawing the preview. Device and tracking choices stay in the local preview profile.

The panel counts observed video callbacks, results applied, UI animation frames and vector-map render events over the last five seconds. Inference measures detector call duration. To UI measures dispatch through the local UI update. Skipped frames were bypassed while rate-limited, busy or superseded. Missed frames are gaps in video presentation callbacks. Losses count a change from one or more hands to zero. These event counts accumulate per session. They do not measure sensor loss, lighting quality or physical input delay. After changing modes, let tracking stabilize before comparing readings.
