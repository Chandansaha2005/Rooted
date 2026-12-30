import * as THREE from 'three';

/**
 * Builds a tapered organic tubular geometry along a Catmull-Rom curve.
 * Supports root flare near t=0 and smooth end cap closure at t=1.
 */
export function createTaperedBranchGeometry(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  options?: {
    tubularSegments?: number;
    radialSegments?: number;
    rootFlare?: number;
    fluteCount?: number;
    fluteAmp?: number;
    capEnd?: boolean;
  },
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const tubularSegments = options?.tubularSegments ?? 18;
  const radialSegments = options?.radialSegments ?? 10;
  const rootFlare = options?.rootFlare ?? 0;
  const fluteCount = options?.fluteCount ?? 5;
  const fluteAmp = options?.fluteAmp ?? 0;
  const capEnd = options?.capEnd ?? true;

  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const vertex = new THREE.Vector3();
  const normalVec = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth taper with optional buttress root flare near base
    const baseRadius = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.85));
    const flare = rootFlare > 0 ? rootFlare * Math.pow(Math.max(0, 1 - t * 4.2), 2.2) : 0;

    for (let j = 0; j <= radialSegments; j += 1) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      const flute =
        fluteAmp > 0
          ? 1 + fluteAmp * Math.pow(Math.max(0, 1 - t * 2.5), 1.8) * Math.cos(theta * fluteCount)
          : 1;
      const r = (baseRadius + flare) * flute;

      normalVec.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z,
      ).normalize();

      vertex.copy(center).addScaledVector(normalVec, r);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(u, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capEnd) {
    const tipCenter = curve.getPointAt(1);
    const tipIndex = positions.length / 3;
    positions.push(tipCenter.x, tipCenter.y, tipCenter.z);
    uvs.push(0.5, 1);
    const ringStart = tubularSegments * stride;
    for (let j = 0; j < radialSegments; j += 1) {
      indices.push(ringStart + j, ringStart + j + 1, tipIndex);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a sculptural, subtly cupped Ginkgo biloba fan leaf geometry with
 * the signature central notch and delicate curved petiole base.
 */
export function createGinkgoLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Start at stem base
  shape.moveTo(0, 0);
  // Subtle petiole broadening into left fan wing
  shape.bezierCurveTo(-0.04, 0.08, -0.34, 0.24, -0.46, 0.44);
  // Left wavy outer scallop
  shape.bezierCurveTo(-0.5, 0.56, -0.34, 0.72, -0.18, 0.68);
  shape.bezierCurveTo(-0.1, 0.66, -0.04, 0.6, 0, 0.51);
  // Iconic central cleft notch into right wing
  shape.bezierCurveTo(0.04, 0.6, 0.1, 0.66, 0.18, 0.68);
  shape.bezierCurveTo(0.34, 0.72, 0.5, 0.56, 0.46, 0.44);
  // Right wing tapering back to stem base
  shape.bezierCurveTo(0.34, 0.24, 0.04, 0.08, 0, 0);

  const geometry = new THREE.ShapeGeometry(shape, 7);

  // Gently cup the fan in 3D so matte studio lighting creates soft sculptural gradients
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const cupZ = (x * x) * 0.45 - Math.max(0, y - 0.35) * 0.22;
    pos.setZ(i, cupZ);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a gracefully arched tapered blade of grass.
 */
export function createGrassBladeGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array([
    -0.025, 0, 0,
     0.025, 0, 0,
    -0.018, 0.16, 0.025,
     0.018, 0.16, 0.025,
    -0.008, 0.31, 0.075,
     0.008, 0.31, 0.075,
     0,     0.42, 0.135,
  ]);
  const indices = [
    0, 1, 2,
    1, 3, 2,
    2, 3, 4,
    3, 5, 4,
    4, 5, 6,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a soft matte ceramic base plinth profile using LatheGeometry.
 */
export function createCeramicPlinthGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.58),
    new THREE.Vector2(1.18, -0.58),
    new THREE.Vector2(1.36, -0.55),
    new THREE.Vector2(1.52, -0.45),
    new THREE.Vector2(1.66, -0.22),
    new THREE.Vector2(1.74, -0.02),
    new THREE.Vector2(1.72, 0.08),
    new THREE.Vector2(1.64, 0.13),
    new THREE.Vector2(1.42, 0.11),
    new THREE.Vector2(0, 0.05),
  ];
  const geometry = new THREE.LatheGeometry(pts, 56);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds the rounded inner soil mound nestled inside the ceramic plinth.
 */
export function createSoilMoundGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0.27),
    new THREE.Vector2(0.35, 0.255),
    new THREE.Vector2(0.75, 0.215),
    new THREE.Vector2(1.15, 0.16),
    new THREE.Vector2(1.45, 0.115),
    new THREE.Vector2(1.62, 0.06),
    new THREE.Vector2(0, 0.02),
  ];
  const geometry = new THREE.LatheGeometry(pts.reverse(), 48);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a soft radial studio floor contact shadow texture on an offscreen canvas.
 */
export function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(38, 53, 43, 0.22)');
  grad.addColorStop(0.5, 'rgba(38, 53, 43, 0.10)');
  grad.addColorStop(0.8, 'rgba(38, 53, 43, 0.025)');
  grad.addColorStop(1, 'rgba(38, 53, 43, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Returns the Y height of the sculpted soil mound at radial distance r.
 */
export function sampleSoilHeight(r: number): number {
  const clamped = Math.max(0, Math.min(1.58, r));
  const t = clamped / 1.58;
  return 0.27 - 0.185 * Math.pow(t, 1.55);
}
