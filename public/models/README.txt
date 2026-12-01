HOW TO ADD AN EVEN MORE REALISTIC 3D CHARACTER (.glb)
====================================================

1. Download any free rigged tactical soldier or sci-fi character in .glb format
   from Sketchfab (filter: Downloadable + Free + glTF) or Mixamo.

2. Rename the downloaded file to:
   character.glb

3. Upload it into this exact folder in your repository:
   public/models/character.glb

4. Pass the modelUrl prop in your lobby page:
   <LobbyCharacter theme={activeTheme} modelUrl="/rishi-portfolio/models/character.glb" />

If no .glb file is uploaded yet, LobbyCharacter automatically renders the built-in
sculpted tactical operator with PBR armor, visor, Pulse Rifle, and breathing animation.
