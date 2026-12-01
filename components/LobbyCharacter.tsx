"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type LobbyTheme = "sunset" | "night" | "storm" | "daylight";

// Free MIT-licensed realistic rigged 3D human tactical character with built-in Idle animation
const DEFAULT_HUMAN_MODEL_URL =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@dev/examples/models/gltf/Soldier.glb";

interface LobbyCharacterProps {
  /** Lighting preset matching the lobby header buttons */
  theme?: LobbyTheme;
  /**
   * URL to any rigged .glb 3D human model.
   * Defaults to the free realistic Soldier.glb human character.
   * You can replace it with "/rishi-portfolio/models/character.glb" after uploading your own.
   */
  modelUrl?: string;
  /** Optional wrapper CSS classes */
  className?: string;
}

const THEME_LIGHTING: Record<
  LobbyTheme,
  {
    key: number;
    keyIntensity: number;
    rim: number;
    rimIntensity: number;
    sky: number;
    ground: number;
  }
> = {
  sunset: {
    key: 0xffb478,
    keyIntensity: 2.6,
    rim: 0x38bdf8,
    rimIntensity: 1.9,
    sky: 0xffcfa3,
    ground: 0x1e1b2e,
  },
  night: {
    key: 0x8ab4ff,
    keyIntensity: 1.9,
    rim: 0x22d3ee,
    rimIntensity: 2.3,
    sky: 0x1e293b,
    ground: 0x090d16,
  },
  storm: {
    key: 0x94a3b8,
    keyIntensity: 2.1,
    rim: 0x67e8f9,
    rimIntensity: 2.0,
    sky: 0x475569,
    ground: 0x0f172a,
  },
  daylight: {
    key: 0xfff7ed,
    keyIntensity: 2.7,
    rim: 0x60a5fa,
    rimIntensity: 1.3,
    sky: 0xe0f2fe,
    ground: 0x334155,
  },
};

export default function LobbyCharacter({
  theme = "sunset",
  modelUrl = DEFAULT_HUMAN_MODEL_URL,
  className = "",
}: LobbyCharacterProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Manual rotation ONLY by default — character faces forward and waits for player drag
  const [autoRotate, setAutoRotate] = useState(false);
  const [angleDeg, setAngleDeg] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const autoRotateRef = useRef(false);
  const targetRotationYRef = useRef(0);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isDisposed = false;
    setIsLoading(true);
    setLoadError(null);

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 520;

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 50);
    camera.position.set(0, 1.35, 3.85);
    camera.lookAt(0, 1.0, 0);

    // Transparent WebGLRenderer so the sunset/skyline lobby background shines through
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // 3-Point Studio Lighting synced to lobby theme
    const preset = THEME_LIGHTING[theme] ?? THEME_LIGHTING.sunset;

    const hemiLight = new THREE.HemisphereLight(preset.sky, preset.ground, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(preset.key, preset.keyIntensity);
    keyLight.position.set(3.2, 5.2, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(preset.rim, preset.rimIntensity);
    rimLight.position.set(-3.8, 3.6, -4.2);
    scene.add(rimLight);

    const underFill = new THREE.PointLight(0x22d3ee, 0.9, 6);
    underFill.position.set(0, 0.2, 1.2);
    scene.add(underFill);

    // Lobby Hex Pedestal
    const pedestalGroup = new THREE.Group();

    const outerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.08, 0.1, 6),
      new THREE.MeshStandardMaterial({
        color: 0x3b2d68,
        roughness: 0.45,
        metalness: 0.5,
      })
    );
    outerPad.position.y = -0.06;
    outerPad.receiveShadow = true;
    pedestalGroup.add(outerPad);

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.78, 36),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.002;
    pedestalGroup.add(glowRing);

    const innerDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.02, 36),
      new THREE.MeshStandardMaterial({
        color: 0x0e7490,
        emissive: 0x0891b2,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.4,
      })
    );
    innerDisk.position.y = -0.01;
    innerDisk.receiveShadow = true;
    pedestalGroup.add(innerDisk);

    scene.add(pedestalGroup);

    // Pivot group — starts at 0° facing straight toward camera
    const characterPivot = new THREE.Group();
    characterPivot.rotation.y = targetRotationYRef.current;
    scene.add(characterPivot);

    // Load realistic rigged 3D human character (.glb)
    let mixer: THREE.AnimationMixer | null = null;
    const loader = new GLTFLoader();
    loader.setCrossOrigin("anonymous");

    loader.load(
      modelUrl,
      (gltf) => {
        if (isDisposed) return;

        const model = gltf.scene;

        // Soldier.glb faces -Z by default; rotate 180° so the human faces forward toward camera
        if (modelUrl.toLowerCase().includes("soldier.glb")) {
          model.rotation.y = Math.PI;
        }

        // Normalize height to ~1.85 units and place feet cleanly on top of the pedestal (y = 0)
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const scale = size.y > 0 ? 1.85 / size.y : 1;
        model.scale.setScalar(scale);

        const groundedBox = new THREE.Box3().setFromObject(model);
        const center = groundedBox.getCenter(new THREE.Vector3());
        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y = -groundedBox.min.y;

        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        characterPivot.add(model);

        // Play the realistic human Idle breathing animation
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const idleClip =
            gltf.animations.find((clip) =>
              clip.name.toLowerCase().includes("idle")
            ) ?? gltf.animations[0];
          mixer.clipAction(idleClip).play();
        }

        setIsLoading(false);
      },
      undefined,
      () => {
        if (isDisposed) return;
        setIsLoading(false);
        setLoadError("Could not load 3D human model. Check your internet connection or model URL.");
      }
    );

    // Manual Pointer/Touch Drag Rotation (ONLY moves when the player drags)
    let isDragging = false;
    let lastClientX = 0;

    const canvas = renderer.domElement;
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastClientX = e.clientX;
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - lastClientX;
      lastClientX = e.clientX;
      targetRotationYRef.current += deltaX * 0.011;
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // Responsive Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let lastDisplayedDeg = -1;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      // Never spin automatically unless the player manually clicks the 360° toggle ON
      if (autoRotateRef.current && !isDragging) {
        targetRotationYRef.current += delta * 0.65;
      }

      // Smooth inertial damping toward the player's dragged angle
      characterPivot.rotation.y +=
        (targetRotationYRef.current - characterPivot.rotation.y) * 0.12;

      const normalized =
        (((Math.round((characterPivot.rotation.y * 180) / Math.PI) % 360) + 360) % 360);
      if (normalized !== lastDisplayedDeg) {
        lastDisplayedDeg = normalized;
        setAngleDeg(normalized);
      }

      // Advance realistic human Idle animation
      if (mixer) {
        mixer.update(delta);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [theme, modelUrl]);

  const nudgeRotation = (degrees: number) => {
    targetRotationYRef.current += (degrees * Math.PI) / 180;
  };

  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${className}`}>
      {/* 3D Viewport */}
      <div ref={containerRef} className="relative w-full h-[460px] md:h-[520px]">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="px-3 py-1.5 rounded-full bg-slate-900/80 border border-cyan-400/40 text-xs tracking-wider uppercase text-cyan-300">
              Loading Operator...
            </span>
          </div>
        )}
        {loadError && (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
            <span className="px-3 py-2 rounded-lg bg-red-950/80 border border-red-400/40 text-xs text-red-200">
              {loadError}
            </span>
          </div>
        )}
      </div>

      {/* Bottom 360° Manual Control Bar */}
      <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-slate-900/80 border border-cyan-500/30 backdrop-blur-md text-xs text-slate-200 -mt-6 z-10">
        <button
          type="button"
          onClick={() => nudgeRotation(-45)}
          className="px-2 py-0.5 rounded hover:bg-white/10 transition"
          aria-label="Rotate Left"
        >
          ⟲
        </button>

        <button
          type="button"
          onClick={() => setAutoRotate((prev) => !prev)}
          className={`px-2.5 py-0.5 rounded font-semibold transition ${
            autoRotate
              ? "bg-cyan-500/30 text-cyan-300 border border-cyan-400/60"
              : "bg-slate-800 text-slate-400 border border-slate-700"
          }`}
        >
          360° {autoRotate ? "ON" : "OFF"}
        </button>

        <span className="font-mono text-amber-300 min-w-[36px] text-center">
          {angleDeg}°
        </span>

        <button
          type="button"
          onClick={() => nudgeRotation(45)}
          className="px-2 py-0.5 rounded hover:bg-white/10 transition"
          aria-label="Rotate Right"
        >
          ⟳
        </button>
      </div>

      <p className="mt-1.5 text-[11px] tracking-[0.2em] uppercase text-slate-300/80">
        Drag character to rotate 360°
      </p>
    </div>
  );
}
