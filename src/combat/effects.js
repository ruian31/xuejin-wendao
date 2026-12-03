import * as THREE from 'three';
import { createCombatVisuals } from './combat-visuals.js';

const colorCache = new Map();
const tau = Math.PI * 2;
const screen = new THREE.Vector3();
const materialOptions = { transparent: true, depthWrite: false, toneMapped: false };
const billboard = new THREE.PlaneGeometry(1.1, 0.075);
const unitRing = new THREE.RingGeometry(0.91, 1, 90).rotateX(-Math.PI / 2);
const thinRing = new THREE.RingGeometry(0.978, 1, 120).rotateX(-Math.PI / 2);
const threatDisc = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const shadowDisc = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
const diamond = new THREE.OctahedronGeometry(1, 0);

function colorOf(hex) {
  if (!colorCache.has(hex)) colorCache.set(hex, new THREE.Color(hex));
  return colorCache.get(hex);
}

function flat(hex, opacity = 1, additive = true) {
  return new THREE.MeshBasicMaterial({ ...materialOptions, color: hex, opacity, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
}

function ring(hex, opacity, crisp = false) {
  return new THREE.Mesh(crisp ? thinRing : unitRing, flat(hex, opacity));
}

export function createEffects(scene, camera, game, { groundHeight } = {}) {
  const group = new THREE.Group();
  group.name = '寒灯山战斗特效';
  scene.add(group);

  const labelLayer = document.createElement('div');
  labelLayer.setAttribute('aria-hidden', 'true');
  labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden';
  game.append(labelLayer);

  const landmarkGroup = new THREE.Group();
  const glyph = ring(0xe9d29a, 0.5, true);
  const innerGlyph = ring(0x9cdefa, 0.38, true);
  const arrow = new THREE.Mesh(diamond, flat(0xffe2a4, 0.82));
  const arrowGlow = new THREE.Mesh(diamond, flat(0xf9bb65, 0.09));
  arrow.scale.set(0.16, 0.235, 0.16);
  arrowGlow.scale.set(0.33, 0.51, 0.33);
  landmarkGroup.add(glyph, innerGlyph, arrow, arrowGlow);
  group.add(landmarkGroup);
  landmarkGroup.visible = false;

  const size = 600;
  const positions = new Float32Array(size * 3);
  const colors = new Float32Array(size * 3);
  const alpha = new Float32Array(size);
  const scales = new Float32Array(size);
  const shapes = new Float32Array(size);
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  particleGeometry.setAttribute('tint', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));
  particleGeometry.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  particleGeometry.setAttribute('pointSize', new THREE.BufferAttribute(scales, 1).setUsage(THREE.DynamicDrawUsage));
  particleGeometry.setAttribute('particleShape', new THREE.BufferAttribute(shapes, 1).setUsage(THREE.DynamicDrawUsage));
  const particles = Array.from({ length: size }, () => ({ x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, current: 0, life: 1, size: 1, gravity: 1, floor: .09 }));
  const particleSystem = new THREE.Points(particleGeometry, new THREE.ShaderMaterial({
    ...materialOptions, blending: THREE.AdditiveBlending,
    uniforms: { pixel: { value: Math.min(devicePixelRatio, 1.5) } },
    vertexShader: `
      attribute vec3 tint;
      attribute float alpha, pointSize, particleShape;
      varying vec4 glow;
      varying float shape;
      uniform float pixel;
      void main(){
        glow = vec4(tint, alpha);
        shape = particleShape;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        gl_PointSize=max(1.0,pointSize*pixel);
      }
    `,
    fragmentShader: `
      varying vec4 glow;
      varying float shape;
      void main(){
        vec2 p=gl_PointCoord-0.5;
        if(shape>.5){
          float turn=shape>1.5? .79 : .57;
          p=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p;
          p.x*=shape>1.5? 2.1 : 1.47;
        }
        float diamond=abs(p.x)*0.74+abs(p.y);
        float round=length(p);
        float core=pow(max(0.0,1.0-diamond*3.8),1.7);
        float halo=pow(max(0.0,1.0-round*1.97),2.2);
        float spark=shape>1.5?pow(max(0.0,1.0-abs(p.x)*5.4-abs(p.y)*1.86),1.13):0.;
        gl_FragColor=vec4(mix(glow.rgb,vec3(1.0),core*0.75),(halo*0.69+core*0.86+spark*.64)*glow.a);
        #include <colorspace_fragment>
      }
    `,
  }));
  particleSystem.frustumCulled = false;
  group.add(particleSystem);
  let particleIndex = 0;
  let rng = 5132143;
  const effects = [];
  const labels = [];
  const persistent = new Set();
  function random() {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  }

  const particleKinds = {
    spark: { size: 1.12, drag: 1.35, rise: 1.1, life: .71, shape: 2 },
    slash: { size: .85, drag: 1.24, rise: .64, life: .83, shape: 2 },
    ice: { size: 1.19, drag: 1.48, rise: .8, life: 1.22, shape: 1 },
    ember: { size: 1.18, drag: .32, rise: 1.1, life: 1.31, shape: 2 },
    seal: { size: 1.15, drag: .66, rise: 1.04, life: 1.28, shape: 1 },
    inward: { size: .72, drag: .12, rise: .64, life: .59, shape: 1 },
    default: { size: 1, drag: 1, rise: 1, life: 1, shape: 0 },
  };
  function burst(position, hex, count, speed = 2, direction = null, { variant = 'default' } = {}) {
    const color = colorOf(hex);
    const style = particleKinds[variant] ?? particleKinds.default;
    for (let index = 0; index < count; index++) {
      const id = particleIndex++ % size;
      const item = particles[id];
      const angle = random() * tau;
      const velocity = speed * (0.25 + random());
      const gathering = variant === 'inward';
      const distance = gathering ? .85 + random() * .95 : (random() - .5) * .30;
      item.x = position.x + Math.cos(angle) * distance;
      item.y = position.y + (random() - 0.5) * .24;
      item.z = position.z + Math.sin(angle) * distance;
      item.dx = Math.cos(angle) * velocity * (gathering ? -1.62 : 1) + (direction?.x ?? 0) * speed * .64;
      item.dy = (random() * .83 + .20) * speed * style.rise;
      item.dz = Math.sin(angle) * velocity * (gathering ? -1.62 : 1) + (direction?.z ?? 0) * speed * .64;
      item.current = 0;
      item.life = (.24 + random() * .62) * style.life;
      item.size = (2.5 + random() * 7.5) * style.size;
      item.gravity = 3.85 * style.drag;
      item.floor = (groundHeight?.(item.x, item.z) ?? 0) + .075;
      shapes[id] = style.shape;
      colors[id * 3] = color.r;
      colors[id * 3 + 1] = color.g;
      colors[id * 3 + 2] = color.b;
    }
    particleGeometry.attributes.tint.needsUpdate = true;
    particleGeometry.attributes.particleShape.needsUpdate = true;
  }
  for (const p of particles) p.current = p.life;

  function add(object, life, animation) {
    effects.push({ object, life, time: 0, animation });
    group.add(object);
    animation(object, 0, 0);
  }

  function dispose(object) {
    group.remove(object);
    const geometries = new Set();
    const materials = new Set();
    object.traverse((item) => {
      if (!item.isMesh && !item.isLine && !item.isLineSegments) return;
      if (item.geometry.userData.temporary) geometries.add(item.geometry);
      materials.add(item.material);
      if (item.isInstancedMesh) item.dispose();
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
  }

  const combat = createCombatVisuals({ sceneAdd: add, random, burst, camera, groundHeight });

  function telegraph(hex) {
    const target = new THREE.Mesh(threatDisc, new THREE.ShaderMaterial({
      ...materialOptions, side: THREE.DoubleSide, forceSinglePass: true,
      uniforms: { progress: { value: 0 }, gold: { value: colorOf(hex === 0xb290ff ? 0xffbc9a : 0xff9b83) } },
      vertexShader: `varying vec2 p;void main(){p=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `
        varying vec2 p;
        uniform float progress;
        uniform vec3 gold;
        float stroke(float a,float w){return 1.0-smoothstep(w,w*1.72,abs(a));}
        void main(){
          float r=length(p),a=atan(p.y,p.x),angle=fract(a/6.28318+.5);
          if(r>.997) discard;
          float marked=1.0-smoothstep(progress-.015,progress+.025,angle);
          float border=stroke(r-.934,.017);
          float crown=stroke(r-.838,.008)*step(.34,fract(angle*12.0));
          float slant=stroke(sin(a*16.0+r*9.5),.135)*smoothstep(.77,.80,r)*(1.0-smoothstep(.865,.895,r));
          float lead=stroke(r-(.1+.74*progress),.014);
          float shade=(1.0-smoothstep(.62,.95,r))*(.15+.20*progress);
          float hatch=stroke(sin((p.x-p.y)*39.0),.185)*(1.0-smoothstep(.47,.85,r))*progress*.1;
          float ink=max(.55*border, crown*.35+slant*.54)+lead*.45;
          vec3 color=mix(vec3(.46,.056,.041),gold,clamp(ink+marked*.31,0.,1.));
          gl_FragColor=vec4(color,clamp(shade+hatch+ink*(.87+marked*.29),0.,.91));
          #include <colorspace_fragment>
        }
      `,
    }));
    target.visible = false;
    target.renderOrder = 5;
    persistent.add(target);
    group.add(target);
    return {
      show(position, radius, progress) {
        target.visible = true;
        target.position.copy(position);
        target.position.y = (groundHeight?.(position.x, position.z) ?? 0) + .092;
        target.scale.set(radius * 1.07, 1, radius * 1.07);
        target.material.uniforms.progress.value = progress;
      },
      hide() { target.visible = false; },
    };
  }

  function healthBar(boss) {
    const bar = new THREE.Group();
    if (boss) return bar;
    bar.add(new THREE.Mesh(billboard, flat(0x090e19, 0.86, false)));
    const fill = new THREE.Mesh(billboard, flat(0x8bcee8, 0.94, false));
    fill.position.z = 0.004;
    bar.add(fill);
    bar.visible = false;
    persistent.add(bar);
    group.add(bar);
    return bar;
  }

  function positionHealth(bar, position, percentage, hex) {
    bar.position.copy(position);
    bar.position.y += 1.62;
    bar.quaternion.copy(camera.quaternion);
    const fill = bar.children[1];
    fill.scale.set(percentage * 0.96, 0.65, 1);
    fill.position.x = (percentage - 1) * 0.535;
    fill.material.color.copy(colorOf(hex));
  }

  function label(position, text, hex, strong) {
    const node = document.createElement('span');
    node.textContent = text;
    node.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;color:#${hex.toString(16).padStart(6, '0')};font:700 ${strong ? 19 : 15}px system-ui,sans-serif;text-shadow:0 1px 2px #0c1320,0 0 12px currentColor;font-variant-numeric:tabular-nums;will-change:transform,opacity`;
    node.style.opacity = 0;
    labelLayer.append(node);
    for (const item of labels) {
      if (item.elapsed < .59 && item.position.distanceToSquared(position) < 1.1) {
        item.targetLift = Math.min(48, item.targetLift + 24);
      }
    }
    labels.push({ node, position: position.clone(), elapsed: 0, side: (random() - 0.5) * 17, lift: 0, targetLift: 0 });
  }

  function landmark(position, time, near) {
    landmarkGroup.visible = !!position;
    if (!position) return;
    landmarkGroup.position.copy(position);
    landmarkGroup.position.y = (groundHeight?.(position.x, position.z) ?? position.y) + .102;
    const localScale = near ? 1.11 : 0.94;
    glyph.scale.setScalar(localScale * (0.53 + (Math.sin(time * 1.85) + 1) * 0.064));
    innerGlyph.scale.setScalar(localScale * 0.35);
    glyph.material.opacity = near ? 0.87 : 0.45;
    arrow.position.y = (position.z === -3 ? 4.75 : position.z === -24 ? 2.95 : 1.30) + Math.sin(time * 2.5) * 0.13;
    arrow.rotation.set(0.08, time * 0.85, 0.04);
    arrowGlow.position.copy(arrow.position);
    arrowGlow.rotation.copy(arrow.rotation);
  }

  const shadowMaterial = new THREE.ShaderMaterial({
    ...materialOptions,
    uniforms: { opacity: { value: 0.33 } },
    vertexShader: `varying vec2 p; void main(){p=uv-0.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec2 p; uniform float opacity; void main(){gl_FragColor=vec4(0.027,0.051,0.094,opacity*pow(max(0.0,1.0-length(p)*2.0),1.2));}`,
  });

  function contactShadow(radius) {
    const object = new THREE.Mesh(shadowDisc, shadowMaterial);
    object.scale.set(radius, 1, radius * 0.73);
    object.renderOrder = -1;
    group.add(object);
    return object;
  }

  function update(dt) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i];
      effect.time += dt;
      if (effect.time >= effect.life) {
        dispose(effect.object);
        effects.splice(i, 1);
        continue;
      }
      effect.animation(effect.object, effect.time / effect.life, effect.time);
    }
    for (let i = 0; i < size; i++) {
      const item = particles[i];
      if (item.current >= item.life) {
        alpha[i] = 0;
        continue;
      }
      item.current += dt;
      item.x += item.dx * dt;
      item.y += item.dy * dt;
      item.z += item.dz * dt;
      item.dy -= dt * item.gravity;
      if (item.y < item.floor && item.dy < 0) {
        item.y = item.floor;
        item.dy *= -0.28;
      }
      const p = Math.min(1, item.current / item.life);
      const offset = i * 3;
      positions[offset] = item.x;
      positions[offset + 1] = item.y;
      positions[offset + 2] = item.z;
      alpha[i] = (1 - p) ** 2.0 * 0.96;
      scales[i] = item.size * (1 - p * 0.67);
    }
    particleGeometry.attributes.position.needsUpdate = true;
    particleGeometry.attributes.alpha.needsUpdate = true;
    particleGeometry.attributes.pointSize.needsUpdate = true;
    const width = game.clientWidth;
    const height = game.clientHeight;
    for (let i = labels.length - 1; i >= 0; i--) {
      const item = labels[i];
      item.elapsed += dt;
      const p = item.elapsed / 0.81;
      if (p >= 1) {
        item.node.remove();
        labels.splice(i, 1);
        continue;
      }
      screen.copy(item.position).project(camera);
      const x = (screen.x * 0.5 + 0.5) * width + item.side * p;
      item.lift = THREE.MathUtils.lerp(item.lift, item.targetLift, 1 - Math.exp(-dt * 23));
      const y = (0.5 - screen.y * 0.5) * height - p * 36 - item.lift;
      item.node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%,-50%) scale(${(0.98 + Math.min(0.14, p)).toFixed(2)})`;
      item.node.style.opacity = String(Math.min(1, p * 18, (1 - p) * 3.2));
    }
  }

  function clear() {
    for (const effect of effects) dispose(effect.object);
    effects.length = 0;
    for (const item of persistent) dispose(item);
    persistent.clear();
    for (const item of labels) item.node.remove();
    labels.length = 0;
    for (const item of particles) item.current = item.life;
    alpha.fill(0);
    particleGeometry.attributes.alpha.needsUpdate = true;
    landmarkGroup.visible = false;
  }

  return { ...combat, burst, clear, contactShadow, healthBar, label, landmark, positionHealth, telegraph, update };
}
