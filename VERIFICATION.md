# 2.0.1 release-package verification

This package was assembled locally. No GitHub upload, repository permission request or signing-key access was performed during this packaging task.

## Verified results

- Running `node build.cjs` reproduced the delivered touch-enabled HTML byte for byte.
- Running `build.ps1 -Unsigned` compiled the Android Java source, created classes.dex, compiled the resources and produced an aligned unsigned APK with no signing credentials.
- All 38 entries compared from the delivered APK, excluding META-INF signature entries, matched the corresponding rebuilt entries by SHA-256. This includes compiled Android code, manifest, resources and all 31 bundled web assets.
- The standalone HTML passed desktop and simulated phone checks for startup, driving, pause, return to menu and accelerator settings.
- Packaged file paths were selected from game source, build files, tests, assets, documentation and the two delivered artifacts. Generated build directories, Git history, signing files and unrelated project files were excluded.
- A filename and textual credential-pattern scan was run on the allowlisted files. This is a packaging check, not a comprehensive security audit.

The original signed APK is included unchanged. Independent builds with a new key have a different signing identity. Physical Android installation and device frame rates have not been tested.

## Delivered artifact hashes

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Nightburn-2.0.1.html | 21801921 | B76A42BE7F2EE1C8B95D5D8A13A805C1B93B4E87A19F615F85ECD5D74D12CA6D |
| Nightburn-Apex-2.0.1.apk | 15813570 | D437597B91A0C2957D9E80F6641F8F6B7A67CB31C97B804E85B5F361BBECBCE9 |

These hashes were checked against the local files previously supplied for manual upload. The files currently hosted on GitHub were not fetched or modified during this task.

FILES.txt and FILES.json inventory all package files. The inventory files and SHA256SUMS.txt do not hash themselves, avoiding circular checksums. SHA256SUMS.txt covers all other payload files. No manifest contains account credentials or local absolute paths.
