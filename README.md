# 25th December — Merry Christmas

Original recreation of the supplied ASCII Christmas tree reference. A 3D point-cloud tree rotates with a gold spiral, coloured ornaments, presents, a glowing star, drifting snow, and live rotation/light/character telemetry. The bottom editor is an interpretation of the Python scene-building code. No original reel footage, audio or external dependencies are used.

## Run
- Double-click `index.html` to view the animation offline.
- Or double-click `run.cmd` to regenerate the points and open the local server at http://127.0.0.1:8125/.
- Pause/resume, toggle snow, or enter full screen. Drag the scene to rotate. Reduced-motion preference starts the animation paused.

`christmas_tree.py` creates the deterministic geometry in `tree-data.js`. `christmas.js` projects it into an ASCII depth-buffered grid and renders the actual animation using Canvas. The stats are calculated from rendered frames.

## Frame-by-frame timing (20.43-second loop)
0–1.45: meteor descends and produces a ground impact. 1.45–5.75: green tree grows from base to tip, with bright scanning edge. 5.75–8.17: golden ribbon winds from base to tip. 8.15–10: colourful baubles illuminate in sequence. 10.02–13.15: seven wrapped presents drop, settle and bounce. 13.15–14.85: star lands, radiating rays and a ground shockwave. 14.88–16.96: scrambled text resolves to MERRY CHRISTMAS. 17–20.43: decorated 3D tree continues rotating, then auto-replays. Use Replay, Pause or the timeline to inspect any moment. Based on the 635-frame user-provided screen recording, not embedded video.

The sharper renderer uses a 2x canvas and reduced background glare. The live editor progressively types actual numbered source excerpts from christmas_tree.py, scrolls to the active line, and follows the 20.43-second animation clock, including pause, seek and replay.

Visual fidelity pass: scalloped layered tree, thicker continuous gold helix, larger 3D coloured ornaments, seven individually wrapped cuboids rotating together at the base and a warm reflected glow after the star burst. All geometry is original procedural code.

Motion matching: sampled reference rotation telemetry (346.27 degrees at the start; accelerated rotation with the star burst), stable world-space character identities, nine individually scalloped three-dimensional branches, orbiting ornaments and animated garland head. Lights are switched on with the star ignition rather than at ornament placement.
