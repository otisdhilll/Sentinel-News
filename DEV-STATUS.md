# Alpha 14.1 release status

This prerelease adds automatic recovery from persistently late GPU hand tracking, with no second camera request. The CPU fallback retains the configured hand count and clears pending input.

## Verification

Checks covered gesture classification, forced slow replies, zoom on the offline and online maps, CPU fallback, pointer actions, camera shutdown, the Windows updater in an isolated folder and an extracted application launch.

## Known limitations

Frame rates vary with camera exposure, lighting and system load. A steady 30 tracking results per second is not guaranteed. Keep evaluating fresh-frame latency during actual hand movement and verify camera release after each change. Live providers may be unavailable or require a local API key.

See [performance notes](PERFORMANCE.md), [source guide](source/GESTURE-SOURCE.md) and [change history](source/CHANGELOG.md).
