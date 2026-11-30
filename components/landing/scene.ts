// Healing browser: an old, cracked website shatters into glass shards and reassembles into the
// redesign as you scroll. Procedural by default; drop a model at /public/models/hero.glb to add it.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, Mesh, PerspectiveCamera,
  PlaneGeometry, SRGBColorSpace, Scene, ShaderMaterial, WebGLRenderer,
} from "three";

type Opts = { onProgress?: (p: number) => void; section: HTMLElement; reduced: boolean };

function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function grain(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, amt: number) {
  const img = c.getImageData(x, y, w, h), d = img.data, r = rng(7);
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  c.putImageData(img, x, y);
}

function chrome(c: CanvasRenderingContext2D, W: number, bar: string, pill: string, host: string, secure: boolean, font: string) {
  c.fillStyle = bar; c.fillRect(0, 0, W, 56);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(30 + i * 22, 28, 7, 0, 7); c.fill(); });
  c.fillStyle = pill; roundRect(c, 120, 14, W - 240, 28, 14); c.fill();
  c.fillStyle = secure ? "#e7b85c" : "#ff6b81"; c.font = `600 15px ${font}`; c.textAlign = "center";
  c.fillText(`${secure ? "●" : "▲"}  ${host}`, W / 2, 33); c.textAlign = "start";
}

function drawAfter(W: number, H: number, font: string) {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!;
  roundRect(c, 0, 0, W, H, 34); c.clip();
  c.fillStyle = "#0b0a10"; c.fillRect(0, 0, W, H);
  chrome(c, W, "#15131c", "#221f2c", "marrowandrye.ca", true, font);
  // Warm "photo" block: shot-on-phone light, slight grain.
  const g = c.createLinearGradient(W * 0.5, 80, W, H);
  g.addColorStop(0, "#c98b4a"); g.addColorStop(0.55, "#7a3f22"); g.addColorStop(1, "#2a160d");
  c.fillStyle = g; roundRect(c, W * 0.52, 88, W * 0.44, H * 0.62, 26); c.fill();
  const glow = c.createRadialGradient(W * 0.68, 170, 10, W * 0.68, 170, 260);
  glow.addColorStop(0, "rgba(255,226,170,.75)"); glow.addColorStop(1, "rgba(255,226,170,0)");
  c.fillStyle = glow; c.fillRect(W * 0.52, 88, W * 0.44, H * 0.62);
  c.fillStyle = "rgba(20,10,6,.55)"; c.beginPath(); c.ellipse(W * 0.74, H * 0.6, 150, 46, 0, 0, 7); c.fill();
  c.fillStyle = "#e9c48d"; c.beginPath(); c.ellipse(W * 0.74, H * 0.55, 120, 58, -0.08, 0, 7); c.fill();
  c.strokeStyle = "rgba(120,60,25,.7)"; c.lineWidth = 5;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(W * 0.66 + i * 36, H * 0.5); c.quadraticCurveTo(W * 0.68 + i * 36, H * 0.56, W * 0.66 + i * 36, H * 0.61); c.stroke(); }
  grain(c, Math.round(W * 0.52), 88, Math.round(W * 0.44), Math.round(H * 0.62), 26);
  c.fillStyle = "#f3f1f8"; c.font = `800 74px ${font}`; c.fillText("Marrow", 56, 200); c.fillText("& Rye", 56, 276);
  c.fillStyle = "#b9b5c8"; c.font = `400 24px ${font}`;
  c.fillText("Bread with a long rise", 58, 330); c.fillText("and a short walk from home.", 58, 362);
  c.fillStyle = "#e7b85c"; roundRect(c, 56, 400, 236, 58, 29); c.fill();
  c.fillStyle = "#1b1304"; c.font = `700 22px ${font}`; c.fillText("Order for pickup", 84, 437);
  c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 2; roundRect(c, 306, 400, 150, 58, 29); c.stroke();
  c.fillStyle = "#f3f1f8"; c.fillText("Hours", 346, 437);
  ["Sourdough", "Rye & seed", "Morning buns"].forEach((t, i) => {
    const x = 56 + i * 156; c.fillStyle = "#17151f"; roundRect(c, x, 504, 140, 124, 18); c.fill();
    c.fillStyle = i === 0 ? "#e7b85c" : "#a594ff"; c.beginPath(); c.arc(x + 30, 538, 12, 0, 7); c.fill();
    c.fillStyle = "#f3f1f8"; c.font = `600 18px ${font}`; c.fillText(t, x + 18, 594);
  });
  return cv;
}

function drawBefore(W: number, H: number) {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!;
  roundRect(c, 0, 0, W, H, 34); c.clip();
  c.fillStyle = "#e8e4d8"; c.fillRect(0, 0, W, H);
  chrome(c, W, "#c9c4b6", "#f4f1e8", "marrowandrye.ca", false, "Georgia, serif");
  c.fillStyle = "#3a5a8c"; c.fillRect(0, 56, W, 70);
  c.fillStyle = "#ffee88"; c.font = "bold 40px 'Times New Roman', serif"; c.fillText("Welcome to Marrow and Rye Bakery!!", 30, 104);
  c.fillStyle = "#000"; c.font = "16px 'Times New Roman', serif";
  ["Home | About Us | Our Breads | Contact | Links"].forEach((t) => c.fillText(t, 30, 160));
  c.fillStyle = "#9c9a92"; c.fillRect(30, 186, 300, 220);
  c.strokeStyle = "#555"; c.beginPath(); c.moveTo(30, 186); c.lineTo(330, 406); c.moveTo(330, 186); c.lineTo(30, 406); c.stroke();
  c.fillStyle = "#222"; c.font = "15px 'Times New Roman', serif";
  ["Fresh bread daily. Call for hours.", "Best viewed in Internet Explorer.", "Page under construction.", "Last updated 2014."].forEach((t, i) => c.fillText(t, 360, 210 + i * 30));
  c.fillStyle = "#0000ee"; c.font = "15px 'Times New Roman', serif"; c.fillText("Click here for our menu (PDF, 12 MB)", 360, 340); c.fillRect(360, 343, 236, 1);
  c.fillStyle = "#cc0000"; c.font = "bold 14px Arial"; c.fillText("Not secure", 30, 450);
  return cv;
}

const VERT = /* glsl */ `
uniform float uHeal; uniform float uTime;
attribute vec3 aCenter; attribute vec4 aRand; attribute vec3 aBary;
varying vec2 vUv; varying vec3 vBary; varying float vBroken; varying float vFacing;
mat3 rot(vec3 a, float t){ a = normalize(a); float s = sin(t), c = cos(t), o = 1.0 - c;
  return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c); }
void main(){
  float t = clamp(uHeal * 1.45 - aRand.w * 0.45, 0.0, 1.0);
  float br = 1.0 - t * t * (3.0 - 2.0 * t);
  mat3 R = rot(aRand.xyz + vec3(0.01), br * (aRand.w * 2.0 - 1.0) * 2.6);
  vec3 p = aCenter + R * (position - aCenter) + aRand.xyz * vec3(1.15, 0.7, 1.8) * br
         + vec3(0.0, sin(uTime * 0.7 + aRand.w * 6.28) * 0.05 * br, 0.0);
  vUv = uv; vBary = aBary; vBroken = br;
  vFacing = abs((normalMatrix * (R * vec3(0.0, 0.0, 1.0))).z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */ `
uniform sampler2D uBefore; uniform sampler2D uAfter; uniform float uTime; uniform vec3 uViolet; uniform vec3 uGold;
varying vec2 vUv; varying vec3 vBary; varying float vBroken; varying float vFacing;
void main(){
  vec4 a = texture2D(uAfter, vUv), b = texture2D(uBefore, vUv);
  vec4 tex = mix(a, b, smoothstep(0.35, 0.95, vBroken));
  if (tex.a < 0.02) discard;
  float edge = min(min(vBary.x, vBary.y), vBary.z);
  float crack = 1.0 - smoothstep(0.0, 0.03, edge);
  vec3 col = mix(tex.rgb, tex.rgb * 0.55 + uViolet * 0.18, vBroken * 0.8);
  col += uViolet * crack * vBroken * 1.6;
  float sweep = 1.0 - smoothstep(0.0, 0.07, abs(vUv.x + vUv.y * 0.35 - fract(uTime * 0.08) * 2.2 + 0.4));
  col += vec3(1.0) * sweep * (0.05 + 0.08 * (1.0 - vBroken));
  col += uViolet * pow(1.0 - vFacing, 2.0) * 0.7 * vBroken;
  gl_FragColor = vec4(col, tex.a * (0.9 + 0.1 * (1.0 - vBroken)));
}`;
const RIM = /* glsl */ `
uniform float uHeal; uniform vec3 uGold; varying vec2 vUv;
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 p = (vUv - 0.5) * vec2(3.5, 2.5);
  float d = sdRound(p, vec2(1.62, 1.12), 0.12);
  float line = exp(-abs(d) * 38.0) + exp(-max(d, 0.0) * 7.0) * 0.25;
  gl_FragColor = vec4(uGold, line * smoothstep(0.7, 1.0, uHeal));
}`;

export async function mountScene(canvas: HTMLCanvasElement, { onProgress, section, reduced }: Opts) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0, 0, 7);

  const font = getComputedStyle(document.body).fontFamily || "system-ui";
  await document.fonts?.ready;
  const W = 1024, H = 704, w = 3.2, h = (3.2 * H) / W;
  const texA = new CanvasTexture(drawAfter(W, H, font)), texB = new CanvasTexture(drawBefore(W, H));
  texA.colorSpace = texB.colorSpace = SRGBColorSpace;
  texA.anisotropy = texB.anisotropy = 4;

  // Jittered grid -> triangle shards.
  const r = rng(42), cols = 10, rows = 7, pts: [number, number][] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const jx = i > 0 && i < cols ? (r() - 0.5) * 0.7 / cols : 0, jy = j > 0 && j < rows ? (r() - 0.5) * 0.7 / rows : 0;
    pts.push([i / cols + jx, j / rows + jy]);
  }
  const tris: number[][] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
    if (r() > 0.5) tris.push([a, b, d], [a, d, c]); else tris.push([a, b, c], [b, d, c]);
  }
  const n = tris.length * 3;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), ctr = new Float32Array(n * 3), rnd = new Float32Array(n * 4), bary = new Float32Array(n * 3);
  tris.forEach((t, k) => {
    const P = t.map((idx) => [(pts[idx][0] - 0.5) * w, (pts[idx][1] - 0.5) * h, 0]);
    const cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3;
    const dir = [cx * 0.8 + (r() - 0.5), cy * 0.5 + (r() - 0.65) * 0.8, r() * 1.2 + 0.2], wv = r();
    P.forEach((p, v) => {
      const o = k * 3 + v;
      pos.set(p, o * 3); uv.set([pts[t[v]][0], pts[t[v]][1]], o * 2); ctr.set([cx, cy, 0], o * 3);
      rnd.set([...dir, wv], o * 4); bary.set(v === 0 ? [1, 0, 0] : v === 1 ? [0, 1, 0] : [0, 0, 1], o * 3);
    });
  });
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3)); geo.setAttribute("uv", new BufferAttribute(uv, 2));
  geo.setAttribute("aCenter", new BufferAttribute(ctr, 3)); geo.setAttribute("aRand", new BufferAttribute(rnd, 4));
  geo.setAttribute("aBary", new BufferAttribute(bary, 3));
  const uniforms = {
    uHeal: { value: reduced ? 1 : 0 }, uTime: { value: 0 }, uBefore: { value: texB }, uAfter: { value: texA },
    uViolet: { value: new Color("#a594ff") }, uGold: { value: new Color("#e7b85c") },
  };
  const mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, side: DoubleSide, depthWrite: false });
  const browser = new Mesh(geo, mat);
  const rim = new Mesh(new PlaneGeometry(w * 1.09, h * 1.13), new ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: RIM, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
  }));
  rim.position.z = -0.02;
  const group = new Group();
  group.add(rim, browser);
  scene.add(group);

  // Optional .glb slot: put a model at public/models/hero.glb and set NEXT_PUBLIC_HERO_GLB=1.
  // Loaded lazily; the procedural shards remain the fallback if it's missing or fails.
  if (process.env.NEXT_PUBLIC_HERO_GLB === "1") (async () => {
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
    new GLTFLoader().load("/models/hero.glb", (g) => { g.scene.position.set(0, -h * 0.75, -0.4); g.scene.scale.setScalar(0.6); group.add(g.scene); }, undefined, () => {});
  })().catch(() => {});

  let heal = uniforms.uHeal.value, px = 0, py = 0;
  const resize = () => {
    const { clientWidth: cw, clientHeight: ch } = canvas;
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch; camera.updateProjectionMatrix();
    const visW = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    const portrait = cw < ch;
    group.scale.setScalar(Math.min(1.05, (visW * (portrait ? 0.84 : 0.55)) / w));
    const visH = visW / camera.aspect;
    group.position.set(portrait ? 0 : visW * 0.2, portrait ? -visH * 0.3 : -0.1, 0);
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  const onMove = (e: PointerEvent) => { px = (e.clientX / innerWidth - 0.5) * 2; py = (e.clientY / innerHeight - 0.5) * 2; };
  addEventListener("pointermove", onMove, { passive: true });

  let disposeScroll = () => {};
  if (!reduced) {
    const { gsap } = await import("gsap");
    const { ScrollTrigger } = await import("gsap/ScrollTrigger");
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: section, start: "top top", end: "bottom bottom", scrub: 0.8,
      onUpdate: (s) => { heal = s.progress; onProgress?.(s.progress); },
    });
    disposeScroll = () => st.kill();
  } else onProgress?.(1);

  let visible = true, raf = 0, last = performance.now();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); });
  io.observe(canvas);
  const loop = () => {
    cancelAnimationFrame(raf);
    if (!visible || document.hidden) return;
    raf = requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    uniforms.uTime.value += reduced ? 0 : dt;
    uniforms.uHeal.value += (heal - uniforms.uHeal.value) * Math.min(1, dt * 6);
    const k = uniforms.uHeal.value;
    group.rotation.set(0.22 * (1 - k) - py * 0.06, -0.55 * (1 - k) + px * 0.08, 0.06 * (1 - k));
    renderer.render(scene, camera);
  };
  const vis = () => !document.hidden && loop();
  document.addEventListener("visibilitychange", vis);
  loop();

  return () => {
    cancelAnimationFrame(raf); disposeScroll(); io.disconnect(); ro.disconnect();
    removeEventListener("pointermove", onMove); document.removeEventListener("visibilitychange", vis);
    geo.dispose(); mat.dispose(); texA.dispose(); texB.dispose(); renderer.dispose();
  };
}
