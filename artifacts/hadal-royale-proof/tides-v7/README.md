# Hadal Royale — Tides and connected sectors V7
14 December 2026, Perth time. Parent 974e89bdbc7544133cba7c86ba13f23e0e615660. Exact tested candidate source hashes: source-sha256.txt. Browser development checkpoint, not release certification.

## Level design
- The 96 m playable basin retains the original ten cover footprints and four gameplay tidepools; four additional zone-specific cover formations use the same movement and ray collision rules (14 total).
- Four named encounter sectors (Shipwreck Graveyard, Abyssal Kelp Lab, Sunken Oil Derrick, Hydrothermal Caldera) connected by four perimeter and four radial routes to the Containment Heart. Low-profile route markers, sector labels and radar routes help navigation.
- All eight routes pass 0.52 m clearance sampling and unobstructed ray checks; the actual movement kernel reached every endpoint in controlled traversal fixtures. All original spawns and six prop families preserved. Decorative skyline structures remain outside the playable basin; walkable multi-tier open world remains outstanding.

## Water and surface craft
- Shared deterministic three-component wave field plus slow tidal displacement; tessellated pool surfaces, changing slope normals, Fresnel-style procedural reflection, caustic-like shimmer and shoreline foam. Pool radii and gameplay ripple events unchanged. Water displacement is bounded to 3.9 cm, storm surface displacement to 0.9% of its radius. No full fluid simulation, real scene reflection, or wave-driven physics.
- 200 m storm wall now has tier-dependent vertical subdivisions, moving radial displacement, layered currents and shoreline wash. CPU compatibility uses moving projected wave crests, broken foam segments and shaded wall gradients rather than the original fixed stripes.
- Seabed surface grain and mineral layers, damp pool margins and textured zone cover. Extra surface random stream does not perturb the original terrain/vent placement stream.

## Verification and limits
- Existing S.I.R.E. visual intent schema and authorized Termux runner; no independent art workers or certification claimed.
- 103/103 Node tests passed; 5 additional tests cover sector connectivity, original footprints, bounded temporal waves, mesh topology/normals and actual CPU projection. The initial regression exposed missing caldera texture and normal buffer mismatch; repaired before the final test. Eight controlled route traversals and 12 complete seeded simulations passed. Thirteen protected files match.
- Both actual custom GLSL ES100 shader pairs compile/link offline. WebGL remains unavailable in this Firefox/Termux executor; GPU quality, native phone FPS and physical input not verified.
- Final actual Firefox 152.0.2 browser run: Solo combat, failed WebGL retry preserving match, resume, simulated standard-controller Together, desktop/compact layout and four sector cover sheets passed. Eight runtime UI screenshots, four source-model orthographic sheets, two close-up water source renders, one annotated overhead source-scene render. Map labels are added by the inspection harness, not a gameplay overlay.
- Actual sampled match recording: four original WebDriver frames, silent MP4. Separate 24-frame water-motion recording renders the exact game scene with a controlled 8 Hz sample clock, not continuous gameplay, a physical fluid solver, or a GPU recording. Original frames and timing receipts retained.
- No new dependencies, spend, main promotion or native certification. Revert this isolated review branch commit to roll back; original mission, duel, input, saves and art reference unchanged.

See SHA256SUMS and media metadata.

The initial failing raw test log is retained losslessly as first-regression.log.gz to avoid trailing-whitespace noise in the repository.
