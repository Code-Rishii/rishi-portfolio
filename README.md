# GLYPH OPS — Tactical Maze

First-person cyberpunk raycast maze shooter with a 360° 3D WebGL lobby, 4 animated sky environments, security maze gates, nearest-target auto-aim, and realistic first-person weapons.

## What's Included
- **Target Visibility & Compass**: 5 active target glyphs per maze with tactical corner brackets, radar beacons, and a live directional distance compass.
- **Per-Symbol Countdown (25s)**: Each symbol has a live timer and automatically rotates to a new distinct random symbol when time expires or when neutralized.
- **Auto-Run Button**: Click **Auto-Run** once to sprint forward automatically without holding any movement keys.
- **Nearest-Target Auto-Aim**: Automatically locks onto the nearest visible target glyph (toggleable with `C` or the HUD button).
- **360° Interactive 3D Lobby Character**: Drag-to-spin WebGL 3D tactical operator with full 360° detail, auto-spin toggle, angle display, and equipped 3D weapon preview.
- **4 Animated Lobby Skies**: Switch live between **Dramatic Sunset**, **Starry Night**, **Stormy Dusk** (with lightning & rain), and **Bright Daylight** (with moving clouds).
- **Maze Security Gates (Open / Close)**: Corridor blast doors start closed each match. Open or close them anytime with `G` or the on-screen **Open Gate / Close Gate** buttons—opened gates remain open for that entire match (no timer) and reset to closed on every new game.
- **Realistic First-Person Weapons & Gloved Hands**: Upgraded angled FPS viewmodels with brushed steel shading, optics, gloved hands, forearm sleeves, walking sway, and muzzle flash.

## Deploy to GitHub Pages
1. Create a GitHub repository (either `<username>.github.io` or any project repo name) and push all files from this folder to `main`.
2. In GitHub, open **Settings -> Pages**.
3. Under **Build and deployment -> Source**, select **GitHub Actions**.
4. Push to `main` (or manually trigger **Actions -> Deploy GLYPH OPS to GitHub Pages**).
5. Your live website URL will appear under **Settings -> Pages** once the workflow completes.

## Local Development
```bash
pnpm install
pnpm dev
```
To test the static export locally:
```bash
pnpm build
```
Static output is generated in `./out`.
