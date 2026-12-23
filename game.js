import * as THREE from 'three';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

/* ============================================================
   1. 설정: 난이도를 바꾸고 싶으면 이 부분의 숫자만 고치세요
   ============================================================ */
const RULE = {
  walk: 4.4,          // 걷는 속도
  gazeWalk: 2.0,      // 눈빛을 쏘면서 걷는 속도
  range: 8.5,         // 눈빛이 닿는 거리
  basePower: 5,       // 처음 눈빛 세기 (내 뒤에 한 명 붙을 때마다 +1)
  gazeBase: 0.16,     // 눈빛이 1초에 채우는 기본량
  gazePerPower: 0.025,// 눈빛 세기 1마다 더해지는 양
  tap: 0.065,         // 대결 중 연타 한 번의 힘
  boost: 6,           // 안약을 먹었을 때 더해지는 눈빛 세기
  boostTime: 9        // 안약 효과 시간(초)
};
// goal: 내 뒤에 세워야 하는 인원, time: 제한시간(초), men: 화면 근처에 돌아다니는 남자 수
// rivals: 라이벌들의 눈빛 세기, steal: 라이벌이 내 줄을 노릴 확률(0~1)
const STAGES = [
  { name: '강의동 복도', place: 'hall', look: 'day', goal: 5, time: 60, men: 6, rivals: [4], steal: .2, star: 0,
    tip: '눈빛을 다 채우면 반해서 내 뒤로 줄을 서요.\n줄이 길수록 내 눈빛도 세져요.\n\n걷기: 방향키 또는 바닥 누르기\n눈빛: 스페이스바 또는 눈빛 버튼 꾹' },
  { name: '은행나무길', place: 'street', look: 'autumn', goal: 7, time: 70, men: 6, rivals: [6], steal: .4, star: 0,
    tip: '머리 위 숫자가 눈빛 세기예요.\n나보다 센 라이벌과 붙으면 빼앗겨요.\n\n대결이 시작되면 눈빛 버튼을 연타하세요!' },
  { name: '노을 진 복도', place: 'hall', look: 'sunset', goal: 9, time: 80, men: 6, rivals: [6, 8], steal: .45, star: .12,
    tip: '라이벌이 두 명이에요.\n라이벌 뒤에 선 남자도 빼앗을 수 있어요.\n\n파란 안약을 주우면 잠깐 눈빛이 세져요.' },
  { name: '축제의 밤', place: 'street', look: 'night', goal: 11, time: 85, men: 7, rivals: [8, 10], steal: .5, star: .16,
    tip: '노란 별을 단 인기남은 반하게 하기 어렵지만\n줄을 서면 눈빛 세기가 3이나 올라요.' },
  { name: '첫눈 오는 날', place: 'street', look: 'snow', goal: 13, time: 95, men: 8, rivals: [8, 10, 11], steal: .55, star: .16,
    tip: '마지막 스테이지, 라이벌이 세 명이에요.\n끝까지 줄을 지켜내세요.' }
];
const CAST = [
  { name: '단발', hair: 'bob', hc: '#3a2430', skin: '#ffd9bd', top: '#ff7a4d', bottom: '#3d5a9c', shoe: '#fff6e0', iris: '#7a4326', skirt: 1 },
  { name: '묶음머리', hair: 'pony', hc: '#9a5226', skin: '#ffd0ac', top: '#2fa58a', bottom: '#f3e3bd', shoe: '#7a4a35', iris: '#3f7b3a', skirt: 1 },
  { name: '긴 머리', hair: 'long', hc: '#23284f', skin: '#ffe0c9', top: '#ffd45c', bottom: '#46507e', shoe: '#ff5d8f', iris: '#2d4f9a' }
];
const RIVALS = [
  { name: '유나', hair: 'long', hc: '#5c3596', skin: '#ffe3d6', top: '#33285f', bottom: '#8f6be0', shoe: '#20244a', iris: '#8a5cf0', skirt: 1, mean: 1 },
  { name: '세라', hair: 'bob', hc: '#b9a7dd', skin: '#f3c39c', top: '#7a4bea', bottom: '#2c2850', shoe: '#ffffff', iris: '#6b46e5', mean: 1 },
  { name: '하린', hair: 'pony', hc: '#2a2142', skin: '#ffd9c4', top: '#c7b4ff', bottom: '#4b3a86', shoe: '#20244a', iris: '#9a5cf0', skirt: 1, mean: 1 }
];
const MEN = [
  { hair: 'short', hc: '#2b2230', skin: '#ffd2b0', top: '#3f7be0', bottom: '#39406e', shoe: '#ffffff', bag: '#f0a02e' },
  { hair: 'curly', hc: '#6b3d22', skin: '#f3c39c', top: '#f4efe2', bottom: '#5b5148', shoe: '#7a4a35' },
  { hair: 'cap', hc: '#3a2a22', skin: '#e3a877', top: '#2fa58a', bottom: '#262a45', shoe: '#ff7a4d', cap: '#e2574c' },
  { hair: 'part', hc: '#1f1d2b', skin: '#ffdcc2', top: '#8a6a4f', bottom: '#2f3350', shoe: '#20244a' },
  { hair: 'short', hc: '#a8662e', skin: '#ffd2b0', top: '#e9b949', bottom: '#4c5a86', shoe: '#ffffff', phones: '#ff5d5d' },
  { hair: 'part', hc: '#4a2c1e', skin: '#d99a6c', top: '#dfe6ee', bottom: '#6b7a55', shoe: '#ffffff', bag: '#5b8def' }
];
const STAR = { hair: 'part', hc: '#e9b949', skin: '#ffdcc2', top: '#ffffff', bottom: '#20244a', shoe: '#20244a', star: 1 };

/* ============================================================
   2. 도구 모음
   ============================================================ */
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const INK = '#20244a';

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('title').querySelector('p').textContent = '이 브라우저에서 3D(WebGL)를 켤 수 없어요. 다른 브라우저로 열어 주세요.'; $('start').hidden = true; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .5, 90);
const hemi = new THREE.HemisphereLight('#ffffff', '#b9a98c', 1.6), sun = new THREE.DirectionalLight('#fff1d6', 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 45 });
scene.add(hemi, sun, sun.target);

// 만화 느낌 재질: 명암이 3단계로 끊어져요
const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat); ramp.needsUpdate = true;
const toon = color => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, color });
const MAT = { free: toon('#ffffff'), mine: toon('#ffb3d3'), foe: toon('#bba6ff'), world: toon('#ffffff'), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
const outline = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
outline.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.019;'); };

// 여러 도형을 색칠해서 하나로 합치는 상자 (그려야 할 개수가 줄어 빨라져요)
class Clay {
  constructor() { this.list = []; }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.list.push(g); return this;
  }
  done() { return mergeGeometries(this.list); }
}
const ball = new THREE.SphereGeometry(1, 20, 14), tube = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
const pill = (r, h) => new THREE.CapsuleGeometry(r, h, 5, 12), rbox = (w, h, d, r = .05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const flat = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const heartShape = new THREE.Shape();
heartShape.moveTo(0, -.9); heartShape.bezierCurveTo(-1.5, .1, -.8, 1.1, 0, .35); heartShape.bezierCurveTo(.8, 1.1, 1.5, .1, 0, -.9);
const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: .3, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2, curveSegments: 8 });
const spikes = (n, r1, r2) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + Math.PI / 2, q = i % 2 ? r2 : r1 * (i % 4 ? 1 : .82); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; };
const starGeo = new THREE.ExtrudeGeometry(spikes(5, 1.1, .48), { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1 });

/* ============================================================
   3. 캐릭터 만들기 (성인 대학생들이에요)
   ============================================================ */
const partCache = new Map();
function parts(o) {
  if (partCache.has(o)) return partCache.get(o);
  const girl = !!o.iris, S = o.skin, H = 1.5, body = new Clay(), face = new Clay(), love = new Clay();
  // 몸통
  if (girl) {
    body.add(tube(.15, .2, .46), o.top, [0, .94, 0]).add(ball, o.top, [0, 1.14, 0], [0, 0, 0], [.19, .1, .15]);
    if (o.skirt) body.add(tube(.2, .37, .52, 22), o.bottom, [0, .56, 0]); else body.add(ball, o.bottom, [0, .7, 0], [0, 0, 0], [.21, .14, .17]);
  } else {
    body.add(rbox(.46, .56, .3, .12), o.top, [0, .92, 0]).add(rbox(.4, .2, .27, .09), o.bottom, [0, .66, 0]);
    if (o.bag) body.add(rbox(.36, .44, .2, .08), o.bag, [0, .96, -.23]);
  }
  body.add(tube(.075, .085, .14), S, [0, 1.17, 0]);
  // 머리와 머리카락
  body.add(ball, S, [0, H, 0], [0, 0, 0], [.36, .345, .335]).add(ball, S, [-.36, H - .03, 0], [0, 0, 0], [.05, .075, .05]).add(ball, S, [.36, H - .03, 0], [0, 0, 0], [.05, .075, .05]);
  const cap = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * .56), h = o.hc;
  body.add(cap, h, [0, H + .015, -.015], [-.62, 0, 0], [.4, .39, .38]);
  const lock = (x, y, z, a, b, c, r = 0) => body.add(ball, h, [x, H + y, z], [0, 0, r], [a, b, c]);
  if (girl) { lock(-.17, .22, .24, .2, .1, .12, .35); lock(.14, .23, .25, .22, .1, .12, -.3); }
  if (o.hair === 'bob') { lock(-.33, -.08, -.02, .12, .3, .22); lock(.33, -.08, -.02, .12, .3, .22); lock(0, -.08, -.2, .36, .32, .2); }
  if (o.hair === 'long') { body.add(rbox(.68, .95, .22, .11), h, [0, H - .33, -.24]); lock(-.34, -.12, .02, .09, .34, .15); lock(.34, -.12, .02, .09, .34, .15); }
  if (o.hair === 'pony') { lock(0, .2, -.44, .13, .13, .13); body.add(pill(.12, .42), h, [0, H - .12, -.56], [.28, 0, 0]); body.add(new THREE.TorusGeometry(.1, .04, 8, 14), '#ff3b7c', [0, H + .15, -.41], [.5, 0, 0]); lock(-.34, 0, .06, .06, .2, .09); lock(.34, 0, .06, .06, .2, .09); }
  if (o.hair === 'short') for (const [x, r] of [[-.2, .5], [-.05, .2], [.1, -.15], [.23, -.5]]) body.add(new THREE.ConeGeometry(.12, .26, 8), h, [x, H + .27, .22], [1.9, 0, r]);
  if (o.hair === 'part') { lock(-.16, .25, .2, .2, .13, .16, .5); lock(.17, .24, .2, .2, .12, .16, -.65); }
  if (o.hair === 'curly') for (let i = 0; i < 13; i++) { const a = i * 2.4, y = .12 + (i % 4) * .09; lock(Math.cos(a) * .31, y, Math.sin(a) * .24 - .05, .14, .13, .14); }
  if (o.cap) body.add(cap, o.cap, [0, H + .07, -.02], [-.3, 0, 0], [.42, .38, .4]).add(tube(.24, .24, .04), o.cap, [0, H + .19, .36], [.12, 0, 0], [1, 1, .9]);
  if (o.phones) body.add(new THREE.TorusGeometry(.41, .035, 8, 24, Math.PI), o.phones, [0, H + .02, 0]).add(tube(.11, .11, .1), o.phones, [-.39, H - .02, 0], [0, 0, 1.57]).add(tube(.11, .11, .1), o.phones, [.39, H - .02, 0], [0, 0, 1.57]);
  if (o.star) body.add(starGeo, '#ffc72e', [.24, H + .32, .2], [0, .3, -.2], [.12, .12, .12]);
  // 얼굴
  for (const k of [-1, 1]) {
    const x = k * .135, y = H - .02;
    if (girl) {
      face.add(ball, '#ffffff', [x, y, .295], [0, k * .32, 0], [.092, .115, .035]).add(ball, o.iris, [x, y - .008, .318], [0, k * .32, 0], [.062, .088, .025])
        .add(ball, INK, [x, y - .008, .33], [0, k * .32, 0], [.034, .05, .02]).add(ball, '#ffffff', [x - .022, y + .04, .347], [0, 0, 0], [.02, .024, .012])
        .add(pill(.017, .13), INK, [x + k * .005, y + (o.mean ? .1 : .115), .31], [0, 0, 1.57 + k * (o.mean ? .32 : -.12)]);
    } else {
      face.add(ball, INK, [x, y, .315], [0, 0, 0], [.036, .056, .025]).add(ball, '#ffffff', [x - .012, y + .02, .337], [0, 0, 0], [.012, .015, .008]).add(pill(.013, .08), h, [x, y + .12, .315], [0, 0, 1.57 + k * .1]);
    }
    face.add(ball, '#ff9a9a', [k * .22, H - .13, .265], [0, k * .6, 0], [.055, .035, .015]);
    love.add(heartGeo, '#ff2d74', [x, y, .32], [0, k * .25, 0], [.1, .1, .08]);
  }
  face.add(new THREE.TorusGeometry(.045, .012, 6, 12, Math.PI), '#a33a3f', [0, H - .15, .315], [0, 0, o.mean ? 0 : Math.PI]);
  if (!girl) body.add(ball, S, [0, H - .08, .34], [0, 0, 0], [.035, .035, .045]);
  // 팔다리 (관절 위치가 원점)
  const arm = new Clay().add(pill(girl ? .056 : .07, .3), o.top, [0, -.18, 0]).add(ball, S, [0, -.4, 0], [0, 0, 0], [.065, .075, .065]).done();
  const leg = new Clay().add(pill(girl ? .07 : .09, .36), girl && o.skirt ? S : o.bottom, [0, -.27, 0]).add(rbox(.16, .11, .28, .05), o.shoe, [0, -.55, .04]).done();
  const res = { body: body.done(), face: face.done(), love: love.done(), arm, leg, girl }; partCache.set(o, res); return res;
}
function makeChar(o) {
  const P = parts(o), g = new THREE.Group(), tilt = new THREE.Group(), skin = [];
  g.add(tilt);
  const mesh = (geo, x = 0, y = 0) => { const m = new THREE.Mesh(geo, MAT.free), l = new THREE.Mesh(geo, outline); m.castShadow = true; m.add(l); m.position.set(x, y, 0); tilt.add(m); skin.push(m); return m; };
  mesh(P.body);
  const w = P.girl ? .22 : .29, aL = mesh(P.arm, -w, 1.1), aR = mesh(P.arm, w, 1.1), lL = mesh(P.leg, -.1, .61), lR = mesh(P.leg, .1, .61);
  const face = new THREE.Mesh(P.face, MAT.free), love = new THREE.Mesh(P.love, MAT.glow); love.visible = false; tilt.add(face, love);
  scene.add(g);
  return {
    g, tilt, love, face,
    paint(m) { skin.forEach(s => { s.material = m; }); },
    pose(t, swing, lean = 0, arms = 0) {
      const s = Math.sin(t) * swing;
      lL.rotation.x = s; lR.rotation.x = -s; aL.rotation.x = -s * .8 - arms; aR.rotation.x = s * .8 - arms; aL.rotation.z = -.12; aR.rotation.z = .12;
      tilt.rotation.x = lean; tilt.position.y = Math.abs(Math.cos(t)) * swing * .07;
    }
  };
}

/* ============================================================
   4. 배경 만들기: 24칸짜리 조각을 이어 붙여 끝없이 걸어요
   ============================================================ */
const LOOKS = {
  day:    { sky: '#c9f0ee', hemi: ['#ffffff', '#d8c9a8', 1.7], sun: ['#fff1d6', 2.0], win: '#d5f4ff', wall: '#fbf3da', wain: '#8fd0bd', floor: '#e6cfa0', floor2: '#dcc18d' },
  sunset: { sky: '#ffb98a', hemi: ['#ffe1cf', '#b98a8a', 1.45], sun: ['#ffb070', 2.3], win: '#ffcf7d', wall: '#ffe0c0', wain: '#d9826f', floor: '#dba574', floor2: '#cf9563' },
  autumn: { sky: '#bfe8f4', hemi: ['#ffffff', '#d8b878', 1.7], sun: ['#fff1d6', 2.2], win: '#fff0b8', brick: '#cf6a4e', path: '#ecd3a4', grass: '#a5c464', leaf: ['#ffc72e', '#ffb51f'], fall: '#ffc72e' },
  night:  { sky: '#2b3072', hemi: ['#aab4ff', '#6a5a9a', 1.5], sun: ['#ffd9a8', 1.3], win: '#ffd95c', brick: '#80425f', path: '#8f86b5', grass: '#4d6a92', leaf: ['#5f70b8', '#5264aa'], fall: null },
  snow:   { sky: '#d3dff2', hemi: ['#ffffff', '#b9c6e2', 1.75], sun: ['#fff4ea', 1.7], win: '#ffe9a0', brick: '#b9625a', path: '#e9eef9', grass: '#ffffff', leaf: ['#ffffff', '#eef4ff'], fall: '#ffffff' }
};
const TILE = 24, worldCache = {};
let tiles = [];
function signMesh(text, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lines = text.split('\n'), size = Math.min(c.height / lines.length * .62, 440 / Math.max(...lines.map(l => l.length))); x.font = `${size}px Jua, "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif`;
  lines.forEach((l, i) => x.fillText(l, 128, c.height * (i + .5) / lines.length + size * .05));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}
function buildHall(L) {
  const s = new Clay(), g = new Clay(), signs = [], Z = -3.5;
  s.add(flat(TILE, .2, 22), L.floor, [0, -.1, 7]);
  for (let x = -11; x <= 11; x += 2) for (let z = 0; z < 8; z++) if ((x + 11) / 2 % 2 === z % 2) s.add(flat(2, .02, 2), L.floor2, [x, .001, -2.5 + z * 2]);
  s.add(flat(TILE, 12, .3), L.wall, [0, 6, Z - .15]).add(flat(TILE, 1.15, .1), L.wain, [0, .575, Z + .03]).add(flat(TILE, .12, .2), '#8a5a3c', [0, 1.2, Z + .06]).add(flat(TILE, .2, .18), '#8a5a3c', [0, .1, Z + .08]).add(flat(TILE, .16, .16), '#8a5a3c', [0, 5.1, Z + .06]);
  for (const x of [-12, 0]) s.add(rbox(.9, 12, .5, .06), L.wall, [x, 6, Z + .1]).add(rbox(1, .45, .6, .05), L.wain, [x, .22, Z + .1]);
  const windowAt = (x, w) => {
    s.add(flat(w + .3, 2.6, .14), '#fffaf0', [x, 3.15, Z + .05]); g.add(flat(w, 2.3, .16), L.win, [x, 3.15, Z + .06]);
    s.add(flat(.1, 2.3, .22), '#fffaf0', [x, 3.15, Z + .08]).add(flat(w, .1, .22), '#fffaf0', [x, 3.55, Z + .08]).add(rbox(w + .5, .12, .4), '#8a5a3c', [x, 1.85, Z + .15]);
    g.add(flat(w, 2.2, .1), L.win, [x, 7, Z + .06]); s.add(flat(w + .3, .15, .2), '#fffaf0', [x, 5.85, Z + .06]);
  };
  const door = (x, no, col) => {
    s.add(flat(2.1, 3.75, .12), '#8a5a3c', [x, 1.87, Z + .06]).add(flat(1.8, 3.55, .16), col, [x, 1.78, Z + .09]).add(ball, '#ffd45c', [x + .68, 1.6, Z + .24], [0, 0, 0], [.09, .09, .09]);
    g.add(flat(.9, .9, .2), L.win, [x, 2.65, Z + .09]);
    const m = signMesh(no, .95, .36, '#20244a', '#ffffff'); m.position.set(x, 4.2, Z + .1); signs.push(m);
  };
  windowAt(-8.9, 3.6); door(-5.3, '301호', '#f08a5d'); windowAt(3.2, 3.6); door(8.2, '302호', '#5aa9c9');
  for (let i = 0; i < 4; i++) { const c = ['#ffd45c', '#f08a5d', '#ffd45c', '#f08a5d'][i], x = -3.35 + i * .72; s.add(rbox(.68, 2.3, .6, .05), c, [x, 1.15, Z + .35]); for (const y of [1.9, 1.78]) s.add(flat(.35, .04, .03), INK, [x, y, Z + .66]); s.add(flat(.05, .2, .04), INK, [x + .2, 1.1, Z + .67]); }
  s.add(rbox(1.9, 1.4, .1, .04), '#8a5a3c', [5.95 - .2, 2.9, Z + .06], [0, 0, 0], [.55, 1, 1]);
  const a = signMesh('가을\n축제', .8, 1.1, '#ff3b7c', '#fffdf3'); a.position.set(5.75, 2.9, Z + .13); signs.push(a);
  s.add(rbox(1.35, 2.5, .8, .07), '#e2574c', [10.6, 1.25, Z + .45]); g.add(flat(.95, 1.3, .05), '#e8fbff', [10.5, 1.65, Z + .86]);
  for (let i = 0; i < 9; i++) g.add(tube(.08, .08, .26, 10), ['#ffc72e', '#2fa58a', '#5b8def'][i % 3], [10.2 + i % 3 * .3, 1.25 + Math.floor(i / 3) * .4, Z + .9]);
  s.add(tube(.28, .2, .5), '#fffaf0', [6.75, .25, Z + .55]); for (let i = 0; i < 7; i++) s.add(ball, i % 2 ? '#5fae52' : '#77c266', [6.75 + Math.cos(i * 2.4) * .22, .85 + i * .1, Z + .55 + Math.sin(i * 2.4) * .16], [0, i, .5], [.14, .34, .1]);
  s.add(rbox(3, .14, .6), '#c98a54', [-8.9, .62, Z + .5]); for (const x of [-10.1, -7.7]) s.add(rbox(.14, .6, .5), '#8a5a3c', [x, .3, Z + .5]);
  return { solid: s.done(), glow: g.done(), signs };
}
function buildStreet(L, look) {
  const s = new Clay(), g = new Clay(), signs = [], night = look === 'night', snow = look === 'snow';
  s.add(flat(TILE, .2, 22), L.path, [0, -.1, 7]).add(flat(TILE, .24, 20), L.grass, [0, -.06, -13.6]).add(rbox(TILE, .22, .3, .04), snow ? '#c9d3e8' : '#b9a98c', [0, .06, -3.6]);
  const dot = new THREE.Color(L.path).offsetHSL(0, 0, -.06).getStyle();
  for (let i = 0; i < 22; i++) s.add(ball, dot, [-11.5 + (i * 7.3) % 23, .0, -3 + (i * 3.7) % 11], [0, i, 0], [.42, .02, .22]);
  // 벽돌 건물
  s.add(flat(17, 7.5, 3), L.brick, [0, 3.75, -14]).add(flat(17.6, .4, 3.4), '#fffaf0', [0, 7.6, -14]).add(rbox(4, 9.6, 3.4, .05), L.brick, [0, 4.8, -13.6]).add(new THREE.ConeGeometry(3.1, 2.4, 4), snow ? '#ffffff' : '#7a4a5a', [0, 10.7, -13.6], [0, Math.PI / 4, 0]);
  g.add(tube(.8, .8, .1, 24), '#fffaf0', [0, 8, -11.86], [1.57, 0, 0]); s.add(flat(.1, .55, .1), INK, [0, 8.2, -11.8]).add(flat(.4, .1, .1), INK, [.16, 8, -11.8]).add(rbox(1.7, 2.8, .2, .1), INK, [0, 1.4, -11.9]);
  for (const x of [-7.2, -5.3, -3.4, 3.4, 5.3, 7.2]) for (const y of [2.2, 5]) { s.add(flat(1.25, 1.75, .1), '#fffaf0', [x, y, -12.46]); g.add(flat(1, 1.5, .12), L.win, [x, y, -12.44]); }
  for (let i = 0; i < 5; i++) s.add(ball, L.leaf[1], [-11 + i * 5.6, .9, -10.5], [0, 0, 0], [1.9, 1.3, 1]);
  // 나무
  const tree = (x, z, k) => { s.add(tube(.16 * k, .24 * k, 2.3 * k, 10), '#7a4a35', [x, 1.15 * k, z]); [[0, 3.1, 0, 1.25], [-.8, 2.5, .1, .85], [.85, 2.55, -.1, .9], [.1, 2.4, .6, .8]].forEach((q, i) => s.add(ball, L.leaf[i % 2], [x + q[0] * k, q[1] * k, z + q[2] * k], [0, 0, 0], [q[3] * k, q[3] * k * .92, q[3] * k])); if (look === 'autumn') for (let i = 0; i < 9; i++) s.add(ball, L.leaf[0], [x + Math.cos(i * 2.4) * (.5 + i * .13), .1, z + Math.sin(i * 2.4) * .8 + .3], [0, i, 0], [.13, .03, .09]); };
  tree(-9.6, -5.4, 1.15); tree(-3.4, -6.2, 1.3); tree(3.8, -5.5, 1.1); tree(9.5, -6.3, 1.25);
  // 가로등과 벤치
  for (const x of [-6.6, 6.6]) { s.add(tube(.06, .09, 3.6, 10), INK, [x, 1.8, -4.1]).add(tube(.28, .1, .18, 12), INK, [x, 3.6, -4.1]); g.add(ball, night ? '#ffe9a0' : '#fffaf0', [x, 3.9, -4.1], [0, 0, 0], [.27, .27, .27]); }
  s.add(rbox(2.3, .12, .6), '#c98a54', [.2, .6, -4.3]).add(rbox(2.3, .5, .1), '#c98a54', [.2, 1.05, -4.58]); for (const x of [-.7, 1.1]) s.add(rbox(.1, .6, .5), INK, [x, .3, -4.3]);
  if (snow) { s.add(rbox(2.3, .1, .6), '#ffffff', [.2, .7, -4.3]).add(ball, '#ffffff', [6.0 - 11, .5, -4.6], [0, 0, 0], [.6, .55, .6]).add(ball, '#ffffff', [-5, 1.3, -4.6], [0, 0, 0], [.42, .42, .42]).add(new THREE.ConeGeometry(.06, .35, 8), '#ff7a4d', [-5, 1.3, -4.1], [1.57, 0, 0]).add(ball, INK, [-5.15, 1.42, -4.22], [0, 0, 0], [.05, .05, .05]).add(ball, INK, [-4.85, 1.42, -4.22], [0, 0, 0], [.05, .05, .05]).add(new THREE.TorusGeometry(.33, .09, 8, 18), '#e2574c', [-5, .98, -4.6], [1.57, 0, 0]); }
  if (night) {
    for (let i = 0; i < 16; i++) { const k = i / 16 * 2 % 1, x = -12 + i * 1.5; g.add(ball, ['#ffc72e', '#ff5d8f', '#ff8a4d', '#7fe0d0'][i % 4], [x, 5.2 - Math.sin(k * Math.PI) * .9, -3.9], [0, 0, 0], [.2, .25, .2]); s.add(flat(1.55, .035, .035), INK, [x + .75, 5.45 - Math.sin((k + .06) * Math.PI) * .9, -3.9], [0, 0, -Math.cos((k + .06) * Math.PI) * .22]); }
    for (const [x, c, t] of [[-9.4, '#ff5d8f', '떡볶이'], [2.8, '#ffc72e', '솜사탕']]) {
      s.add(rbox(2.7, 1.1, 1, .05), '#fffaf0', [x, .55, -4.7]); for (const k of [-1.3, 1.3]) s.add(tube(.05, .05, 2.8, 8), INK, [x + k, 1.4, -4.4]); for (let i = 0; i < 6; i++) s.add(rbox(.5, .12, 1.5, .04), i % 2 ? '#fffaf0' : c, [x - 1.25 + i * .5, 2.75, -4.5], [.3, 0, 0]);
      const m = signMesh(t, 1.7, .55, c, INK); m.position.set(x, .6, -4.18); signs.push(m);
    }
  }
  return { solid: s.done(), glow: g.done(), signs };
}
function setWorld(place, look) {
  const key = place + look, L = LOOKS[look];
  tiles.forEach(t => scene.remove(t));
  if (!worldCache[key]) {
    const w = place === 'hall' ? buildHall(L) : buildStreet(L, look);
    worldCache[key] = [0, 1, 2, 3].map(() => { const g = new THREE.Group(), a = new THREE.Mesh(w.solid, MAT.world); a.receiveShadow = true; g.add(a, new THREE.Mesh(w.glow, MAT.glow)); w.signs.forEach(m => { const c = m.clone(); g.add(c); }); return g; });
  }
  tiles = worldCache[key]; tiles.forEach(t => scene.add(t));
  scene.background = new THREE.Color(L.sky); scene.fog = place === 'hall' ? null : new THREE.Fog(L.sky, 30, 62);
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  flakes.visible = !!L.fall && !calm; if (L.fall) flakes.material.color.set(L.fall); flakes.userData.snow = look === 'snow';
}
const FN = 90, flakes = new THREE.InstancedMesh(new THREE.CircleGeometry(.075, 6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), FN);
flakes.frustumCulled = false; scene.add(flakes);
const flakeAt = Array.from({ length: FN }, () => [rnd(-14, 14), rnd(0, 9), rnd(-5, 5), rnd(0, 6)]);

/* ============================================================
   5. 눈빛 광선과 효과
   ============================================================ */
const rod = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2);
function makeBeam(col, core) {
  const g = new THREE.Group(), mk = (c, o) => new THREE.Mesh(rod, new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 }));
  const rays = [0, 1].map(() => { const q = new THREE.Group(); q.add(mk(col, .35), mk(col, 1), mk(core, 1)); g.add(q); return q; });
  const hearts = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(heartGeo, new THREE.MeshBasicMaterial({ color: core })); g.add(m); return m; });
  g.visible = false; scene.add(g);
  return { g, set(from, yaw, to, power, t) {
    g.visible = true;
    const sx = Math.cos(yaw) * .135, sz = -Math.sin(yaw) * .135;
    rays.forEach((q, i) => {
      const k = i ? 1 : -1; q.position.set(from.x + sx * k, from.y, from.z + sz * k); q.lookAt(to); const len = q.position.distanceTo(to), r = (.045 + power * .004) * (1 + Math.sin(t * 40 + i) * .15);
      q.children[0].scale.set(r * 2.2, r * 2.2, len); q.children[1].scale.set(r, r, len); q.children[2].scale.set(r * .45, r * .45, len); q.children[2].position.set(0, r * .75, 0);
    });
    hearts.forEach((m, i) => { const k = (t * 1.6 + i / 4) % 1; m.position.lerpVectors(from, to, k); m.position.y += Math.sin(k * 9 + t * 8) * .12; m.quaternion.copy(camera.quaternion); m.scale.setScalar(.11); });
  } };
}
const burst = new THREE.Group();
[['#ffc72e', 1.55, 0], ['#ff5a3c', 1.25, .02], ['#fff27a', .95, .04]].forEach(([c, s, z]) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(spikes(13, 1, .62)), new THREE.MeshBasicMaterial({ color: c })); m.scale.set(s * .85, s * 1.12, 1); m.position.z = z; burst.add(m); });
burst.visible = false; scene.add(burst);
const heartMat = { me: new THREE.MeshBasicMaterial({ color: '#ff3b7c' }), foe: new THREE.MeshBasicMaterial({ color: '#8a5cf0' }) };
const puffs = Array.from({ length: 70 }, () => { const m = new THREE.Mesh(heartGeo, heartMat.me); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), t: 0 }; });
let puffI = 0;
function puff(x, y, z, n, who = 'me', force = 1) {
  if (calm) n = Math.min(n, 2);
  for (let i = 0; i < n; i++) { const p = puffs[puffI++ % puffs.length]; p.m.visible = true; p.m.material = heartMat[who]; p.m.position.set(x + rnd(-.2, .2), y, z + .2); p.v.set(rnd(-2, 2) * force, rnd(1, 3.4) * force, rnd(-1, 1.5) * force); p.t = rnd(.6, 1.1); }
}
const drop = new THREE.Mesh(new Clay().add(rbox(.42, .55, .3, .1), '#5bc4f5', [0, .28, 0]).add(tube(.11, .15, .2), '#fffdf3', [0, .65, 0]).add(ball, '#fffdf3', [0, .28, .15], [0, 0, 0], [.12, .15, .03]).done(), MAT.world);
drop.add(new THREE.Mesh(drop.geometry, outline)); drop.castShadow = true; drop.visible = false; scene.add(drop);

/* ============================================================
   6. 소리 (파일 없이 브라우저가 직접 만들어요)
   ============================================================ */
let ac = null, hum = null, muted = store.get('jjirit-mute') === '1';
function audioOn() {
  if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; g.gain.value = 0; o.connect(g).connect(ac.destination); o.start(); hum = { o, g }; } catch { ac = null; }
  if (ac && ac.state === 'suspended') ac.resume();
}
function beep(notes, type = 'triangle', len = .11, vol = .12) {
  if (!ac || muted) return;
  notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * len * .75; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); });
}
function setHum(on, f = 200) { if (!hum) return; hum.g.gain.setTargetAtTime(on && !muted ? .035 : 0, ac.currentTime, .03); hum.o.frequency.setTargetAtTime(f, ac.currentTime, .05); }

/* ============================================================
   7. 게임 상태와 등장인물
   ============================================================ */
let mode = 'title', castI = clamp(+(store.get('jjirit3d-cast') || 0) || 0, 0, CAST.length - 1), best = +(store.get('jjirit3d-best') || 0) || 0;
const G = { stage: 0, score: 0, startScore: 0, time: 0, clock: 0, men: [], rivals: [], me: null, target: null, linger: 0, boost: 0, dropWait: 6, camX: 0, zoom: 0, shake: 0, duel: null };
const input = { keys: new Set(), hold: false, walkTo: null };
const EYE = 1.48;

class Girl {
  constructor(spec, x, z, isMe) {
    this.spec = spec; this.isMe = isMe; this.c = makeChar(spec); this.x = x; this.z = z; this.dir = 1; this.yaw = 1; this.step = 0; this.speed = 0;
    this.line = []; this.path = []; this.base = RULE.basePower; this.stun = 0; this.target = null; this.rest = 2; this.gazeT = 0; this.goalZ = z;
    this.beam = isMe ? makeBeam('#ff3b8c', '#ffe0ee') : makeBeam('#8a4bff', '#e6d9ff');
    for (let i = 0; i < 60; i++) this.path.push([x - i * .25, z]);
  }
  get power() { return this.base + this.line.reduce((a, m) => a + (m.star ? 3 : 1), 0) + (this.isMe && G.boost > 0 ? RULE.boost : 0); }
  get force() { return RULE.gazeBase + this.power * RULE.gazePerPower; }
  move(vx, vz, dt) {
    this.speed = Math.hypot(vx, vz); this.x += vx * dt; this.z = clamp(this.z + vz * dt, -2.5, 2.7);
    if (Math.abs(vx) > .1) this.dir = Math.sign(vx);
    const p = this.path[0]; if (Math.hypot(this.x - p[0], this.z - p[1]) > .25) { this.path.unshift([this.x, this.z]); if (this.path.length > 130) this.path.pop(); }
  }
  slot(i) { return this.path[Math.min(this.path.length - 1, Math.round((1.15 + i * .82) / .25))]; }
  show(dt) {
    let want = this.dir * .98;
    if (this.target) want = clamp(Math.atan2(this.target.x - this.x, this.target.z - this.z), -.98, .98);
    else if (this.speed < .1 && this.isMe && mode === 'title') want = .1;
    this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * Math.min(1, dt * 12);
    this.step += this.speed * dt * 3.1; this.c.g.position.set(this.x, 0, this.z); this.c.g.rotation.y = this.yaw;
    if (this.stun > 0) { this.c.pose(0, 0, .35 + Math.sin(G.clock * 9) * .06, -.3); } else this.c.pose(this.step, clamp(this.speed * .25, 0, .75), this.target ? .1 : 0, this.target ? -.35 : 0);
    if (this.target) { const t = this.target; this.beam.set(new THREE.Vector3(this.x + Math.sin(this.yaw) * .36, EYE, this.z + Math.cos(this.yaw) * .36), this.yaw, new THREE.Vector3(t.x, (t.owner ? 1.55 : 1.35), t.z), this.power, G.clock); } else this.beam.g.visible = false;
  }
  remove() { scene.remove(this.c.g, this.beam.g); }
}
class Man {
  constructor(x, z, dir, star) { this.star = star; this.c = makeChar(star ? STAR : pick(MEN)); this.x = x; this.z = z; this.dir = dir; this.v = rnd(.9, 1.7) * (Math.random() < .14 ? 2 : 1); this.heart = 0; this.owner = null; this.by = null; this.step = rnd(0, 6); this.yaw = dir * 1.12; this.hit = 0; this.join = 0; this.tough = star ? 1.8 : 1; }
  give(girl) {
    if (this.owner) this.owner.line.splice(this.owner.line.indexOf(this), 1);
    this.owner = girl; girl.line.push(this); this.heart = girl.isMe ? 1 : -1; this.join = 0; this.c.paint(girl.isMe ? MAT.mine : MAT.foe); this.c.love.visible = true; this.c.face.visible = false;
  }
  show(dt) {
    const shaking = this.hit > 0; this.hit -= dt;
    if (this.owner) {
      const o = this.owner, s = o.slot(o.line.indexOf(this)), dx = s[0] - this.x, dz = s[1] - this.z; this.join = Math.min(1, this.join + dt * 1.6);
      const k = 1 - Math.exp(-dt * (3 + this.join * 9)); this.x += dx * k; this.z += dz * k; this.step += dt * (4 + o.speed * 2);
      const want = Math.atan2(o.x - this.x, o.z - this.z), w = Math.abs(want) > 1.25 ? Math.sign(want) * 1.25 : want; this.yaw += Math.atan2(Math.sin(w - this.yaw), Math.cos(w - this.yaw)) * Math.min(1, dt * 9);
      this.c.pose(this.step * .7, .25, .3, 1.15); this.c.g.position.set(this.x, .16 + Math.sin(this.step) * .1 + Math.sin(this.join * Math.PI) * .9, this.z);
      if (Math.random() < dt * .35) puff(this.x, 2, this.z, 1, o.isMe ? 'me' : 'foe', .35);
    } else {
      const slow = shaking ? .12 : 1; this.x += this.dir * this.v * slow * dt; this.step += this.v * slow * dt * 3.3; const want = shaking ? .35 * this.dir : this.dir * 1.12; this.yaw += (want - this.yaw) * Math.min(1, dt * 8);
      this.c.pose(this.step, shaking ? .12 : .6, 0, shaking ? 1.5 : 0); this.c.g.position.set(this.x, 0, this.z);
    }
    if (shaking && !calm) this.c.g.position.x += rnd(-.035, .035);
    this.c.g.rotation.y = this.yaw;
  }
  remove() { scene.remove(this.c.g); }
}

/* ============================================================
   8. 머리 위 표시
   ============================================================ */
const v3 = new THREE.Vector3(), tagPool = {};
let tagUsed = {};
function screenAt(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; }
function tag(kind, x, y, z, wide) {
  const list = tagPool[kind] ||= [], i = tagUsed[kind] = (tagUsed[kind] ?? -1) + 1;
  if (!list[i]) { const e = document.createElement('div'); e.className = 'tag'; e.innerHTML = kind === 'power' ? '<div class="power"></div>' : '<div class="meter"><i></i></div>'; $('tags').append(e); list[i] = e; }
  const e = list[i], p = screenAt(x, y, z), half = kind === 'power' ? 30 : wide ? 98 : 46; e.style.display = ''; e.style.transform = `translate(${clamp(p[0], half, innerWidth - half)}px,${Math.max(p[1], 66)}px) translate(-50%,-100%)`; return e.firstElementChild;
}
function floatText(text, x, y, z, cls = '') {
  const e = document.createElement('div'), p = screenAt(x, y, z), px = clamp(p[0], 100, innerWidth - 100); e.className = 'tag float ' + cls; e.textContent = text; $('tags').append(e);
  e.animate([{ transform: `translate(${px}px,${p[1]}px) translate(-50%,-100%) scale(.6)`, opacity: 1 }, { transform: `translate(${px}px,${p[1] - 26}px) translate(-50%,-100%) scale(1)`, opacity: 1, offset: .25 }, { transform: `translate(${px}px,${p[1] - 80}px) translate(-50%,-100%)`, opacity: 0 }], 1300).onfinish = () => e.remove();
}
function tags() {
  tagUsed = {};
  if (mode !== 'title') {
    for (const q of [G.me, ...G.rivals]) { if (Math.abs(q.x - G.camX) > 12) continue; const e = tag('power', q.x, 2.12, q.z), s = (q.isMe ? '나 ' : q.spec.name + ' ') + q.power; if (e.textContent !== s) e.textContent = s; e.className = 'power' + (q.isMe ? ' me' : q.power > G.me.power ? ' strong' : ''); }
    for (const m of G.men) {
      const duel = G.me.target === m && m.by, busy = G.me.target === m || m.by || (!m.owner && Math.abs(m.heart) > .03); if (!busy || Math.abs(m.x - G.camX) > 12) continue;
      const e = tag('meter', m.x, duel ? 2.75 : 2.3, m.z, duel), foe = m.owner || m.heart < 0 || m.by; e.className = 'meter' + (duel ? ' duel' : foe ? ' foe' : ''); e.firstElementChild.style.transform = `scaleX(${foe || duel ? (m.heart + 1) / 2 : Math.max(0, m.heart)})`;
    }
  }
  for (const k in tagPool) tagPool[k].forEach((e, i) => { if (i > (tagUsed[k] ?? -1)) e.style.display = 'none'; });
}
function notice(text, cls = '') { const n = $('notice'), c = text ? 'on ' + cls : ''; if (n.className !== c) n.className = c; if (text && n.textContent !== text) n.textContent = text; }

/* ============================================================
   9. 게임 규칙
   ============================================================ */
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function findTarget() {
  const me = G.me, under = me.line.filter(m => m.by && near(me, m) < RULE.range + 4)[0]; if (under) return under;   // 내 줄이 공격받으면 먼저 지키기
  let bestM = null, bd = RULE.range;
  for (const m of G.men) {
    if (m.owner === me) continue;
    let d = near(me, m) + (m.owner ? 2.5 : 0) + ((m.x - me.x) * me.dir < 0 ? 1.5 : 0) - Math.max(0, m.heart) * 3;
    if (near(me, m) < RULE.range && d < bd) { bd = d; bestM = m; }
  }
  return bestM;
}
function press() {   // 눈빛 버튼을 누를 때마다
  if (mode !== 'play') return; audioOn(); G.linger = .5;
  const m = G.me.target; if (m && m.by) { m.heart += RULE.tap / m.tough; puff(m.x, 1.8, m.z, 1, 'me', .7); beep([520 + m.heart * 200], 'square', .05, .035); }
}
function wonMan(m) {
  const by = m.by, from = m.owner, pts = (m.star ? 500 : 100) + (by || from ? 200 : 0);
  m.give(G.me); m.by = null; G.score += pts; puff(m.x, 1.7, m.z, 14); floatText(from ? (m.wasMine ? '되찾았다! +' : '빼앗았다! +') + pts : by ? '눈빛 승리! +' + pts : '+' + pts, m.x, 2.5, m.z, by || from ? 'big' : ''); beep(by || from ? [523, 659, 880, 1175] : [523, 784]);
  m.wasMine = true;
  if (by) { by.target = null; by.stun = 2.6; by.rest = 2; G.shake = .25; }
  G.me.target = null; G.linger = 0;
}
function lostMan(m, r) {
  const mine = m.owner === G.me, contested = G.me.target === m; m.give(r); m.by = null; r.target = null; r.rest = rnd(1.2, 2.4);
  puff(m.x, 1.7, m.z, 9, 'foe'); if (mine || contested) { floatText('빼앗겼다!', m.x, 2.5, m.z, 'bad'); beep([330, 247, 185], 'square', .13, .06); G.shake = .3; }
  if (contested) G.me.target = null;
}
function spawnMan(anywhere) {
  const st = STAGES[G.stage], side = Math.random() < .5 ? -1 : 1, x = anywhere ? G.camX + side * rnd(3, 13) : G.camX + side * rnd(11.5, 15); G.men.push(new Man(x, rnd(-2.3, 2.4), anywhere ? pick([-1, 1]) : -side, Math.random() < st.star));
}
function rivalThink(r, dt) {
  const st = STAGES[G.stage], me = G.me;
  if (r.stun > 0) { r.stun -= dt; r.speed = 0; return; }
  if (r.target) {
    const m = r.target; r.gazeT -= dt; r.speed = 0;
    if (r.gazeT <= 0 || near(r, m) > RULE.range + 3 || m.by !== r || m.owner === r && m.heart <= -1 && me.target !== m) { if (m.by === r) m.by = null; r.target = null; r.rest = rnd(.8, 1.8); }
    return;
  }
  r.rest -= dt;
  // 자기 줄이 공격받으면 맞서기
  const mine = me.target; if (mine && mine.owner === r && !mine.by && r.rest < 1.6) { mine.by = r; r.target = mine; r.gazeT = 6; return; }
  if (r.rest <= 0) {
    let m = null; const ok = G.men.filter(q => q.owner !== r && !q.by && near(r, q) < RULE.range && Math.abs(q.x - G.camX) < 11);
    if (me.line.length > 1 && Math.random() < st.steal) { const tail = me.line[me.line.length - 1]; if (ok.includes(tail)) m = tail; }
    if (!m && mine && ok.includes(mine) && Math.random() < .55) m = mine;
    if (!m) m = pick(ok.filter(q => !q.owner)) || null;
    if (m) { m.by = r; r.target = m; r.gazeT = m.owner ? 7 : 5; return; }
    r.rest = .6;
  }
  if (r.x > G.camX + 7) r.dir = -1; else if (r.x < G.camX - 7) r.dir = 1; else if (Math.random() < dt * .15) r.dir *= -1;
  if (Math.random() < dt * .5) r.goalZ = rnd(-2.2, 2.4);
  const far = Math.abs(r.x - G.camX) > 10 ? 2 : 1; r.move(r.dir * 1.7 * far, clamp(r.goalZ - r.z, -1, 1) * .8, dt);
}
function update(dt) {
  G.clock += dt;
  if (mode === 'play') {
    const st = STAGES[G.stage], me = G.me; G.time -= dt; G.boost -= dt; G.linger -= dt;
    // 내 움직임
    const K = input.keys, on = (...a) => a.some(k => K.has(k)); let vx = on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA'), vz = on('ArrowDown', 'KeyS') - on('ArrowUp', 'KeyW');
    if (vx || vz) input.walkTo = null; else if (input.walkTo) { const dx = input.walkTo.x - me.x, dz = input.walkTo.z - me.z, d = Math.hypot(dx, dz); if (d > .2) { vx = dx / d; vz = dz / d; } else input.walkTo = null; }
    const gazing = input.hold || G.linger > 0, n = Math.hypot(vx, vz) || 1, sp = me.target ? RULE.gazeWalk : RULE.walk; me.move(vx / n * sp, vz / n * sp * .8, dt);
    // 내 눈빛
    if (gazing) { const under = me.line.some(m => m.by); if (!me.target || near(me, me.target) > RULE.range + 4 || (me.target.owner === me && !me.target.by) || (under && me.target.owner !== me && !me.target.by)) me.target = findTarget(); } else me.target = null;
    for (const r of G.rivals) rivalThink(r, dt);
    // 마음의 줄다리기: +1이면 내 것, -1이면 라이벌 것
    for (const m of [...G.men]) {
      let f = 0; if (me.target === m) f += me.force; if (m.by) f -= m.by.force * 1;
      if (f || m.by) { m.heart += f / m.tough * dt; m.hit = .12; }
      else if (m.owner) m.heart += ((m.owner === me ? 1 : -1) - m.heart) * dt * 1.5; else m.heart -= Math.sign(m.heart) * Math.min(Math.abs(m.heart), .07 * dt);
      m.heart = clamp(m.heart, -1, 1);
      if (m.heart >= 1 && m.owner !== me) wonMan(m); else if (m.heart <= -1 && m.by && m.owner !== m.by) lostMan(m, m.by);
      else if (m.heart >= 1 && m.owner === me && m.by && me.target === m) { const r = m.by; r.target = null; r.stun = 2.6; r.rest = 2; m.by = null; G.score += 200; floatText('지켜냈다! +200', m.x, 2.5, m.z, 'big'); puff(m.x, 1.8, m.z, 10); beep([523, 659, 880]); me.target = null; G.linger = 0; }
    }
    // 새로운 사람과 안약
    G.men = G.men.filter(m => { if (!m.owner && Math.abs(m.x - G.camX) > 16.5) { if (m.by) { m.by.target = null; } if (me.target === m) me.target = null; m.remove(); return false; } return true; });
    if (G.men.filter(m => !m.owner).length < st.men) spawnMan(false);
    if (drop.visible) { drop.rotation.y += dt * 2; drop.position.y = .25 + Math.sin(G.clock * 4) * .1; if (Math.hypot(drop.position.x - me.x, drop.position.z - me.z) < .8) { drop.visible = false; G.boost = RULE.boostTime; G.dropWait = rnd(14, 20); floatText('눈빛 +' + RULE.boost, me.x, 2.5, me.z, 'big'); beep([700, 1050, 1400]); } else if (Math.abs(drop.position.x - G.camX) > 18) drop.visible = false; }
    else if (G.stage >= 2 && (G.dropWait -= dt) <= 0) { drop.position.set(me.x + me.dir * rnd(4, 7), .3, rnd(-1.8, 2.2)); drop.visible = true; G.dropWait = 16; }
    // 알림
    const t = me.target, duel = t && t.by ? t : null, attacked = me.line.find(m => m.by);
    if (duel && !G.duel) beep([880, 660, 880], 'square', .07, .05); G.duel = duel;
    if (duel) notice('눈빛 대결! 연타!', 'duel'); else if (attacked) notice(`${attacked.by.spec.name}에게 뺏기는 중!`); else notice('');
    $('gaze').textContent = duel ? '연타!' : '눈빛!'; $('gaze').classList.toggle('duel', !!duel); setHum(!!t, t ? 330 + t.heart * 200 : 200);
    if (me.line.length >= st.goal) endStage(true); else if (G.time <= 0) { G.time = 0; endStage(false); }
    hud();
  } else { setHum(false); if (mode === 'title' && G.me) { G.me.speed = 0; } }
  if (mode !== 'card') { G.me.show(dt); G.rivals.forEach(r => r.show(dt)); G.men.forEach(m => m.show(dt)); }
  // 효과
  for (const p of puffs) if (p.m.visible) { p.t -= dt; p.v.y -= 4.5 * dt; p.m.position.addScaledVector(p.v, dt); p.m.quaternion.copy(camera.quaternion); p.m.scale.setScalar(.15 * clamp(p.t * 2.5, 0, 1)); if (p.t <= 0) p.m.visible = false; }
  const d = G.duel && mode === 'play' ? G.duel : null; burst.visible = !!d; if (d) { burst.position.set(d.x, 1.15, d.z - .45); burst.quaternion.copy(camera.quaternion); burst.scale.setScalar(1.1 + (calm ? 0 : Math.sin(G.clock * 45) * .07)); burst.rotation.z += calm ? 0 : Math.sin(G.clock * 30) * .08; }
  if (flakes.visible) { const o = new THREE.Object3D(); flakeAt.forEach((f, i) => { f[1] -= dt * (flakes.userData.snow ? 1.1 : .8); f[3] += dt * 2; if (f[1] < 0) f[1] = 9; const x = ((f[0] - G.camX) % 28 + 42) % 28 - 14 + G.camX; o.position.set(x + Math.sin(f[3]) * .4, f[1], f[2]); o.rotation.set(f[3], f[3] * .7, 0); o.updateMatrix(); flakes.setMatrixAt(i, o.matrix); }); flakes.instanceMatrix.needsUpdate = true; }
  look(dt);
}
function look(dt) {
  const me = G.me, asp = innerWidth / innerHeight, tall = clamp((1.35 - asp) / .9, 0, 1), title = mode === 'title';
  const tx = me.x + (title ? 0 : G.duel ? (G.duel.x - me.x) * .5 : me.dir * .9); G.camX += (tx - G.camX) * Math.min(1, dt * 4);
  G.zoom += ((G.duel ? 1 : 0) - G.zoom) * Math.min(1, dt * 5); G.shake = Math.max(0, G.shake - dt);
  let dist = 14.5 + tall * 14 - G.zoom * 2.6, h = 4.6 + tall * 6, ty = 1.75 + tall * .5; if (title) { dist = 9.2 + tall * 5; h = 2.6 + tall * 1; ty = 1.35 + tall * .4; }
  camera.position.set(G.camX + (calm ? 0 : rnd(-1, 1) * G.shake * .3), h, dist); camera.lookAt(G.camX, ty, 0);
  sun.position.set(G.camX - 7, 13, 9); sun.target.position.set(G.camX, 0, 0);
  const base = Math.floor(G.camX / TILE); tiles.forEach((t, i) => { t.position.x = (base + i - 1.0) * TILE; });
}

/* ============================================================
   10. 화면 전환
   ============================================================ */
function hud() { const st = STAGES[G.stage]; $('goal').textContent = `내 줄 ${G.me.line.length}/${st.goal}`; $('score').textContent = G.score.toLocaleString(); $('clock').firstElementChild.style.transform = `scaleX(${clamp(G.time / st.time, 0, 1)})`; $('clock').classList.toggle('low', G.time < 10); }
function clearAll() { G.men.forEach(m => m.remove()); G.rivals.forEach(r => r.remove()); if (G.me) G.me.remove(); G.men = []; G.rivals = []; G.duel = null; G.boost = 0; G.linger = 0; drop.visible = false; notice(''); input.hold = false; input.walkTo = null; input.keys.clear(); $('gaze').classList.remove('down', 'duel'); }
function card(title, body, go, onGo, sub, onSub) {
  mode = 'card'; input.hold = false; input.walkTo = null; input.keys.clear(); setHum(false); $('gaze').hidden = true; notice('');
  $('cardTitle').textContent = title; $('cardBody').textContent = body; $('cardGo').textContent = go; $('cardGo').onclick = () => { audioOn(); $('card').hidden = true; onGo(); };
  $('cardSub').hidden = !sub; $('cardSub').textContent = sub || ''; $('cardSub').onclick = () => { $('card').hidden = true; onSub(); }; $('card').hidden = false; $('cardGo').focus({ preventScroll: true });
}
function intro(i) {
  const st = STAGES[i]; clearAll(); G.stage = i; G.startScore = G.score; G.time = st.time; G.dropWait = 6; setWorld(st.place, st.look);
  G.me = new Girl(CAST[castI], 0, .6, true); G.camX = 0;
  st.rivals.forEach((p, k) => { const r = new Girl(RIVALS[k], (k % 2 ? -1 : 1) * (7 + k), -1.2 + k * 1.3, false); r.base = p; r.dir = k % 2 ? 1 : -1; r.rest = 3.5 + k * 1.5; G.rivals.push(r); });
  for (let k = 0; k < st.men; k++) spawnMan(true);
  $('title').hidden = true; $('hud').hidden = false; hud(); G.me.show(.1); G.rivals.forEach(r => r.show(.1)); G.men.forEach(m => m.show(.01));
  card(`${i + 1}. ${st.name}`, `${st.time}초 안에 내 뒤로 ${st.goal}명을 줄 세우세요.\n\n${st.tip}`, '눈빛 보내러 가기', play);
}
function play() { mode = 'play'; $('gaze').hidden = false; if (document.activeElement) document.activeElement.blur(); }
function saveBest() { const f = G.score > best; if (f) { best = G.score; store.set('jjirit3d-best', best); } return f; }
function endStage(ok) {
  if (!ok) { const f = saveBest(); beep([392, 330, 262], 'triangle', .2); return card('시간이 다 됐어요', `내 뒤에 ${G.me.line.length}명을 세웠어요. 목표는 ${STAGES[G.stage].goal}명!\n점수 ${G.score.toLocaleString()}점${f ? ' (최고 기록!)' : ''}`, '이 스테이지 다시 하기', () => { G.score = G.startScore; intro(G.stage); }, '처음 화면으로', toTitle); }
  const bonus = Math.ceil(G.time) * 20; G.score += bonus; const f = saveBest(); beep([523, 659, 784, 1047], 'triangle', .17);
  if (G.stage + 1 < STAGES.length) return card('통과!', `남은 시간 보너스 +${bonus}\n지금까지 ${G.score.toLocaleString()}점`, '다음 스테이지', () => intro(G.stage + 1));
  card('캠퍼스 눈빛왕 탄생!', `모든 스테이지를 통과했어요.\n최종 점수 ${G.score.toLocaleString()}점${f ? ' (최고 기록!)' : ''}`, '처음부터 다시 하기', () => { G.score = 0; intro(0); }, '처음 화면으로', toTitle);
}
function toTitle() {
  clearAll(); mode = 'title'; G.score = 0; G.stage = 0; setWorld('street', 'autumn'); G.me = new Girl(CAST[castI], 0, 2.4, true); G.camX = 0;
  // 제목 화면: 이미 반한 사람들이 양옆에 서 있어요
  [[-1.5, 1.4], [1.5, 1.4], [-2.7, .6], [2.7, .6], [-3.9, -.2], [3.9, -.2]].forEach(([x, z], i) => { const m = new Man(x, z, 1, i === 1); m.c.paint(MAT.mine); m.c.love.visible = true; m.c.face.visible = false; m.show = () => { m.c.pose(0, 0, .12, 1.0); m.c.g.position.set(x, .12 + (calm ? 0 : Math.abs(Math.sin(G.clock * 3 + i)) * .16), z); m.c.g.rotation.y = -Math.sign(x) * .75; }; G.men.push(m); });
  $('hud').hidden = true; $('gaze').hidden = true; $('title').hidden = false; $('best').hidden = !best; $('best').textContent = `최고 기록 ${best.toLocaleString()}점`;
}
function pauseGame() { if (mode === 'play') card('잠깐 쉬는 중', '눈도 같이 쉬어 주세요.', '계속하기', play, '처음 화면으로', toTitle); }

/* ============================================================
   11. 조작
   ============================================================ */
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); let walkId = null, manId = null;
function groundAt(e) { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const p = ray.ray.intersectPlane(ground, new THREE.Vector3()); return p ? { x: p.x, z: clamp(p.z, -2.5, 2.7) } : null; }
$('game').addEventListener('pointerdown', e => {
  if (mode !== 'play') return; audioOn(); try { $('game').setPointerCapture(e.pointerId); } catch {}
  // 사람을 직접 누르면 그 사람에게 눈빛, 바닥을 누르면 그쪽으로 걷기
  if (G.duel) { manId = e.pointerId; input.hold = true; return press(); }
  let hit = null, bd = 1; for (const m of G.men) { if (m.owner === G.me && !m.by) continue; const a = screenAt(m.x, 0, m.z), b = screenAt(m.x, 1.9, m.z), h = a[1] - b[1], d = Math.hypot((e.clientX - a[0]) / (h * .36), (e.clientY - (a[1] + b[1]) / 2) / (h * .58)); if (d < bd) { bd = d; hit = m; } }
  if (hit) { if (near(G.me, hit) < RULE.range + 3) { G.me.target = hit; manId = e.pointerId; input.hold = true; return press(); } }
  walkId = e.pointerId; input.walkTo = groundAt(e);
});
addEventListener('pointermove', e => { if (e.pointerId === walkId) input.walkTo = groundAt(e); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === walkId) walkId = null; if (e.pointerId === manId) { manId = null; input.hold = false; } if (e.pointerId === gazeId) { gazeId = null; input.hold = false; $('gaze').classList.remove('down'); } });
let gazeId = null; $('gaze').addEventListener('pointerdown', e => { e.preventDefault(); gazeId = e.pointerId; input.hold = true; $('gaze').classList.add('down'); press(); });
addEventListener('contextmenu', e => { if (e.target.tagName === 'CANVAS' || e.target.id === 'gaze') e.preventDefault(); });
addEventListener('keydown', e => {
  if (mode !== 'play') return; if (e.code === 'Escape' || e.code === 'KeyP') return pauseGame();
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { input.hold = true; $('gaze').classList.add('down'); press(); } return; }
  if (/^(Arrow|Key[WASD])/.test(e.code)) { e.preventDefault(); input.keys.add(e.code); }
});
addEventListener('keyup', e => { input.keys.delete(e.code); if (e.code === 'Space') { input.hold = false; $('gaze').classList.remove('down'); } });
addEventListener('blur', pauseGame); document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
function soundIcon() { $('sound').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/>${muted ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>' : '<path d="M15.5 9a4 4 0 010 6M18 6a8 8 0 010 12"/>'}</svg>`; $('sound').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기'); }
$('sound').onclick = () => { muted = !muted; store.set('jjirit-mute', muted ? '1' : '0'); soundIcon(); $('sound').blur(); };
$('pause').onclick = pauseGame; $('start').onclick = () => { audioOn(); G.score = 0; intro(0); };
CAST.forEach((q, i) => { const b = document.createElement('button'); b.textContent = q.name; b.setAttribute('aria-pressed', i === castI); b.onclick = () => { castI = i; store.set('jjirit3d-cast', i); [...$('cast').children].forEach((x, j) => x.setAttribute('aria-pressed', i === j)); toTitle(); }; $('cast').append(b); });

function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize(); soundIcon(); toTitle();
let last = performance.now();
function frame(now) { const dt = Math.min((now - last) / 1000, .05); last = now; update(dt); renderer.render(scene, camera); tags(); }
renderer.setAnimationLoop(frame);
if (location.hash === '#test') window.T = { G, input, update, intro, play, press, renderer, scene, camera, tags, STAGES, stop: () => renderer.setAnimationLoop(null), get mode() { return mode; }, set mode(v) { mode = v; }, hideCard: () => { $('card').hidden = true; } };
