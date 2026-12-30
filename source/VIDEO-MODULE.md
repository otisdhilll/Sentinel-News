# Sentinel 3.0 alpha — Video desk

For an isolated session run Run 3.0 Preview.cmd and open Video. The camera layer opens the directory when no cameras are loaded. Use Live Webcams and Test mode to exercise simulated pins without credentials. Select an individual preview to focus it. Pin selection keeps the existing map view. Use the divider, Widen, minimize and close controls on the dock.

## Keys and external providers

The five broadcaster channel IDs and initial broadcast IDs were identified from official YouTube channel/video references. A video ID is not a permanent guarantee that a broadcast is active. The no-key mode uses these seeds with an unverified label and official channel live-page links. Playback is subject to embedding permission, regional rights, platform changes, and browser restrictions. No raw HLS URLs or third-party stream resolvers are used.

Optional: obtain a YouTube Data API v3 key from Google Cloud and enable that API. For webcam access obtain an API key at https://api.windy.com/keys and review the plan/terms at https://api.windy.com/webcams/pricing and https://account.windy.com/agreements/windy-api-webcams-terms-of-use. Use the API plan appropriate for your intended deployment.

### Windy configuration

Open Settings in the desktop preview or launch with `python launcher.pyw --preview --windy-settings`. A test makes one fresh request for a single matching camera. Successful authorization can return an empty sample. Save & connect checks the credential before replacing any saved value. The Settings panel never retrieves a plaintext key. Remove saved key deletes only the Windows-encrypted copy. It does not revoke a key at Windy.

The lookup order is WINDY_API_KEY, then the encrypted key, then video-secrets.json. Remove an environment override and restart the server to switch to a different source. The encrypted preview file lives at `%LOCALAPPDATA%\SentinelNewsPreview\windy.dpapi` across preview builds. An installed release uses `%LOCALAPPDATA%\SentinelNewsIntelligence\windy.dpapi` separately. Tests disable access to either store.

### Manual configuration

Copy `video-secrets.example.json` to `video-secrets.json` in the folder containing the running launcher. For a preview keep it in the extracted folder. For the installed desktop app this is `%LOCALAPPDATA%\SentinelNewsIntelligence`. Fill the appropriate key fields. Alternatively set `WINDY_API_KEY` and `YOUTUBE_API_KEY` as environment variables before starting the server. Never commit the populated file. `.gitignore` excludes it. Restart the app after configuration changes to clear provider caches.

The YouTube discovery service checks the seed videos with `videos.list` and, if necessary, searches each official channel for current embeddable live videos, then verifies the candidates. Results are cached for two hours; a refresh does not bypass the cache. The no-key mode will not independently resolve replacement stream IDs. The Windy adapter requests v3 categories, images, location, player, and urls with the `X-WINDY-API-KEY` header. It selects public scenic and city categories and excludes sensitive/transport categories where identified. Region results are bounded to 24 entries. The launcher holds signed metadata in memory for up to 210 seconds. While the camera grid, focused webcam or camera layer is visible, the client requests new URLs about every four minutes and checks again on return from a hidden window. An active iframe stays in place while its camera is still listed. [Windy documents](https://api.windy.com/webcams/docs) ten-minute image tokens for free keys and 24-hour tokens for professional keys. A renewed URL does not guarantee a more recent capture. This is a curated regional sample, not exhaustive camera coverage. Images use provider URLs; never download or redistribute them. Windy images and timelapses are not claimed to be real-time video. A live player is offered only if the API supplies it. Its controls and sound are provider controlled and playback is user initiated. Windy attribution is displayed in the dock and on the active camera layer.

## Architecture and integration

- `live-video.js`: dock state, source directory, regional filters, 4/6 card preview grid, single focus, YouTube IFrame API status/error handling, provider links, mock data, marker adapter.
- `live-video.css`: scoped layout, responsive docking, controls and map marker styling. At narrower window widths the dock is below the map instead of overlapping it. 3-column layout adapts to available width.
- `live_video.py`: optional server-side provider keys, fixed HTTPS destinations, timeouts, bounded responses, validated provider URL and location fields, TTL caching, and sanitized errors.
- `launcher.pyw`: existing loopback-only server, with `/api/video/broadcasts` and `/api/video/webcams?region=Europe` routes. Existing same-origin/Host checks apply. No arbitrary video URL proxy or client-supplied API keys.
- `index.html`: existing seven Sentinel consoles with the CSS/JS inlined for single-file distribution, plus integration hooks. Use the separate JS and CSS modules in the development workspace and regenerate index.html with python source/build.py. `SentinelVideo.mount(document.getElementById('app'))` mounts the persistent dock. `SentinelVideo.toggleButton()` returns the launcher control; `SentinelVideo.mapPins(layer, project, width, height, redraw)` inserts pins into the existing map marker layer, using its projection and redraw callback. Both offline atlas and online vector map use this adapter. The native globe and offline atlas use separate projections. The map controller listens for camera state changes.

### Player behavior

A YouTube focus player uses the privacy-enhanced `youtube-nocookie.com` embed with origin and strict-origin-when-cross-origin referrer policy. It starts muted when at least half visible and exposes YouTube's own playback/audio controls. Error/ended/autoplay-blocked events surface in the dock; official live channel links are always available. A focus player is released when minimizing, closing the dock, switching modes/sources, or hiding the tab. The preview wall uses individual thumbnails. Google's Required Minimum Functionality prohibits multiple simultaneous automatically playing YouTube players on one page. Windy third-party iframe status cannot be reliably inspected cross-origin; the dock offers the provider page when its player is unavailable.

### Deployment / testing

The desktop release is intended for local use. Before deploying a public website, put API handlers behind your own server authentication/rate limits, configure upstream quotas and HTTPS, and review each provider's current terms, privacy disclosures and embedding rights. GitHub Pages alone cannot execute Python routes or hold API secrets. Do not expose the current loopback launcher directly to the public internet. For production use, live provider playback, regional restrictions, API key permissions, and Windows install/update must be verified in your environment. No actual footage is bundled.

Offline test: `python -m unittest -v test_live_video` (standard library). Browser interaction checks used controlled fixtures, including mock camera markers and a simulated YouTube IFrame API. They do not establish live feed availability.

### Reference documentation

- https://api.windy.com/webcams/docs
- https://api.windy.com/webcams/version-transfer
- https://developers.google.com/youtube/iframe_api_reference
- https://developers.google.com/youtube/v3/docs/search/list
- https://developers.google.com/youtube/terms/required-minimum-functionality
