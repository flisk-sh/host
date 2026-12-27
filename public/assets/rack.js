// The Host mark in 3D: three servers in a rack, the middle one of frosted glass. kick(colour) slides them apart and lights the lamps.
window.hostRack = (canvas, reduced) => {
  const T = window.THREE;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  const world = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 0.1, 60), root = new T.Group();
  cam.position.set(0, 0, 10.4); world.add(root);

  // soft studio light, baked once into the reflections
  const studio = new T.Scene(); studio.background = new T.Color(0xa9b2c4);
  const panel = (w, h, x, y, z, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  panel(9, 7, -2, 9, 3, 3); panel(4, 9, -9, 1, 5, 2.4); panel(3, 8, 9, 1, 2, 1.3); panel(10, 3, 0, -8, 0, 0.6);
  world.environment = new T.PMREMGenerator(renderer).fromScene(studio, 0.05).texture;
  const sun = new T.DirectionalLight(0xffffff, 0.55); sun.position.set(-4, 6, 7); world.add(sun);

  const col = (hex) => new T.Color(hex).convertSRGBToLinear();
  const mat = (o) => new T.MeshPhysicalMaterial({ roughness: 0.24, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.18, envMapIntensity: 0.68, ...o });
  const bar = (w, h, depth, r, b) => {
    const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, -y, r, -Math.PI / 2, 0); s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 24 }); g.translate(0, 0, -depth / 2); return g;
  };
  const paint = (g, a, b) => {
    g.computeBoundingBox(); const p = g.attributes.position, c = [], A = col(a), B = col(b), { min, max } = g.boundingBox;
    for (let i = 0; i < p.count; i++) { const k = A.clone().lerp(B, ((p.getX(i) - min.x) / (max.x - min.x) + (max.y - p.getY(i)) / (max.y - min.y)) / 2); c.push(k.r, k.g, k.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
  };
  const lamp = (x, z, hex) => { const m = new T.Mesh(new T.SphereGeometry(0.15, 24, 18), new T.MeshBasicMaterial({ color: col(hex) })); m.position.set(x, 0, z); m.scale.z = 0.35; m.renderOrder = 12; m.userData.rest = col(hex); return m; };
  const unit = (a, b, y) => { const g = new T.Group(), light = lamp(-0.82, 0.86, '#ffffff'); g.add(new T.Mesh(paint(bar(2.5, 0.86, 1.4, 0.34, 0.09), a, b), mat({ color: 0xffffff, vertexColors: true })), light); g.position.y = y; g.userData = { y, light }; root.add(g); return g; };
  const top = unit('#45c8ff', '#2f62ff', 1.02), low = unit('#a77bff', '#4b5dff', -1.02);
  const mid = new T.Group(), glass = new T.Mesh(bar(2.95, 0.96, 1.62, 0.4, 0.1), mat({ color: col('#a9c6ff'), transparent: true, opacity: 0.84, roughness: 0.3 })), slot = new T.Mesh(bar(1.25, 0.12, 0.03, 0.055, 0.02), mat({ color: col('#2f62ff') })), midLight = lamp(-0.96, 0.95, '#2f62ff');
  glass.renderOrder = 9; slot.renderOrder = 11; slot.position.set(0.28, 0, 0.95); mid.add(glass, slot, midLight); root.add(mid);
  const lights = [top.userData.light, midLight, low.userData.light];

  // floor shadow
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(20,30,80,.34)'); gr.addColorStop(1, 'rgba(20,30,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const shade = new T.Mesh(new T.PlaneGeometry(4.2, 0.8), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false })); shade.position.set(0.1, -2.0, -0.6); world.add(shade);

  let kick = 0, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, seen = true, last = 0;
  const t0 = performance.now(), hue = col('#ffffff');
  const draw = (now) => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const d = renderer.getPixelRatio(); if (canvas.width !== Math.floor(w * d) || canvas.height !== Math.floor(h * d)) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const still = reduced.matches, t = still ? 0 : (now - t0) / 1000, step = Math.min(3, (now - last) / 16.7); last = now;
    kick = still ? 0 : Math.max(0, kick - 0.014 * step);
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    const open = Math.sin(kick * Math.PI);
    root.rotation.set(0.16 + cy * 0.18 + Math.sin(t * 0.7) * 0.03, -0.46 + cx * 0.32 + Math.sin(t * 0.5) * 0.08, 0);
    root.position.y = 0.05 + Math.sin(t * 0.9) * 0.05;
    mid.position.z = open * 0.75; top.position.y = top.userData.y + open * 0.12; low.position.y = low.userData.y - open * 0.12;
    lights.forEach((m, i) => { const on = open > 0.05 + i * 0.12 ? open : 0; m.material.color.copy(m.userData.rest).lerp(hue, on); m.scale.x = m.scale.y = 1 + on * 0.25; });
    renderer.render(world, cam);
  };
  const loop = (now) => { raf = 0; if (!seen) return; draw(now); if (!reduced.matches) raf = requestAnimationFrame(loop); };
  const wake = () => { if (!raf && seen) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(canvas); new ResizeObserver(wake).observe(canvas); reduced.addEventListener('change', wake);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  return { kick: (hex) => { hue.copy(col(hex)); kick = 1; wake(); } };
};
