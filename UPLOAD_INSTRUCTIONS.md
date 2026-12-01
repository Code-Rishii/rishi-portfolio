# Rishi Portfolio — Realistic Human Lobby Character Pack (v2)

## What Was Fixed in v2
1. **Manual Rotation Only:** Automatic 360° spinning is turned OFF when the site opens. The character starts facing forward at 0° and only rotates when the player drags it (mouse or touch) or clicks the rotate buttons.
2. **Realistic 3D Human Character:** Replaced the blocky robot with a real rigged 3D human tactical character (`Soldier.glb`) loaded via Three.js `GLTFLoader` with its built-in realistic `Idle` breathing animation and 3-point lighting synced to SUNSET / NIGHT / STORM / DAYLIGHT.

## How to Upload to GitHub
1. Extract this ZIP file on your computer first (GitHub does not auto-extract ZIP files).
2. Open your repository (`Code-Rishii/rishi-portfolio`) -> click **Add file -> Upload files**.
3. Upload the extracted `components` and `public` folders and click **Commit changes**.
4. In your main lobby page inside `app/` or `components/`, make sure you render `LobbyCharacter` in place of the old blocky robot component.
5. Wait 1–2 minutes for GitHub Actions to finish deploying, then refresh your live site.
