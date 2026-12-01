# Rishi Portfolio — Lobby Character & GitHub Pages Update Pack

This ZIP contains all ready-to-upload files from our setup:

## Included Files
- `next.config.mjs` — Next.js static export configuration for GitHub Pages (`/rishi-portfolio`).
- `.github/workflows/deploy.yml` — Automated GitHub Actions build & deploy workflow.
- `components/LobbyCharacter.tsx` — Drop-in realistic 3D tactical operator lobby component with **manual drag-only rotation** (`autoRotate` starts `OFF`), smooth inertia, subtle idle breathing, 3-point theme lighting (`sunset`, `night`, `storm`, `daylight`), and automatic `.glb` model loader support.
- `public/models/README.txt` — Instructions for optionally dropping in a custom Sketchfab/Mixamo `character.glb` file.
- `V0_PROMPT.txt` — Copy-paste prompt if you also want to apply the changes inside v0.

## How to Upload to GitHub
1. **Unzip** `rishi-portfolio-lobby-update.zip` on your computer first (GitHub does not auto-extract `.zip` files).
2. Open your repository (`Code-Rishii/rishi-portfolio`) on GitHub and click **Add file -> Upload files**.
3. Drag and drop `next.config.mjs`, the `components` folder, and the `public` folder onto the upload area, then click **Commit changes**.
   - *Note:* If GitHub already has `.github/workflows/deploy.yml` working from your first deploy, you do not need to re-upload it.
4. In your main lobby file inside `app/` or `components/`, replace your old blocky character component with:

```tsx
import LobbyCharacter from "@/components/LobbyCharacter";

// Inside your lobby JSX:
<LobbyCharacter theme="sunset" />
```

*(Pass your current lobby weather/time state to `theme` — `"sunset" | "night" | "storm" | "daylight"` — so the 3D lighting updates automatically when you switch modes.)*
