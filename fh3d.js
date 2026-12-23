/* PUPU PLAYVERSE — Full 3D Animated Background Engine
   - Perspective 3D neon floor grid streaming toward viewer
   - Floating rotating 3D octahedra & glowing star rings
   - 3D mouse-reactive tilt on the small crisp sketch portrait frame
   - Streaming neon depth particles across the arena sky
*/

(function () {
  'use strict';

  const canvas = document.getElementById('fx3d-canvas');
  const sketchFrame = document.getElementById('bgSketchFrame');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 1, h = 1, dpr = 1;
  let mx = 0, my = 0, smx = 0, smy = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('pointermove', (e) => {
    mx = (e.clientX / Math.max(1, w) - 0.5) * 2;
    my = (e.clientY / Math.max(1, h) - 0.5) * 2;
  }, { passive: true });

  const particles = Array.from({ length: 90 }, (_, i) => ({
    x: (Math.random() - 0.5) * 2.5,
    y: (Math.random() - 0.5) * 1.9,
    z: Math.random() * 1.7 + 0.25,
    size: 1.4 + Math.random() * 2.6,
    hue: i % 4 === 0 ? '#00f0ff' : i % 4 === 1 ? '#a855f7' : i % 4 === 2 ? '#ffcb47' : '#ff3cac',
    speed: 0.16 + Math.random() * 0.30
  }));

  const shapes = Array.from({ length: 7 }, (_, i) => ({
    x: (i % 2 === 0 ? -1 : 1) * (0.38 + Math.random() * 0.56),
    y: -0.45 + Math.random() * 0.9,
    r: 24 + Math.random() * 32,
    rot: Math.random() * Math.PI * 2,
    speed: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.5),
    color: i % 3 === 0 ? 'rgba(0,240,255,0.48)' : i % 3 === 1 ? 'rgba(255,203,71,0.44)' : 'rgba(255,60,172,0.42)'
  }));

  const OCT_VERTS = [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
  const OCT_EDGES = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];

  function drawOctahedron(cx, cy, size, rx, ry, color) {
    const crx = Math.cos(rx), srx = Math.sin(rx);
    const cry = Math.cos(ry), sry = Math.sin(ry);
    const pts = OCT_VERTS.map(([x, y, z]) => {
      const x1 = x * cry - z * sry;
      const z1 = x * sry + z * cry;
      const y2 = y * crx - z1 * srx;
      const z2 = y * srx + z1 * crx;
      const sc = size / (2.4 - z2 * 0.55);
      return [cx + x1 * sc * 2.1, cy + y2 * sc * 2.1];
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < OCT_EDGES.length; i++) {
      const [a, b] = OCT_EDGES[i];
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
    }
    ctx.stroke();
  }

  let t = 0;
  function render() {
    t += 0.016;
    smx += (mx - smx) * 0.06;
    smy += (my - smy) * 0.06;

    if (sketchFrame) {
      sketchFrame.style.marginRight = (smx * 14).toFixed(1) + 'px';
      sketchFrame.style.marginTop = (smy * 12).toFixed(1) + 'px';
    }

    ctx.clearRect(0, 0, w, h);

    // 1. Perspective 3D Neon Arcade Grid
    const horizonY = h * 0.62 - smy * 20;
    const vanishX = w * 0.5 - smx * 42;
    const gridScroll = (t * 0.95) % 1;

    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.18)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 12; i++) {
      const p = (i + gridScroll) / 12;
      const y = horizonY + Math.pow(p, 2.2) * (h - horizonY + 80);
      ctx.globalAlpha = p * 0.8;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.20)';
    for (let i = -9; i <= 9; i++) {
      ctx.globalAlpha = Math.max(0.12, 0.68 - Math.abs(i) * 0.055);
      ctx.beginPath(); ctx.moveTo(vanishX + i * 26, horizonY); ctx.lineTo(vanishX + i * 230, h + 40); ctx.stroke();
    }
    ctx.restore();

    // Glowing horizon laser
    const hg = ctx.createLinearGradient(0, horizonY, w, horizonY);
    hg.addColorStop(0, 'rgba(0,240,255,0)');
    hg.addColorStop(0.5, 'rgba(0,240,255,0.58)');
    hg.addColorStop(1, 'rgba(255,60,172,0)');
    ctx.strokeStyle = hg;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, horizonY); ctx.lineTo(w, horizonY); ctx.stroke();

    // 2. Rotating 3D Octahedra
    for (let i = 0; i < shapes.length; i++) {
      const s = shapes[i];
      const cx = w * 0.5 + (s.x - smx * 0.18) * (w * 0.42);
      const cy = h * 0.42 + (s.y - smy * 0.14) * (h * 0.36) + Math.sin(t * 0.95 + i) * 20;
      drawOctahedron(cx, cy, s.r, t * s.speed + s.rot, t * s.speed * 0.72, s.color);
    }

    // 3. 3D Warp Particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.z -= p.speed * 0.015;
      if (p.z <= 0.12) {
        p.z = 1.9;
        p.x = (Math.random() - 0.5) * 2.5;
        p.y = (Math.random() - 0.5) * 1.9;
      }
      const sx = w * 0.5 + ((p.x - smx * 0.22) / p.z) * (w * 0.42);
      const sy = h * 0.5 + ((p.y - smy * 0.18) / p.z) * (h * 0.42);
      ctx.globalAlpha = Math.min(0.92, (1.9 - p.z) * 0.72);
      ctx.fillStyle = p.hue;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.9, p.size / p.z), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
