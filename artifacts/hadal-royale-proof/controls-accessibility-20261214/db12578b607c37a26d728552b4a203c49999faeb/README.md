# Hadal controls accessibility — 14 December 2026

Base: 31fdc6974c8586c5c0326af4dedb6b4ea71717f7
Tested local candidate: db12578b607c37a26d728552b4a203c49999faeb (not published or independently approved).

Original controls dialog lost its Close button when scrolled to the bottom in three tested browser windows. Candidate keeps Close visible and clickable, preserves input remapping and resetting, and allows resuming movement. All existing 125 Node regression tests passed. Actual Firefox viewports were 720×494, 500×654 and 500×554; this is not physical Fold or Xbox acceptance. The short recording is real CPU compatibility gameplay, not WebGL hardware proof.

The initial candidate browser run failed because its test constructed a malformed negative-coordinate comparison. The test was corrected without removing assertions; the next run passed all three cases. Codex independent review was interrupted by the existing usage limit; source publication and release remain held. Only evidence media and receipts are archived on this separate branch. No candidate source code is included or promoted.

See manifest.json and the original browser receipts for exact hashes and test details.
