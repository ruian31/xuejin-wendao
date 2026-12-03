import * as THREE from 'three';

function flightBlade() {
  const positions = [];
  const colors = [];
  const steel = [0x78bfd7, 0xdff7e8, 0x507f94, 0x437385].map((value) => new THREE.Color(value));
  const jade = [0x1e545b, 0x478983, 0x1c3449, 0x2c5365].map((value) => new THREE.Color(value));
  const bronze = new THREE.Color(0xe3b878);
  const silver = new THREE.Color(0xfff3ca);

  function triangle(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }

  function prism(sections, finish) {
    const rings = sections.map(([z, width, ridge]) => [[-width, 0, z], [0, ridge, z], [width, 0, z], [0, -ridge * .68, z]]);
    for (let r = 1; r < rings.length; r++) {
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        triangle(rings[r - 1][i], rings[r - 1][next], rings[r][i], finish[i]);
        triangle(rings[r][i], rings[r - 1][next], rings[r][next], finish[i]);
      }
    }
  }

  prism([[-.52, .22, .075], [-.22, .30, .095], [.49, .231, .089], [1.39, .165, .064], [1.99, .084, .039], [2.26, .006, .004]], steel);
  prism([[-1.70, .004, .005], [-1.52, .15, .105], [-1.37, .112, .070], [-.71, .105, .073], [-.53, .13, .089]], jade);
  for (const side of [-1, 1]) {
    const collar = [side * .09, .111, -.55];
    const crook = [side * .28, .076, -.80];
    const prong = [side * .52, .021, -.68];
    const tip = [side * .59, .028, -.428];
    const curl = [side * .38, .051, -.479];
    const lead = [side * .24, .062, -.308];
    triangle(collar, crook, prong, bronze);
    triangle(collar, prong, curl, bronze);
    triangle(collar, curl, lead, silver);
    triangle(prong, tip, curl, silver);
    for (let i = 0; i < 5; i++) {
      const z = -.72 - i * .131;
      triangle([side * .011, .086, z + .037], [side * .109, .027, z], [side * .09, .051, z - .026], bronze);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true, toneMapped: false }));
}

function bladeSeal() {
  const vertices = [];
  const ridge = [[-.33, .101], [.48, .094], [1.39, .069], [2.1, .031]];
  for (let i = 1; i < ridge.length; i++) {
    const [z1, y1] = ridge[i - 1], [z2, y2] = ridge[i];
    const width = z2 > 1.9 ? .004 : .026;
    vertices.push(-.028, y1, z1, .028, y1, z1, width, y2, z2, -.028, y1, z1, width, y2, z2, -width, y2, z2);
  }
  for (let i = 0; i < 4; i++) {
    const z = -.23 + i * .24;
    const y = .102 - i * .0022;
    vertices.push(0, y, z - .085, -.082, y - .016, z, 0, y, z + .038, 0, y, z - .085, 0, y, z + .038, .082, y - .016, z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0xeeffcb, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
  }));
}

function vaporRibbon(capacity, bands) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(capacity * bands * 2 * 3);
  const data = new Float32Array(capacity * bands * 2 * 3);
  const indices = [];
  for (let i = 0; i < capacity - 1; i++) {
    for (let band = 0; band < bands; band++) {
      const a = (i * bands + band) * 2;
      const b = a + bands * 2;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('ribbon', new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } }, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, depthWrite: false,
    vertexShader: `
      attribute vec3 ribbon;
      varying vec3 band;
      void main(){
        band=ribbon;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 band;
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.0-2.0*f);
        vec4 h=fract(sin(vec4(dot(i,vec2(46.3,117.1)),dot(i+vec2(1,0),vec2(46.3,117.1)),dot(i+vec2(0,1),vec2(46.3,117.1)),dot(i+1.0,vec2(46.3,117.1))))*43758.54);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
      void main(){
        float edge=1.0-smoothstep(.33,1.0,abs(band.x));
        float billow=noise(vec2(band.x*2.7+time*.31,band.y*20.0-time*.46));
        float filament=pow(max(0.0,1.0-abs(band.x+sin(band.y*16.0-time)*.29)),3.0);
        vec3 tint=mix(vec3(.19,.59,.72),vec3(.81,.98,.91),filament*.62+billow*.24);
        float alpha=(edge*(.26+billow*.43)+filament*.53)*band.z;
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = '掠雪云痕';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, positions, data };
}

function driftingSnow(capacity) {
  const geometry = new THREE.BufferGeometry();
  const attributes = new Float32Array(capacity * 2);
  const positions = new Float32Array(capacity * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('dust', new THREE.BufferAttribute(attributes, 2).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.ShaderMaterial({
    uniforms: { scale: { value: Math.min(globalThis.devicePixelRatio || 1, 1.6) } }, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float scale;
      attribute vec2 dust;
      varying vec2 mote;
      void main(){
        mote=dust;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        gl_PointSize=max(1.0,mote.y*scale);
      }`,
    fragmentShader: `
      varying vec2 mote;
      void main(){
        float radial=length(gl_PointCoord*2.0-1.0);
        float soft=(1.0-smoothstep(.08,1.0,radial));
        gl_FragColor=vec4(mix(vec3(.31,.66,.78),vec3(.91,1.0,.96),soft),soft*soft*mote.x);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Points(geometry, material);
  mesh.name = '御剑拨起的浮雪';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, attributes, positions };
}

export function createFlightVisual(scene) {
  const small = globalThis.matchMedia?.('(pointer: coarse)')?.matches;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const trackSize = small ? 16 : 23;
  const dustSize = small ? 32 : 56;
  const bands = 3;
  const vapor = vaporRibbon(trackSize + 1, bands);
  const snow = driftingSnow(dustSize);
  const sword = flightBlade();
  const seal = bladeSeal();
  sword.name = '御剑遁光 · 踏雪';
  sword.rotation.order = 'YXZ';
  sword.add(seal);
  scene.add(sword, vapor.mesh, snow.mesh);

  const points = new Float32Array(trackSize * 7);
  const flakes = new Float32Array(dustSize * 9);
  let count = 0;
  let head = -1;
  let flakeHead = 0;
  let seed = 181937;
  let clock = 0;
  let emission = 0;
  let lastX = NaN;
  let lastZ = NaN;
  let dirX = 0;
  let dirZ = 1;

  function sample() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function clear() {
    count = 0;
    head = -1;
    flakeHead = 0;
    flakes.fill(0);
    clock = emission = 0;
    lastX = lastZ = NaN;
    sword.visible = vapor.mesh.visible = snow.mesh.visible = false;
  }

  function record(x, y, z, intensity) {
    head = (head + 1) % trackSize;
    const i = head * 7;
    points[i] = x;
    points[i + 1] = y;
    points[i + 2] = z;
    points[i + 3] = dirX;
    points[i + 4] = dirZ;
    points[i + 5] = clock;
    points[i + 6] = intensity;
    count = Math.min(count + 1, trackSize);
  }

  function shed(x, y, z, intensity) {
    const i = flakeHead * 9;
    flakeHead = (flakeHead + 1) % dustSize;
    const side = (sample() - .5) * 1.26;
    const outward = side * (.8 + sample());
    const slip = .68 + sample() * 1.16;
    flakes[i] = x + dirZ * side;
    flakes[i + 1] = y + sample() * .12;
    flakes[i + 2] = z - dirX * side;
    flakes[i + 3] = -dirX * slip + dirZ * outward;
    flakes[i + 4] = .23 + sample() * .87;
    flakes[i + 5] = -dirZ * slip - dirX * outward;
    flakes[i + 6] = .30 + sample() * .49;
    flakes[i + 7] = flakes[i + 6];
    flakes[i + 8] = (2.0 + sample() * 6.4) * (.5 + .5 * intensity);
  }

  clear();
  return {
    clear,
    update(dt, time, player, heading, strength) {
      const step = Math.max(0, Math.min(.1, dt || 0));
      const active = Math.max(0, Math.min(1, strength || 0));
      const staticMotion = Boolean(reduced?.matches);
      const phase = staticMotion ? 0 : time || 0;
      let distance = Math.hypot(player.x - lastX, player.z - lastZ);
      if (distance > 6) { clear(); distance = 0; }
      const speed = step && Number.isFinite(distance) ? Math.min(14, distance / step) : 0;
      const velocity = Math.max(0, Math.min(1, (speed - 1) / 9));
      const directionLength = Math.hypot(heading.x, heading.z);
      if (directionLength > 1e-4) { dirX = heading.x / directionLength; dirZ = heading.z / directionLength; }
      lastX = player.x;
      lastZ = player.z;
      clock += step;

      sword.visible = active > .035;
      if (sword.visible) {
        const rise = .12 + .45 * active;
        sword.position.set(player.x, player.y + rise + Math.sin(phase * 7) * .024, player.z);
        sword.rotation.set(staticMotion ? 0 : -.035 + Math.sin(phase * 4.1) * .019, Math.atan2(dirX, dirZ), Math.sin(phase * 4.8) * .027);
        sword.scale.setScalar(.84 + .16 * active);
        seal.material.opacity = .67 + Math.sin(phase * 8.0) * .18;
      }

      const x = player.x - dirX * 1.23;
      const y = player.y + .10 + active * .23;
      const z = player.z - dirZ * 1.23;
      const lifetime = staticMotion ? .36 : .72;
      while (count > 0 && clock - points[((head - count + 1 + trackSize) % trackSize) * 7 + 5] > lifetime) count--;
      const tip = head * 7;
      const moving = sword.visible && speed > 1.2;
      if (moving && (!count || Math.hypot(x - points[tip], z - points[tip + 2]) > .23)) {
        record(x, y, z, active * (.49 + velocity * .51));
      }

      const drawCount = count + Number(moving);
      vapor.mesh.visible = drawCount > 1;
      if (vapor.mesh.visible) {
        vapor.mesh.material.uniforms.time.value = phase;
        for (let row = 0; row < drawCount; row++) {
          const live = moving && row === 0;
          const src = ((head + trackSize - row + Number(moving)) % trackSize) * 7;
          const age = live ? 0 : Math.max(0, Math.min(1, (clock - points[src + 5]) / lifetime));
          const originX = live ? x : points[src];
          const originY = live ? y : points[src + 1];
          const originZ = live ? z : points[src + 2];
          const hx = live ? dirX : points[src + 3];
          const hz = live ? dirZ : points[src + 4];
          const alpha = (live ? active * (.49 + velocity * .51) : points[src + 6]) * (1 - age) ** 1.48;
          for (let band = 0; band < bands; band++) {
            const side = band ? (band === 1 ? -1 : 1) : 0;
            const drift = staticMotion ? 0 : Math.sin(phase * 5.3 - age * 6.4 + band * 2.1) * .097 * age;
            const center = side * (.14 + age * .32) + drift;
            const width = side ? .047 + age * .20 : .20 + age * .50;
            const curl = staticMotion ? 0 : Math.sin(age * 17 - phase * 2 + band) * .055 * age;
            const height = originY + (side ? .05 : -.12) + curl;
            for (let edge = 0; edge < 2; edge++) {
              const sign = edge ? 1 : -1;
              const i = ((row * bands + band) * 2 + edge) * 3;
              const lateral = center + sign * width;
              vapor.positions[i] = originX + hz * lateral;
              vapor.positions[i + 1] = height;
              vapor.positions[i + 2] = originZ - hx * lateral;
              vapor.data[i] = sign;
              vapor.data[i + 1] = age;
              vapor.data[i + 2] = alpha * (side ? .69 : .46) * (staticMotion ? .52 : 1);
            }
          }
        }
        vapor.mesh.geometry.attributes.position.needsUpdate = true;
        vapor.mesh.geometry.attributes.ribbon.needsUpdate = true;
        vapor.mesh.geometry.setDrawRange(0, (drawCount - 1) * bands * 6);
      }

      if (moving && !staticMotion) {
        const rate = small ? 26 : 44;
        emission += step * rate * velocity * active;
        while (emission >= 1) { shed(x, y, z, velocity); emission--; }
      }
      let showing = 0;
      for (let i = 0; i < flakes.length; i += 9) {
        const remaining = Math.max(0, flakes[i + 6] - step);
        flakes[i + 6] = remaining;
        if (!remaining || staticMotion) continue;
        flakes[i] += flakes[i + 3] * step;
        flakes[i + 1] += flakes[i + 4] * step;
        flakes[i + 2] += flakes[i + 5] * step;
        const progress = remaining / flakes[i + 7];
        snow.positions[showing * 3] = flakes[i];
        snow.positions[showing * 3 + 1] = flakes[i + 1];
        snow.positions[showing * 3 + 2] = flakes[i + 2];
        snow.attributes[showing * 2] = .68 * progress;
        snow.attributes[showing * 2 + 1] = flakes[i + 8] * (1.18 - progress * .23);
        showing++;
      }
      snow.mesh.visible = showing > 0;
      if (showing) {
        snow.mesh.geometry.attributes.position.needsUpdate = true;
        snow.mesh.geometry.attributes.dust.needsUpdate = true;
        snow.mesh.geometry.setDrawRange(0, showing);
      }
    },
  };
}
