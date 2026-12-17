# Pocket Putt

With Node 22.12+ installed, run `npm ci` and `npm run dev -- --port 5186`, then open http://localhost:5186 in a WebGL 2 browser.

Drag anywhere toward the target and release. Longer drags hit harder. Drag back to the starting point or press Escape to cancel. Fast shots can skip over the cup.

**Build** opens a separate draft for each course. Drag to paint grass or erase. Tap to place the tee, cup, moving traps, or a pair of portals. Tap a booster again to rotate it. **Test** plays the draft, **Build** resumes editing and **Play** returns to the five original holes.

**Share** encodes the layout and par in the URL. Keep the link before reloading; drafts and scores live in memory. The editor checks tile types, tee, cup and portal count, not solvability. A localhost link works only on the host machine. To share across devices, run `npm run build`, publish `dist` on a static host, then share from that site or append the saved `#putt1-...` fragment to its address.

`npm test` runs physics and layout checks. For a browser smoke test, start the server on port 5186, run `npx playwright install chromium` or set `CHROME_PATH` to a local Chromium executable, then run `node browser-check.js`.
