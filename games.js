/* PUPU PLAYVERSE — 8 Built-in Realistic 3D & Funny Photo Games
   Uses lightweight 360px Pupu avatars (pupu-1..4.jpg) for instant loading,
   spring physics, screen shake, shockwaves, funny cartoon props, Web Audio SFX,
   keyboard + mobile touch support, and saved localStorage high scores! */

(function () {
  'use strict';

  const PUPU_PHOTOS = [
    'assets/pupu-1.jpg',
    'assets/pupu-2.jpg',
    'assets/pupu-3.jpg',
    'assets/pupu-4.jpg'
  ];

  const GAMES = [
    { id: 'bonk',    title: 'Pupu Photo Bonk', icon: '🤣', photo: PUPU_PHOTOS[0], funny: true,  accent: '#ffcb47', desc: 'Realistic 3D whack-a-Pupu with hammer swing, props & combos!', help: 'Click/tap Pupu popping out of 3D portals! Golden VIP Pupu = +50! Avoid 💣!' },
    { id: 'bounce',  title: 'Pupu Head Bounce', icon: '🦸', photo: PUPU_PHOTOS[1], funny: true,  accent: '#ff3cac', desc: 'Night-city parallax flyer with coins, wobble & rainbow turbo!', help: 'Press Space / ▲ / click / tap anywhere to bounce Pupu & grab coins!' },
    { id: 'memory',  title: 'Pupu Memory 3D',  icon: '🃏', photo: PUPU_PHOTOS[2], funny: true,  accent: '#00f0ff', desc: '3D flipping card match game with all 4 Pupu photos!', help: 'Tap two cards to flip in 3D and match all 4 Pupu pairs!' },
    { id: 'runner',  title: 'Neon Star Runner', icon: '🚀', accent: '#00f0ff', desc: 'Dodge neon blocks in 3D highway lanes & grab stars!', help: 'Use ← → / A D keys or tap Left/Right buttons.' },
    { id: 'snake',   title: 'Turbo Snake 3D',   icon: '🐍', accent: '#3dff9b', desc: 'Collect glowing plasma orbs & beat your high score.', help: 'Use Arrow / WASD keys or touch D-pad.' },
    { id: 'breaker', title: 'Cyber Breaker',    icon: '🧱', accent: '#a855f7', desc: 'Smash neon bricks with laser-speed combos.', help: 'Move mouse/finger or ← → keys to control paddle.' },
    { id: 'flappy',  title: 'Sky Flappy Dash',  icon: '⚡', accent: '#ffcb47', desc: 'Soar through glowing cyber gates for combo points.', help: 'Press Space / ▲ / click / tap canvas to fly!' },
    { id: 'aim',     title: 'Speed Aim Arena',  icon: '🎯', accent: '#ff3cac', desc: 'Click/tap neon targets fast before 30s runs out!', help: 'Click or tap every glowing target quickly!' }
  ];

  window.PLAYVERSE_GAMES = GAMES;

  // Instant preload of tiny 35KB square Pupu photos
  const imgCache = PUPU_PHOTOS.map((src) => {
    const img = new Image();
    img.src = src;
    return img;
  });

  const FUNNY_WORDS = ['BOING!', 'BONK!', 'HAHA!', 'OP PUPU!', 'MEGA!', 'ZOOM!', 'WOOHOO!'];

  let audioCtx = null;
  function beep(freq, dur, type, slideTo, vol) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), audioCtx.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.09, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function getBest(id) {
    try { return Number(localStorage.getItem('pv_best_' + id) || 0); } catch (_) { return 0; }
  }
  function saveBest(id, score) {
    const prev = getBest(id);
    if (score > prev) {
      try { localStorage.setItem('pv_best_' + id, String(score)); } catch (_) {}
      return score;
    }
    return prev;
  }

  let raf = null;
  let cleanupFns = [];
  let currentScoreCb = null;

  function stopCurrentGame() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    cleanupFns.forEach((fn) => fn());
    cleanupFns = [];
  }

  // Draw crisp circular Pupu photo with optional hilarious cartoon prop!
  function drawPupuAvatar(ctx, img, cx, cy, r, rot, borderColor, prop, scaleX, scaleY) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.scale(scaleX || 1, scaleY || 1);

    // Subtle 3D rim drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.arc(0, 6, r + 2, 0, Math.PI * 2);
    ctx.fill();

    // Clipped photo
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -r, -r, r * 2, r * 2);
    } else {
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
      grad.addColorStop(0, '#ffcb47');
      grad.addColorStop(1, '#ff3cac');
      ctx.fillStyle = grad;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = '#050610';
      ctx.font = `bold ${Math.round(r * 0.9)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('😄', 0, 2);
    }
    // Glossy glass specular highlight
    const gloss = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 2, -r * 0.25, -r * 0.35, r * 0.85);
    gloss.addColorStop(0, 'rgba(255,255,255,0.34)');
    gloss.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    // Glowing ring border
    ctx.strokeStyle = borderColor || '#ffcb47';
    ctx.lineWidth = 4;
    ctx.shadowColor = borderColor || '#00f0ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Hilarious cartoon props!
    if (prop === 'crown') {
      ctx.fillStyle = '#ffcb47';
      ctx.strokeStyle = '#6b4200';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.80);
      ctx.lineTo(-r * 0.36, -r * 1.24);
      ctx.lineTo(-r * 0.14, -r * 0.98);
      ctx.lineTo(0, -r * 1.32);
      ctx.lineTo(r * 0.14, -r * 0.98);
      ctx.lineTo(r * 0.36, -r * 1.24);
      ctx.lineTo(r * 0.48, -r * 0.80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prop === 'shades') {
      ctx.fillStyle = '#070912';
      ctx.fillRect(-r * 0.56, -r * 0.22, r * 0.48, r * 0.28);
      ctx.fillRect(r * 0.08, -r * 0.22, r * 0.48, r * 0.28);
      ctx.fillRect(-r * 0.10, -r * 0.16, r * 0.20, r * 0.08);
      ctx.fillStyle = 'rgba(0,240,255,0.55)';
      ctx.fillRect(-r * 0.48, -r * 0.17, r * 0.14, r * 0.08);
      ctx.fillRect(r * 0.16, -r * 0.17, r * 0.14, r * 0.08);
    } else if (prop === 'party') {
      ctx.fillStyle = '#ff3cac';
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, -r * 0.82);
      ctx.lineTo(r * 0.36, -r * 0.82);
      ctx.lineTo(0, -r * 1.48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffcb47';
      ctx.beginPath();
      ctx.arc(0, -r * 1.50, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop === 'mustache') {
      ctx.fillStyle = '#18100a';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.18);
      ctx.bezierCurveTo(-r * 0.22, r * 0.04, -r * 0.46, r * 0.22, -r * 0.48, r * 0.36);
      ctx.bezierCurveTo(-r * 0.28, r * 0.42, -r * 0.10, r * 0.32, 0, r * 0.28);
      ctx.bezierCurveTo(r * 0.10, r * 0.32, r * 0.28, r * 0.42, r * 0.48, r * 0.36);
      ctx.bezierCurveTo(r * 0.46, r * 0.22, r * 0.22, r * 0.04, 0, r * 0.18);
      ctx.fill();
    }

    ctx.restore();
  }

  function pointerToCanvas(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    const rw = Math.max(1, rect.width);
    const rh = Math.max(1, rect.height);
    return {
      x: ((e.clientX - rect.left) / rw) * canvas.width,
      y: ((e.clientY - rect.top) / rh) * canvas.height
    };
  }

  function startGame(id, canvas, memoryBoard, onScore) {
    stopCurrentGame();
    currentScoreCb = onScore;

    if (id === 'memory') {
      canvas.style.display = 'none';
      memoryBoard.classList.add('active');
      startMemory3D(memoryBoard, onScore);
      return;
    }

    canvas.style.display = 'block';
    memoryBoard.classList.remove('active');
    memoryBoard.innerHTML = '';

    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const setScore = (s) => {
      const best = saveBest(id, s);
      if (currentScoreCb) currentScoreCb(s, best);
    };
    setScore(0);

    function drawGameOver(score, label, subtitle) {
      ctx.fillStyle = 'rgba(5, 7, 18, 0.84)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00f0ff';
      ctx.font = 'bold 34px "Space Grotesk", sans-serif';
      ctx.fillText(label || 'GAME OVER', W / 2, H / 2 - 28);
      ctx.fillStyle = '#ffcb47';
      ctx.font = 'bold 22px "JetBrains Mono", monospace';
      ctx.fillText('Score: ' + score + '   Best: ' + getBest(id), W / 2, H / 2 + 12);
      ctx.fillStyle = '#cfd8f3';
      ctx.font = '15px "Space Grotesk", sans-serif';
      ctx.fillText(subtitle || 'Click ↺ Restart to play again!', W / 2, H / 2 + 48);
    }

    function bindKey(handler) {
      window.addEventListener('keydown', handler);
      cleanupFns.push(() => window.removeEventListener('keydown', handler));
    }

    let touchTrigger = () => {};
    window._pvTouch = (dir) => touchTrigger(dir);

    /* ============================================================
       1. PUPU PHOTO BONK — Realistic 3D Hammer Smash & Spring Physics
       ============================================================ */
    if (id === 'bonk') {
      const holes = [
        [165, 168], [340, 152], [515, 168],
        [135, 318], [340, 304], [545, 318]
      ];
      const props = ['crown', 'shades', 'party', 'mustache'];

      let score = 0, combo = 0, timeLeft = 35, last = null, active = true;
      let shake = 0, flashRed = 0;
      let mouseX = W / 2, mouseY = H / 2, swing = 0;
      const pops = [], particles = [], rings = [];

      // Multiple active bouncing Pupu slots for richer realistic gameplay!
      const slots = holes.map(([x, y], i) => ({
        x, y,
        idx: i,
        up: 0,       // 0..1 spring height
        state: 'down', // down | up | bonked
        hold: 0,
        photoIdx: i % 4,
        prop: props[i % 4],
        kind: 'normal', // normal | gold | bomb
        hitSquash: 0
      }));
      let spawnClock = 0.25;

      function spawnSlot() {
        const downOnes = slots.filter((s) => s.state === 'down');
        if (!downOnes.length) return;
        const s = downOnes[Math.floor(Math.random() * downOnes.length)];
        s.state = 'up';
        s.photoIdx = Math.floor(Math.random() * imgCache.length);
        s.prop = props[Math.floor(Math.random() * props.length)];
        const roll = Math.random();
        s.kind = roll < 0.16 ? 'bomb' : roll < 0.34 ? 'gold' : 'normal';
        s.hold = s.kind === 'gold' ? 1.15 : Math.max(0.95, 1.85 - score * 0.002);
        s.hitSquash = 0;
        beep(260 + Math.random() * 90, 0.06, 'sine', 420, 0.04);
      }
      spawnSlot();

      function spawnBurst(x, y, col, count) {
        rings.push({ x, y, r: 16, life: 1, col });
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
          const sp = 2.6 + Math.random() * 5.2;
          particles.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2.2, life: 1, sz: 4 + Math.random() * 4, col });
        }
      }

      const onMove = (e) => {
        const p = pointerToCanvas(canvas, e);
        mouseX = p.x; mouseY = p.y;
      };
      const onTap = (e) => {
        const p = pointerToCanvas(canvas, e);
        mouseX = p.x; mouseY = p.y;
        swing = 1.0;
        if (!active) return;

        let hitAny = false;
        for (let i = 0; i < slots.length; i++) {
          const s = slots[i];
          if (s.state !== 'up' || s.up < 0.25) continue;
          const headY = s.y - s.up * 46;
          if (Math.hypot(p.x - s.x, p.y - headY) < 56) {
            hitAny = true;
            s.state = 'bonked';
            s.hitSquash = 1.0;
            if (s.kind === 'bomb') {
              combo = 0;
              score = Math.max(0, score - 20);
              shake = 14;
              flashRed = 0.55;
              setScore(score);
              beep(150, 0.32, 'sawtooth', 52, 0.14);
              spawnBurst(s.x, headY, '#ff3cac', 18);
              pops.push({ x: s.x, y: headY - 38, text: 'BOOM! -20', col: '#ff3cac', life: 1 });
            } else {
              combo = Math.min(5, combo + 1);
              const pts = (s.kind === 'gold' ? 50 : 15) * combo;
              score += pts;
              shake = s.kind === 'gold' ? 9 : 5;
              setScore(score);
              beep(s.kind === 'gold' ? 520 : 320, 0.13, 'triangle', s.kind === 'gold' ? 1040 : 760, 0.11);
              spawnBurst(s.x, headY, s.kind === 'gold' ? '#ffcb47' : '#00f0ff', s.kind === 'gold' ? 22 : 14);
              const word = s.kind === 'gold' ? `VIP +${pts}!` : `${FUNNY_WORDS[Math.floor(Math.random() * FUNNY_WORDS.length)]} +${pts}`;
              pops.push({ x: s.x, y: headY - 40, text: word, col: s.kind === 'gold' ? '#ffcb47' : '#3dff9b', life: 1 });
            }
            break;
          }
        }
        if (!hitAny) {
          combo = 0;
          beep(190, 0.05, 'sine', 130, 0.05);
        }
      };

      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerdown', onTap);
      cleanupFns.push(() => {
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerdown', onTap);
      });

      function loop(now) {
        if (last === null) last = now;
        const dt = Math.min(0.05, Math.max(0.001, (now - last) * 0.001));
        last = now;

        swing = Math.max(0, swing - dt * 5.8);
        shake = Math.max(0, shake - dt * 36);
        flashRed = Math.max(0, flashRed - dt * 2.4);

        if (active) {
          timeLeft -= dt;
          spawnClock -= dt;
          if (spawnClock <= 0) {
            spawnSlot();
            if (Math.random() < 0.35) spawnSlot();
            spawnClock = Math.max(0.42, 0.95 - (35 - timeLeft) * 0.012);
          }
          if (timeLeft <= 0) { timeLeft = 0; active = false; setScore(score); }
        }

        // Update spring animation of every Pupu slot
        slots.forEach((s) => {
          if (s.state === 'up') {
            s.up += (1 - s.up) * Math.min(1, dt * 13);
            s.hold -= dt;
            if (s.hold <= 0) s.state = 'down';
          } else if (s.state === 'bonked') {
            s.hitSquash = Math.max(0, s.hitSquash - dt * 4);
            s.up -= dt * 4.2;
            if (s.up <= 0) { s.up = 0; s.state = 'down'; }
          } else {
            s.up = Math.max(0, s.up - dt * 5.2);
          }
        });

        ctx.save();
        if (shake > 0.2) {
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        }

        // Realistic 3D neon arcade stage background
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0a0f2c');
        bg.addColorStop(0.32, '#22104e');
        bg.addColorStop(1, '#091529');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Floor perspective grid
        ctx.strokeStyle = 'rgba(0,240,255,0.16)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 6; i++) {
          const gy = 110 + i * 62;
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
        }
        for (let i = -4; i <= 4; i++) {
          ctx.beginPath(); ctx.moveTo(W / 2 + i * 48, 88); ctx.lineTo(W / 2 + i * 150, H); ctx.stroke();
        }

        // HUD bar
        ctx.fillStyle = 'rgba(5,7,18,0.68)';
        ctx.fillRect(0, 0, W, 48);
        ctx.font = 'bold 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = timeLeft < 7 ? '#ff3cac' : '#00f0ff';
        ctx.fillText('⏱ ' + timeLeft.toFixed(1) + 's', 18, 30);
        ctx.textAlign = 'center';
        ctx.fillStyle = combo >= 3 ? '#ff3cac' : '#ffcb47';
        ctx.fillText(combo > 1 ? `🔥 COMBO x${combo}` : 'TAP PUPU!', W / 2, 30);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#3dff9b';
        ctx.fillText('SCORE: ' + score, W - 18, 30);

        // Draw 3D warp holes & springing Pupu portraits (back row to front row!)
        slots.forEach((s) => {
          const scaleRow = s.y > 240 ? 1.08 : 0.92;
          const rx = 58 * scaleRow, ry = 20 * scaleRow;

          // Back lip glow
          const glowColor = s.kind === 'gold' && s.up > 0.1 ? '#ffcb47' : s.kind === 'bomb' && s.up > 0.1 ? '#ff3cac' : '#00f0ff';
          ctx.fillStyle = 'rgba(0,0,0,0.82)';
          ctx.beginPath(); ctx.ellipse(s.x, s.y + 18, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = glowColor;
          ctx.lineWidth = s.up > 0.2 ? 3.5 : 2;
          ctx.beginPath(); ctx.ellipse(s.x, s.y + 18, rx + 2, ry + 2, 0, 0, Math.PI * 2); ctx.stroke();

          if (s.up > 0.02) {
            ctx.save();
            // Clip cleanly to top of portal so Pupu emerges from INSIDE the hole!
            ctx.beginPath();
            ctx.rect(s.x - rx - 30, s.y - 170, (rx + 30) * 2, 188);
            ctx.clip();

            const rad = 42 * scaleRow;
            const py = s.y + 24 - s.up * (66 * scaleRow);
            const sx = 1 + s.hitSquash * 0.38;
            const sy = Math.max(0.55, 1 - s.hitSquash * 0.42);
            const wobble = Math.sin(now * 0.015 + s.idx) * 0.12;

            if (s.kind === 'bomb') {
              ctx.save();
              ctx.translate(s.x, py);
              ctx.scale(sx, sy);
              ctx.rotate(wobble);
              ctx.font = `${Math.round(58 * scaleRow)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('💣', 0, 0);
              ctx.restore();
            } else {
              const pProp = s.kind === 'gold' ? 'crown' : s.prop;
              drawPupuAvatar(ctx, imgCache[s.photoIdx], s.x, py, rad, wobble, glowColor, pProp, sx, sy);
            }
            ctx.restore();
          }
        });

        // Shockwave rings
        for (let i = rings.length - 1; i >= 0; i--) {
          const rg = rings[i];
          rg.r += dt * 190; rg.life -= dt * 2.5;
          if (rg.life <= 0) { rings.splice(i, 1); continue; }
          ctx.globalAlpha = rg.life;
          ctx.strokeStyle = rg.col;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Impact sparks / confetti
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.24; pt.life -= dt * 1.7;
          if (pt.life <= 0) { particles.splice(i, 1); continue; }
          ctx.globalAlpha = pt.life;
          ctx.fillStyle = pt.col;
          ctx.fillRect(pt.x, pt.y, pt.sz, pt.sz);
        }
        ctx.globalAlpha = 1;

        // Funny floating callouts
        for (let i = pops.length - 1; i >= 0; i--) {
          const pop = pops[i];
          pop.y -= dt * 62; pop.life -= dt * 1.3;
          if (pop.life <= 0) { pops.splice(i, 1); continue; }
          ctx.globalAlpha = pop.life;
          ctx.font = 'bold 26px "Space Grotesk", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#050610';
          ctx.lineWidth = 5;
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.col;
          ctx.fillText(pop.text, pop.x, pop.y);
        }
        ctx.globalAlpha = 1;

        // Realistic swinging 3D toy mallet following pointer!
        if (active) {
          ctx.save();
          ctx.translate(mouseX + 26, mouseY + 24);
          ctx.rotate(-0.45 - swing * 1.05);
          ctx.fillStyle = '#c89552';
          ctx.fillRect(-5, -38, 10, 52);
          ctx.fillStyle = '#ff3cac';
          ctx.strokeStyle = '#ffcb47';
          ctx.lineWidth = 3;
          ctx.fillRect(-24, -56, 48, 24);
          ctx.strokeRect(-24, -56, 48, 24);
          ctx.restore();
        }

        if (flashRed > 0.01) {
          ctx.fillStyle = `rgba(255, 60, 100, ${flashRed})`;
          ctx.fillRect(0, 0, W, H);
        }

        ctx.restore();

        if (!active) { drawGameOver(score, 'PUPU BONK COMPLETE! 🤣'); return; }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return;
    }

    /* ============================================================
       2. PUPU HEAD BOUNCE — Realistic Parallax Sky Dash + Coins
       ============================================================ */
    if (id === 'bounce') {
      let y = H / 2, vy = 0, rot = 0, score = 0, alive = true, spawn = 0, photoIdx = 1, last = null;
      let shake = 0, squash = 0, cityScroll = 0;
      const pipes = [], coins = [], trail = [], stars = Array.from({ length: 42 }, () => ({ x: Math.random() * W, y: Math.random() * H * 0.72, r: 1 + Math.random() * 2, s: 0.4 + Math.random() * 0.9 }));

      const flap = () => {
        if (!alive) return;
        vy = -6.7;
        squash = 1.0;
        photoIdx = (photoIdx + 1) % imgCache.length;
        beep(360, 0.11, 'sine', 760, 0.08);
      };
      touchTrigger = flap;
      canvas.addEventListener('pointerdown', flap);
      cleanupFns.push(() => canvas.removeEventListener('pointerdown', flap));
      bindKey((e) => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); flap(); } });

      function loop(now) {
        if (last === null) last = now;
        const dt = Math.min(0.05, (now - last) * 0.001);
        last = now;
        squash = Math.max(0, squash - dt * 5);
        shake = Math.max(0, shake - dt * 32);

        if (alive) {
          vy += 0.31; y += vy; rot += vy * 0.015 + 0.035; spawn++;
          cityScroll = (cityScroll + 1.6) % 80;
          trail.push({ x: 155, y, col: `hsl(${(spawn * 7) % 360}, 95%, 64%)` });
          if (trail.length > 20) trail.shift();
          if (spawn > 98) {
            spawn = 0;
            const gapY = 74 + Math.random() * (H - 236);
            pipes.push({ x: W + 20, gapY, scored: false });
            coins.push({ x: W + 52, y: gapY + 78, taken: false, ph: Math.random() * 6 });
          }
          for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i]; p.x -= 3.5;
            if (!p.scored && p.x + 58 < 155) { p.scored = true; score += 10; setScore(score); beep(620, 0.08, 'triangle', 920, 0.07); }
            if (p.x + 58 > 130 && p.x < 180 && (y - 24 < p.gapY || y + 24 > p.gapY + 156)) {
              alive = false; shake = 14; beep(180, 0.36, 'sawtooth', 65, 0.14); setScore(score);
            }
            if (p.x < -75) pipes.splice(i, 1);
          }
          for (let i = coins.length - 1; i >= 0; i--) {
            const c = coins[i]; c.x -= 3.5;
            if (!c.taken && Math.hypot(155 - c.x, y - c.y) < 38) {
              c.taken = true; score += 20; setScore(score); beep(880, 0.09, 'sine', 1240, 0.09);
            }
            if (c.x < -40 || c.taken) coins.splice(i, 1);
          }
          if (y < 24 || y > H - 24) { alive = false; shake = 14; beep(180, 0.36, 'sawtooth', 65, 0.14); setScore(score); }
        }

        ctx.save();
        if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#090f2e');
        sky.addColorStop(0.65, '#1f1148');
        sky.addColorStop(1, '#09223a');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Moving parallax stars
        stars.forEach((st) => {
          if (alive) st.x -= st.s;
          if (st.x < 0) st.x = W;
          ctx.fillStyle = '#fff';
          ctx.globalAlpha = 0.65;
          ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Moving parallax city skyline
        ctx.fillStyle = '#0e1538';
        for (let bx = -cityScroll; bx < W + 80; bx += 80) {
          const bh = 68 + ((Math.round((bx + cityScroll) * 3) % 5) * 18);
          ctx.fillRect(bx, H - bh, 64, bh);
        }

        // Rainbow jetpack trail
        trail.forEach((tr, i) => {
          tr.x -= 3.4;
          ctx.globalAlpha = (i / trail.length) * 0.55;
          ctx.fillStyle = tr.col;
          ctx.beginPath(); ctx.arc(tr.x, tr.y, 9 + i * 0.45, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;

        // 3D beveled neon pipes with glass sheen
        pipes.forEach((p) => {
          const grad = ctx.createLinearGradient(p.x, 0, p.x + 58, 0);
          grad.addColorStop(0, '#5a189a');
          grad.addColorStop(0.35, '#a855f7');
          grad.addColorStop(0.55, '#e0aaff');
          grad.addColorStop(1, '#3c096c');
          ctx.fillStyle = grad;
          ctx.fillRect(p.x, 0, 58, p.gapY);
          ctx.fillRect(p.x, p.gapY + 156, 58, H);
          ctx.fillStyle = '#00f0ff';
          ctx.fillRect(p.x - 4, p.gapY - 12, 66, 12);
          ctx.fillRect(p.x - 4, p.gapY + 156, 66, 12);
        });

        // Spinning golden coins
        coins.forEach((c) => {
          const cw = 6 + Math.abs(Math.cos(now * 0.008 + c.ph)) * 12;
          ctx.fillStyle = '#ffcb47';
          ctx.strokeStyle = '#7a4d00';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(c.x, c.y, cw, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });

        // Flying Pupu with squash-and-stretch!
        drawPupuAvatar(ctx, imgCache[photoIdx], 155, y, 28, rot, '#ff3cac', 'shades', 1 + squash * 0.16, 1 - squash * 0.14);

        ctx.restore();
        if (!alive) { drawGameOver(score, 'OOPS PUPU CRASHED! 😂'); return; }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return;
    }

    /* ---- 4. NEON STAR RUNNER ---- */
    if (id === 'runner') {
      let lane = 1, score = 0, speed = 4.2, alive = true, t = 0, spawnT = 0;
      const items = [];
      const laneX = (l) => W / 2 + (l - 1) * 145;
      const move = (d) => {
        if (!alive) return;
        if (d === 'left') lane = Math.max(0, lane - 1);
        if (d === 'right') lane = Math.min(2, lane + 1);
        beep(360 + lane * 80, 0.05, 'sine');
      };
      touchTrigger = move;
      bindKey((e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') move('left');
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') move('right');
      });

      function loop() {
        t += 0.016;
        ctx.fillStyle = '#070917';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(0,240,255,0.25)'; ctx.lineWidth = 2;
        for (let i = -1; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(W / 2 + (i - 0.5) * 44, 60); ctx.lineTo(W / 2 + (i - 0.5) * 145, H); ctx.stroke();
        }
        const offset = (t * speed * 45) % 48;
        ctx.strokeStyle = 'rgba(168,85,247,0.25)';
        for (let y = 60 + offset; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W - 60, y); ctx.stroke(); }
        if (alive) {
          spawnT += 0.016;
          if (spawnT > Math.max(0.42, 0.9 - score * 0.008)) {
            spawnT = 0; items.push({ lane: Math.floor(Math.random() * 3), z: 0.06, isStar: Math.random() < 0.44 });
          }
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i]; it.z += 0.012 * (speed / 4.0);
            const sx = W / 2 + (it.lane - 1) * (44 + it.z * 112);
            const sy = 60 + it.z * (H - 92);
            const sz = 10 + it.z * 26;
            if (it.isStar) { ctx.fillStyle = '#ffcb47'; ctx.beginPath(); ctx.arc(sx, sy, sz * 0.65, 0, Math.PI * 2); ctx.fill(); }
            else { ctx.fillStyle = '#ff3cac'; ctx.fillRect(sx - sz, sy - sz * 0.7, sz * 2, sz * 1.4); }
            if (it.z > 0.85 && it.z < 1.02 && it.lane === lane) {
              if (it.isStar) { score += 10; speed = Math.min(8.5, speed + 0.12); setScore(score); beep(760, 0.09, 'triangle'); items.splice(i, 1); continue; }
              else { alive = false; beep(140, 0.35, 'sawtooth'); setScore(score); }
            }
            if (it.z > 1.12) { if (!it.isStar && alive) { score += 2; setScore(score); } items.splice(i, 1); }
          }
        }
        drawPupuAvatar(ctx, imgCache[0], laneX(lane), H - 56, 26, Math.sin(t * 6) * 0.12, '#00f0ff', 'crown');
        if (!alive) { drawGameOver(score); return; }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return;
    }

    /* ---- 5. TURBO SNAKE 3D ---- */
    if (id === 'snake') {
      const cell = 25, cols = Math.floor(W / cell), rows = Math.floor(H / cell);
      let snake = [{ x: 10, y: 8 }, { x: 9, y: 8 }, { x: 8, y: 8 }];
      let dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 }, food = { x: 18, y: 8 }, score = 0, alive = true, lastStep = 0;
      const setD = (d) => {
        if (d === 'left' && dir.x === 0) nextDir = { x: -1, y: 0 };
        if (d === 'right' && dir.x === 0) nextDir = { x: 1, y: 0 };
        if (d === 'up' && dir.y === 0) nextDir = { x: 0, y: -1 };
        if (d === 'down' && dir.y === 0) nextDir = { x: 0, y: 1 };
      };
      touchTrigger = setD;
      bindKey((e) => {
        const m = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
        if (m[e.key]) { e.preventDefault(); setD(m[e.key]); }
      });
      function loop(now) {
        if (alive && now - lastStep > Math.max(70, 125 - score * 0.8)) {
          lastStep = now; dir = nextDir;
          const head = { x: (snake[0].x + dir.x + cols) % cols, y: (snake[0].y + dir.y + rows) % rows };
          if (snake.some((s) => s.x === head.x && s.y === head.y)) { alive = false; beep(130, 0.35, 'sawtooth'); setScore(score); }
          else {
            snake.unshift(head);
            if (head.x === food.x && head.y === food.y) {
              score += 10; setScore(score); beep(640, 0.08, 'triangle');
              food = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
            } else snake.pop();
          }
        }
        ctx.fillStyle = '#060a16'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffcb47'; ctx.beginPath(); ctx.arc(food.x * cell + cell / 2, food.y * cell + cell / 2, cell * 0.38, 0, Math.PI * 2); ctx.fill();
        snake.forEach((s, i) => { ctx.fillStyle = i === 0 ? '#00f0ff' : '#3dff9b'; ctx.fillRect(s.x * cell + 2, s.y * cell + 2, cell - 4, cell - 4); });
        if (!alive) { drawGameOver(score); return; }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return;
    }

    /* ---- 6. CYBER BRICK BREAKER ---- */
    if (id === 'breaker') {
      let padX = W / 2 - 55, bx = W / 2, by = H - 80, vx = 4.2, vy = -4.6, score = 0, alive = true;
      const padW = 110, bricks = [], colors = ['#ff3cac', '#a855f7', '#00f0ff', '#3dff9b', '#ffcb47'];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) bricks.push({ x: 34 + c * 68, y: 38 + r * 28, w: 60, h: 20, color: colors[r], on: true });
      const onMove = (e) => { const p = pointerToCanvas(canvas, e); padX = Math.max(0, Math.min(W - padW, p.x - padW / 2)); };
      canvas.addEventListener('pointermove', onMove); cleanupFns.push(() => canvas.removeEventListener('pointermove', onMove));
      touchTrigger = (d) => { if (d === 'left') padX = Math.max(0, padX - 42); if (d === 'right') padX = Math.min(W - padW, padX + 42); };
      bindKey((e) => { if (e.key === 'ArrowLeft' || e.key === 'a') touchTrigger('left'); if (e.key === 'ArrowRight' || e.key === 'd') touchTrigger('right'); });
      function loop() {
        ctx.fillStyle = '#070815'; ctx.fillRect(0, 0, W, H);
        if (alive) {
          bx += vx; by += vy;
          if (bx < 10 || bx > W - 10) { vx = -vx; beep(280, 0.04, 'sine'); }
          if (by < 10) { vy = -vy; beep(320, 0.04, 'sine'); }
          if (by > H - 34 && by < H - 18 && bx >= padX && bx <= padX + padW) { vy = -Math.abs(vy); vx = ((bx - (padX + padW / 2)) / (padW / 2)) * 5.6; beep(420, 0.06, 'triangle'); }
          if (by > H) { alive = false; beep(150, 0.3, 'sawtooth'); setScore(score); }
          let left = 0;
          bricks.forEach((b) => { if (!b.on) return; left++; if (bx > b.x && bx < b.x + b.w && by > b.y - 8 && by < b.y + b.h + 8) { b.on = false; vy = -vy; score += 15; setScore(score); beep(580, 0.07, 'square'); } });
          if (left === 0) { alive = false; setScore(score); drawGameOver(score, 'YOU WIN! 🎉'); return; }
        }
        bricks.forEach((b) => { if (b.on) { ctx.fillStyle = b.color; ctx.fillRect(b.x, b.y, b.w, b.h); } });
        ctx.fillStyle = '#00f0ff'; ctx.fillRect(padX, H - 28, padW, 12);
        ctx.fillStyle = '#ffcb47'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
        if (!alive) { drawGameOver(score); return; }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return;
    }

    /* ---- 7. SKY FLAPPY DASH ---- */
    if (id === 'flappy') {
      let y = H / 2, vy = 0, score = 0, alive = true, spawn = 0; const pipes = [];
      const flap = () => { if (alive) { vy = -6.8; beep(520, 0.06, 'sine'); } };
      touchTrigger = flap;
      canvas.addEventListener('pointerdown', flap); cleanupFns.push(() => canvas.removeEventListener('pointerdown', flap));
      bindKey((e) => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); flap(); } });
      function loop() {
        ctx.fillStyle = '#080b1c'; ctx.fillRect(0, 0, W, H);
        if (alive) {
          vy += 0.34; y += vy; spawn++;
          if (spawn > 95) { spawn = 0; pipes.push({ x: W + 20, gapY: 90 + Math.random() * (H - 220), scored: false }); }
          for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i]; p.x -= 3.6;
            if (!p.scored && p.x + 56 < 150) { p.scored = true; score += 10; setScore(score); beep(740, 0.07, 'triangle'); }
            if (p.x + 56 > 132 && p.x < 168 && (y - 16 < p.gapY || y + 16 > p.gapY + 132)) { alive = false; beep(140, 0.35, 'sawtooth'); setScore(score); }
            if (p.x < -70) pipes.splice(i, 1);
          }
          if (y < 14 || y > H - 14) { alive = false; beep(140, 0.35, 'sawtooth'); setScore(score); }
        }
        pipes.forEach((p) => { ctx.fillStyle = '#a855f7'; ctx.fillRect(p.x, 0, 56, p.gapY); ctx.fillRect(p.x, p.gapY + 132, 56, H); ctx.fillStyle = '#00f0ff'; ctx.fillRect(p.x - 4, p.gapY - 12, 64, 12); ctx.fillRect(p.x - 4, p.gapY + 132, 64, 12); });
        ctx.fillStyle = '#ffcb47'; ctx.beginPath(); ctx.arc(150, y, 16, 0, Math.PI * 2); ctx.fill();
        if (!alive) { drawGameOver(score); return; }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return;
    }

    /* ---- 8. SPEED AIM ARENA ---- */
    if (id === 'aim') {
      let score = 0, timeLeft = 30, last = null, active = true, tx = W / 2, ty = H / 2, tr = 30;
      const moveTarget = () => { tr = 20 + Math.random() * 18; tx = tr + 24 + Math.random() * (W - (tr + 24) * 2); ty = tr + 54 + Math.random() * (H - (tr + 34) * 2); };
      const onHit = (e) => {
        if (!active) return;
        const p = pointerToCanvas(canvas, e);
        if (Math.hypot(p.x - tx, p.y - ty) <= tr + 8) { score += 10; setScore(score); beep(820, 0.06, 'sine'); moveTarget(); }
      };
      canvas.addEventListener('pointerdown', onHit); cleanupFns.push(() => canvas.removeEventListener('pointerdown', onHit));
      function loop(now) {
        if (last === null) last = now;
        const dt = Math.min(0.05, (now - last) * 0.001); last = now;
        if (active) { timeLeft -= dt; if (timeLeft <= 0) { timeLeft = 0; active = false; setScore(score); } }
        ctx.fillStyle = '#070815'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#00f0ff'; ctx.font = 'bold 18px "JetBrains Mono", monospace'; ctx.textAlign = 'left'; ctx.fillText('TIME: ' + timeLeft.toFixed(1) + 's', 20, 32);
        if (active) { ctx.strokeStyle = '#ff3cac'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(tx, ty, tr * 0.45, 0, Math.PI * 2); ctx.fill(); }
        else { drawGameOver(score, 'TIME UP! 🏁'); return; }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
    }
  }

  /* ---- 3. PUPU MEMORY FLIP 3D (Guaranteed Cross-Browser 3D Flip!) ---- */
  function startMemory3D(board, onScore) {
    const deck = PUPU_PHOTOS.concat(PUPU_PHOTOS)
      .map((src, i) => ({ id: i, src, r: Math.random() }))
      .sort((a, b) => a.r - b.r);

    let first = null, lock = false, matches = 0, moves = 0, score = 0;
    const updateScore = (s) => {
      const best = saveBest('memory', s);
      if (onScore) onScore(s, best);
    };
    updateScore(0);

    board.innerHTML = deck.map((c, idx) => `
      <div class="mem-card" data-idx="${idx}" data-src="${c.src}" role="button" tabindex="0" aria-label="Memory card ${idx + 1}">
        <div class="mem-face mem-front">?</div>
        <div class="mem-face mem-back"><img src="${c.src}" alt="Pupu photo"></div>
      </div>
    `).join('');

    const onClick = (e) => {
      const card = e.target.closest('.mem-card');
      if (!card || lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
      card.classList.add('flipped');
      beep(420, 0.06, 'sine', 620, 0.08);

      if (!first) { first = card; return; }
      moves++;
      lock = true;
      if (first.dataset.src === card.dataset.src) {
        first.classList.add('matched');
        card.classList.add('matched');
        matches++;
        score += 30;
        updateScore(score);
        beep(660, 0.14, 'triangle', 980, 0.1);
        first = null; lock = false;
        if (matches === PUPU_PHOTOS.length) {
          score += Math.max(20, 100 - moves * 5);
          updateScore(score);
          beep(523, 0.12, 'triangle', 1046, 0.12);
        }
      } else {
        const prev = first;
        setTimeout(() => {
          prev.classList.remove('flipped');
          card.classList.remove('flipped');
          first = null; lock = false;
        }, 680);
      }
    };

    board.addEventListener('click', onClick);
    cleanupFns.push(() => board.removeEventListener('click', onClick));
  }

  window.PV_ARCADE = { startGame, stopCurrentGame, getBest };
})();
