import * as T from 'three';
import { createSeededRandom } from '../../utils/format.ts';

export const tau = Math.PI * 2;
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const polar = (a: number, r: number, y: number) => v(r * Math.cos(a), y, r * Math.sin(a));
export const tint = (c: string, intensity = 1) => new T.Color(c).multiplyScalar(intensity);

// Batch irregular details into indexed geometry. Colours are linear, ready for the light rig.
export class Shapes {
  private xyz: number[] = [];
  private rgb: number[] = [];
  private uv: number[] = [];
  private indices: number[] = [];

  vertex(p: T.Vector3, color: T.Color, u = 0, t = 0) {
    this.xyz.push(p.x, p.y, p.z);
    this.rgb.push(color.r, color.g, color.b);
    this.uv.push(u, t);
    return this.xyz.length / 3 - 1;
  }

  triangle(a: T.Vector3, b: T.Vector3, c: T.Vector3, col: T.Color, light = col) {
    this.indices.push(this.vertex(a, col), this.vertex(b, col), this.vertex(c, light));
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d);
  }

  add(g: T.BufferGeometry, color: T.Color, matrix?: T.Matrix4) {
    const start = this.xyz.length / 3;
    const { position, uv, color: multiply } = g.attributes;
    const p = v();
    for (let i = 0; i < position.count; ++i) {
      p.fromBufferAttribute(position, i);
      if (matrix) p.applyMatrix4(matrix);
      const shade = multiply ? new T.Color().fromBufferAttribute(multiply, i).multiply(color) : color;
      this.vertex(p, shade, uv?.getX(i), uv?.getY(i));
    }
    for (let i = 0; i < (g.index?.count ?? position.count); ++i)
      this.indices.push(start + (g.index?.getX(i) ?? i));
  }

  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

export class Instances {
  matrices: T.Matrix4[] = [];
  colors: T.Color[] = [];
  put(point: T.Vector3, color: T.Color, scale: T.Vector3, yaw = 0, tilt = 0, roll = 0) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(tilt, yaw, roll, 'YXZ'));
    this.matrices.push(new T.Matrix4().compose(point, q, scale));
    this.colors.push(color);
  }
  mesh(g: T.BufferGeometry, material: T.Material) {
    const mesh = new T.InstancedMesh(g, material, this.matrices.length);
    this.matrices.forEach((matrix, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, this.colors[i]);
    });
    return mesh;
  }
}

// Tileable brush grain. Angular bark ridges and soil flecks share a small texture budget.
export function grain(bark: boolean) {
  const n = 128;
  const pixels = new Uint8Array(n * n * 4);
  const random = createSeededRandom(bark ? 17 : 42);
  for (let j = 0; j < n; ++j)
    for (let i = 0; i < n; ++i) {
      const u = (tau * i) / n,
        t = (tau * j) / n;
      const x = u * 12 + 1.1 * Math.sin(t + 3 * u) + 0.4 * Math.sin(2 * t - 5 * u);
      const vein = Math.sin(x) + 0.35 * Math.sin(3 * x + t);
      const value = bark
        ? 191 + 33 * vein - (vein < -.54 ? 77 : 0) + 11*Math.sin(4*x+t) + 35 * random()
        : 204 +
          9 * Math.cos(4*u + 2*Math.sin(7*t)) +
          9 * Math.sin(u-3*t+Math.sin(4*u)) +
          random() * 30 -
          (random() < 0.07 ? 45 : 0);
      const grey = Math.min(255, value);
      pixels.set([grey, grey, grey, 255], 4 * (j * n + i));
    }
  const texture = new T.DataTexture(pixels, n, n);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = texture.needsUpdate = true;
  return texture;
}

export function disposeGroup(group: T.Group) {
  const materials = new Set<T.Material>();
  const geometries = new Set<T.BufferGeometry>();
  group.traverse((child) => {
    if (!(child instanceof T.Mesh || child instanceof T.Points)) return;
    if (child instanceof T.InstancedMesh) child.dispose();
    geometries.add(child.geometry);
    for (const m of [child.material].flat()) materials.add(m);
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    if ('map' in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  });
  group.removeFromParent();
}

export function breeze(clock: { value: number }, amount: number) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = clock;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      #ifdef USE_MAP
        float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        outgoingLight += diffuseColor.rgb*vec3(1.,.78,.46)*(.16+.29*rim);
      #endif
      #include <opaque_fragment>
    `);
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 root = instanceMatrix[3].xyz;
        #ifdef USE_MAP
          transformed.x+=.002*pow(max(0.,root.y-1.4),2.)*sin(.93*windTime+.28*root.x+.22*root.z)/max(.12,length(instanceMatrix[0].xyz));
        #endif
        transformed.x += position.y * ${amount} * (sin(windTime * 1.55 + root.x * .84 + root.z * .53)+.38*sin(2.25*windTime+root.y*3.));
      #endif`,
      );
  };
  material.customProgramCacheKey = () => 'wind-' + amount;
  return material;
}
