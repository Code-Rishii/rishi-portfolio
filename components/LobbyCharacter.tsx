"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type LobbyTheme = "sunset" | "night" | "storm" | "daylight";

interface LobbyCharacterProps {
  /** Lighting preset matching the top lobby selector */
  theme?: LobbyTheme;
  /**
   * Optional path to a custom rigged .glb 3D character model.
   * Example: "/rishi-portfolio/models/character.glb"
   * If omitted or if loading fails, the built-in realistic tactical operator is rendered.
   */
  modelUrl?: string;
  /** Optional extra Tailwind / CSS classes for the container */
  className?: string;
}

const THEME_LIGHTING: Record<
  LobbyTheme,
  { key: number; keyIntensity: number; rim: number; rimIntensity: number; sky: number; ground: number }
> = {
  sunset: {
    key: 0xffb478,
    keyIntensity: 2.5,
    rim: 0x38bdf8,
    rimIntensity: 1.8,
    sky: 0xffcfa3,
    ground: 0x1e1b2e,
  },
  night: {
    key: 0x8ab4ff,
    keyIntensity: 1.8,
    rim: 0x22d3ee,
    rimIntensity: 2.2,
    sky: 0x1e293b,
    ground: 0x090d16,
  },
  storm: {
    key: 0x94a3b8,
    keyIntensity: 2.0,
    rim: 0x67e8f9,
    rimIntensity: 2.0,
    sky: 0x475569,
    ground: 0x0f172a,
  },
  daylight: {
    key: 0xfff7ed,
    keyIntensity: 2.6,
    rim: 0x60a5fa,
    rimIntensity: 1.3,
    sky: 0xe0f2fe,
    ground: 0x334155,
  },
};

/**
 * Builds a realistic, human-proportioned tactical operator with PBR materials,
 * contoured armor plates, tactical helmet + visor, and a sculpted Pulse Rifle.
 */
function buildTacticalOperator(): {
  root: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  weaponGroup: THREE.Group;
} {
  const root = new THREE.Group();

  // --- PBR Materials ---
  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.85,
    metalness: 0.08,
  });

  const darkUnderMat = new THREE.MeshStandardMaterial({
    color: 0x131722,
    roughness: 0.78,
    metalness: 0.15,
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x2a3142,
    roughness: 0.38,
    metalness: 0.65,
  });

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x3b4456,
    roughness: 0.3,
    metalness: 0.82,
  });

  const pouchMat = new THREE.MeshStandardMaterial({
    color: 0x242a36,
    roughness: 0.9,
    metalness: 0.05,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x11141b,
    roughness: 0.62,
    metalness: 0.2,
  });

  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const glowCyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.3,
  });

  const accentPurpleMat = new THREE.MeshStandardMaterial({
    color: 0x5b3fd6,
    roughness: 0.4,
    metalness: 0.55,
  });

  const enableShadow = (mesh: THREE.Object3D) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // --- Legs & Boots (athletic combat stance) ---
  const createLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.17, 0.94, side === -1 ? 0.03 : -0.04);
    leg.rotation.y = side * -0.08;

    // Thigh
    const thigh = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.32, 10, 18), fabricMat)
    );
    thigh.position.set(0, -0.22, 0.01);
    thigh.rotation.x = side === -1 ? -0.06 : 0.04;
    leg.add(thigh);

    // Tactical thigh holster / strap
    const thighRig = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.108, 0.14, 18), pouchMat)
    );
    thighRig.position.set(0, -0.22, 0.01);
    leg.add(thighRig);

    // Sculpted knee pad
    const kneePad = enableShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), armorMat)
    );
    kneePad.scale.set(1.05, 1.15, 0.72);
    kneePad.position.set(0, -0.45, 0.075);
    leg.add(kneePad);

    // Calf / shin
    const shin = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.32, 10, 18), darkUnderMat)
    );
    shin.position.set(0, -0.66, -0.01);
    leg.add(shin);

    // Shin armor greave
    const greave = enableShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.086, 0.072, 0.28, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
        armorMat
      )
    );
    greave.position.set(0, -0.66, 0.02);
    leg.add(greave);

    // Combat boot
    const bootUpper = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.085, 0.13, 16), bootMat)
    );
    bootUpper.position.set(0, -0.84, 0);
    leg.add(bootUpper);

    const bootFoot = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 8, 14), bootMat)
    );
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.scale.set(1.1, 1.0, 0.78);
    bootFoot.position.set(0, -0.895, 0.065);
    leg.add(bootFoot);

    const bootSole = enableShadow(
      new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.27), gunmetalMat)
    );
    bootSole.position.set(0, -0.925, 0.055);
    leg.add(bootSole);

    return leg;
  };

  root.add(createLeg(-1));
  root.add(createLeg(1));

  // --- Pelvis & Utility Belt ---
  const pelvis = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.18, 20), fabricMat)
  );
  pelvis.scale.set(1.15, 1, 0.78);
  pelvis.position.set(0, 0.98, 0);
  root.add(pelvis);

  const belt = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.228, 0.075, 22), bootMat)
  );
  belt.scale.set(1.15, 1, 0.8);
  belt.position.set(0, 1.05, 0);
  root.add(belt);

  const buckle = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.068, 0.045), gunmetalMat)
  );
  buckle.position.set(0, 1.05, 0.185);
  root.add(buckle);

  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const angle = i * 0.48;
    const pouch = enableShadow(
      new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.055), pouchMat)
    );
    pouch.position.set(Math.sin(angle) * 0.25, 1.04, Math.cos(angle) * 0.185);
    pouch.rotation.y = angle;
    root.add(pouch);
  }

  // --- Upper Body Group (animated with subtle breathing) ---
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 1.06, 0);
  root.add(upperBody);

  // Tapered athletic torso
  const torso = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.195, 0.52, 24), fabricMat)
  );
  torso.scale.set(1.12, 1, 0.76);
  torso.position.set(0, 0.28, 0);
  upperBody.add(torso);

  // Tactical plate carrier (front & back ballistic plates)
  const chestPlate = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.22, 0.4, 20), armorMat)
  );
  chestPlate.scale.set(1.08, 1, 0.82);
  chestPlate.position.set(0, 0.31, 0.01);
  upperBody.add(chestPlate);

  // Upper pectoral armor ridge
  const pecArmor = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.12), gunmetalMat)
  );
  pecArmor.position.set(0, 0.4, 0.165);
  pecArmor.rotation.x = -0.15;
  upperBody.add(pecArmor);

  // Glowing tactical chest status core
  const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.02), glowCyanMat);
  chestCore.position.set(0, 0.42, 0.225);
  upperBody.add(chestCore);

  // Magazine pouches on front rig
  for (let i = -1; i <= 1; i++) {
    const magPouch = enableShadow(
      new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.055), pouchMat)
    );
    magPouch.position.set(i * 0.105, 0.22, 0.215);
    upperBody.add(magPouch);
  }

  // Tactical backpack / exo-thruster unit on back
  const packBody = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.16), armorMat)
  );
  packBody.position.set(0, 0.33, -0.22);
  upperBody.add(packBody);

  const packAccent = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.04), accentPurpleMat)
  );
  packAccent.position.set(0, 0.34, -0.295);
  upperBody.add(packAccent);

  for (const side of [-1, 1]) {
    const cell = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.11, 6, 10), glowCyanMat);
    cell.position.set(side * 0.065, 0.35, -0.32);
    upperBody.add(cell);

    const nozzle = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.07, 14), gunmetalMat)
    );
    nozzle.position.set(side * 0.085, 0.12, -0.23);
    upperBody.add(nozzle);
  }

  // Collar / neck guard
  const collar = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 0.09, 18), darkUnderMat)
  );
  collar.position.set(0, 0.56, 0);
  upperBody.add(collar);

  // --- Head & Tactical Helmet ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.01);
  upperBody.add(headGroup);

  const neck = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 16), darkUnderMat)
  );
  neck.position.set(0, 0.02, 0);
  headGroup.add(neck);

  // Helmet shell (sculpted dome)
  const helmetDome = enableShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.148, 28, 22), armorMat)
  );
  helmetDome.scale.set(0.96, 1.05, 1.08);
  helmetDome.position.set(0, 0.15, 0);
  headGroup.add(helmetDome);

  // Tactical chin / mandible guard
  const mandible = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.11, 20), gunmetalMat)
  );
  mandible.scale.set(0.95, 1, 1.08);
  mandible.position.set(0, 0.085, 0.035);
  headGroup.add(mandible);

  // Curved reflective panoramic visor
  const visor = enableShadow(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 24, 16, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.32, Math.PI * 0.28),
      visorMat
    )
  );
  visor.rotation.y = Math.PI * 0.5; // face +Z
  visor.position.set(0, 0.145, 0.025);
  headGroup.add(visor);

  // Helmet top rail & tactical beacon
  const topRail = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.03, 0.2), gunmetalMat)
  );
  topRail.position.set(0, 0.295, -0.01);
  headGroup.add(topRail);

  const nvgMount = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.045), gunmetalMat)
  );
  nvgMount.position.set(0, 0.245, 0.145);
  headGroup.add(nvgMount);

  const nvgLens = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12), glowCyanMat);
  nvgLens.rotation.x = Math.PI / 2;
  nvgLens.position.set(0, 0.245, 0.17);
  headGroup.add(nvgLens);

  // Ear comms headset
  for (const side of [-1, 1]) {
    const earCup = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 16), gunmetalMat)
    );
    earCup.rotation.z = Math.PI / 2;
    earCup.position.set(side * 0.145, 0.135, -0.01);
    headGroup.add(earCup);

    const earLed = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 10), glowCyanMat);
    earLed.position.set(side * 0.165, 0.135, 0.01);
    headGroup.add(earLed);
  }

  // --- Arms (positioned to grip the Pulse Rifle in a combat-ready stance) ---
  const createArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.31, 0.46, 0);

    // Sculpted shoulder pauldron
    const pauldron = enableShadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
        armorMat
      )
    );
    pauldron.rotation.z = side * -0.45;
    pauldron.position.set(side * 0.02, 0.02, 0);
    arm.add(pauldron);

    const shoulderStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.055, 0.065), glowCyanMat);
    shoulderStrip.position.set(side * 0.105, 0.01, 0.02);
    arm.add(shoulderStrip);

    // Upper arm
    const upperArm = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.21, 8, 14), fabricMat)
    );
    upperArm.position.set(side * 0.03, -0.14, 0.06);
    upperArm.rotation.x = -0.35;
    upperArm.rotation.z = side * 0.12;
    arm.add(upperArm);

    // Elbow pad
    const elbow = enableShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), gunmetalMat)
    );
    elbow.position.set(side * 0.05, -0.26, 0.12);
    arm.add(elbow);

    // Forearm angled inward to hold rifle
    const forearm = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.21, 8, 14), armorMat)
    );
    if (side === 1) {
      // Right trigger arm
      forearm.position.set(-0.04, -0.27, 0.25);
      forearm.rotation.x = Math.PI * 0.44;
      forearm.rotation.z = 0.42;
    } else {
      // Left support arm reaching forward along rifle handguard
      forearm.position.set(0.14, -0.27, 0.28);
      forearm.rotation.x = Math.PI * 0.42;
      forearm.rotation.z = -0.68;
    }
    arm.add(forearm);

    // Tactical gloved hand
    const hand = enableShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), bootMat)
    );
    hand.position.set(side === 1 ? -0.12 : 0.25, -0.28, 0.35);
    arm.add(hand);

    return arm;
  };

  upperBody.add(createArm(-1));
  upperBody.add(createArm(1));

  // --- Sculpted Pulse Rifle ---
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.04, 0.19, 0.34);
  weaponGroup.rotation.y = -0.45;
  weaponGroup.rotation.z = 0.08;
  upperBody.add(weaponGroup);

  const receiver = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.44), gunmetalMat)
  );
  weaponGroup.add(receiver);

  const handguard = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.28), armorMat)
  );
  handguard.position.set(0, 0.01, 0.32);
  weaponGroup.add(handguard);

  const barrel = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.26, 12), bootMat)
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.018, 0.52);
  weaponGroup.add(barrel);

  const muzzle = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.06, 12), gunmetalMat)
  );
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.018, 0.65);
  weaponGroup.add(muzzle);

  // Glowing pulse rail strips
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.26), glowCyanMat);
    rail.position.set(side * 0.036, 0.02, 0.31);
    weaponGroup.add(rail);
  }

  // Stock
  const stock = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.12, 0.22), bootMat)
  );
  stock.position.set(0, -0.015, -0.3);
  weaponGroup.add(stock);

  // Magazine
  const mag = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.075), bootMat)
  );
  mag.position.set(0, -0.12, 0.08);
  mag.rotation.x = 0.18;
  weaponGroup.add(mag);

  // Holographic scope
  const scopeBase = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.12), gunmetalMat)
  );
  scopeBase.position.set(0, 0.085, 0.02);
  weaponGroup.add(scopeBase);

  const scopeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.01), glowCyanMat);
  scopeGlass.position.set(0, 0.088, 0.082);
  weaponGroup.add(scopeGlass);

  return { root, upperBody, headGroup, weaponGroup };
}

export default function LobbyCharacter({
  theme = "sunset",
  modelUrl,
  className = "",
}: LobbyCharacterProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Auto-rotate starts OFF so the character faces forward and ONLY turns when the user drags it
  const [autoRotate, setAutoRotate] = useState(false);
  const [angleDeg, setAngleDeg] = useState(0);

  const autoRotateRef = useRef(false);
  const targetRotationYRef = useRef(0);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 520;

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 1.38, 4.15);
    camera.lookAt(0, 1.05, 0);

    // Renderer (transparent background to blend with the lobby sunset/skyline)
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // 3-Point Studio Lighting matched to lobby theme
    const preset = THEME_LIGHTING[theme] ?? THEME_LIGHTING.sunset;

    const hemiLight = new THREE.HemisphereLight(preset.sky, preset.ground, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(preset.key, preset.keyIntensity);
    keyLight.position.set(3.5, 5.5, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(preset.rim, preset.rimIntensity);
    rimLight.position.set(-4.0, 3.8, -4.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x38bdf8, 0.85, 8);
    fillLight.position.set(0, 0.25, 1.6);
    scene.add(fillLight);

    // Pedestal Group (stays grounded while character rotates smoothly on top)
    const pedestalGroup = new THREE.Group();
    const outerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.08, 0.1, 6),
      new THREE.MeshStandardMaterial({ color: 0x3b2d68, roughness: 0.45, metalness: 0.5 })
    );
    outerPad.position.y = -0.06;
    outerPad.receiveShadow = true;
    pedestalGroup.add(outerPad);

    const innerGlowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.78, 36),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
    );
    innerGlowRing.rotation.x = -Math.PI / 2;
    innerGlowRing.position.y = 0.002;
    pedestalGroup.add(innerGlowRing);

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

    // Character Pivot Group (facing front: rotation.y = 0)
    const characterPivot = new THREE.Group();
    characterPivot.rotation.y = targetRotationYRef.current;
    scene.add(characterPivot);

    let proceduralRig: ReturnType<typeof buildTacticalOperator> | null = null;
    let mixer: THREE.AnimationMixer | null = null;

    const mountProceduralFallback = () => {
      proceduralRig = buildTacticalOperator();
      characterPivot.add(proceduralRig.root);
    };

    if (modelUrl) {
      const loader = new GLTFLoader();
      loader.load(
        modelUrl,
        (gltf) => {
          const model = gltf.scene;
          // Auto-scale loaded GLB to roughly 1.85 units tall and stand on y = 0
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const scale = size.y > 0 ? 1.85 / size.y : 1;
          model.scale.setScalar(scale);

          const scaledBox = new THREE.Box3().setFromObject(model);
          model.position.y = -scaledBox.min.y;

          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });

          characterPivot.add(model);

          if (gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            mixer.clipAction(gltf.animations[0]).play();
          }
        },
        undefined,
        () => {
          // If custom GLB is missing or fails to load, gracefully display the sculpted operator
          mountProceduralFallback();
        }
      );
    } else {
      mountProceduralFallback();
    }

    // --- Manual Drag Rotation (Mouse + Touch) ---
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

    // Responsive Resize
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
      const elapsed = clock.getElapsedTime();

      // Only spin automatically if the user explicitly turned the 360° toggle ON
      if (autoRotateRef.current && !isDragging) {
        targetRotationYRef.current += delta * 0.65;
      }

      // Smooth inertial damping toward the user's dragged angle
      characterPivot.rotation.y +=
        (targetRotationYRef.current - characterPivot.rotation.y) * 0.12;

      // Update live degree readout without excessive React re-renders
      const normalized =
        (((Math.round((characterPivot.rotation.y * 180) / Math.PI) % 360) + 360) % 360);
      if (normalized !== lastDisplayedDeg) {
        lastDisplayedDeg = normalized;
        setAngleDeg(normalized);
      }

      // Realistic idle breathing & micro-sway while standing still
      if (proceduralRig) {
        proceduralRig.upperBody.position.y = 1.06 + Math.sin(elapsed * 2.1) * 0.012;
        proceduralRig.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.08;
        proceduralRig.headGroup.rotation.x = Math.sin(elapsed * 1.4) * 0.025;
        proceduralRig.weaponGroup.rotation.x = Math.sin(elapsed * 2.1) * 0.02;
      }

      if (mixer) {
        mixer.update(delta);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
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
      <div ref={containerRef} className="w-full h-[460px] md:h-[520px]" />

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
