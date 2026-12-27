/* Gece Apartmanı: uygulamanın çizimleri, WebGL ile kurulan bir kâğıt tiyatro.
   Her şekil kendi derinliğinde ayrı bir parçadır; kaydırdıkça kamera bir resmin içindeki kapıdan,
   saatten ya da aydan geçip sonrakine girer. Kütüphane yok. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rand = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- Dil ---------- */
let lang = "tr";
try { lang = localStorage.dil || (navigator.language.startsWith("tr") ? "tr" : "en"); } catch { }
const both = $$("[data-en]").map(el => ({ el, tr: el.innerHTML, en: el.dataset.en }));
const labels = $$("[data-en-label]").map(el => ({ el, tr: el.getAttribute("aria-label"), en: el.dataset.enLabel }));
const T = (tr, en) => lang === "tr" ? tr : en;
function setLang(next) {
  lang = next;
  try { localStorage.dil = next; } catch { }
  document.documentElement.lang = next;
  both.forEach(b => b.el.innerHTML = b[next]);
  labels.forEach(b => b.el.setAttribute("aria-label", b[next]));
  $("#dil").textContent = next === "tr" ? "EN" : "TR";
  $("#dil").setAttribute("aria-label", next === "tr" ? "Switch to English" : "Türkçeye geç");
  bindWords(); showCount(); buildQuiz(true); closeCard();
}

/* ---------- Ses ---------- */
let soundOn = false;
const sounds = {};
function play(name, volume = .7) {
  if (!soundOn) return;
  const a = sounds[name] ??= new Audio(`ses/${name}.mp3`);
  a.currentTime = 0; a.volume = volume; a.play().catch(() => { });
}
function say(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US"; u.rate = .9; speechSynthesis.speak(u);
}

/* ---------- Kelimeler ---------- */
const W = Object.fromEntries([
  ["neighbor", "komşu", "Our new neighbors have two noisy dogs.", "Yeni komşularımızın iki gürültücü köpeği var."],
  ["secret", "sır", "I can't tell you because it's a secret.", "Sana söyleyemem çünkü bu bir sır."],
  ["key", "anahtar", "I can't find my house key.", "Evimin anahtarını bulamıyorum."],
  ["mirror", "ayna", "She looks at her face in the mirror.", "Aynada yüzüne bakıyor."],
  ["shadow", "gölge", "The fish swam away when it saw the bird's shadow.", "Balık, kuşun gölgesini görünce yüzüp kaçtı."],
  ["whisper", "fısıldamak", "We had to whisper because the children were asleep.", "Çocuklar uyuduğu için fısıldamak zorundaydık."],
  ["candle", "mum", "There is only one candle on the birthday cake.", "Doğum günü pastasında yalnızca bir mum var."],
  ["ghost", "hayalet", "The story is about a ghost in an old castle.", "Hikâye, eski bir kaledeki bir hayalet hakkında."],
  ["stranger", "yabancı", "Never open the door to a stranger.", "Kapıyı asla bir yabancıya açma."],
  ["letter", "mektup", "My grandfather wrote a long letter to me by hand.", "Dedem bana el yazısıyla uzun bir mektup yazdı."],
  ["knock", "kapıyı çalmak", "Please knock before you come in.", "Lütfen içeri girmeden önce kapıyı çal."],
  ["curious", "meraklı", "She is a curious child and asks questions about everything.", "Meraklı bir çocuk, her şey hakkında soru soruyor."],
  ["mystery", "gizem", "Who took the ring? The mystery is solved on the last page.", "Yüzüğü kim aldı? Gizem son sayfada çözülüyor."],
  ["promise", "söz vermek", "He promised to call me every weekend.", "Beni her hafta sonu arayacağına söz verdi."],
  ["lonely", "yalnız", "He felt lonely in the new city because he had no friends.", "Hiç arkadaşı olmadığı için yeni şehirde kendini yalnız hissetti."],
  ["silence", "sessizlik", "The suspect sat in silence and refused to talk.", "Şüpheli sessizlik içinde oturdu ve konuşmayı reddetti."],
  ["memory", "anı", "My best childhood memory is our trip to the lake.", "En güzel çocukluk anım, göle yaptığımız gezidir."],
  ["storm", "fırtına", "The ship couldn't leave because of the storm.", "Fırtına yüzünden gemi yola çıkamadı."],
  ["midnight", "gece yarısı", "The new day begins at midnight.", "Yeni gün gece yarısı başlar."],
  ["moon", "ay", "There was no moon, so the night was very dark.", "Ay yoktu, bu yüzden gece çok karanlıktı."],
  ["on time", "zamanında", "", ""], ["deadline", "son teslim saati", "", ""],
  ["apparently", "görünüşe göre", "", ""], ["explicit", "açık, net", "", ""],
].map(([en, tr, ex, exTr]) => [en, { en, tr, ex, exTr }]));
const windowWords = Object.keys(W).slice(0, 20);
const found = [];
function find(word) {
  if (found.includes(word)) return;
  found.push(word); showCount(); hop();
  buildQuiz();
}
function showCount() {
  const n = found.length;
  $("#sayi").textContent = n ? T(`${n} kelime`, `${n} word${n > 1 ? "s" : ""}`) : T("Kelime topla", "Collect words");
}
function bindWords() {
  $$("[data-kelime]").forEach(b => {
    b.onclick = () => {
      const w = W[b.dataset.kelime], out = b.closest(".panel").querySelector(".anlam");
      b.classList.add("bulundu");
      out.replaceChildren(speaker(w.en), Object.assign(document.createElement("b"), { textContent: w.en }), " " + w.tr);
      out.hidden = false; play("key"); find(w.en);
    };
    if (found.includes(b.dataset.kelime)) b.classList.add("bulundu");
  });
  $$("[data-oku]").forEach(b => b.onclick = () => say(b.dataset.oku));
}
function speaker(text) {
  const b = document.createElement("button");
  b.className = "hop"; b.type = "button"; b.setAttribute("aria-label", T(`${text}: dinle`, `Hear ${text}`));
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.500 9.500z" fill="currentColor"/><path d="M15 9q2.500 3 0 6M17.800 6.500q4.600 5.500 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  b.onclick = e => { e.stopPropagation(); say(text); };
  return b;
}

/* ---------- Son sınav ---------- */
let quiz = null, open = 0;
function buildQuiz(force) {
  const box = $("#sinav");
  if (quiz && quiz.started && !force) return;
  const pool = [...found].reverse();
  for (const w of ["midnight", "secret", "stranger"]) if (pool.length < 3 && !pool.includes(w)) pool.push(w);
  const words = quiz?.started ? quiz.words : pool.slice(0, 3);
  quiz = { words, right: quiz?.started ? quiz.right : new Set(), started: quiz?.started ?? false };
  box.replaceChildren(...words.map((en, row) => {
    const line = document.createElement("div"), all = Object.values(W);
    line.className = "soru"; line.setAttribute("role", "group"); line.setAttribute("aria-label", en);
    const others = all.filter(w => !words.includes(w.en) && w.en !== en).sort((a, b) => rand(row * 31 + a.tr.length * 7 + a.en.charCodeAt(0)) - rand(row * 31 + b.tr.length * 7 + b.en.charCodeAt(0))).slice(0, 2);
    const options = [W[en], ...others].sort((a, b) => rand(row + a.tr.charCodeAt(1)) - rand(row + b.tr.charCodeAt(1)));
    const name = document.createElement("b"); name.textContent = en; name.lang = "en";
    line.append(name, ...options.map(o => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = o.tr; b.lang = "tr";
      if (quiz.right.has(en)) { b.disabled = true; if (o.en === en) b.className = "dogru"; }
      b.onclick = () => {
        quiz.started = true;
        if (o.en !== en) { b.className = "yanlis"; b.disabled = true; play("wrong"); return; }
        quiz.right.add(en); b.className = "dogru"; $$("button", line).forEach(x => x.disabled = true);
        const all = quiz.right.size === words.length;
        play(all ? "ending" : "right"); hop(); quizNote();
      };
      return b;
    }));
    return line;
  }));
  quizNote();
}
function quizNote() {
  const n = quiz.right.size;
  $("#sonuc").textContent = n === 3 ? T("Üçü de doğru. Yağmur dindi, gökyüzü açıldı.", "All three right. The rain stopped and the sky opened.")
    : n ? T(`${n} doğru. Her doğru cevapta yağmur hafifliyor.`, `${n} right. Each answer thins the rain.`)
      : T("Her doğru cevapta yağmur hafifler.", "Each right answer thins the rain.");
}

/* ---------- Buka ---------- */
const buka = $("#buka"), bigBuka = $("#koca");
bigBuka.append($("svg", buka).cloneNode(true));
const eyes = $$(".goz");
const skins = [["#2FC58A", "#A9F0CF", "#0E8F62"], ["#FFC43D", "#FFF0B8", "#D08A12"], ["#9B7BF5", "#D9C9FF", "#5B2FC4"], ["#FF6F91", "#FFC9D6", "#C2305A"]];
let skin = 0;
function dress(i) { skin = i % 4; ["--m", "--l", "--k"].forEach((v, n) => { buka.style.setProperty(v, skins[skin][n]); bigBuka.style.setProperty(v, skins[skin][n]); }); }
function hop() { if (!calm) buka.animate([{ transform: "none" }, { transform: "translateY(-14px) rotate(-6deg)" }, { transform: "none" }], { duration: 420, easing: "ease-out" }); }
bigBuka.onclick = () => { dress(skin + 1); play("right", .4); if (!calm) bigBuka.animate([{ transform: "none" }, { transform: "translateY(-30px) rotate(-5deg)" }, { transform: "none" }], { duration: 480, easing: "ease-out" }); };
// Sokakta renk değiştirir; içeride Ada'nın omzunda, düğme topladığın kelimeleri gösterir
buka.onclick = () => {
  play("right", .4); hop();
  if (current <= 0) dress(skin + 1);
  const list = $("#liste"); list.hidden = !list.hidden;
  list.textContent = found.length ? found.join(", ") : T("Yanan pencerelerde ve altı çizili sözlerde kelimeler var.", "Words hide in the windows and in the underlined phrases.");
};

/* ---------- Sahneler ---------- */
const DIST = 700, NEAR = 12, WIN = i => [66 + (i % 4) * 44, 128 + (4 - Math.floor(i / 4)) * 40, 28, 30];
const SCENES = [
  { n: "sokak", cut: "building.house", hole: { x: 126, y: 328, w: 40, h: 46, r: 1, d: 1.03 }, leaf: 1, skin: 0, time: -5 },
  { n: "kapi", cut: "doorway", hole: { x: 188, y: 48, w: 146, h: 326, r: 0, d: 1 }, skin: 1, time: 2, sound: "door" },
  { n: "basamak", cut: "steps.wall", hole: { x: 262, y: 62, w: 60, h: 114, r: 0, d: .8 }, leaf: 1, skin: 2, time: 14, sound: "steps" },
  { n: "gazete", cut: "newsroom.wall", hole: { x: 330, y: 130, w: 40, h: 40, r: 20, d: .8 }, skin: 1, time: 26, sound: "press" },
  { n: "ada", cut: "island.beam", hole: { x: 340, y: 38, w: 28, h: 28, r: 14, d: .3 }, skin: 0, time: 38, sound: "waves" },
  { n: "arsiv", cut: "archive.bulb", hole: { x: 84, y: 92, w: 24, h: 24, r: 12, d: .9 }, skin: 2, time: 49, sound: "paper", shift: -.02 },
  { n: "cati", cut: "roof.moon", hole: { x: 106, y: 100, w: 60, h: 60, r: 30, d: .25 }, skin: 2, time: 56, sound: "wind" },
  { n: "liman", cut: "harbor.glow", hole: { x: 96, y: 100, w: 56, h: 56, r: 28, d: .2 }, skin: 3, time: 400, sound: "chime", center: 1 },
  { n: "sofra", skin: 3, time: 415, sound: "flicker", kulis: 1 },
];
const panels = $$("[data-sahne] .panel");
const sections = SCENES.map((_, i) => $(`[data-sahne="${i}"]`));

const canvas = $("#sahne");
const gl = canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" });
if (!gl) document.documentElement.classList.add("duz");

const VS = `
attribute vec3 aPos; attribute vec4 aMid; attribute vec4 aCol;
uniform vec2 uC, uF, uMove, uRot; uniform vec3 uCam, uFit; uniform float uBoom, uAlpha;
varying vec4 vCol; varying float vD;
void main() {
  float t = clamp(uBoom * 1.6 - aMid.z * .6, 0., 1.) * aMid.w; t = t * t * (3. - 2. * t);
  float a = t * (aMid.z - .5) * 7., c = cos(a), s = sin(a), z = aPos.z;
  vec2 p = aMid.xy + mat2(c, s, -s, c) * (aPos.xy - aMid.xy) * (1. - .4 * t);
  p += vec2(sin(aMid.z * 91.), cos(aMid.z * 57.)) * t * (90. + aMid.z * 240.) + uMove;
  p = (p - uC) * (${DIST}. - z) / ${DIST}.;
  z += t * (fract(aMid.z * 13.7) - .4) * 560.;
  z += 60.;
  float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y);
  vec3 q = vec3(p.x * cy + z * sy, p.y, z * cy - p.x * sy);
  q = vec3(q.x, q.y * cx - q.z * sx, q.z * cx + q.y * sx);
  float d = uCam.z - q.z + 60.;
  vec2 v = (q.xy + uC - uCam.xy) * uF * vec2(1., -1.);
  gl_Position = vec4(v * uFit.x + uFit.yz * d, d - ${NEAR * 2}., d);
  vCol = vec4(aCol.rgb, aCol.a * uAlpha); vD = d;
}`;
const FS = `
precision highp float;
varying vec4 vCol; varying float vD;
uniform vec4 uHole; uniform float uR, uClip; uniform vec3 uLamp; uniform vec2 uRes;
void main() {
  float a = vCol.a * smoothstep(${NEAR}., 130., vD);
  if (uClip > .5) {
    vec2 q = abs(gl_FragCoord.xy - uHole.xy) - uHole.zw + uR;
    a *= 1. - smoothstep(-1., 1., length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uR);
  }
  vec3 c = vCol.rgb;
  float g = exp(-dot(gl_FragCoord.xy - uLamp.xy, gl_FragCoord.xy - uLamp.xy) / (uLamp.z * uLamp.z));
  c += c * g * .5 + vec3(1., .82, .5) * g * .045;
  vec2 n = gl_FragCoord.xy / uRes - .5; c *= 1. - dot(n, n) * .38;
  gl_FragColor = vec4(c * a, a);
}`;

let prog, U = {}, world = {}, dynBuf, dynIdx, ready = false;
const STRIDE = 32;
function shader(type, text) {
  const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
  return s;
}
class Mesh {
  constructor() { this.v = []; this.c = []; this.i = []; }
  add(points, tris, z, color, alpha, mid, seed, free) {
    const base = this.v.length / 7;
    for (let k = 0; k < points.length; k += 2) {
      this.v.push(points[k], points[k + 1], typeof z === "number" ? z : z[k / 2], mid[0], mid[1], seed, free);
      this.c.push(color >> 16 & 255, color >> 8 & 255, color & 255, alpha * 255);
    }
    for (const t of tris) this.i.push(base + t);
  }
  data() {
    const n = this.v.length / 7, buffer = new ArrayBuffer(n * STRIDE), f = new Float32Array(buffer), b = new Uint8Array(buffer);
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < 7; j++) f[k * 8 + j] = this.v[k * 7 + j];
      for (let j = 0; j < 4; j++) b[k * STRIDE + 28 + j] = this.c[k * 4 + j];
    }
    return [buffer, new Uint16Array(this.i)];
  }
}
function upload(name, layers) {
  const mesh = new Mesh(), list = [];
  for (const layer of layers) {
    const start = mesh.i.length;
    layer.s.forEach(([color, alpha, v, t], i) => {
      const p = v.map(n => n / 10);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); y0 = Math.min(y0, p[k + 1]); y1 = Math.max(y1, p[k + 1]); }
      mesh.add(p, t, (layer.d - 1) * 500 + Math.min(i * .5, 34), color, alpha, [(x0 + x1) / 2, (y0 + y1) / 2], rand(mesh.v.length + i), x1 - x0 > 560 || y1 - y0 > 560 ? 0 : 1);
    });
    list.push({ id: layer.id, m: layer.m, actor: layer.a, start, count: mesh.i.length - start });
  }
  const [v, i] = mesh.data(), vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
  world[name] = { vb, ib, layers: list };
}
function bind(vb, ib) {
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STRIDE, 12);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, STRIDE, 28);
}

/* ---------- Kamera ---------- */
let vw = 1, vh = 1, dpr = 1, tops = [], heights = [], view = {}, stacked = false;
const mouse = { x: 0, y: 0, tx: 0, ty: 0, px: -999, py: -999 };
function measure() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, vw < 700 ? 2 : 1.75);
  const big = $("#sahne").clientHeight || vh;
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(big * dpr); vh = big;
  tops = sections.map(s => s.getBoundingClientRect().top + scrollY); heights = sections.map(s => s.offsetHeight); endY = $("#son").offsetTop;
  const aspect = vw / vh; stacked = aspect < 1.2;
  const H = stacked ? Math.max(690, 385 / aspect) : Math.max(408, 400 * Math.min(1, 2.3 / aspect));
  view = { H, w: H * aspect, cy: 402 - H / 2 };
}
const center = s => [stacked || s.center ? 195 : 195 - view.w * (.17 + (s.shift || 0)), view.cy];
const planeZ = h => (h.d - 1) * 500;

function camera(i, out, inn, hold, t) {
  const s = SCENES[i], C = center(s), F = 2 * DIST / view.H;
  const cam = [C[0] + mouse.x * 26 + (calm ? 0 : Math.sin(t * .31) * 5), C[1] + mouse.y * 12 + (calm ? 0 : Math.cos(t * .23) * 3), DIST * (1 + .22 * (1 - inn)) - 26 * hold];
  const state = { C, cam, F, fit: [1, 0, 0], rot: [0, 0], boom: 0 };
  if (s.kulis) state.rot = [(calm ? .3 : Math.sin(t * .35) * .34) * kulis.spread + mouse.x * .25, mouse.y * .12];
  if (s.hole && out > 0) {
    const h = s.hole, z = planeZ(h), comp = (DIST - z) / DIST, away = cam[2] - z;
    const goal = [C[0] + (h.x + h.w / 2 - C[0]) * comp, C[1] + (h.y + h.h / 2 - C[1]) * comp];
    const zoom = 1.03 * (h.r > 4 ? Math.hypot(view.w, view.H) / h.w : Math.max(view.w / h.w, view.H / h.h));
    const e = smooth(0, 1, out), grow = zoom ** e, m = away * (1 - 1 / grow), f = (1 - 1 / grow) / (1 - 1 / zoom);
    cam[0] = mix(cam[0], goal[0], f); cam[1] = mix(cam[1], goal[1], f); cam[2] -= m;
    const d = cam[2] - z, sx = F / d * vh / vw, sy = F / d;
    state.hole = {
      x: (goal[0] - cam[0]) * sx, y: -(goal[1] - cam[1]) * sy, w: h.w * comp * sx, h: h.h * comp * sy, r: h.r * comp * sy,
      e, s0: h.w / view.w,
    };
  }
  return state;
}
// Resimdeki bir noktanın ekrandaki yeri (düğmeler için).
function project(st, x, y, z) {
  const k = (DIST - z) / DIST, d = st.cam[2] - z;
  return [(((st.C[0] + (x - st.C[0]) * k - st.cam[0]) * st.F * vh / vw / d) + 1) / 2 * vw, (1 + (st.C[1] + (y - st.C[1]) * k - st.cam[1]) * st.F / d) / 2 * vh];
}

/* ---------- Hareketli parçalar ---------- */
const lights = new Float32Array(20), kulis = { spread: 1, value: 0, held: false };
let hover = -1, climbed = 0, climbShown = 0, rain = 1;
function rect(m, x, y, w, h, z, color, alpha = 1) { m.add([x, y, x + w, y, x + w, y + h, x, y + h], [0, 1, 2, 0, 2, 3], z, color, alpha, [0, 0], 0, 0); }
function sheet(m, x, y, z, w, h, a, b, color, alpha) {
  const p = [], zs = [];
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const X = u * w * Math.cos(b), Z = u * w * Math.sin(b), Y = v * h;
    p.push(x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)); zs.push(z + Z);
  }
  m.add(p, [0, 1, 2, 0, 2, 3], zs, color, alpha, [0, 0], 0, 0);
}
function props(i, t, out) { // önce arkadakiler, sonra öndekiler
  const back = new Mesh(), front = new Mesh(), name = SCENES[i].n;
  if (name === "sokak") for (let k = 0; k < 20; k++) {
    const [x, y, w, h] = WIN(k), l = lights[k];
    if (l > .01) { rect(back, x - 5, y - 5, w + 10, h + 10, 17, 0xFFE27A, l * .2); rect(back, x, y, w, h, 18, 0xFFE27A, l); rect(back, x + w / 2 - .8, y, 1.6, h, 19, 0xD9A84E, l * .8); rect(back, x, y + h * .45, w, 1.6, 19, 0xD9A84E, l * .8); }
    if (hover === k) for (const r of [[x - 5, y - 5, w + 10, 2.4], [x - 5, y + h + 2.6, w + 10, 2.4], [x - 5, y - 5, 2.4, h + 10], [x + w + 2.6, y - 5, 2.4, h + 10]]) rect(back, ...r, 20, 0xFFE9D2);
  }
  if (name === "basamak") for (let k = 0; k < climbed; k++) rect(front, 104 + k * 21, 374 - k * 22, k === 9 ? 397 : 22, 7, 14, 0xFFE27A);
  if (name === "cati" && rain > .01) for (let k = 0; k < 150; k++) {
    const z = -150 + rand(k) * 420, v = 620 + rand(k + 9) * 260, y = -420 + ((rand(k + 3) * 860 + t * v) % 860), x = -520 + rand(k + 5) * 1300 - y * .12;
    if (rand(k + 77) < rain) front.add([x, y, x + 1.3, y, x - 3.2, y + 34, x - 4.5, y + 34], [0, 1, 2, 0, 2, 3], z, 0xB79ACB, .42, [0, 0], 0, 0);
  }
  if (name === "gazete" || name === "arsiv") for (let k = 0; k < (name === "gazete" ? 22 : 9); k++) {
    const s = rand(k + 40), v = t * (.04 + s * .05) + rand(k) * 3, u = v % 1;
    sheet(front, (stacked ? -60 : 40) + u * 620, 330 - Math.sin(u * 3.1) * (230 + s * 160) + s * 60, -160 + rand(k + 21) * 420, 11 + s * 9, 15 + s * 11, t * (.3 + s) + k, t * (.5 + s * .6) + k * 2, k % 3 ? 0xFFE9D2 : 0xE3CBBF, .95);
  }
  if (name === "liman") for (let k = 0; k < 7; k++) {
    const x = (stacked ? -200 : 300) + (rand(k) * 800 + t * (14 + rand(k + 2) * 12)) % 800, y = 20 + rand(k + 4) * 130 + Math.sin(t + k) * 6, s = 7 + rand(k + 6) * 7, f = Math.sin(t * 5 + k * 2) * s * .55;
    front.add([x - s, y - f, x, y, x, y + 2.6, x - s * .9, y - f + 1, x + s, y - f, x + s * .9, y - f + 1], [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2], -40 + rand(k) * 200, 0x2B1440, 1, [0, 0], 0, 0);
  }
  if (!calm) for (let k = 0; k < 46; k++) { // havadaki toz
    const s = rand(k + 60), x = -330 + (rand(k + 61) * 900 + t * (5 + s * 9)) % 900, y = -260 + rand(k + 62) * 640 + Math.sin(t * .5 + k) * 14, r = .8 + s * 1.3;
    front.add([x, y - r, x + r, y, x, y + r, x - r, y], [0, 1, 2, 0, 2, 3], -120 + rand(k + 63) * 520, name === "liman" ? 0xFFE9D2 : 0xFFE27A, .18 + .4 * Math.abs(Math.sin(t * .7 + k)), [0, 0], 0, 0);
  }
  return [back, front];
}
function leaf(s, out) {
  const m = new Mesh(), h = s.hole, a = smooth(0, .42, out) * 1.95, c = Math.cos(a), n = Math.sin(a), z = planeZ(h) + 4;
  const quad = (x0, y0, x1, y1, color, lift) => m.add([h.x + x0 * c, h.y + y0, h.x + x1 * c, h.y + y0, h.x + x1 * c, h.y + y1, h.x + x0 * c, h.y + y1], [0, 1, 2, 0, 2, 3], [z + x0 * n, z + x1 * n, z + x1 * n, z + x0 * n].map(v => v + lift), color, 1, [0, 0], 0, 0);
  const { w } = h, H = h.h;
  quad(0, 0, w, H, a > 1.57 ? 0x0F8D82 : 0x19B5A5, 0);
  quad(w * .17, H * .1, w * .83, H * .44, 0x0F8D82, .3); quad(w * .17, H * .54, w * .83, H * .92, 0x0F8D82, .3);
  quad(w * .86, H * .48, w * .94, H * .55, 0xFFE27A, .6);
  return m;
}

/* ---------- Çizim ---------- */
function setup(st, clip) {
  const { C, cam, F, fit, rot, boom } = st;
  gl.uniform2f(U.uC, ...C); gl.uniform3f(U.uCam, ...cam); gl.uniform2f(U.uF, F * vh / vw, F);
  gl.uniform3f(U.uFit, ...fit); gl.uniform2f(U.uRot, ...rot); gl.uniform1f(U.uBoom, boom); gl.uniform2f(U.uMove, 0, 0);
  gl.uniform1f(U.uAlpha, 1); gl.uniform1f(U.uClip, clip ? 1 : 0);
  if (clip) {
    const w = canvas.width, h = canvas.height;
    gl.uniform4f(U.uHole, (clip.x + 1) / 2 * w, (clip.y + 1) / 2 * h, clip.w / 4 * w * 1, clip.h / 4 * h);
    gl.uniform1f(U.uR, Math.min(clip.r / 2 * h, clip.w / 4 * w, clip.h / 4 * h));
  }
}
function dyn(mesh) {
  if (!mesh.i.length) return;
  const [v, i] = mesh.data();
  bind(dynBuf, dynIdx);
  gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.DYNAMIC_DRAW);
  gl.uniform2f(U.uMove, 0, 0); gl.uniform1f(U.uAlpha, 1);
  gl.drawElements(gl.TRIANGLES, i.length, gl.UNSIGNED_SHORT, 0);
}
function drawLayer(set, layer, t, st, s) {
  let x = 0, y = 0, a = 1; const m = layer.m, time = calm ? 0 : t;
  if (m.bob) y = -Math.abs(m.bob) * Math.sin((time / m.period + m.phase) * 6.283);
  if (m.sway) x = m.sway * Math.sin((time / m.period + m.phase) * 6.283);
  if (m.blink !== undefined) a = mix(m.blink, 1, .5 + .5 * Math.sin((time / m.period + m.phase) * 6.283));
  if (m.flicker !== undefined) a = rand(Math.floor(time * 9) + m.seed * 50) > .9 ? mix(m.flicker, 1, rand(Math.floor(time * 23))) : 1;
  if (layer.actor && !s.kulis) { x += (layer.actor === "left" ? -1 : 1) * 420 * (st.away || 0); a *= 1 - (st.leave || 0); }
  if (layer.id === "steps.ada") {
    const f = clamp(climbShown, 0, 10), k = Math.floor(f), u = f - k, at = n => n < 1 ? [74, 316] : [116 + (n - 1) * 21, 292 - (n - 1) * 22];
    const p = at(k), q = at(Math.min(10, k + 1)); x += mix(p[0], q[0], u); y += mix(p[1], q[1], u) - Math.sin(u * 3.14) * 9; a *= 1 - (st.leave || 0);
  }
  if (layer.id === "roof.stars") a *= .15 + .85 * (1 - rain);
  if (a < .01) return;
  gl.uniform1f(U.uAlpha, a);
  if (layer.id === "steps.ada" || layer.actor && !s.kulis) gl.uniform1f(U.uBoom, 0);
  const copies = m.drift ? [-1, 0, 1] : [0], slide = m.drift ? -((time * m.drift) % m.span) : 0;
  for (const n of copies) {
    gl.uniform2f(U.uMove, x + slide + n * (m.span || 0), y);
    gl.drawElements(gl.TRIANGLES, layer.count, gl.UNSIGNED_SHORT, layer.start * 2);
  }
  gl.uniform1f(U.uBoom, st.boom);
}
function drawScene(i, st, t, out, clip, inside) {
  const s = SCENES[i], set = world[s.n], cut = s.cut ? set.layers.findIndex(l => l.id === s.cut) + 1 : 0;
  const [back, front] = props(i, t, out);
  const some = list => { setup(st, clip); bind(set.vb, set.ib); for (const l of list) drawLayer(set, l, t, st, s); };
  some(set.layers.slice(0, cut));
  if (s.n === "cati" && rain > .01) { // yağmur bulutları ayın önünden geçer
    const w = world.yagmur, clouds = w.layers.find(l => l.id === "roof.clouds"); bind(w.vb, w.ib);
    gl.uniform1f(U.uAlpha, rain); const slide = -((t * 10) % 660);
    for (const n of [-1, 0, 1]) { gl.uniform2f(U.uMove, slide + n * 660, (1 - rain) * -160); gl.drawElements(gl.TRIANGLES, clouds.count, gl.UNSIGNED_SHORT, clouds.start * 2); }
  }
  setup(st, clip); dyn(back);
  if (inside) { inside(); setup(st, clip); }
  if (s.leaf) dyn(leaf(s, out));
  some(set.layers.slice(cut));
  setup(st, clip); dyn(front);
}

let endY = 1e9, shownY = 0, last = 0, begin = 0, current = -1;
const now = { i: 0, out: 0, hold: 0 };
function where(y) {
  let i = 0;
  for (let k = 1; k < tops.length; k++) if (y >= tops[k]) i = k;
  const next = tops[i + 1];
  return { i, out: next === undefined ? 0 : clamp((y - next + vh) / vh), hold: clamp((y - tops[i]) / Math.max(1, heights[i] - 2 * vh)) };
}
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000, dt = Math.min(.05, t - last); last = t;
  if (document.hidden) return;
  shownY = calm || Math.abs(scrollY - shownY) > vh * 3 ? scrollY : mix(shownY, scrollY, 1 - Math.exp(-dt * 11));
  Object.assign(now, where(shownY));
  const { i, out, hold } = now, live = out > .55 && i < SCENES.length - 1 ? i + 1 : i;
  if (live !== current) enter(live);
  hud(i, out, hold);
  mouse.x = mix(mouse.x, mouse.tx, 1 - Math.exp(-dt * 5)); mouse.y = mix(mouse.y, mouse.ty, 1 - Math.exp(-dt * 5));
  if (!ready) return;
  if (scrollY > endY - 4) return;

  for (let k = 0; k < 20; k++) { const on = found.includes(windowWords[k]) || k === hover && k !== 8;
    const call = !found.length && !calm && k !== 8 && Math.floor(rand(Math.floor(t / 1.1)) * 20) === k ? .45 : 0; // davet: sırayla kısık bir ışık
    lights[k] = mix(lights[k], on ? 1 : call, 1 - Math.exp(-dt * 9)); }
  const goal = i === 2 ? Math.round(clamp(hold * 1.12) * 10) : i < 2 ? 0 : 10;
  if (goal !== climbed) { if (i === 2 && goal > climbed) play("key", .25); climbed = goal; $$("#gunler li").forEach((li, k) => li.classList.toggle("acik", goal >= k * 2 + 2)); }
  climbShown = mix(climbShown, climbed, 1 - Math.exp(-dt * 7));
  const dry = Math.max(quiz ? quiz.right.size / 3 : 0, i === 6 ? smooth(.02, .3, out) : i > 6 ? 1 : 0);
  rain = mix(rain, 1 - dry, 1 - Math.exp(-dt * 2.4));
  if (i === 8 && !kulis.held) { // kaydırdıkça kendiliğinden dağılır; sürgüye dokununca ziyaretçiye geçer
    kulis.value = smooth(.12, .95, (shownY - tops[8]) / (heights[8] - vh)) * .62; $("#dagit").value = kulis.value * 100;
  }
  kulis.spread = mix(kulis.spread, kulis.value > .02 ? 1 : .35, .05);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(.09, .04, .15, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform3f(U.uLamp, mouse.px * dpr, canvas.height - mouse.py * dpr, Math.min(vw, vh) * .26 * dpr); gl.uniform2f(U.uRes, canvas.width, canvas.height);

  const a = camera(i, calm ? 0 : out, 1, hold, t), rise = begin ? clamp((t - begin) / 2.4) : 0;
  a.leave = smooth(.12, .5, out);
  if (i === 0) a.boom = calm ? 0 : 1 - (1 - (1 - rise) ** 3); if (SCENES[i].kulis) a.boom = kulis.value;
  if (calm) drawScene(live, camera(live, 0, 1, 0, 0), 0, 0, null, null);
  else if (out > 0 && a.hole) {
    const b = camera(i + 1, 0, out, 0, t), h = a.hole, s = h.s0 ** (1 - h.e);
    b.fit = [s, h.x, h.y]; b.boom = SCENES[i + 1].kulis ? Math.max(kulis.value, 1 - smooth(.18, .9, out)) : 1 - smooth(.18, .9, out); b.away = 1 - smooth(.55, 1, out);
    drawScene(i, a, t, out, null, () => drawScene(i + 1, b, t, 0, h, null));
  } else drawScene(i, a, t, 0, null, null);
  if (i === 0) placeWindows(a, out);
}

/* ---------- Sayfa ---------- */
function enter(i) {
  $("#liste").hidden = true;
  if (current >= 0 && SCENES[i].sound && i > current) play(SCENES[i].sound, .55);
  current = i; dress(SCENES[i].skin); closeCard();
  document.documentElement.dataset.an = SCENES[i].n;
}
let clockText = "";
function hud(i, out, hold) {
  const a = SCENES[i].time, b = SCENES[i + 1]?.time ?? a, span = b - a;
  const min = span > 60 ? (out > .5 ? b : mix(a, 60, clamp(hold * .7 + out))) : a + span * clamp(hold * .5 + out * .5);
  const v = Math.floor((min + 1440) % 1440), text = `${String(Math.floor(v / 60)).padStart(2, "0")}.${String(v % 60).padStart(2, "0")}`;
  if (text !== clockText) $("#saat").textContent = clockText = text;
  panels.forEach((p, k) => {
    const o = k === i ? 1 - smooth(.1, .42, out) : k === i + 1 ? smooth(.5, .86, out) : 0;
    if (p.shown !== o) { p.shown = o; p.style.opacity = o; p.style.visibility = o ? "visible" : "hidden"; }
  });
  document.documentElement.classList.toggle("sonda", scrollY > endY - 60);
  const row = $("#ekranlar");
  if (i >= 6 && i <= 7) row.style.transform = calm ? "" : `translateX(${-Math.max(0, row.scrollWidth - vw) * (i === 7 ? clamp((shownY - tops[7]) / Math.max(1, heights[7] - vh * 1.55)) : 0)}px)`;
}
const pane = $("#pencereler"), card = $("#kart");
const panes = windowWords.map((word, k) => {
  const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", word); b.lang = "en";
  b.onpointerenter = () => { hover = k; }; b.onpointerleave = () => { if (hover === k) hover = -1; };
  b.onfocus = () => { hover = k; }; b.onblur = () => { if (hover === k) hover = -1; };
  b.onclick = () => openCard(k); pane.append(b); return b;
});
let opened = -1;
function openCard(k) {
  const w = W[windowWords[k]]; opened = k; play("key"); find(w.en);
  const el = (tag, text, lang) => Object.assign(document.createElement(tag), { textContent: text, lang });
  card.replaceChildren(speaker(w.en), el("b", w.en, "en"), el("i", w.tr, "tr"), el("p", w.ex, "en"), el("small", w.exTr, "tr"));
  card.hidden = false;
}
function closeCard() { opened = -1; card.hidden = true; }
function placeWindows(st, out) {
  pane.style.visibility = out > .08 ? "hidden" : "visible";
  if (out > .08) { if (opened >= 0) closeCard(); return; }
  panes.forEach((b, k) => {
    const [x, y, w, h] = WIN(k), p = project(st, x - 6, y - 4, 10), q = project(st, x + w + 6, y + h + 4, 10);
    b.style.cssText = `transform:translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px);width:${(q[0] - p[0]).toFixed(1)}px;height:${(q[1] - p[1]).toFixed(1)}px`;
    if (k === opened) {
      const cw = card.offsetWidth, ch = card.offsetHeight, above = p[1] - ch - 14 > 70;
      card.style.transform = `translate(${clamp((p[0] + q[0]) / 2 - cw / 2, 12, vw - cw - 12).toFixed(1)}px,${(above ? p[1] - ch - 12 : q[1] + 12).toFixed(1)}px)`;
    }
  });
}
document.addEventListener("pointerdown", e => { if (opened >= 0 && !e.target.closest("#kart,#pencereler")) closeCard(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeCard(); });
addEventListener("pointermove", e => {
  mouse.px = e.clientX; mouse.py = e.clientY;
  if (e.pointerType === "mouse") { mouse.tx = (e.clientX / vw - .5) * 2; mouse.ty = (e.clientY / vh - .5) * 2; }
  for (const eye of eyes) {
    const r = eye.ownerSVGElement.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height * .43, e.clientX - r.left - r.width * .76);
    eye.setAttribute("transform", `translate(${Math.cos(a) * 6} ${Math.sin(a) * 6})`);
  }
}, { passive: true });
$("#dil").onclick = () => setLang(lang === "tr" ? "en" : "tr");
$("#ses").onclick = e => {
  soundOn = !soundOn; e.currentTarget.setAttribute("aria-pressed", soundOn);
  if (soundOn) play("chime"); else speechSynthesis?.cancel();
};
$("#dagit").oninput = e => { kulis.held = true; kulis.value = e.target.value / 100; };
addEventListener("resize", measure);

setLang(lang); bindWords(); showCount(); buildQuiz(); dress(0); measure();
document.fonts?.ready.then(measure); addEventListener("load", measure);
shownY = scrollY;

if (gl) {
  prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  ["aPos", "aMid", "aCol"].forEach((n, i) => gl.bindAttribLocation(prog, i, n));
  gl.linkProgram(prog); gl.useProgram(prog);
  for (const n of ["uC", "uF", "uMove", "uRot", "uCam", "uFit", "uBoom", "uAlpha", "uHole", "uR", "uClip", "uLamp", "uRes"]) U[n] = gl.getUniformLocation(prog, n);
  [0, 1, 2].forEach(i => gl.enableVertexAttribArray(i));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  dynBuf = gl.createBuffer(); dynIdx = gl.createBuffer();
  canvas.addEventListener("webglcontextlost", () => document.documentElement.classList.add("duz"));
  fetch("sahneler.json").then(r => r.json()).then(all => {
    for (const name in all) upload(name, all[name]);
    ready = true; begin = performance.now() / 1000; document.documentElement.classList.add("hazir");
  }).catch(() => document.documentElement.classList.add("duz"));
}
requestAnimationFrame(frame);
