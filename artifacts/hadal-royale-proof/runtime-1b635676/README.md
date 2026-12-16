# Exact-source browser test — 1b63567654ea7ed367477a5ee4fce19da98de66b

13 December 2026, owner phone Termux execution. Source checkout and remote draft branch matched before testing; no production files changed.

- npm run verify: 75/75 passed, 0 failed, 0 skipped (fresh execution).
- Actual Firefox 152.0.2 via geckodriver, isolated Termux X11 display :178, loopback HTTP server :8189. Browser session started and loaded royale.html to complete document state.
- Browser's separate WebGL context probe returned false. Three.js attempted graphics startup but Firefox reported FEATURE_FAILURE_NO_DISPLAY and FEATURE_FAILURE_WEBGL_EXHAUSTED_DRIVERS.
- Actual game displayed WEBGL UNAVAILABLE, disabled Start, and captured webgl-unavailable.png. Graceful failure UI observed; rendering/entry into match BLOCKED. The WebDriver harness consequently failed its startup expectation and stopped. No gameplay input, match, shader, audio or FPS result is claimed.
- Earlier isolated headless Firefox probe reported RenderCompositorSWGL failed mapping default framebuffer. A new display started successfully with supported X11 options; the normal-window WebDriver attempt was the final bounded retry. No global graphics flags or security settings changed.
- WebGL failure also occurred in an independent blank-canvas probe, so the observed blocker is the available browser/graphics stack. This does not prove the game would render correctly on a working GPU.
- Physical Android browser/phone gameplay, Xbox hardware, Together match, independent review and gameplay video: NOT RUN. No simulated screenshot or fabricated video.
- No dependency downloads, paid runner or deployment. Temporary test server/display closed by the test harness. Original mission and Pressure War unchanged.
- Raw WebDriver and Node logs are retained; graphics-driver-errors.log is a filtered excerpt with trailing whitespace removed. The screenshot is a genuine failure screen, not gameplay.
