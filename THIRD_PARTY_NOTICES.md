# Dead Ringer: Hadal // Trench — third-party notices

The browser runtime uses the copies of these dependencies embedded in the supplied game reference. No runtime package download or CDN is required.

| Component | Version | Local file | License |
| --- | --- | --- | --- |
| Three.js | r128 | `vendor/three-r128.min.js` | MIT; full notice retained at the top of the file |
| Tailwind CSS | 3.4.17 reference bundle | `css/tailwind-3.4.17.min.css` | MIT; full notice retained at the top of the file |

The game code and supplied concept artwork are not relicensed by this migration. The concept JPEG is preserved byte for byte; its fingerprint and the original reference fingerprint are in `docs/REFERENCE_MANIFEST.json`.

The owner-approved Abyssal Hunters concept PNG is an additional project reference. Its exact bytes and role as concept art are recorded in `docs/ART_DIRECTION.md`. The active procedural world and interface use the bundled renderer and stylesheet dependencies above.

Browser automation optionally uses a separately installed Playwright and Chromium. They are development tools and are not bundled into the game.
