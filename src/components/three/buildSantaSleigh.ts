import * as THREE from 'three';

export interface ReindeerRig {
  group: THREE.Group;
  neckPivot: THREE.Group;
  legs: {
    hip: THREE.Group;
    phaseOffset: number;
    isFront: boolean;
    isLeft: boolean;
  }[];
  phaseOffset: number;
  baseLocalPos: THREE.Vector3;
  isLead: boolean;
}

export interface SantaRig {
  group: THREE.Group;
  headPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  hatTipPivot: THREE.Group;
  leftHandAnchor: THREE.Object3D;
}

export interface SantaSleighRig {
  root: THREE.Group;
  sleighGroup: THREE.Group;
  santa: SantaRig;
  reindeer: ReindeerRig[];
  reinLines: THREE.Mesh[];
  runnerLeftAnchor: THREE.Object3D;
  runnerRightAnchor: THREE.Object3D;
  dropOriginAnchor: THREE.Object3D;
  lanternHalo: THREE.Sprite;
  rudolphHalo: THREE.Sprite;
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  textures: THREE.Texture[];
  dispose: () => void;
}

export interface GiftColorScheme {
  body: number;
  lid: number;
  ribbon: number;
}

export const GIFT_SCHEMES: readonly GiftColorScheme[] = [
  { body: 0xb91c1c, lid: 0xdc2626, ribbon: 0xfacc15 },
  { body: 0x047857, lid: 0x059669, ribbon: 0xfde047 },
  { body: 0x0369a1, lid: 0x0ea5e9, ribbon: 0xf8fafc },
  { body: 0x9f1239, lid: 0xe11d48, ribbon: 0xfef3c7 },
  { body: 0x1d4ed8, lid: 0x3b82f6, ribbon: 0xfde047 },
  { body: 0xb45309, lid: 0xd97706, ribbon: 0xef4444 },
];

function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  return createCanvasTexture(
    64,
    64,
    (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.22, 'rgba(255, 248, 220, 0.9)');
      grad.addColorStop(0.55, 'rgba(255, 220, 140, 0.25)');
      grad.addColorStop(1, 'rgba(255, 200, 100, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    THREE.SRGBColorSpace,
    1
  );
}

function createCrimsonLacquerTexture(anisotropy: number): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    128,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#dc2626');
      grad.addColorStop(0.45, '#a81818');
      grad.addColorStop(1, '#681116');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Gold decorative filigree pinstripes
      ctx.strokeStyle = '#fbcf4a';
      ctx.lineWidth = 3;
      ctx.strokeRect(7, 9, w - 14, h - 18);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(12, 14, w - 24, h - 28);

      // Ornamental diamond motifs
      ctx.fillStyle = '#facc15';
      for (let i = 1; i <= 5; i++) {
        const x = (i / 6) * w;
        const y = h * 0.5;
        ctx.beginPath();
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x + 6, y);
        ctx.lineTo(x, y + 7);
        ctx.lineTo(x - 6, y);
        ctx.closePath();
        ctx.fill();
      }
    },
    THREE.SRGBColorSpace,
    anisotropy
  );
}

function createWalnutTexture(anisotropy: number): THREE.CanvasTexture {
  return createCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(0, 0, w, h);
      for (let p = 0; p < 6; p++) {
        const y = (p / 6) * h;
        ctx.fillStyle = p % 2 === 0 ? '#5c3118' : '#3d1e0e';
        ctx.fillRect(0, y, w, h / 6 - 1);
      }
    },
    THREE.SRGBColorSpace,
    anisotropy
  );
}

function createGiftWrapTexture(bodyHex: number, anisotropy: number): THREE.CanvasTexture {
  const base = new THREE.Color(bodyHex);
  const lighter = base.clone().offsetHSL(0, -0.04, 0.08);
  return createCanvasTexture(
    64,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = `#${base.getHexString()}`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `#${lighter.getHexString()}`;
      ctx.globalAlpha = 0.28;
      for (let i = -w; i < w * 2; i += 24) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 10, 0);
        ctx.lineTo(i + 10 - h, h);
        ctx.lineTo(i - h, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    THREE.SRGBColorSpace,
    anisotropy
  );
}

export function createGiftBox3D(
  scheme: GiftColorScheme,
  size: number,
  anisotropy = 4
): {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
} {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const wrapTex = createGiftWrapTexture(scheme.body, anisotropy);
  textures.push(wrapTex);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: wrapTex,
    roughness: 0.36,
    metalness: 0.14,
  });
  const lidMat = new THREE.MeshStandardMaterial({
    color: scheme.lid,
    roughness: 0.32,
    metalness: 0.16,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: scheme.ribbon,
    roughness: 0.26,
    metalness: 0.42,
    emissive: new THREE.Color(scheme.ribbon),
    emissiveIntensity: 0.14,
  });
  materials.push(bodyMat, lidMat, ribbonMat);

  const bodyGeo = new THREE.BoxGeometry(size, size * 0.82, size);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);
  geometries.push(bodyGeo);

  const lidGeo = new THREE.BoxGeometry(size * 1.07, size * 0.24, size * 1.07);
  const lid = new THREE.Mesh(lidGeo, lidMat);
  lid.position.y = size * 0.42;
  lid.castShadow = true;
  group.add(lid);
  geometries.push(lidGeo);

  const r1Geo = new THREE.BoxGeometry(size * 0.17, size * 0.86, size * 1.03);
  const r2Geo = new THREE.BoxGeometry(size * 1.03, size * 0.86, size * 0.17);
  const rLid1Geo = new THREE.BoxGeometry(size * 0.17, size * 0.27, size * 1.1);
  const rLid2Geo = new THREE.BoxGeometry(size * 1.1, size * 0.27, size * 0.17);
  const r1 = new THREE.Mesh(r1Geo, ribbonMat);
  const r2 = new THREE.Mesh(r2Geo, ribbonMat);
  const rLid1 = new THREE.Mesh(rLid1Geo, ribbonMat);
  rLid1.position.y = size * 0.42;
  const rLid2 = new THREE.Mesh(rLid2Geo, ribbonMat);
  rLid2.position.y = size * 0.42;
  group.add(r1, r2, rLid1, rLid2);
  geometries.push(r1Geo, r2Geo, rLid1Geo, rLid2Geo);

  // Sculpted 3D ribbon bow loops on top
  const loopGeo = new THREE.TorusGeometry(size * 0.16, size * 0.045, 8, 18);
  geometries.push(loopGeo);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    loop.position.set(
      Math.cos(angle) * size * 0.11,
      size * 0.62,
      Math.sin(angle) * size * 0.11
    );
    loop.rotation.y = -angle;
    loop.rotation.x = Math.PI * 0.34;
    loop.scale.set(1, 0.72, 1);
    group.add(loop);
  }
  const knotGeo = new THREE.SphereGeometry(size * 0.085, 10, 10);
  const knot = new THREE.Mesh(knotGeo, ribbonMat);
  knot.position.y = size * 0.56;
  group.add(knot);
  geometries.push(knotGeo);

  return { group, geometries, materials, textures };
}

export function buildSantaSleighRig(maxAnisotropy: number): SantaSleighRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- Procedural PBR Textures ---
  const lacquerTex = createCrimsonLacquerTexture(maxAnisotropy);
  const walnutTex = createWalnutTexture(maxAnisotropy);
  const glowTex = createSoftGlowTexture();
  textures.push(lacquerTex, walnutTex, glowTex);

  // --- Shared PBR Material Palette (distinct roughness & metalness contrast) ---
  const sleighRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: lacquerTex,
      roughness: 0.22,
      metalness: 0.34,
    })
  );
  const sleighInnerRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7a1216,
      roughness: 0.38,
      metalness: 0.18,
    })
  );
  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: walnutTex,
      roughness: 0.72,
      metalness: 0.06,
    })
  );
  const goldBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd24c,
      emissive: new THREE.Color(0x6b4a06),
      emissiveIntensity: 0.24,
      metalness: 0.48,
      roughness: 0.24,
    })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x303642,
      metalness: 0.45,
      roughness: 0.42,
    })
  );
  const velvetRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc21e1e,
      roughness: 0.76,
      metalness: 0.04,
    })
  );
  const seatVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b121b,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const furTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const beardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2c6a0,
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  const cheekMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe87b7b,
      roughness: 0.68,
      metalness: 0.0,
    })
  );
  const leatherDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x201511,
      roughness: 0.44,
      metalness: 0.08,
    })
  );
  const harnessRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b1c1c,
      roughness: 0.46,
      metalness: 0.1,
    })
  );
  const sackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7a5130,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const deerCoatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c5032,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const deerBellyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0b294,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const deerRuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xede0cf,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const antlerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcab08f,
      roughness: 0.64,
      metalness: 0.06,
    })
  );
  const hoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1714,
      roughness: 0.36,
      metalness: 0.12,
    })
  );
  const lanternGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7d6,
      emissive: new THREE.Color(0xffb833),
      emissiveIntensity: 3.4,
      roughness: 0.15,
      metalness: 0.0,
    })
  );
  const rudolphNoseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a52,
      emissive: new THREE.Color(0xff2a1f),
      emissiveIntensity: 4.0,
      roughness: 0.12,
      metalness: 0.1,
    })
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.08,
      metalness: 0.2,
    })
  );

  // Coordinate Convention: +X is forward (flight direction), +Y is up, +Z is sleigh's right side
  const root = new THREE.Group();
  const sleighGroup = new THREE.Group();
  root.add(sleighGroup);

  // =========================================================================
  // 1. SCULPTED VICTORIAN SLEIGH
  // =========================================================================
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-1.35, 0.28);
  sideShape.bezierCurveTo(-1.62, 0.56, -1.68, 1.08, -1.42, 1.38); // High scrolled backrest
  sideShape.bezierCurveTo(-1.28, 1.54, -1.06, 1.48, -0.96, 1.18);
  sideShape.bezierCurveTo(-0.84, 0.85, -0.62, 0.72, -0.25, 0.72); // Driver's waist dip
  sideShape.lineTo(0.45, 0.72);
  sideShape.bezierCurveTo(0.75, 0.72, 0.94, 0.86, 1.18, 1.16); // Classic sweeping prow
  sideShape.bezierCurveTo(1.38, 1.38, 1.58, 1.24, 1.42, 0.94); // Curled tip
  sideShape.bezierCurveTo(1.24, 0.62, 1.12, 0.34, 0.88, 0.22); // Front underbody curve
  sideShape.lineTo(-1.12, 0.22);
  sideShape.bezierCurveTo(-1.25, 0.22, -1.32, 0.24, -1.35, 0.28);

  const sideExtrudeGeo = trackGeo(
    new THREE.ExtrudeGeometry(sideShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.028,
      bevelSegments: 2,
      curveSegments: 14,
    })
  );
  sideExtrudeGeo.computeVertexNormals();

  const sleighHalfWidth = 0.68;
  const leftSide = new THREE.Mesh(sideExtrudeGeo, sleighRedMat);
  leftSide.position.z = -sleighHalfWidth - 0.045;
  leftSide.castShadow = true;
  leftSide.receiveShadow = true;
  const rightSide = new THREE.Mesh(sideExtrudeGeo, sleighRedMat);
  rightSide.position.z = sleighHalfWidth - 0.045;
  rightSide.castShadow = true;
  rightSide.receiveShadow = true;
  sleighGroup.add(leftSide, rightSide);

  // Inner dark crimson side liners for rich interior depth
  const linerGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.56, 0.04));
  const leftLiner = new THREE.Mesh(linerGeo, sleighInnerRedMat);
  leftLiner.position.set(-0.15, 0.52, -sleighHalfWidth + 0.06);
  const rightLiner = new THREE.Mesh(linerGeo, sleighInnerRedMat);
  rightLiner.position.set(-0.15, 0.52, sleighHalfWidth - 0.06);
  sleighGroup.add(leftLiner, rightLiner);

  // Walnut floor decking
  const floorGeo = trackGeo(new THREE.BoxGeometry(2.26, 0.1, sleighHalfWidth * 2 + 0.06));
  const floorMesh = new THREE.Mesh(floorGeo, walnutMat);
  floorMesh.position.set(-0.14, 0.26, 0);
  floorMesh.receiveShadow = true;
  sleighGroup.add(floorMesh);

  // Sweeping curved rear shell connecting both sides
  const rearCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, 0.26, 0),
    new THREE.Vector3(-1.34, 0.55, 0),
    new THREE.Vector3(-1.54, 0.96, 0),
    new THREE.Vector3(-1.42, 1.38, 0),
  ]);
  const rearPts = rearCurve.getPoints(16);
  const rearShellGeo = trackGeo(
    new THREE.BoxGeometry(0.11, 0.16, sleighHalfWidth * 2 + 0.08)
  );
  for (let i = 0; i < rearPts.length - 1; i++) {
    const a = rearPts[i];
    const b = rearPts[i + 1];
    const seg = new THREE.Mesh(rearShellGeo, sleighInnerRedMat);
    seg.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
    seg.rotation.z = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
    sleighGroup.add(seg);
  }

  // Curved front dashboard cowl
  const frontCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.92, 0.24, 0),
    new THREE.Vector3(1.12, 0.55, 0),
    new THREE.Vector3(1.32, 0.88, 0),
    new THREE.Vector3(1.42, 1.18, 0),
  ]);
  const frontPts = frontCurve.getPoints(14);
  const frontSegGeo = trackGeo(
    new THREE.BoxGeometry(0.1, 0.14, sleighHalfWidth * 2 + 0.06)
  );
  for (let i = 0; i < frontPts.length - 1; i++) {
    const a = frontPts[i];
    const b = frontPts[i + 1];
    const seg = new THREE.Mesh(frontSegGeo, sleighRedMat);
    seg.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
    seg.rotation.z = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
    seg.castShadow = true;
    sleighGroup.add(seg);
  }

  // Plush tufted driver's bench seat + backrest cushion
  const benchGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.16, sleighHalfWidth * 1.9));
  const bench = new THREE.Mesh(benchGeo, seatVelvetMat);
  bench.position.set(-0.22, 0.52, 0);
  sleighGroup.add(bench);

  const benchBaseGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.24, sleighHalfWidth * 1.88));
  const benchBase = new THREE.Mesh(benchBaseGeo, walnutMat);
  benchBase.position.set(-0.22, 0.36, 0);
  sleighGroup.add(benchBase);

  const seatBackGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.44, sleighHalfWidth * 1.88));
  const seatBack = new THREE.Mesh(seatBackGeo, seatVelvetMat);
  seatBack.position.set(-0.5, 0.72, 0);
  seatBack.rotation.z = 0.22;
  sleighGroup.add(seatBack);

  // Sweeping forged gold brass runners (TubeGeometry)
  const makeRunnerCurve = (z: number) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.58, 0.05, z),
      new THREE.Vector3(-1.32, -0.02, z),
      new THREE.Vector3(-0.6, -0.04, z),
      new THREE.Vector3(0.35, -0.04, z),
      new THREE.Vector3(1.18, 0.0, z),
      new THREE.Vector3(1.62, 0.24, z),
      new THREE.Vector3(1.76, 0.56, z),
      new THREE.Vector3(1.58, 0.74, z),
      new THREE.Vector3(1.38, 0.64, z),
    ]);

  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.3, 10));
  const crossbarGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, sleighHalfWidth * 2.15, 10));
  crossbarGeo.rotateX(Math.PI / 2);

  [-sleighHalfWidth - 0.05, sleighHalfWidth + 0.05].forEach((z) => {
    const runnerGeo = trackGeo(new THREE.TubeGeometry(makeRunnerCurve(z), 28, 0.048, 8, false));
    const runner = new THREE.Mesh(runnerGeo, goldBrassMat);
    sleighGroup.add(runner);

    // Ornate curved upper rim gold molding
    const rimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.42, 1.4, z),
      new THREE.Vector3(-1.05, 1.32, z),
      new THREE.Vector3(-0.78, 0.86, z),
      new THREE.Vector3(-0.22, 0.76, z),
      new THREE.Vector3(0.55, 0.76, z),
      new THREE.Vector3(1.06, 1.0, z),
      new THREE.Vector3(1.44, 1.24, z),
    ]);
    const rimGeo = trackGeo(new THREE.TubeGeometry(rimCurve, 22, 0.032, 8, false));
    const rim = new THREE.Mesh(rimGeo, goldBrassMat);
    sleighGroup.add(rim);

    // Vertical wrought brass struts supporting sleigh hull
    [-0.92, -0.18, 0.58].forEach((sx) => {
      const strut = new THREE.Mesh(strutGeo, goldBrassMat);
      strut.position.set(sx, 0.12, z);
      sleighGroup.add(strut);
    });
    // Front S-brace strut
    const frontBrace = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(1.06, 0.02, z),
            new THREE.Vector3(1.16, 0.28, z),
            new THREE.Vector3(1.02, 0.46, z),
          ]),
          14,
          0.028,
          8,
          false
        )
      ),
      goldBrassMat
    );
    sleighGroup.add(frontBrace);
  });

  // Front and rear brass crossbars (reins hitch attaches to front bar)
  const frontCrossbar = new THREE.Mesh(crossbarGeo, goldBrassMat);
  frontCrossbar.position.set(1.48, 0.56, 0);
  const rearCrossbar = new THREE.Mesh(crossbarGeo, goldBrassMat);
  rearCrossbar.position.set(-0.92, 0.14, 0);
  sleighGroup.add(frontCrossbar, rearCrossbar);

  // Brass hitch rings
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.065, 0.016, 8, 16));
  const leftHitchRing = new THREE.Mesh(ringGeo, goldBrassMat);
  leftHitchRing.position.set(1.52, 0.56, -0.45);
  const rightHitchRing = new THREE.Mesh(ringGeo, goldBrassMat);
  rightHitchRing.position.set(1.52, 0.56, 0.45);
  sleighGroup.add(leftHitchRing, rightHitchRing);

  // Rear brass grab rail + finials
  const grabRail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.028, sleighHalfWidth * 2.15, 10)).rotateX(Math.PI / 2),
    goldBrassMat
  );
  grabRail.position.set(-1.42, 1.46, 0);
  sleighGroup.add(grabRail);
  const finialGeo = trackGeo(new THREE.SphereGeometry(0.062, 12, 12));
  [-sleighHalfWidth - 0.05, sleighHalfWidth + 0.05].forEach((z) => {
    const f = new THREE.Mesh(finialGeo, goldBrassMat);
    f.position.set(-1.42, 1.46, z);
    sleighGroup.add(f);
  });

  // Victorian glowing coach lantern mounted on front-right prow
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(1.42, 1.18, sleighHalfWidth + 0.16);
  const bracket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8)).rotateX(Math.PI / 2), darkIronMat);
  bracket.position.set(0, -0.02, -0.1);
  const lanternCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.12, 6)), darkIronMat);
  lanternCap.position.y = 0.16;
  const lanternBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.06, 0.06, 6)), darkIronMat);
  lanternBase.position.y = -0.12;
  const lanternCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.06, 0.2, 6)), lanternGlassMat);
  lanternCore.position.y = 0.02;
  const lanternHalo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffd275,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  lanternHalo.position.y = 0.02;
  lanternHalo.scale.set(1.25, 1.25, 1);
  lanternGroup.add(bracket, lanternCap, lanternBase, lanternCore, lanternHalo);
  sleighGroup.add(lanternGroup);

  // Overflowing rear toy sack & nested 3D gifts
  const sackGeo = trackGeo(new THREE.SphereGeometry(0.46, 18, 16));
  sackGeo.scale(0.92, 1.08, 1.15);
  const sack = new THREE.Mesh(sackGeo, sackMat);
  sack.position.set(-0.98, 0.98, -0.08);
  sack.rotation.z = 0.24;
  sack.castShadow = true;
  sleighGroup.add(sack);

  const sackRimGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.055, 10, 18));
  const sackRim = new THREE.Mesh(sackRimGeo, sackMat);
  sackRim.position.set(-0.9, 1.42, -0.08);
  sackRim.rotation.x = Math.PI / 2 - 0.15;
  sleighGroup.add(sackRim);

  const sackRope = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.025, 8, 16)),
    goldBrassMat
  );
  sackRope.position.set(-0.91, 1.36, -0.08);
  sackRope.rotation.x = Math.PI / 2 - 0.15;
  sleighGroup.add(sackRope);

  // Mini wrapped gift boxes tucked inside the sleigh cargo & sticking out of sack
  const cargoGifts = [
    { pos: [-0.88, 1.54, -0.14], rot: [0.2, 0.5, -0.25], size: 0.28, scheme: GIFT_SCHEMES[0] },
    { pos: [-0.74, 1.48, 0.22], rot: [-0.15, -0.4, 0.3], size: 0.25, scheme: GIFT_SCHEMES[1] },
    { pos: [-1.1, 1.45, 0.14], rot: [0.25, 0.8, 0.1], size: 0.22, scheme: GIFT_SCHEMES[2] },
    { pos: [-0.82, 0.95, 0.38], rot: [0.1, 0.35, -0.15], size: 0.26, scheme: GIFT_SCHEMES[4] },
  ];
  cargoGifts.forEach((cfg) => {
    const g = createGiftBox3D(cfg.scheme, cfg.size, maxAnisotropy);
    g.group.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    g.group.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
    sleighGroup.add(g.group);
    geometries.push(...g.geometries);
    materials.push(...g.materials);
    textures.push(...g.textures);
  });

  // Anchors for stardust trail & falling gifts
  const runnerLeftAnchor = new THREE.Object3D();
  runnerLeftAnchor.position.set(-1.35, 0.04, -sleighHalfWidth - 0.05);
  const runnerRightAnchor = new THREE.Object3D();
  runnerRightAnchor.position.set(-1.35, 0.04, sleighHalfWidth + 0.05);
  const dropOriginAnchor = new THREE.Object3D();
  dropOriginAnchor.position.set(-0.92, 1.18, 0.05);
  sleighGroup.add(runnerLeftAnchor, runnerRightAnchor, dropOriginAnchor);

  // =========================================================================
  // 2. DETAILED SANTA CLAUS FIGURE
  // =========================================================================
  const santaGroup = new THREE.Group();
  santaGroup.position.set(-0.1, 0.62, 0.08);
  sleighGroup.add(santaGroup);

  // Seated rounded plush coat torso (LatheGeometry silhouette)
  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.02),
    new THREE.Vector2(0.42, 0.24),
    new THREE.Vector2(0.39, 0.56),
    new THREE.Vector2(0.3, 0.78),
    new THREE.Vector2(0.16, 0.88),
    new THREE.Vector2(0.0, 0.9),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoPts, 20));
  const torso = new THREE.Mesh(torsoGeo, velvetRedMat);
  torso.rotation.z = -0.1;
  torso.castShadow = true;
  santaGroup.add(torso);

  // Fur coat bottom hem, front vertical placket & collar
  const hemFur = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.34, 0.068, 10, 22)).rotateX(Math.PI / 2),
    furTrimMat
  );
  hemFur.position.set(0.02, 0.1, 0);
  const collarFur = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.2, 0.068, 10, 20)).rotateX(Math.PI / 2),
    furTrimMat
  );
  collarFur.position.set(0.07, 0.85, 0);
  const placketFur = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.72, 0.11)), furTrimMat);
  placketFur.position.set(0.37, 0.45, 0);
  placketFur.rotation.z = -0.06;
  santaGroup.add(hemFur, collarFur, placketFur);

  // Wide dark leather belt + bevelled gold buckle
  const belt = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.405, 0.052, 10, 24)).rotateX(Math.PI / 2),
    leatherDarkMat
  );
  belt.position.set(0.03, 0.36, 0);
  santaGroup.add(belt);
  const buckleOuter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.14, 0.18)),
    goldBrassMat
  );
  buckleOuter.position.set(0.43, 0.36, 0);
  const buckleInner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.07, 0.07, 0.1)),
    leatherDarkMat
  );
  buckleInner.position.set(0.435, 0.36, 0);
  santaGroup.add(buckleOuter, buckleInner);

  // Santa knees & boots inside sleigh footwell
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.28, 6, 12)).rotateZ(Math.PI / 2);
  const bootGeo = trackGeo(new THREE.CapsuleGeometry(0.095, 0.16, 6, 12));
  [-0.17, 0.17].forEach((zOff) => {
    const thigh = new THREE.Mesh(thighGeo, velvetRedMat);
    thigh.position.set(0.28, 0.12, zOff);
    const boot = new THREE.Mesh(bootGeo, leatherDarkMat);
    boot.position.set(0.48, 0.06, zOff);
    boot.rotation.z = 0.2;
    santaGroup.add(thigh, boot);
  });

  // Left arm extending forward gripping the leather reins
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.08, 0.72, -0.32);
  const sleeveGeo = trackGeo(new THREE.CapsuleGeometry(0.095, 0.34, 8, 12));
  const leftSleeve = new THREE.Mesh(sleeveGeo, velvetRedMat);
  leftSleeve.position.set(0.22, -0.08, -0.04);
  leftSleeve.rotation.z = Math.PI * 0.4;
  leftSleeve.rotation.y = 0.15;
  const cuffGeo = trackGeo(new THREE.TorusGeometry(0.092, 0.036, 6, 12)).rotateY(Math.PI / 2);
  const leftCuff = new THREE.Mesh(cuffGeo, furTrimMat);
  leftCuff.position.set(0.41, -0.14, -0.06);
  const gloveGeo = trackGeo(new THREE.SphereGeometry(0.072, 8, 8));
  const leftGlove = new THREE.Mesh(gloveGeo, leatherDarkMat);
  leftGlove.position.set(0.48, -0.16, -0.06);
  const leftHandAnchor = new THREE.Object3D();
  leftHandAnchor.position.set(0.5, -0.16, -0.06);
  leftArmPivot.add(leftSleeve, leftCuff, leftGlove, leftHandAnchor);
  santaGroup.add(leftArmPivot);

  // Right arm (articulated to wave cheerfully toward the viewer!)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.08, 0.74, 0.32);
  const rightSleeve = new THREE.Mesh(sleeveGeo, velvetRedMat);
  rightSleeve.position.set(0.06, 0.2, 0.08);
  rightSleeve.rotation.x = -0.35;
  rightSleeve.rotation.z = -0.2;
  const rightCuff = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.092, 0.036, 8, 14)).rotateX(Math.PI / 2),
    furTrimMat
  );
  rightCuff.position.set(0.11, 0.39, 0.14);
  const rightGlove = new THREE.Mesh(gloveGeo, leatherDarkMat);
  rightGlove.position.set(0.12, 0.46, 0.16);
  rightArmPivot.add(rightSleeve, rightCuff, rightGlove);
  santaGroup.add(rightArmPivot);

  // Head pivot (gentle warm nod & glance toward the viewer)
  const headPivot = new THREE.Group();
  headPivot.position.set(0.09, 1.06, 0);
  santaGroup.add(headPivot);

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.21, 18, 18)), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  // Rosy nose & cheeks
  const santaNose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 12, 12)), cheekMat);
  santaNose.position.set(0.2, -0.01, 0);
  headPivot.add(santaNose);
  [-0.09, 0.09].forEach((zOff) => {
    const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 10)), cheekMat);
    cheek.position.set(0.175, -0.04, zOff);
    cheek.scale.set(0.55, 0.85, 1);
    headPivot.add(cheek);

    // Expressive dark eyes + white bushy brows
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), eyeMat);
    eye.position.set(0.185, 0.055, zOff * 0.72);
    const brow = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.018, 0.055, 4, 8)).rotateX(Math.PI / 2), beardMat);
    brow.position.set(0.19, 0.105, zOff * 0.74);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.038, 0.006, 6, 14)).rotateY(Math.PI / 2), goldBrassMat);
    rim.position.set(0.2, 0.055, zOff * 0.72);
    headPivot.add(eye, brow, rim);
  });

  // Full sculpted flowing white beard + curled mustache
  const beardUpper = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.205, 14, 14)).scale(0.85, 1.05, 1.04),
    beardMat
  );
  beardUpper.position.set(0.11, -0.15, 0);
  const beardTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.18, 0.34, 14)).rotateZ(Math.PI),
    beardMat
  );
  beardTip.position.set(0.15, -0.32, 0);
  beardTip.rotation.z = Math.PI + 0.18;
  const stacheGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.11, 6, 10)).rotateX(Math.PI / 2);
  const stacheL = new THREE.Mesh(stacheGeo, beardMat);
  stacheL.position.set(0.21, -0.055, -0.068);
  stacheL.rotation.y = 0.28;
  const stacheR = new THREE.Mesh(stacheGeo, beardMat);
  stacheR.position.set(0.21, -0.055, 0.068);
  stacheR.rotation.y = -0.28;
  headPivot.add(beardUpper, beardTip, stacheL, stacheR);

  // Slouching Santa hat with dynamic trailing pom-pom pivot
  const hatBrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.205, 0.058, 10, 22)).rotateX(Math.PI / 2),
    furTrimMat
  );
  hatBrim.position.set(0.0, 0.13, 0);
  hatBrim.rotation.z = 0.14;
  headPivot.add(hatBrim);

  const hatTipPivot = new THREE.Group();
  hatTipPivot.position.set(-0.02, 0.17, 0);
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(-0.08, 0.22, 0),
    new THREE.Vector3(-0.26, 0.31, -0.02),
    new THREE.Vector3(-0.42, 0.2, -0.03),
  ]);
  const hatGeo = trackGeo(new THREE.TubeGeometry(hatCurve, 18, 0.12, 12, false));
  // Taper hat tube radius along curve
  const posAttr = hatGeo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    const ring = Math.floor(i / 13);
    const t = ring / 18;
    const center = hatCurve.getPoint(t);
    v.fromBufferAttribute(posAttr, i).sub(center);
    v.multiplyScalar(Math.max(0.18, 1.38 - t * 1.18));
    v.add(center);
    posAttr.setXYZ(i, v.x, v.y, v.z);
  }
  hatGeo.computeVertexNormals();
  const hatMesh = new THREE.Mesh(hatGeo, velvetRedMat);
  hatMesh.castShadow = true;
  const pomPom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 12, 12)), furTrimMat);
  pomPom.position.set(-0.44, 0.18, -0.03);
  hatTipPivot.add(hatMesh, pomPom);
  headPivot.add(hatTipPivot);

  // =========================================================================
  // 3. TEAM OF 4 ARTICULATED GALLOPING 3D REINDEER (2 Pairs)
  // =========================================================================
  const buildReindeer = (
    x: number,
    y: number,
    z: number,
    phaseOffset: number,
    isLead: boolean
  ): ReindeerRig => {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    // Sculpted muscular torso
    const body = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.24, 0.66, 10, 16)).rotateZ(Math.PI / 2),
      deerCoatMat
    );
    body.scale.set(1.0, 1.06, 0.92);
    body.castShadow = true;
    group.add(body);

    // Creamy-tan belly & chest ruff
    const belly = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.21, 12, 12)).scale(1.6, 0.65, 0.72),
      deerBellyMat
    );
    belly.position.set(0.04, -0.1, 0);
    group.add(belly);

    const chestRuff = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.21, 12, 12)).scale(0.85, 1.15, 0.88),
      deerRuffMat
    );
    chestRuff.position.set(0.38, 0.04, 0);
    group.add(chestRuff);

    // Short bushy tail
    const tail = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.07, 0.18, 8)).rotateZ(Math.PI * 0.72),
      deerRuffMat
    );
    tail.position.set(-0.56, 0.1, 0);
    group.add(tail);

    // Festive red leather harness collar + saddle band + brass jingle bells
    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.215, 0.036, 8, 18)).rotateY(Math.PI / 2),
      harnessRedMat
    );
    collar.position.set(0.32, 0.09, 0);
    collar.rotation.z = -0.35;
    group.add(collar);

    const saddleBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.245, 0.028, 8, 18)).rotateY(Math.PI / 2),
      harnessRedMat
    );
    saddleBand.position.set(0.0, 0.0, 0);
    group.add(saddleBand);

    const bellGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 8));
    [-0.2, 0, 0.2].forEach((bz, bi) => {
      const bell = new THREE.Mesh(bellGeo, goldBrassMat);
      bell.position.set(0.38, -0.05 + (bi === 1 ? -0.06 : 0.02), bz);
      group.add(bell);
    });

    // Articulated neck, head, ears, snout & branching 3D antlers
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0.4, 0.16, 0);
    group.add(neckPivot);

    const neck = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.115, 0.34, 8, 12)),
      deerCoatMat
    );
    neck.position.set(0.12, 0.2, 0);
    neck.rotation.z = -0.46;
    neck.castShadow = true;
    neckPivot.add(neck);

    const head = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.135, 14, 14)).scale(1.18, 0.92, 0.85),
      deerCoatMat
    );
    head.position.set(0.26, 0.42, 0);
    head.rotation.z = -0.18;
    neckPivot.add(head);

    const snout = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.065, 0.13, 6, 10)).rotateZ(Math.PI / 2),
      deerBellyMat
    );
    snout.position.set(0.42, 0.39, 0);
    snout.rotation.z = -0.22;
    neckPivot.add(snout);

    // Nose (Rudolph gets glowing ruby red nose!)
    const nose = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(isLead ? 0.052 : 0.036, 10, 10)),
      isLead ? rudolphNoseMat : eyeMat
    );
    nose.position.set(0.51, 0.38, 0);
    neckPivot.add(nose);

    // Eyes & Ears
    [-0.088, 0.088].forEach((sideZ) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 8)), eyeMat);
      eye.position.set(0.32, 0.46, sideZ);
      neckPivot.add(eye);

      const ear = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.042, 0.14, 6)),
        deerCoatMat
      );
      ear.position.set(0.16, 0.51, sideZ * 1.15);
      ear.rotation.z = 0.72;
      ear.rotation.x = sideZ > 0 ? 0.42 : -0.42;
      neckPivot.add(ear);

      // Branching sculpted 3D antlers (main beam + 2 forward/upward tines)
      const sign = sideZ > 0 ? 1 : -1;
      const mainBeam = trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.22, 0.52, sign * 0.05),
            new THREE.Vector3(0.15, 0.72, sign * 0.16),
            new THREE.Vector3(0.06, 0.92, sign * 0.28),
            new THREE.Vector3(0.16, 1.06, sign * 0.34),
          ]),
          9,
          0.022,
          5,
          false
        )
      );
      const tine1 = trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.16, 0.68, sign * 0.14),
            new THREE.Vector3(0.3, 0.78, sign * 0.18),
            new THREE.Vector3(0.36, 0.88, sign * 0.16),
          ]),
          6,
          0.014,
          5,
          false
        )
      );
      const tine2 = trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.09, 0.84, sign * 0.24),
            new THREE.Vector3(0.02, 0.98, sign * 0.26),
          ]),
          5,
          0.013,
          5,
          false
        )
      );
      neckPivot.add(new THREE.Mesh(mainBeam, antlerMat));
      neckPivot.add(new THREE.Mesh(tine1, antlerMat));
      neckPivot.add(new THREE.Mesh(tine2, antlerMat));
    });

    // 4 independently articulated bounding legs
    const legSpecs = [
      { x: 0.32, z: -0.15, isFront: true, isLeft: true, phase: 0.0 },
      { x: 0.32, z: 0.15, isFront: true, isLeft: false, phase: 0.35 },
      { x: -0.34, z: -0.15, isFront: false, isLeft: true, phase: Math.PI + 0.1 },
      { x: -0.34, z: 0.15, isFront: false, isLeft: false, phase: Math.PI + 0.45 },
    ];
    const upperLegGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.28, 6, 8));
    const lowerLegGeo = trackGeo(new THREE.CapsuleGeometry(0.034, 0.28, 6, 8));
    const hoofGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.045, 0.06, 8));

    const legs = legSpecs.map((spec) => {
      const hip = new THREE.Group();
      hip.position.set(spec.x, -0.12, spec.z);
      const upper = new THREE.Mesh(upperLegGeo, deerCoatMat);
      upper.position.y = -0.16;
      const lower = new THREE.Mesh(lowerLegGeo, deerBellyMat);
      lower.position.set(spec.isFront ? 0.02 : -0.02, -0.42, 0);
      lower.rotation.z = spec.isFront ? -0.18 : 0.22;
      const hoof = new THREE.Mesh(hoofGeo, hoofMat);
      hoof.position.set(spec.isFront ? 0.05 : -0.05, -0.58, 0);
      hip.add(upper, lower, hoof);
      group.add(hip);
      return { hip, phaseOffset: spec.phase, isFront: spec.isFront, isLeft: spec.isLeft };
    });

    root.add(group);
    return {
      group,
      neckPivot,
      legs,
      phaseOffset,
      baseLocalPos: new THREE.Vector3(x, y, z),
      isLead,
    };
  };

  // Two pairs in classic flying wedge: rear pair + front lead pair (with Rudolph leading!)
  const reindeer: ReindeerRig[] = [
    buildReindeer(3.45, 0.56, -0.82, 0.0, false),
    buildReindeer(3.45, 0.56, 0.82, 0.65, false),
    buildReindeer(5.95, 0.74, -0.68, 1.35, true), // Rudolph!
    buildReindeer(5.95, 0.74, 0.68, 1.95, false),
  ];

  // Rudolph warm red nose glow halo
  const rudolph = reindeer[2];
  const rudolphHalo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff3b30,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  rudolphHalo.position.set(0.51, 0.38, 0);
  rudolphHalo.scale.set(1.22, 1.22, 1);
  rudolph.neckPivot.add(rudolphHalo);

  // Flowing curved gold-trimmed leather reins linking sleigh to both pairs of reindeer
  const reinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd24c,
      emissive: new THREE.Color(0x8a610c),
      emissiveIntensity: 0.35,
      metalness: 0.45,
      roughness: 0.28,
    })
  );
  const reinPaths: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [
    // Sleigh -> Rear pair
    [new THREE.Vector3(1.5, 0.56, -0.45), new THREE.Vector3(2.45, 0.4, -0.66), new THREE.Vector3(3.72, 0.64, -0.82)],
    [new THREE.Vector3(1.5, 0.56, 0.45), new THREE.Vector3(2.45, 0.4, 0.66), new THREE.Vector3(3.72, 0.64, 0.82)],
    // Rear pair -> Front lead pair
    [new THREE.Vector3(3.78, 0.64, -0.82), new THREE.Vector3(4.82, 0.48, -0.75), new THREE.Vector3(6.22, 0.82, -0.68)],
    [new THREE.Vector3(3.78, 0.64, 0.82), new THREE.Vector3(4.82, 0.48, 0.75), new THREE.Vector3(6.22, 0.82, 0.68)],
    // Santa hand reins reaching gracefully to rear pair collars
    [new THREE.Vector3(0.45, 1.12, -0.22), new THREE.Vector3(2.02, 1.05, -0.58), new THREE.Vector3(3.82, 0.82, -0.82)],
    [new THREE.Vector3(0.45, 1.12, 0.08), new THREE.Vector3(2.02, 1.08, 0.54), new THREE.Vector3(3.82, 0.82, 0.82)],
  ];
  const reinLines = reinPaths.map(([a, b, c]) => {
    const geo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, b, c]), 12, 0.018, 5, false)
    );
    const mesh = new THREE.Mesh(geo, reinMat);
    root.add(mesh);
    return mesh;
  });

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    root,
    sleighGroup,
    santa: {
      group: santaGroup,
      headPivot,
      rightArmPivot,
      hatTipPivot,
      leftHandAnchor,
    },
    reindeer,
    reinLines,
    runnerLeftAnchor,
    runnerRightAnchor,
    dropOriginAnchor,
    lanternHalo,
    rudolphHalo,
    materials,
    geometries,
    textures,
    dispose,
  };
}
