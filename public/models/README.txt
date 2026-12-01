CUSTOM 3D HUMAN CHARACTERS (.glb)
==================================

By default, components/LobbyCharacter.tsx automatically loads a free realistic
rigged 3D human character (Soldier.glb) with a built-in Idle breathing animation.

To swap in your own custom human character later:
1. Download or generate any free rigged .glb human model (e.g., from Mixamo,
   Sketchfab, or Renderpeople).
2. Save it in this folder as:
   public/models/character.glb
3. Pass modelUrl="/rishi-portfolio/models/character.glb" to <LobbyCharacter />.
