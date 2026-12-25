import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  GIFT_SCHEMES,
  buildSantaSleighRig,
  createGiftBox3D,
  createSoftGlowTexture,
} from './buildSantaSleigh.ts';

interface SantaSleigh3DProps {
  runKey: number;
  onComplete?: () => void;
}

interface FallingGift3D {
  group: THREE.Group;
  velocity: THREE.Vector3;
  angularVel: THREE.Vector3;
  age: number;
  maxAge: number;
  bounced: boolean;
  spawned: boolean;
  releaseT: number;
  baseScale: number;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

// Pre-allocated module-scope helpers (zero GC inside animation loop)
const _pos = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _nextTangent = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _anchorWorld = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _side = new THREE.Vector3();
const _rotMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _bankQuat = new THREE.Quaternion();
const _xAxis = new THREE.Vector3(1, 0, 0);
const _tmpRight = new THREE.Vector3();

const FLYBY_DURATION = 6.8; // brisk, graceful sky sweep so it never lingers or slows the page
const TOTAL_DURATION = 8.4; // tail for final gifts to finish landing & fading
const TRAIL_COUNT = 36;
const GIFT_RELEASE_TIMES = [0.24, 0.36, 0.48, 0.60] as const;

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function getSkyCanvasHeight(viewportHeight: number): number {
  return Math.max(260, Math.min(540, Math.round(viewportHeight * 0.58)));
}

export const SantaSleigh3D: React.FC<SantaSleigh3DProps> = ({ runKey, onComplete }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, window.innerWidth);
    const height = getSkyCanvasHeight(window.innerHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      onCompleteRef.current?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.setClearColor(0x000000, 0);
    // Cap DPR at 1.0 so this non-interactive sky overlay never hurts page responsiveness or clicking
    renderer.setPixelRatio(isSoftwareGl ? 0.65 : 1);
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Balanced upper-sky camera framing so Santa & sleigh read clearly without overpowering the UI
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 100);
    camera.position.set(0, 1.8, 16.5);
    camera.lookAt(0, 2.1, 0);

    // Lightweight 3-light celestial rig (zero envMap / zero shadow pass cost)
    const hemiLight = new THREE.HemisphereLight(0xa5dfff, 0x1e3556, 2.0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.95);
    keyLight.position.set(8, 14, 12);
    scene.add(keyLight);

    // Crisp rim light to carve the 3D sleigh & reindeer silhouette against the dark sky
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 2.05);
    rimLight.position.set(-10, 7, -10);
    scene.add(rimLight);

    // Build Procedural 3D Santa Sleigh + Santa + 4 Articulated Reindeer Rig (clearly visible balanced scale)
    const maxAnisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy());
    const rig = buildSantaSleighRig(maxAnisotropy);
    const getRigScale = (w: number, vh: number) => (w / Math.max(1, vh) < 0.85 ? 0.44 : 0.62);
    rig.root.scale.setScalar(getRigScale(width, window.innerHeight));
    scene.add(rig.root);

    // Precise upper-sky swooping flight spline (smooth across the upper sky, never blocking cards/controls)
    const flightPath = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-12.6, 4.55, -3.5),
        new THREE.Vector3(-5.8, 4.15, 0.2),
        new THREE.Vector3(-0.4, 3.85, 1.0),
        new THREE.Vector3(4.6, 4.05, 0.5),
        new THREE.Vector3(9.4, 4.5, -1.6),
        new THREE.Vector3(14.2, 5.1, -5.0),
      ],
      false,
      'catmullrom',
      0.55
    );

    // Lightweight 3D Stardust Particle Trail emitted from both runners
    const trailGlowTex = createSoftGlowTexture();
    const trailPositions = new Float32Array(TRAIL_COUNT * 3);
    const trailColors = new Float32Array(TRAIL_COUNT * 3);
    const trailLives = new Float32Array(TRAIL_COUNT);
    const trailVelocities = new Float32Array(TRAIL_COUNT * 3);
    for (let i = 0; i < TRAIL_COUNT; i++) {
      trailPositions[i * 3 + 1] = -999;
      trailLives[i] = 0;
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
    const trailMat = new THREE.PointsMaterial({
      size: 0.28,
      map: trailGlowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.84,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    trailPoints.frustumCulled = false;
    scene.add(trailPoints);

    let trailCursor = 0;
    const warmGold = new THREE.Color(0xfde047);
    const frostCyan = new THREE.Color(0x7dd3fc);
    let trailEmitAccum = 0;

    // 4 well-proportioned 3D tumbling gift boxes detached straight from Santa's flying sleigh
    const giftDrops: FallingGift3D[] = GIFT_RELEASE_TIMES.map((releaseT, idx) => {
      const scheme = GIFT_SCHEMES[idx % GIFT_SCHEMES.length];
      const baseScale = width / Math.max(1, window.innerHeight) < 0.85 ? 0.5 : 0.68;
      const g = createGiftBox3D(scheme, 0.58, maxAnisotropy);
      g.group.visible = false;
      g.group.scale.setScalar(baseScale);
      scene.add(g.group);
      return {
        group: g.group,
        velocity: new THREE.Vector3(),
        angularVel: new THREE.Vector3(),
        age: 0,
        maxAge: 2.8,
        bounced: false,
        spawned: false,
        releaseT,
        baseScale,
        geometries: g.geometries,
        materials: g.materials,
        textures: g.textures,
      };
    });

    const handleResize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = getSkyCanvasHeight(window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      rig.root.scale.setScalar(getRigScale(w, window.innerHeight));
    };
    window.addEventListener('resize', handleResize);

    const startTime = performance.now();
    let prevTime = startTime;
    let simTime = 0;
    let frameId = 0;
    let disposed = false;

    const floorY = -2.4;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 16);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 16);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const emitTrailParticle = (worldOrigin: THREE.Vector3, isGold: boolean) => {
      const i = trailCursor;
      trailCursor = (trailCursor + 1) % TRAIL_COUNT;
      trailPositions[i * 3] = worldOrigin.x + (Math.random() - 0.5) * 0.16;
      trailPositions[i * 3 + 1] = worldOrigin.y + (Math.random() - 0.5) * 0.16;
      trailPositions[i * 3 + 2] = worldOrigin.z + (Math.random() - 0.5) * 0.16;
      trailVelocities[i * 3] = (Math.random() - 0.5) * 0.55;
      trailVelocities[i * 3 + 1] = 0.15 + Math.random() * 0.35;
      trailVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      trailLives[i] = 1.0;

      const c = isGold ? warmGold : frostCyan;
      trailColors[i * 3] = c.r;
      trailColors[i * 3 + 1] = c.g;
      trailColors[i * 3 + 2] = c.b;
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = Math.max(0.001, (now - prevTime) / 1000);
      const dt = Math.min(isSoftwareGl ? 0.34 : 0.05, rawDt);
      prevTime = now;
      simTime += dt;
      const elapsed = simTime;
      const t = Math.min(1, elapsed / FLYBY_DURATION);

      if (elapsed >= TOTAL_DURATION) {
        onCompleteRef.current?.();
        return;
      }

      if (overlayRef.current) {
        overlayRef.current.setAttribute('data-santa-progress', t.toFixed(3));
      }

      // 1. Update Sleigh Position & Natural 3D Banking Along Upper-Sky Spline
      if (elapsed <= FLYBY_DURATION + 0.15) {
        rig.root.visible = true;
        flightPath.getPointAt(t, _pos);
        flightPath.getTangentAt(t, _tangent).normalize();
        flightPath.getTangentAt(Math.min(1, t + 0.04), _nextTangent).normalize();

        // Subtle airy float bob
        _pos.y += Math.sin(elapsed * 2.4) * 0.14;
        rig.root.position.copy(_pos);

        // Right-handed basis: +X = forward tangent, +Y = up, +Z = right side facing viewer
        _side.crossVectors(_tangent, _up).normalize();
        _tmpRight.crossVectors(_side, _tangent).normalize();
        _rotMat.makeBasis(_tangent, _tmpRight, _side);
        _targetQuat.setFromRotationMatrix(_rotMat);

        // Dynamic banking roll from horizontal curvature
        const turnCross = _tangent.x * _nextTangent.z - _tangent.z * _nextTangent.x;
        const bankAngle = THREE.MathUtils.clamp(turnCross * 3.8 + Math.sin(elapsed * 1.4) * 0.05, -0.24, 0.24);
        _bankQuat.setFromAxisAngle(_xAxis, bankAngle);
        _targetQuat.multiply(_bankQuat);
        rig.root.quaternion.copy(_targetQuat);

        // Gentle sleigh suspension sway
        rig.sleighGroup.rotation.z = Math.sin(elapsed * 2.4 - 0.5) * 0.04;

        // 2. Animate Santa Claus (waving right arm, warm glance toward viewer, trailing hat pom-pom)
        rig.santa.rightArmPivot.rotation.x = Math.sin(elapsed * 6.5) * 0.34;
        rig.santa.rightArmPivot.rotation.z = -0.15 + Math.sin(elapsed * 3.25) * 0.14;
        _lookTarget.copy(camera.position);
        const headTurn = THREE.MathUtils.clamp((0.5 - t) * 1.1, -0.45, 0.45);
        rig.santa.headPivot.rotation.y = headTurn;
        rig.santa.headPivot.rotation.z = Math.sin(elapsed * 2.2) * 0.05;
        rig.santa.hatTipPivot.rotation.z = -0.12 + Math.sin(elapsed * 5.2) * 0.1;
        rig.santa.hatTipPivot.rotation.x = Math.cos(elapsed * 4.1) * 0.06;

        // 3. Animate Team of 4 Articulated Galloping Reindeer
        for (let r = 0; r < rig.reindeer.length; r++) {
          const deer = rig.reindeer[r];
          const phase = elapsed * 8.6 + deer.phaseOffset;
          deer.group.position.y = deer.baseLocalPos.y + Math.sin(phase) * 0.12;
          deer.group.rotation.z = Math.cos(phase) * 0.095;
          deer.neckPivot.rotation.z = Math.sin(phase - 0.6) * 0.14;

          for (let l = 0; l < deer.legs.length; l++) {
            const leg = deer.legs[l];
            const lp = phase + leg.phaseOffset;
            const swing = Math.sin(lp) * (leg.isFront ? 0.62 : 0.56);
            leg.hip.rotation.z = leg.isFront ? swing - 0.12 : swing + 0.18;
          }
        }

        // Subtle warm flicker on Victorian lantern & Rudolph nose pulse
        const lanternPulse = 1.15 + Math.sin(elapsed * 11.5) * 0.14;
        rig.lanternHalo.scale.set(lanternPulse, lanternPulse, 1);
        const nosePulse = 1.05 + Math.sin(elapsed * 4.5) * 0.18;
        rig.rudolphHalo.scale.set(nosePulse, nosePulse, 1);

        // 4. Emit lightweight Stardust Particles behind both brass runners
        trailEmitAccum += dt;
        const emitInterval = isSoftwareGl ? 0.06 : 0.04;
        if (trailEmitAccum >= emitInterval && t < 0.96) {
          rig.root.updateMatrixWorld(true);
          while (trailEmitAccum >= emitInterval) {
            trailEmitAccum -= emitInterval;
            rig.runnerLeftAnchor.getWorldPosition(_anchorWorld);
            emitTrailParticle(_anchorWorld, Math.random() > 0.38);
            rig.runnerRightAnchor.getWorldPosition(_anchorWorld);
            emitTrailParticle(_anchorWorld, Math.random() > 0.45);
          }
        }
      } else {
        rig.root.visible = false;
      }

      // 5. Update Stardust Trail Physics & Fade
      for (let i = 0; i < TRAIL_COUNT; i++) {
        if (trailLives[i] <= 0) continue;
        trailLives[i] -= dt * 0.72;
        if (trailLives[i] <= 0) {
          trailPositions[i * 3 + 1] = -999;
          trailLives[i] = 0;
        } else {
          trailPositions[i * 3] += trailVelocities[i * 3] * dt;
          trailPositions[i * 3 + 1] += trailVelocities[i * 3 + 1] * dt;
          trailPositions[i * 3 + 2] += trailVelocities[i * 3 + 2] * dt;
          const fade = trailLives[i];
          trailColors[i * 3] *= Math.max(0.96, fade);
          trailColors[i * 3 + 1] *= Math.max(0.96, fade);
          trailColors[i * 3 + 2] *= Math.max(0.96, fade);
        }
      }
      trailGeo.attributes.position.needsUpdate = true;
      trailGeo.attributes.color.needsUpdate = true;

      // 6. Release & Simulate Real 3D Tumbling Gift Drops
      let spawnedCount = 0;
      for (let i = 0; i < giftDrops.length; i++) {
        const gift = giftDrops[i];
        if (!gift.spawned && t >= gift.releaseT) {
          gift.spawned = true;
          gift.group.visible = true;
          rig.root.updateMatrixWorld(true);
          rig.dropOriginAnchor.getWorldPosition(_anchorWorld);
          gift.group.position.copy(_anchorWorld);
          gift.velocity.set(
            (_tangent.x * 1.1) + ((i % 2 === 0 ? -1 : 1) * (0.45 + Math.random() * 0.35)),
            1.4 + Math.random() * 0.65,
            0.35 + (Math.random() - 0.5) * 0.7
          );
          gift.angularVel.set(
            (Math.random() - 0.5) * 3.8,
            (Math.random() - 0.5) * 4.2,
            (i % 2 === 0 ? 1 : -1) * (2.2 + Math.random() * 1.8)
          );
        }

        if (gift.spawned) {
          spawnedCount++;
          gift.age += dt;
          if (gift.age >= gift.maxAge) {
            gift.group.visible = false;
            continue;
          }

          gift.velocity.y -= 5.8 * dt;
          gift.velocity.x += Math.sin(gift.age * 3.2 + i) * 0.4 * dt;
          gift.group.position.addScaledVector(gift.velocity, dt);

          if (gift.group.position.y <= floorY && gift.velocity.y < 0) {
            gift.group.position.y = floorY;
            if (!gift.bounced) {
              gift.bounced = true;
              gift.velocity.y = Math.abs(gift.velocity.y) * 0.34;
              gift.velocity.x *= 0.45;
              gift.velocity.z *= 0.45;
              gift.angularVel.multiplyScalar(0.35);
            } else {
              gift.velocity.set(0, 0, 0);
              gift.angularVel.multiplyScalar(0.8);
            }
          }

          gift.group.rotation.x += gift.angularVel.x * dt;
          gift.group.rotation.y += gift.angularVel.y * dt;
          gift.group.rotation.z += gift.angularVel.z * dt;

          const spawnFade = Math.min(1, gift.age / 0.16);
          const endFade =
            gift.age > gift.maxAge - 0.55
              ? Math.max(0, (gift.maxAge - gift.age) / 0.55)
              : 1;
          gift.group.scale.setScalar(gift.baseScale * (0.45 + 0.55 * spawnFade) * endFade);
        }
      }

      if (overlayRef.current) {
        overlayRef.current.setAttribute('data-gifts-spawned', String(spawnedCount));
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);

      rig.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      trailGlowTex.dispose();
      giftDrops.forEach((gift) => {
        gift.geometries.forEach((g) => g.dispose());
        gift.materials.forEach((m) => m.dispose());
        gift.textures.forEach((tex) => tex.dispose());
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [runKey]);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      data-santa-flyby="active"
      data-santa-gifts="active"
      data-santa-renderer="threejs-3d"
      className="fixed inset-x-0 top-0 h-[58vh] min-h-[260px] max-h-[540px] z-[60] pointer-events-none overflow-hidden select-none"
    >
      <div ref={mountRef} className="w-full h-full pointer-events-none" />
    </div>
  );
};
