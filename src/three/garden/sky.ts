import * as T from 'three';
import { elevation, pondLevel } from '../../engine/garden/layout.ts';
import type { Atmosphere } from '../../engine/garden/light.ts';
import { lighting } from '../../engine/garden/light.ts';
import type { Budget } from '../../engine/garden/quality.ts';
import { createSeededRandom } from '../../utils/format.ts';
import { tint } from './mesh.ts';

// Procedural single-draw-call sky dome with horizon haze, sun/moon glow and night stars.
export function skyDome(radius: number, clock: { value: number }) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: tint(lighting['Golden hour'].zenith) },
      uHorizon: { value: tint(lighting['Golden hour'].horizon) },
      uGlow: { value: tint(lighting['Golden hour'].glow) },
      uSunDir: { value: new T.Vector3(-24, 10, -11).normalize() },
      uStars: { value: 0 },
      uTime: clock,
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGlow;
      uniform vec3 uSunDir;
      uniform float uStars;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uZenith, pow(h, 0.52));
        // Soft luminous band along the horizon for atmospheric depth.
        float band = pow(1.0 - h, 4.0);
        col = mix(col, uGlow, band * 0.28);

        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += uGlow * pow(sunAmt, 10.0) * (uStars > 0.5 ? 0.22 : 0.34);
        col += uGlow * pow(sunAmt, 90.0) * (uStars > 0.5 ? 0.45 : 0.65);
        float disc = smoothstep(0.9965, 0.9992, sunAmt);
        col = mix(col, uGlow * (uStars > 0.5 ? 1.35 : 1.75), disc * smoothstep(-0.02, 0.08, d.y));

        if (uStars > 0.01 && d.y > 0.04) {
          vec2 uv = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0))) * 42.0;
          vec2 cell = floor(uv);
          vec2 f = fract(uv) - 0.5;
          float r = hash(cell);
          if (r > 0.94) {
            vec2 offset = vec2(hash(cell + 7.1), hash(cell + 13.7)) - 0.5;
            float dist = length(f - offset * 0.55);
            float twinkle = 0.65 + 0.35 * sin(uTime * (1.2 + r * 3.0) + r * 91.0);
            float star = (1.0 - smoothstep(0.0, 0.11, dist)) * twinkle * smoothstep(0.04, 0.26, d.y);
            col += vec3(0.86, 0.93, 1.0) * star * uStars * 1.15;
          }
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(radius, 32, 20), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  const tone=new T.Color(), dir=new T.Vector3();
  function update(atmosphere: Atmosphere,f:number) {
    const preset = lighting[atmosphere];
    material.uniforms.uZenith.value.lerp(tone.set(preset.zenith),f);
    material.uniforms.uHorizon.value.lerp(tone.set(preset.horizon),f);
    material.uniforms.uGlow.value.lerp(tone.set(preset.glow),f);
    material.uniforms.uSunDir.value.lerp(dir.fromArray(preset.position).normalize(),f).normalize();
    material.uniforms.uStars.value += (preset.stars-material.uniforms.uStars.value)*f;
  }
  return { mesh, update };
}

function glowSprite() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 248, 200, 1)');
  g.addColorStop(0.22, 'rgba(224, 255, 86, 0.37)');
  g.addColorStop(1, 'rgba(255, 190, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

// Bounded golden fireflies drifting over the pond and meadow at night.
export function fireflies(profile: number, budget: Budget, clock: { value: number }) {
  const count = budget.shadows > 1000 ? 54 : budget.shadows ? 34 : 20;
  const random = createSeededRandom(profile ^ 99173);
  const seeds = Array.from({ length: count }, (_, i) => {
    const aroundPond = i < count * 0.55;
    const angle = random() * Math.PI * 2;
    const dist = aroundPond ? 1.2 + random() * 3.8 : 2 + random() * 12;
    const bx = i<3 ? [2,6.8,3.2][i] : (aroundPond ? 4 : 0) + Math.cos(angle) * dist;
    const bz = i<3 ? [5.9,2,7.9][i] : (aroundPond ? 4 : 0) + Math.sin(angle) * dist;
    const by = Math.max(elevation(bx, bz, profile), aroundPond?pondLevel(profile):-10) + (i<3?.5:.55+random()*2.2);
    return { bx, by, bz, phase: random() * Math.PI * 2, speed: 0.45 + random() * 0.55, amp: 0.45 + random() * 0.65 };
  });
  const positions = new Float32Array(count * 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  const colors=new T.BufferAttribute(new Float32Array(count*3),3);
  geometry.setAttribute('color',colors);
  const map = glowSprite();
  const material = new T.PointsMaterial({
    map,
    vertexColors:true,
    size: 0.235,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  const lights=Array.from({length:budget.shadows>1000?3:budget.shadows?2:0},
    ()=>new T.PointLight('#efff78',0,1.48,2));
  for (const light of lights) points.add(light);
  let began=-1;
  function step(strength: number, reduced=false) {
    points.visible = strength > 0.02;
    if (!points.visible) {
      began=-1;
      return;
    }
    const t = clock.value;
    if(began<0)began=t;
    material.opacity = strength*(reduced?1:Math.min(1,(t-began)/1.2));
    const arr = geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const intensity=.18+.82*(.5+.5*Math.sin(t*(1.3+s.speed)+s.phase))**2;
      colors.setXYZ(i,intensity*2.3,intensity*2.7,intensity*.54);
      arr[i * 3] = s.bx + Math.sin(t * s.speed + s.phase) * s.amp;
      arr[i * 3 + 1] = s.by + Math.sin(t * s.speed * 1.3 + s.phase * 2) * 0.32;
      arr[i * 3 + 2] = s.bz + Math.cos(t * s.speed * 0.9 + s.phase) * s.amp;
      if(i<lights.length){
        lights[i].position.fromArray(arr,i*3);
        lights[i].intensity=intensity*material.opacity*.56;
      }
    }
    colors.needsUpdate=true;
    geometry.attributes.position.needsUpdate = true;
  }
  return { points, step };
}
