import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const midpoint = -41;
const linear = (color) => new THREE.Color(color);

export function riverDistance(x, z) {
  return Math.abs(z - midpoint - Math.sin(x * .19) * .58 - Math.sin(x * .41) * .13);
}

export function northGroundHeight(x, z, base) {
  if (z > -25 || z < -68) return base;
  const bridge = 1 - THREE.MathUtils.smoothstep(Math.abs(x), 2.75, 3.52);
  const river = 1 - THREE.MathUtils.smoothstep(riverDistance(x, z), 2.03, 3.13);
  const deck = .105 + Math.cos((z - midpoint) * .52) * .13;
  const ramp = 1 - THREE.MathUtils.smoothstep(Math.abs(z - midpoint), 2.95, 4.11);
  return THREE.MathUtils.lerp(base - river * 1.26, deck, bridge * ramp);
}

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function planeGlow(root, texture, x, y, z, width, length, color, opacity) {
  const mat = new THREE.MeshBasicMaterial({ map: texture, color, transparent: true, depthWrite: false, opacity, blending: THREE.AdditiveBlending, toneMapped: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, y, z);
  plane.scale.set(width, length, 1);
  root.add(plane);
  return plane;
}

function lightBloom(root, texture, x, y, z, size, color, alpha) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color, transparent: true, depthWrite: false, opacity: alpha, blending: THREE.AdditiveBlending, toneMapped: false }));
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  root.add(sprite);
  return sprite;
}

function makeCanvasTexture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function newParts() {
  const containers = new Map();
  const transform = new THREE.Object3D();
  function add(geometry, material, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, shadow = true) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    part.applyMatrix4(transform.matrix);
    part.deleteAttribute('uv');
    let row = containers.get(material);
    if (!row) {
      row = { parts: [], shadow };
      containers.set(material, row);
    }
    row.parts.push(part);
  }
  function finish(root) {
    for (const [material, { parts, shadow }] of containers) {
      const merged = mergeGeometries(parts);
      for (const part of parts) part.dispose();
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  return { add, finish };
}

function createIceRiver(root) {
  const points = [];
  const indices = [];
  for (let i = 0; i <= 120; i++) {
    const x = -38 + i * .65;
    const z = midpoint + Math.sin(x * .19) * .58 + Math.sin(x * .41) * .13;
    const width = 2.86 + Math.sin(x * .74) * .14;
    points.push(x, -.84, z - width, x, -.84, z + width);
    if (i > 0) {
      const a = (i - 1) * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setIndex(indices);
  geom.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const clock = { value: 0 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { clock },
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 p; void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `
      uniform float clock;
      varying vec2 p;
      float hash(vec2 x){x=fract(x*vec2(.1036,.1077));x+=dot(x,x.yx+32.19);return fract((x.x+x.y)*x.y);}
      float n(vec2 x){vec2 d=floor(x),f=fract(x);f=f*f*(3.0-2.0*f); return mix(mix(hash(d),hash(d+vec2(1,0)),f.x),mix(hash(d+vec2(0,1)),hash(d+vec2(1)),f.x),f.y);}
      vec2 iceCell(vec2 x){
        vec2 g=floor(x),f=x-g; float a=8.0,b=8.0,c=.2;
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
          vec2 tile=vec2(float(i),float(j));vec2 seed=vec2(hash(g+tile),hash(g+tile+31.8));
          vec2 q=tile+seed*.78+.11-f;float d=dot(q,q);
          if(d<a){b=a;a=d;c=seed.x;}else{b=min(d,b);}
        }
        return vec2(sqrt(b)-sqrt(a),c);
      }
      void main(){
        float axis = p.y + 41.0 - sin(p.x*.19)*.58 - sin(p.x*.41)*.13;
        float shore = smoothstep(1.15,2.62,abs(axis));
        float slow = n(p*vec2(.49,1.73))*.65+n(p*vec2(1.7,3.9))*.35;
        float flow = n(vec2(p.x*.245-clock*.18,p.y*3.8+sin(p.x*.22)*.71));
        vec2 cell = iceCell(p*vec2(.92,1.1)+n(p*3.9)*.16);
        float crack = (1.0-smoothstep(.007,.043,cell.x))*(.18+slow*.58);
        float scratch = pow(n(p*vec2(5.0,19.0)),4.0)*n(p*vec2(1.1,4.5));
        float stream = pow(flow,.79)*(1.0-smoothstep(0.0,2.7,abs(axis)));
        float glow = pow(n(vec2(p.x*.17+clock*.11,p.y*1.76)),1.65) * .37;
        vec3 deep = mix(vec3(.023,.065,.123),vec3(.078,.25,.32),slow*.64+glow);
        vec3 skim = mix(deep,vec3(.17,.57,.65),stream*(.33+cell.y*.32));
        skim += vec3(.18,.47,.56)*(crack*.51+scratch*.39+shore*.21);
        float powder = smoothstep(.37,.86,slow+shore*.23);
        skim = mix(skim,vec3(.27,.44,.54),powder*shore*.78);
        float blueCast = 1.0-smoothstep(12.0,33.0,abs(p.x));
        gl_FragColor = vec4(skim*mix(.51,1.0,blueCast),1.0);
      }
    `,
  });
  const ice = new THREE.Mesh(geom, mat);
  ice.name = '极光下的断霜河';
  root.add(ice);
  return clock;
}

function createAurora(root, z, xOffset, span, height, strength, hue) {
  const geometry = new THREE.PlaneGeometry(span, height, 72, 12);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const v = position.getY(i) / height + .5;
    const fold = Math.sin(x * .33) * 1.36 + Math.sin(x * .76 + 1.7) * .57 + x * .11;
    position.setXYZ(i, x, v * height + Math.sin(x * .129) * .91, fold + (v * v) * (1.2 + Math.sin(x * .3) * .55));
  }
  const clock = { value: 0 };
  const opacity = { value: strength };
  const material = new THREE.ShaderMaterial({
    uniforms: { clock, opacity, hue: { value: new THREE.Vector3(...hue) } },
    vertexShader: `varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `
      uniform float clock, opacity;
      uniform vec3 hue;
      varying vec2 p;
      void main(){
        float lower = .12 + .07*sin(p.x*12.0+clock*.25) + .035*cos(p.x*30.4-clock*.47);
        float veil = smoothstep(lower-.07,lower+.11,p.y) * exp(-3.5*max(0.0,p.y-lower)) * (1.0-smoothstep(.63,1.0,p.y));
        float strands=pow(.47+.53*sin(p.x*487.0+sin(p.x*36.8+clock*.4)*5.0),4.0)*.37;
        float ripples = .58+.20*cos(p.x*83.1-clock*.65)+.15*cos(p.x*156.4+clock*.42)+strands;
        float shape=smoothstep(0.0,.19,p.x)*(1.0-smoothstep(.73,1.0,p.x));
        vec3 color = mix(hue,vec3(.31,.35,.68),pow(p.y,1.4));
        gl_FragColor=vec4(color,veil*shape*ripples*opacity);
      }
    `,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(xOffset, 1.05, z);
  mesh.name = '有空间深度的极光幕';
  mesh.renderOrder = 3;
  root.add(mesh);
  return { clock, opacity };
}

function createRiverBridge(root, groundHeight, obstacles, glowTexture) {
  const bridge = new THREE.Group();
  bridge.name = '横跨断霜河的双拱石桥';
  root.add(bridge);
  const random = seeded(77078);
  const parts = newParts();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const post = new THREE.CylinderGeometry(.37, .47, 1, 6);
  const stones = [0x3c5165, 0x465d6c, 0x526773, 0x43586b, 0x4c626f].map((color) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: .95 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = 'varying vec3 vBridge;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBridge=position;');
      shader.fragmentShader = 'varying vec3 vBridge;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 p=vBridge;
        float grain = fract(sin(dot(floor(p*19.0), vec3(53.32,11.89,27.15)))*9731.91);
        float d = sin(p.z*9.27+sin(p.x*13.76)*1.83)*sin(p.x*7.71+cos(p.z*7.22)*2.05);
        float motte = .5+.5*sin((p.y+p.z*.81)*5.6+sin(p.x*6.21)*2.2);
        diffuseColor.rgb *= .82+grain*.132+motte*.13+d*.13;
      `);
    };
    material.customProgramCacheKey = () => 'xuejin-weathered-bridge';
    return material;
  });
  const snow = new THREE.MeshStandardMaterial({ color: 0x96afbc, roughness: .93 });
  const lacquer = new THREE.MeshStandardMaterial({ color: 0x322d33, roughness: .83 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x406470, roughness: .64, metalness: .15 });
  const ember = new THREE.MeshBasicMaterial({ color: 0x9af5e1, toneMapped: false });
  for (let row = 0; row < 14; row++) {
    const z = -44.91 + row * .596;
    for (let col = 0; col < 6; col++) {
      const x = (col - 2.5) * .916;
      const y = groundHeight(x, z);
      const material = stones[Math.floor(random() * stones.length)];
      const width = .873 + random() * .04;
      parts.add(box, material, x, y - .025, z, width, .14, .577, 0, (random() - .5) * .028, 0);
      if (col === 0 || col === 5 || random() < .12) {
        parts.add(box, snow, x + (random() - .5) * .39, y + .058, z - .20 + random() * .17, .23 + random() * .46, .025, .05 + random() * .14, 0, .025, 0, false);
      }
    }
  }
  for (const side of [-1, 1]) {
    const wallX = side * 2.75;
    for (let i = 0; i < 14; i++) {
      const z = -44.29 + i * .50;
      const y = groundHeight(side * 2.6, z);
      const arch = Math.cos((z - midpoint) * .59) * .55;
      parts.add(box, stones[i % stones.length], wallX, y - .19 - (1 - arch) * .10, z, .42, .41 + (1 - arch) * .21, .511, 0, 0, 0);
      parts.add(box, stones[1], wallX, y + .17, z, .19, .27, .495);
      if (i % 3 === 0) parts.add(box, snow, wallX, y + .329, z, .22, .074, .40, 0, 0, 0, false);
    }
    for (const z of [-44.44, -42.87, -40.82, -38.72, -37.37]) {
      const y = groundHeight(side * 2.6, z);
      const x = side * 3.02;
      parts.add(post, stones[0], x, y + .27, z, 1, .82, 1, 0, Math.PI / 6, 0);
      parts.add(box, stones[2], x, y + .69, z, .68, .15, .68, 0, .06, 0);
      parts.add(box, snow, x, y + .778, z, .63, .06, .63, 0, .06, 0, false);
      obstacles.push({ x: x + side * .12, z, r: .25 });
      if (z === -37.37 || z === -44.44) {
        parts.add(post, lacquer, x, y + .91, z, .68, .23, .68);
        parts.add(box, metal, x, y + 1.34, z, .44, .14, .44);
        parts.add(box, ember, x, y + 1.19, z, .21, .27, .21, 0, .2, 0, false);
        lightBloom(root, glowTexture, x, y + 1.19, z, 2.14, 0x52dec9, .43);
      }
    }
    for (const z of [-43.87, -38.26]) {
      parts.add(box, stones[0], wallX, -.66, z, .87, 1.04, .84, 0, .08, 0);
      parts.add(box, stones[1], wallX, -.34, z + .16, .97, .34, .74, 0, .08, 0);
    }
  }
  parts.finish(bridge);
}

function cliffGeometries() {
  const random = seeded(26947);
  const hues = [linear(0x14263a), linear(0x2a4359), linear(0x59839a), linear(0x88a9bb)];
  const variants = [];
  for (let variant = 0; variant < 5; variant++) {
    const points = [];
    const pos = [];
    const colors = [];
    const sides = 14;
    const tiers = 6;
    const slopes = Array.from({ length: sides }, () => .78 + random() * .42);
    const tall = Array.from({ length: sides }, () => .79 + random() * .39);
    for (let row = 0; row <= tiers; row++) {
      const y = row / tiers;
      const falloff = 1 - y * (.19 + variant * .057) - Math.max(0, y - .68) * .65;
      for (let side = 0; side < sides; side++) {
        const a = side * TAU / sides + (random() - .5) * .14;
        const radius = falloff * (slopes[side] + (random() - .5) * .14);
        points.push(new THREE.Vector3(Math.cos(a) * radius - y * .26, y * tall[side] + (random() - .5) * .126, Math.sin(a) * radius + y * .17));
      }
    }
    function tri(a, b, c, top = false) {
      const direction = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      const blend = top ? .91 : Math.max(0, direction.y) * .56;
      const shade = random() * .48;
      const color = hues[0].clone().lerp(hues[1], .42 + shade).lerp(hues[2], blend).lerp(hues[3], top ? .43 + shade : 0);
      for (const v of [a, b, c]) {
        pos.push(...v);
        const tint = color.clone().multiplyScalar(.75 + v.y * .28 + random() * .26);
        colors.push(tint.r, tint.g, tint.b);
      }
    }
    for (let row = 0; row < tiers; row++) {
      for (let s = 0; s < sides; s++) {
        const next = (s + 1) % sides;
        const a = points[row * sides + s];
        const b = points[row * sides + next];
        const c = points[(row + 1) * sides + s];
        const d = points[(row + 1) * sides + next];
        tri(a,c,b);
        tri(b,c,d);
      }
    }
    for (let s = 0; s < sides; s++) tri(points[tiers * sides + s], new THREE.Vector3(-.21, 1.12, .21), points[tiers * sides + (s + 1) % sides], true);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    variants.push(geo);
  }
  return variants;
}

function carveCliffs(root, groundHeight, obstacles) {
  const random = seeded(39583);
  const shapes = cliffGeometries();
  const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 });
  stone.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vNorthStone;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvNorthStone=position;');
    shader.fragmentShader = `
      varying vec3 vNorthStone;
      float marbleHash(vec3 x){x=fract(x*vec3(.112,.107,.131));x+=dot(x,x.yzx+24.5);return fract((x.x+x.y)*x.z);}
      float marbleNoise(vec3 x){
        vec3 g=floor(x),p=fract(x); p=p*p*(3.0-2.0*p);
        float a=mix(marbleHash(g),marbleHash(g+vec3(1,0,0)),p.x);
        float b=mix(marbleHash(g+vec3(0,1,0)),marbleHash(g+vec3(1,1,0)),p.x);
        float c=mix(marbleHash(g+vec3(0,0,1)),marbleHash(g+vec3(1,0,1)),p.x);
        float d=mix(marbleHash(g+vec3(0,1,1)),marbleHash(g+vec3(1,1,1)),p.x);
        return mix(mix(a,b,p.y),mix(c,d,p.y),p.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p=vNorthStone;
      float depth=marbleNoise(p*1.9)*.7+marbleNoise(p*3.2)*.3;
      float fissures=pow(.52+.48*sin(p.y*9.2+p.x*.38+depth*2.1),7.0);
      float mica=marbleNoise(p*3.9);
      float mineral=marbleNoise(p*vec3(.65,2.75,.91));
      diffuseColor.rgb*=.73+mica*.21-fissures*.12+mineral*.27;
    `);
  };
  stone.customProgramCacheKey = () => 'xuejin-north-cliff-layers';
  const parts = newParts();
  for (const [x, z, w, h, d] of [
    [-13.6,-31.8,3.5,3.2,3.9], [-14.5,-38.1,4.8,5.1,4.0], [-13.9,-43.8,3.86,4.6,2.7],
    [-11.7,-47.2,3.47,2.6,3.4], [-12.1,-51.7,4.18,3.9,3.7], [-13.5,-57.2,5.3,6.3,5.2],
    [15.7,-36.1,3.7,3.4,3.4], [12.6,-43.9,3.7,4.9,2.6], [12.7,-49.2,4.2,4.9,3.5],
    [12.8,-54.5,4.8,4.0,4.2], [10.6,-60.2,4.3,5.9,3.95], [-10.4,-64.9,4.0,4.6,3.2],
    [17.0,-66.8,5.2,6.5,4.4], [15,-63.6,6,8,5], [-16,-62.8,7.5,8.3,5.9],
    [-23,-51.6,8,8.3,5.9], [24,-54.9,7.5,9.1,7], [-21,-35.8,6.9,7.2,5.3], [25,-38.9,6.8,7.5,5.8],
  ]) {
    const y = groundHeight(x, z) - .25;
    parts.add(shapes[Math.floor(random() * shapes.length)], stone, x, y, z, w, h, d, (random() - .5) * .14, random() * TAU, (random() - .5) * .13);
    if (Math.abs(x) < 15 && z > -60) obstacles.push({ x, z, r: Math.min(w, d) * .72 });
    for (let i = 0; i < 7; i++) {
      const angle = random() * TAU;
      const radius = (.73 + random() * .40) * Math.min(w,d);
      const xx = x + Math.cos(angle) * radius;
      const zz = z + Math.sin(angle) * radius;
      if (Math.abs(xx) < 7.4 && zz > -61) continue;
      const size = .32 + random() * .95;
      parts.add(shapes[i % shapes.length], stone, xx, groundHeight(xx, zz), zz, size, size * .91, size * .87, 0, random() * TAU, -.17);
    }
  }
  parts.finish(root);
}

function etchSign(root, text, x, y, z, width, height, foreground = '#cbb28a', background = '#252027') {
  const texture = makeCanvasTexture(256, 112, (ctx, w, h) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = foreground;
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 10, w - 18, h - 20);
    ctx.strokeRect(13, 14, w - 26, h - 28);
    ctx.font = `${text.length > 3 ? 37 : 49}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = foreground;
    ctx.fillText(text, w / 2, h / 2 + 1);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, color: 0xc8c4b9 }));
  sign.position.set(x, y, z);
  root.add(sign);
  return sign;
}

function buildNorthRelay(root, height, glowTexture, obstacles) {
  const x = 10.0;
  const z = -33.6;
  const y = height(x,z);
  const lodge = new THREE.Group();
  lodge.name = '雪驿及残存的传令火';
  lodge.position.set(x, y, z);
  lodge.rotation.y = -.12;
  root.add(lodge);
  const parts = newParts();
  const board = new THREE.BoxGeometry(1, 1, 1);
  const bowl = new THREE.CylinderGeometry(.34, .24, .36, 8);
  const foundation = new THREE.MeshStandardMaterial({ color: 0x46505e, roughness: .94 });
  const woods = [0x352e38, 0x534147, 0x4c383b, 0x3d363c].map((color) => new THREE.MeshStandardMaterial({ color, roughness: .95 }));
  const trim = new THREE.MeshStandardMaterial({ color: 0x6a5347, roughness: .86 });
  const floor = new THREE.MeshStandardMaterial({ color: 0x384252, roughness: .91 });
  const snow = new THREE.MeshStandardMaterial({ color: 0x8fa6b4, roughness: .94, side: THREE.DoubleSide });
  const glow = new THREE.MeshBasicMaterial({ color: 0xf09e56, toneMapped: false });
  const roofs = [0x232c3a, 0x344253, 0x394653, 0x2c3742].map((color) => new THREE.MeshStandardMaterial({ color, roughness: .92, side: THREE.DoubleSide }));
  parts.add(board, foundation, 0, .14, 0, 4.92, .31, 3.68);
  parts.add(board, floor, 0, .3, .49, 5.16, .14, 4.10);
  for (let row = 0; row < 14; row++) {
    const yy = .45 + row * .185;
    parts.add(board, woods[row % woods.length], 0, yy, -1.55, 4.84, .179, .15);
    parts.add(board, woods[(row + 2) % woods.length], -2.38, yy, .0, .14, .179, 3.13);
    parts.add(board, woods[(row + 1) % woods.length], 2.38, yy, .0, .14, .179, 3.13);
    for (const side of [-1, 1]) {
      const length = row > 4 && row < 11 ? .43 : 1.54;
      for (const offset of row > 4 && row < 11 ? [.90, 2.14] : [1.56]) {
        parts.add(board, woods[(row + 3) % woods.length], side * offset, yy, 1.55, length, .179, .14);
      }
      if (row >= 12) parts.add(board, woods[1], 0, yy, 1.55, 1.77, .18, .14);
    }
  }
  for (const side of [-1,1]) {
    for (const zz of [-1.51,1.54,2.33]) {
      parts.add(board, woods[0], side * (zz > 2 ? 2.45 : 2.37), 1.64, zz, .20, 2.78, .26);
      parts.add(board, foundation, side * (zz > 2 ? 2.45 : 2.37), .34, zz, .34, .24, .36);
    }
    parts.add(board, trim, side*1.47, 1.73, 1.62, 1.15, 1.01, .115);
    parts.add(board, glow, side*1.47, 1.73, 1.69, 1.006, .87, .035, 0, 0, 0, false);
    for (let i = 0; i < 4; i++) parts.add(board, woods[0], side*1.47 + (i - 1.5) * .23, 1.73, 1.74, .039, .94, .061, 0, 0, 0, false);
    for (let i = 0; i < 2; i++) parts.add(board, woods[0], side*1.47, 1.73 + (i - .5) * .29, 1.747, 1.08, .045, .058, 0, 0, 0, false);
    parts.add(board, trim, side*.61, 1.33, 1.62, .12, 2.02, .1);
    const lampX = side*2.16;
    parts.add(board, woods[0], lampX, 2.36, 2.40, .032, .35, .036);
    parts.add(bowl, trim, lampX, 2.11, 2.40, .54, .30, .54);
    parts.add(board, glow, lampX, 2.21, 2.40, .22, .25, .21, 0, .25, 0, false);
    lightBloom(lodge, glowTexture, lampX, 2.22, 2.43, 1.9, 0xff8147, .45);
    lightBloom(lodge, glowTexture, side * 1.47, 1.7, 1.76, 2.95, 0xe9904f, .57);
    planeGlow(lodge, glowTexture, side*1.61, .422, 2.45, 3.39, 3.76, 0xdd7b42, .35);
  }
  for (let i = 0; i < 8; i++) {
    parts.add(board, woods[i % 4], (i-3.5)*.125, 1.30, 1.58, .12, 1.81, .09);
    parts.add(board, foundation, (i-3.5)*.26, .15, 2.61, .239, .23, .73);
  }
  for (const zz of [-1.70,1.63,2.40]) parts.add(board, woods[1], 0, 2.82, zz, 5.26, .28, .25);
  for (let i=0;i<11;i++) parts.add(board, woods[0], (i-5)*.474, 2.94, 2.35, .089, .21, .43);
  parts.add(board, trim, 0, 2.34, 1.71, 1.31, .39, .07);
  etchSign(lodge, '雪驿', 0, 2.34, 1.75, 1.19, .35, '#d9a574', '#342830');
  const random = seeded(57577);
  // Individual overlapping bent rows give the eaves a tiled silhouette from above.
  for (const face of [-1,1]) {
    for (let i = 0; i < 26; i++) {
      const u = (i - 12.5) / 12.5;
      for (let j = 0; j < 8; j++) {
        const v=(j+.5)/8;
        const yy=3.03 + (1-v)**2*.91 + Math.abs(u)**6*v*.55;
        const tileX=u*2.94;
        const tileZ=face*v*2.58+.12;
        const lean=face*Math.atan((1-v)*.76);
        parts.add(board, roofs[(i+j)%4], tileX, yy, tileZ, .244, .079, .349, lean,.012,0);
        if (random() < .18 + (j > 3 ? .16 : 0)) parts.add(board, snow, tileX + (random()-.5)*.06, yy + .05, tileZ - face*.022, .09+random()*.12, .026, .22+random()*.08, lean,0,0,false);
      }
    }
  }
  parts.add(board, roofs[1], 0, 3.98, .12, 6.35, .16, .23);
  parts.add(board, snow, -.54, 4.077, .12, 3.9, .046, .20, 0, 0, 0, false);
  parts.add(board, woods[1], 3.10, 3.97, .124, .18, .43, .24, 0, 0, .4);
  parts.add(board, woods[1], -3.10, 3.97, .124, .18, .43, .24, 0, 0, -.4);
  parts.finish(lodge);
  planeGlow(root, glowTexture, 8.59, height(8.59,-31.77) + .05, -31.77, 7.2, 5.1, 0xc46f3e, .19);
  for (const x of [8.2,9.5,10.8,12.1]) for (const z of [-34.57,-33.47,-32.37]) obstacles.push({x,z,r:.60});

  const set = newParts();
  const slate = new THREE.MeshStandardMaterial({ color: 0x2c3946, roughness: .97 });
  const cap = new THREE.MeshStandardMaterial({ color: 0x7d8993, roughness: .97 });
  const ox = -7;
  const oz = -34;
  const oy = height(ox,oz);
  set.add(bowl, slate, ox, oy+.13, oz, 1.75, 1, 1.75);
  set.add(board, slate, ox, oy+.69, oz, .59, 1.22, .31, -.08, .16, .11);
  set.add(board, cap, ox-.055, oy+1.31, oz-.015, .54, .085, .35, -.08, .16, .11);
  const note = etchSign(root, '旧行记', ox-.045, oy+.96, oz+.174, .48, .30, '#c2ad8c', '#3b3840');
  note.rotation.set(-.08,.16,.11);
  obstacles.push({x:ox,z:oz,r:.38});
  set.add(bowl, foundation, 7.43, height(7.43,-32.12)+.13, -32.12, 1.4, .47, 1.4);
  set.add(bowl, woods[0], 7.43, height(7.43,-32.12)+.43, -32.12, .83, .7, .83);
  set.add(bowl, trim, 7.43, height(7.43,-32.12)+.64, -32.12, 1.34, .31, 1.34);
  set.finish(root);
  const wisp = lightBloom(root, glowTexture, 7.43, height(7.43,-32.12) + .98, -32.12, 2.85, 0xffaa58, .72);
  const ember = new THREE.Mesh(new THREE.OctahedronGeometry(.19, 0), glow);
  ember.position.copy(wisp.position);
  root.add(ember);
  const station = planeGlow(root, glowTexture, 7.43, height(7.43,-32.12)+.018, -32.12, 2.7,2.2, 0xe58b55, .31);
  const base = wisp.position.y;
  return (time) => {
    wisp.position.y = base + Math.sin(time * 4.5) * .07;
    wisp.material.opacity = .59 + .12 * Math.sin(time * 9.1);
    ember.position.y = wisp.position.y;
    ember.rotation.y = time * .7;
    station.material.opacity = .28 + .056 * Math.sin(time * 5);
  };
}

function createNorthernRoad(root, height, glowTexture, obstacles) {
  const random = seeded(23765);
  const parts = newParts();
  const chunk = new THREE.CylinderGeometry(.84, 1, .35, 6, 1);
  const wood = new THREE.BoxGeometry(1,1,1);
  const tones = [0x3f5260, 0x4b5e67, 0x586a71, 0x384854].map((color) => new THREE.MeshStandardMaterial({color, roughness:.96}));
  for (const [a,b] of [[-36.84,-26.4],[-50.0,-45.11]]) {
    for (let z = a; z < b; z += .85 + random() * .27) {
      for (let i = -1; i <= 1; i++) {
        if (random() < .25) continue;
        const x = i*.87+Math.sin(z*.33)*.28 + (random()-.5)*.54;
        const yy=height(x,z) - .026;
        parts.add(chunk, tones[Math.floor(random()*tones.length)], x, yy,z,.45+random()*.29,.24+random()*.28,.34+random()*.17,0,random()*TAU,.021, false);
      }
    }
  }
  for (let i=0;i<13;i++) {
    const x=i*.47+1.45;
    const z=-34 + Math.sin(i*.42)*.70 + (random()-.5)*.7;
    parts.add(chunk, tones[i%tones.length],x,height(x,z)-.015,z,.44,.3,.31,0,random()*TAU,0,false);
  }
  const postX = -2.24;
  const postZ = -37.18;
  const y = height(postX,postZ);
  parts.add(wood, tones[0], postX, y+.73,postZ,.16,1.50,.20,0,.05,-.09);
  parts.add(wood, tones[3], postX+.32,y+1.28,postZ,.96,.34,.10,0,.06,-.09);
  const bridge = etchSign(root,'断霜桥',postX+.32,y+1.28,postZ+.058,.88,.28);
  bridge.rotation.set(0,.06,-.09);
  obstacles.push({x:postX,z:postZ,r:.20});
  const tokenY=height(0,-27);
  parts.add(chunk, tones[1],0,tokenY,-27,1.48,.26,1.36,0,.21,0,false);
  parts.add(chunk, tones[2],0,tokenY+.051,-27,.86,.18,.80,0,.64,0,false);
  const edge = new THREE.TorusGeometry(.88,.017,6,48);
  const seam = new THREE.MeshBasicMaterial({color:0x6d999f, toneMapped:false});
  parts.add(edge, seam,0,tokenY+.085,-27,1,1,1,Math.PI/2,0,0,false);
  planeGlow(root,glowTexture,0,tokenY+.088,-27,2.67,2.74,0x457b85,.14);
  parts.finish(root);
}

function makeRisingSparks(root, x, y, z, color, count, radius, stretch, seed) {
  const random = seeded(seed);
  const rows = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) rows.set([random() * TAU, random(), random()], i * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(rows, 3));
  const uniforms = { clock: {value:0}, strength: {value:.35}, radius:{value:radius}, lift:{value:stretch}, tint:{value:linear(color)}, dpr:{value:Math.min(devicePixelRatio,1.5)} };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`uniform float clock,radius,lift,dpr; varying float alpha; void main(){
      float rise=fract(position.y+clock*(.13+.13*position.z));
      float arc = position.x+sin(clock*.43+position.y*13.0)*.27+rise*.54;
      float span = radius*(.25+position.z*.64)*(.64+sin(rise*3.14159)*.39);
      vec3 p=vec3(cos(arc)*span, rise*lift, sin(arc)*span);
      alpha=(sin(rise*3.14159))*(.21+position.z*.74);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
      gl_PointSize=dpr*(1.6+position.z*position.z*2.5);
    }`,
    fragmentShader:`uniform vec3 tint;uniform float strength;varying float alpha;void main(){
      float p=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,(1.0-smoothstep(.06,.46,p))*alpha*strength);
    }`,
  });
  const sparks = new THREE.Points(geometry,material);
  sparks.position.set(x,y,z);
  sparks.frustumCulled=false;
  sparks.renderOrder=3;
  root.add(sparks);
  return uniforms;
}

function createEcho(root, height, obstacles, glowTexture, x, z, frost) {
  const y=height(x,z);
  const base = new THREE.Group();
  base.position.set(x,y,z);
  base.name = frost ? '鸣霜碑' : '回雷盘';
  root.add(base);
  const parts=newParts();
  const slab = new THREE.BoxGeometry(1,1,1);
  const stand = new THREE.CylinderGeometry(.87,1.03,.33,8);
  const obsidian = new THREE.MeshStandardMaterial({color:frost ? 0x293f50 : 0x322a47,roughness:.89});
  const edge = new THREE.MeshStandardMaterial({color:frost ? 0x68888e : 0x75617e,roughness:.75});
  const lightColor=frost ? 0x75d7f4 : 0xc391ed;
  const highColor=frost ? 0xc7f5ff : 0xe5c1ff;
  const ink=new THREE.MeshBasicMaterial({color: lightColor, toneMapped:false, transparent:true, opacity:.5, blending:THREE.AdditiveBlending,depthWrite:false});
  const halo=planeGlow(root,glowTexture,x,y+.053,z,4.45,4.12,lightColor,.14);
  parts.add(stand,obsidian,0,.09,0,1.19,1,1.16,0,.19,0);
  parts.add(stand,edge,0,.29,0,.98,.285,.92,0,.19,0);
  parts.add(stand,obsidian,0,.35,0,.65,.17,.59,0,.22,0);
  const relic = new THREE.Group();
  relic.position.set(0,frost ? 1.11 : .86,0);
  base.add(relic);
  if (frost) {
    const stone = new THREE.ExtrudeGeometry(new THREE.Shape([
      new THREE.Vector2(-.43,-.82),new THREE.Vector2(.49,-.82),new THREE.Vector2(.40,.26),
      new THREE.Vector2(.27,.66),new THREE.Vector2(-.08,.78),new THREE.Vector2(-.52,.52),
    ]),{depth:.27,bevelEnabled:true,bevelSegments:1,bevelSize:.037,bevelThickness:.022});
    const tablet=new THREE.Mesh(stone,obsidian);
    tablet.rotation.set(-.14,.08,-.14);
    tablet.castShadow=true;
    relic.add(tablet);
    const signature=etchSign(relic,'鸣霜碑',-.016,.18,.307,.61,.27,'#a2d7e3','#30474f');
    signature.rotation.copy(tablet.rotation);
    const vein = new THREE.BufferGeometry().setFromPoints([[-.27,-.44,.31],[-.16,-.27,.33],[-.002,-.36,.328],[.032,-.07,.337],[.198,-.033,.339]].map((a)=>new THREE.Vector3(...a)));
    const seam = new THREE.Line(vein, new THREE.LineBasicMaterial({color:highColor,transparent:true,opacity:.69,toneMapped:false}));
    relic.add(seam);
    for (const [xx,zz,hh] of [[-.74,.21,.65],[-.95,-.31,.43],[.8,-.23,.95],[.61,.45,.37]]) {
      const crystal = new THREE.CylinderGeometry(0,.27,hh,5);
      parts.add(crystal,edge,xx,hh*.45,zz,1,1,1,.14,xx,.39*xx);
    }
  } else {
    const wheel = new THREE.TorusGeometry(.69,.069,6,37);
    const assembly=new THREE.Mesh(wheel,edge);
    assembly.rotation.set(-1.08,0,.18);
    assembly.castShadow=true;
    relic.add(assembly);
    const cut=new THREE.Mesh(new THREE.TorusGeometry(.597,.019,5,48),ink);
    cut.rotation.copy(assembly.rotation);
    relic.add(cut);
    const knot=new THREE.Mesh(new THREE.OctahedronGeometry(.30,0),edge);
    knot.scale.set(.87,1.6,.87);
    relic.add(knot);
    etchSign(base,'回雷盘',0,.39,.77,.61,.26,'#d8ccda','#3d3146');
    parts.add(slab,obsidian,-.64,.55,-.19,.14,.47,.21,0,.23,-.22);
    parts.add(slab,obsidian,.64,.55,-.19,.14,.47,.21,0,-.23,.22);
  }
  parts.finish(base);
  obstacles.push({x,z,r:.82});
  const bloom=lightBloom(root,glowTexture,x,y+(frost ? .86 : .95),z+.18,2.87,lightColor,.32);
  const embers=makeRisingSparks(root,x,y+.19,z,highColor,36,1.18,2.4,frost?919:771);
  return (time, lit) => {
    const breath=.5+.5*Math.sin(time*2.1 + (frost?0:1.6));
    halo.material.opacity=(lit?.34:.12)+.046*breath;
    bloom.material.opacity=(lit?.56:.25)+.08*breath;
    ink.opacity=(lit?.84:.46)+.06*breath;
    embers.clock.value=time;
    embers.strength.value=(lit?.89:.38)+breath*.1;
    if (!frost) {
      relic.rotation.y=time*.44;
      relic.position.y=.91+breath*.22;
    }
  };
}

function makeCourtyardTextures() {
  const base = makeCanvasTexture(1024, 1024, (ctx, w) => {
    const random = seeded(226134);
    const mid=w/2;
    ctx.translate(mid,mid);
    ctx.fillStyle='#253049';
    ctx.beginPath();ctx.arc(0,0,mid*.98,0,TAU);ctx.fill();
    let previous = .07;
    for (const [outer, count] of [[.21,12],[.40,18],[.65,27],[.84,32],[.96,42]]) {
      for (let i=0;i<count;i++) {
        const a=(i+.025)*TAU/count+previous*3;
        const b=(i+.978)*TAU/count+previous*3;
        const r1=(previous+.010+random()*.022)*mid;
        const r2=(outer-random()*.037)*mid;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);
        ctx.lineTo(Math.cos(a+.013)*r2,Math.sin(a+.013)*r2);
        ctx.lineTo(Math.cos(b-.011)*r2,Math.sin(b-.011)*r2);
        ctx.lineTo(Math.cos(b)*r1,Math.sin(b)*r1);
        ctx.closePath();
        ctx.fillStyle=`hsla(${211+random()*45},${13+random()*15}%,${24+random()*16}%,1)`;
        ctx.fill();
        ctx.strokeStyle='rgba(16,22,31,.83)';ctx.lineWidth=2.3;ctx.stroke();
        ctx.strokeStyle='rgba(188,180,190,.16)';ctx.lineWidth=1.6;
        ctx.beginPath();ctx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);
        ctx.lineTo(Math.cos(a+.013)*r2,Math.sin(a+.013)*r2);
        ctx.lineTo(Math.cos(b-.011)*r2,Math.sin(b-.011)*r2);
        ctx.stroke();
      }
      previous=outer;
    }
    for (let i=0;i<7500;i++) {
      const x=(random()-.5)*w;
      const y=(random()-.5)*w;
      ctx.fillStyle=random()>.5?'rgba(5,9,21,.15)':'rgba(164,182,195,.14)';
      ctx.fillRect(x,y,1+random()*7,.5+random()*2.1);
    }
    for(const [r,a,color] of [[.818,3,'#6b6276'],[.646,4,'#777183'],[.393,4,'#70677b'],[.204,3,'#716777']]) {
      ctx.beginPath();ctx.arc(0,0,mid*r,0,TAU);ctx.lineWidth=a;ctx.strokeStyle=color;ctx.stroke();
    }
    ctx.globalCompositeOperation='destination-in';
    const edge=ctx.createRadialGradient(0,0,mid*.84,0,0,mid);
    edge.addColorStop(0,'rgba(255,255,255,.97)');edge.addColorStop(.75,'rgba(255,255,255,.66)');edge.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=edge;ctx.fillRect(-mid,-mid,w,w);
  });
  const glyphs = makeCanvasTexture(1024, 1024, (ctx,w) => {
    const random=seeded(5612412);
    const m=w/2;
    ctx.translate(m,m);
    ctx.strokeStyle='white';ctx.lineCap='round';
    for (const r of [.201,.39,.65,.822]) {
      for (let i=0;i<16;i++) {
        const a=i*TAU/16;
        ctx.globalAlpha=.3+random()*.53;
        ctx.lineWidth=1.8+random()*1.1;
        ctx.beginPath();ctx.arc(0,0,m*r,a+.014+random()*.06,a+.365-random()*.052);ctx.stroke();
      }
    }
    for (let i=0;i<8;i++) {
      ctx.save();ctx.rotate(i*TAU/8);
      ctx.lineWidth=2.4;ctx.globalAlpha=.9;
      ctx.beginPath();
      ctx.moveTo(-25,-351);ctx.lineTo(0,-348);ctx.lineTo(14,-358);ctx.lineTo(31,-355);
      ctx.moveTo(-38,-358);ctx.lineTo(-18,-376);ctx.lineTo(-10,-386);ctx.lineTo(24,-385);
      ctx.moveTo(10,-373);ctx.lineTo(34,-376);ctx.lineTo(45,-386);
      ctx.moveTo(-25,-394);ctx.lineTo(-5,-407);ctx.lineTo(6,-407);
      ctx.stroke();
      ctx.globalAlpha=.32;ctx.beginPath();ctx.moveTo(11,-407);ctx.lineTo(16,-426);ctx.lineTo(45,-443);ctx.stroke();
      ctx.restore();
    }
  });
  return {base,glyphs};
}

function createCourtyard(root,height,glowTexture) {
  const texture=makeCourtyardTextures();
  const floor = new THREE.PlaneGeometry(15.8,15.8,24,24);
  floor.rotateX(-Math.PI/2);
  floor.translate(0,0,-54);
  const coords=floor.attributes.position;
  for(let i=0;i<coords.count;i++) coords.setY(i,height(coords.getX(i),coords.getZ(i))+.048);
  floor.computeVertexNormals();
  const stone=new THREE.Mesh(floor, new THREE.MeshStandardMaterial({map:texture.base, color:0xafb7c8, roughness:.96, transparent:true, alphaTest:.035, depthWrite:false}));
  stone.receiveShadow=true;
  stone.renderOrder=-1;
  stone.name='封雪台石纹地面';
  root.add(stone);
  const ink=new THREE.Mesh(floor,new THREE.MeshBasicMaterial({map:texture.glyphs,color:0xe5a3bc,transparent:true,opacity:.3,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending}));
  ink.position.y=.014;
  ink.renderOrder=1;
  root.add(ink);
  const pane=planeGlow(root,glowTexture,0,height(0,-54)+.044,-54,16.6,15.7,0x965ec5,.06);
  pane.renderOrder=1;
  const flames=[];
  const flameGeometry=new THREE.PlaneGeometry(1.9,3.1);
  const flameMaterial=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    uniforms:{t:{value:0},heat:{value:0}},
    vertexShader:'varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`
      uniform float t,heat; varying vec2 p;
      void main(){
        float y=p.y, curve=sin(y*14.0-t*9.2)*.08*y+sin(y*23.0-t*12.0)*.043;
        float edge=abs(p.x-.5-curve)/max(.04,.44*(1.0-y));
        float shape=(1.0-smoothstep(.2,1.0,edge+y*.12))*(1.0-smoothstep(.25,1.0,y));
        vec3 ink=mix(vec3(.98,.08,.018),vec3(1.,.69,.24),shape*shape);
        gl_FragColor=vec4(ink,shape*heat*.83);
        #include <colorspace_fragment>
      }`,
  });
  for(let i=0;i<8;i++) {
    const phase=i*TAU/8+.4,x=Math.sin(phase)*7.1,z=-54+Math.cos(phase)*7.1;
    const flame=new THREE.Mesh(flameGeometry,flameMaterial);
    flame.position.set(x,height(x,z)+1.46,z);
    flame.rotation.y=(i%2===0?.48:-.18);
    flame.visible=false;
    root.add(flame);
    flames.push(flame);
  }
  const cold=new THREE.Color(0xe5a3bc),hot=new THREE.Color(0xff6641);
  return (strength,time,heat) => {
    ink.material.opacity=.22+Math.min(1,strength)*.55+Math.sin(time*1.27)*.055;
    ink.material.color.copy(cold).lerp(hot,heat);
    pane.material.opacity=.055+.155*strength;
    flameMaterial.uniforms.t.value=time;
    flameMaterial.uniforms.heat.value=heat;
    for(let i=0;i<flames.length;i++) {
      const flame=flames[i];
      flame.visible=heat>.015;
      flame.scale.y=.8+Math.sin(time*7+i*2.3)*.15;
    }
  };
}

function makeMoonWound(root,height,glowTexture) {
  const x=0;
  const z=-60.4;
  const y=height(x,z);
  const shrine=new THREE.Group();
  shrine.name='封雪台后崩毁的天门';
  shrine.position.set(x,y,z);
  root.add(shrine);
  const parts=newParts();
  const board=new THREE.BoxGeometry(1,1,1);
  const pedestal=new THREE.CylinderGeometry(.78,1.04,1,7);
  const gray=new THREE.MeshStandardMaterial({color:0x323447,roughness:.93});
  const slate=new THREE.MeshStandardMaterial({color:0x414556,roughness:.92});
  const silver=new THREE.MeshStandardMaterial({color:0x6f7589,roughness:.91});
  const bronze=new THREE.MeshStandardMaterial({color:0x786264,roughness:.79,metalness:.19});
  const ember=new THREE.MeshBasicMaterial({color:0xd396c4,toneMapped:false});
  for (const s of [-1,1]) {
    const end=s*3.66;
    parts.add(pedestal,gray,end,.15,.15,1.56,.46,1.14,0,-.11,0);
    parts.add(board,slate,end,.46,.04,1.54,.28,1.09,0,.075,0);
    parts.add(board,silver,end,.62,.04,1.31,.12,1.02,0,.086,0);
    for(let step=0;step<3;step++) parts.add(board,slate,end+s*.15,.14*step,1.62-step*.44,1.49+(.13*step),.24,.46,0,.086,0);
    for (let i=0;i<9;i++) {
      if ((s===1&&i===6)||(s===-1&&i===8)) continue;
      const angle=.025+(i+.3)*.17;
      const xx=s*(Math.cos(angle)*3.61);
      const yy=.63+Math.sin(angle)*3.7;
      const rz=s*(Math.PI/2+angle);
      const thick=.42+(i%3)*.11;
      parts.add(board,i%3===1?silver:slate,xx,yy,-.045+Math.sin(i)*.11,.64,thick,.64,0,.05*s,rz);
      parts.add(board,gray,xx+s*.24,yy+.091,.045,.58,.28,.78,0,.034*s,rz);
      if (i%2===0) parts.add(board,bronze,xx-s*.115,yy+.006,.34,.29,.064,.050,0,0,rz);
      if (i%3===1) parts.add(board,ember,xx-s*.225,yy-.062,.26,.26,.022,.062,0,0,rz,false);
    }
    parts.add(pedestal,slate,s*5.94,.26,.61,.70,.68,.64,0,.4,0);
    parts.add(board,gray,s*5.94,1.26,.59,.51,1.51,.58,-.135,.32,-s*.10);
    parts.add(board,silver,s*6.07,2.04,.50,.65,.12,.79,-.12,.37,-s*.10);
  }
  const sign=etchSign(shrine,'封雪台',-3.75,1.12,.49,.72,.28,'#c3a5ad','#423747');
  sign.rotation.y = -.095;
  parts.finish(shrine);
  const geometry=new THREE.PlaneGeometry(6.5,5.7,24,18);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++) p.setZ(i,(1-(p.getX(i)/3.3)**2)*.41 + Math.cos(p.getY(i)*1.5)*.14);
  const fx = { time:{value:0}, charge:{value:0} };
  const material=new THREE.ShaderMaterial({
    uniforms:fx, transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 p; uniform float time; void main(){p=uv;vec3 q=position;q.z+=sin(p.y*11.0-time*2.1)*.16;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.0);}`,
    fragmentShader:`varying vec2 p;uniform float time,charge;void main(){
      vec2 q=(p-.5)*vec2(2.0,2.0);
      float ring=length(vec2(q.x,q.y*1.04));
      float frame = (1.0-smoothstep(.25,1.0,ring));
      float a = sin(q.y*19.0+q.x*1.7-time*2.5)+sin(q.y*37.0-time*3.0)*.24;
      float rib = pow(1.0-abs(sin(q.x*8.0 + sin(q.y*3.1-time*.76)*1.35 + a*.21)),6.0);
      float sheets=pow(.5+.5*sin(q.x*13.0+q.y*15.3+time*2.3),4.0)*.13;
      float deep=(.20+rib*.54+sheets)*frame;
      vec3 color=mix(vec3(.33,.18,.54),vec3(.76,.42,.62),clamp(rib*.6+p.y*.4,0.0,1.0));
      gl_FragColor=vec4(color,deep*charge);
    }`,
  });
  const portal=new THREE.Mesh(geometry,material);
  portal.position.set(.03,2.55,.07);
  portal.renderOrder=2;
  shrine.add(portal);
  const glow=lightBloom(shrine,glowTexture,0,2.05,.19,8.2,0xb575bc,.05);
  const sparks=makeRisingSparks(shrine,0,.27,.16,0xe4adcc,61,2.86,4.65,6473);
  return (time,charge) => {
    fx.time.value=time;
    fx.charge.value=charge*(.7+.091*Math.sin(time*.82));
    glow.material.opacity=.025+charge*.32;
    sparks.clock.value=time;
    sparks.strength.value=charge*.84+.05;
  };
}

function createChoices(root,height,glowTexture) {
  const parts=newParts();
  const stand=new THREE.CylinderGeometry(.65,.86,.29,8);
  const slab=new THREE.BoxGeometry(1,1,1);
  const stone=new THREE.MeshStandardMaterial({color:0x3b4352,roughness:.94});
  const lid=new THREE.MeshStandardMaterial({color:0x747587,roughness:.94});
  const lights=[];
  for (const [x,color] of [[-4,0x7bcfdf],[4,0xe5a56d]]) {
    const z=-57;
    const y=height(x,z);
    parts.add(stand,stone,x,y+.09,z,1.13,.81,1.04,0,.28,0);
    parts.add(slab,stone,x,y+.32,z,.39,.45,.42,0,.38,.036);
    parts.add(slab,lid,x,y+.56,z,.63,.12,.65,0,.38,.037);
    const stoneFlame = new THREE.Mesh(new THREE.OctahedronGeometry(.20,0),new THREE.MeshBasicMaterial({color,toneMapped:false}));
    stoneFlame.scale.y=1.9;
    stoneFlame.position.set(x,y+.94,z);
    stoneFlame.visible=false;
    root.add(stoneFlame);
    const glow=lightBloom(root,glowTexture,x,y+.94,z,2.65,color,.04);
    const pool=planeGlow(root,glowTexture,x,y+.054,z,3.42,3.94,color,.02);
    lights.push({stoneFlame,glow,pool,y,phase:x});
  }
  parts.finish(root);
  return (time,phase) => {
    const ready=phase==='resolve'||phase==='win';
    for(const {stoneFlame,glow,pool,y,phase:seed} of lights) {
      const pulse=.5+.5*Math.sin(time*2.2+seed);
      stoneFlame.visible=ready;
      stoneFlame.position.y=y+.93+pulse*.085;
      stoneFlame.rotation.y=time*.77;
      glow.material.opacity=ready ? .43+pulse*.20 : .035;
      pool.material.opacity=ready ? .25+pulse*.095 : .028;
    }
  };
}

export function createNorthPass(root, groundHeight, obstacles, glowTexture) {
  const north=new THREE.Group();
  north.name='断霜河北岸';
  root.add(north);
  const river = createIceRiver(north);
  const aurora = [
    createAurora(north,-44.7,-1.4,31,5.2,.52,[.19,.62,.55]),
    createAurora(north,-51.6,4.7,28,6.6,.32,[.12,.48,.60]),
    createAurora(north,-65.0,-4.6,37,9.7,.51,[.23,.54,.60]),
  ];
  carveCliffs(north,groundHeight,obstacles);
  createRiverBridge(north,groundHeight,obstacles,glowTexture);
  const relay=buildNorthRelay(north,groundHeight,glowTexture,obstacles);
  createNorthernRoad(north,groundHeight,glowTexture,obstacles);
  const echoes = [createEcho(north,groundHeight,obstacles,glowTexture,-5.5,-47,true),createEcho(north,groundHeight,obstacles,glowTexture,5.6,-48,false)];
  const court=createCourtyard(north,groundHeight,glowTexture);
  const wound=makeMoonWound(north,groundHeight,glowTexture);
  const choices=createChoices(north,groundHeight,glowTexture);
  let charge=0;
  let heat=0;
  return (dt,time,phase,state={}) => {
    river.value=time;
    for (const curtain of aurora) curtain.clock.value=time;
    relay(time);
    for(let i=0;i<echoes.length;i++) echoes[i](time,state.echoes?.[i]);
    const target=phase==='warden'?1:phase==='resolve'?.52:phase==='win'?.25:phase==='rift' ? .59 : state.riftActive ? .41 : .035;
    charge=THREE.MathUtils.lerp(charge,target,1-Math.exp(-Math.max(dt,0)*2.17));
    heat=THREE.MathUtils.lerp(heat,phase==='warden' && state.boss?.phase===2 ? 1 : 0,1-Math.exp(-Math.max(dt,0)*4.8));
    court(charge,time,heat);
    wound(time,charge);
    choices(time,phase);
  };
}
