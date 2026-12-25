import { PLANETS, JUMP_GATE, SKIRMISH_MARKER, SPACE_EVENTS } from './state.js';

export function createRenderer(canvas, scannerCanvas) {
  const ctx = canvas.getContext('2d');
  const sctx = scannerCanvas ? scannerCanvas.getContext('2d') : null;

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
  }

  function getViewport() {
    return { viewW, viewH, dpr };
  }

  function drawFighter(x, y, angle, fill, trim, scale = 1, thrustLevel = 0.5, boosting = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Thruster glow
    const flameLen = 14 + Math.min(1.4, thrustLevel) * 10 + (boosting ? 8 : 0) + Math.random() * 4;
    ctx.fillStyle = boosting ? 'rgba(45, 212, 191, 0.85)' : 'rgba(56, 189, 248, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-flameLen, 0);
    ctx.lineTo(-12, 4);
    ctx.closePath();
    ctx.fill();

    // Hull
    ctx.fillStyle = fill;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -12);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(4, 0, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderScanner(state, runtime) {
    if (!sctx) return;
    sctx.clearRect(0, 0, 96, 96);
    const cx = 48;
    const cy = 48;
    const rad = 44;
    const range = 1100;

    sctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.arc(cx, cy, 22, 0, Math.PI * 2);
    sctx.stroke();

    function plot(wx, wy, color, size) {
      let dx = ((wx - state.x) / range) * rad;
      let dy = ((wy - state.y) / range) * rad;
      const d = Math.hypot(dx, dy);
      if (d > rad - 3) {
        dx = (dx / d) * (rad - 3);
        dy = (dy / d) * (rad - 3);
      }
      sctx.fillStyle = color;
      sctx.beginPath();
      sctx.arc(cx + dx, cy + dy, size, 0, Math.PI * 2);
      sctx.fill();
    }

    for (const p of PLANETS) plot(p.x, p.y, p.color, 3.2);
    plot(JUMP_GATE.x, JUMP_GATE.y, '#a78bfa', 2.8);
    plot(SKIRMISH_MARKER.x, SKIRMISH_MARKER.y, '#f43f5e', 2.8);

    for (const ev of SPACE_EVENTS) {
      if (state.resolvedSpaceEvents && state.resolvedSpaceEvents[ev.id]) continue;
      plot(ev.x, ev.y, ev.color || '#fbbf24', 2.4);
    }

    for (const esc of runtime.escortsRuntime) {
      plot(esc.x, esc.y, '#5eead4', 2);
    }

    for (const en of runtime.battle.enemies) {
      plot(en.x, en.y, '#fb7185', 2.5);
    }

    // Player center dot
    sctx.fillStyle = '#ffffff';
    sctx.beginPath();
    sctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    sctx.fill();
  }

  function render(state, runtime) {
    const now = performance.now();

    ctx.save();
    ctx.scale(dpr, dpr);

    // Deep space background
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle nebula glow
    const neb = ctx.createRadialGradient(
      viewW * 0.35,
      viewH * 0.3,
      20,
      viewW * 0.35,
      viewH * 0.3,
      viewW * 0.9
    );
    neb.addColorStop(0, 'rgba(14, 116, 144, 0.14)');
    neb.addColorStop(1, 'rgba(5, 8, 17, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, viewW, viewH);

    const camX = state.x - viewW / 2;
    const camY = state.y - viewH / 2;

    // Parallax stars
    for (const st of runtime.stars) {
      const sx =
        (((st.x - state.x * st.depth) % (viewW + 200)) + (viewW + 200)) % (viewW + 200) - 100;
      const sy =
        (((st.y - state.y * st.depth) % (viewH + 200)) + (viewH + 200)) % (viewH + 200) - 100;
      ctx.fillStyle = `rgba(226, 238, 255, ${st.alpha})`;
      ctx.fillRect(sx, sy, st.size, st.size);
    }

    ctx.save();
    ctx.translate(-camX, -camY);

    // Jump Gate
    ctx.save();
    ctx.translate(JUMP_GATE.x, JUMP_GATE.y);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, JUMP_GATE.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
    ctx.fill();
    ctx.fillStyle = '#c4b5fd';
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(JUMP_GATE.name, 0, JUMP_GATE.r + 16);
    ctx.restore();

    // Skirmish Beacon
    ctx.save();
    ctx.translate(SKIRMISH_MARKER.x, SKIRMISH_MARKER.y);
    const pulse = 1 + Math.sin(now * 0.005) * 0.08;
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, SKIRMISH_MARKER.r * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚔ ' + SKIRMISH_MARKER.name, 0, SKIRMISH_MARKER.r + 16);
    ctx.restore();

    // Space Event Markers
    for (const ev of SPACE_EVENTS) {
      if (state.resolvedSpaceEvents && state.resolvedSpaceEvents[ev.id]) continue;
      ctx.save();
      ctx.translate(ev.x, ev.y);
      const evPulse = 1 + Math.sin(now * 0.004 + ev.x) * 0.1;
      const color = ev.color || '#fbbf24';

      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, ev.r * evPulse, 0, Math.PI * 2);
      ctx.stroke();

      // Inner diamond
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ev.name, 0, ev.r + 16);
      ctx.restore();
    }

    // Planets
    for (const p of PLANETS) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const grad = ctx.createRadialGradient(-p.r * 0.3, -p.r * 0.3, p.r * 0.15, 0, 0, p.r);
      grad.addColorStop(0, p.ring);
      grad.addColorStop(1, p.color);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();

      // Orbit ring
      const isNear = runtime.nearPlanet && runtime.nearPlanet.id === p.id;
      ctx.strokeStyle = isNear ? 'rgba(45, 212, 191, 0.7)' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = isNear ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.name, 0, p.r + 32);
      ctx.restore();
    }

    // Asteroids
    for (const ast of runtime.asteroids) {
      ctx.save();
      ctx.translate(ast.x, ast.y);
      ctx.rotate(ast.rot);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ast.pts.forEach((pt, idx) =>
        idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Escorts
    for (const esc of runtime.escortsRuntime) {
      drawFighter(esc.x, esc.y, esc.angle, '#0d9488', '#5eead4', 0.78, 0.5, false);
    }

    // Flagship
    drawFighter(
      state.x,
      state.y,
      state.angle,
      '#0284c7',
      '#7dd3fc',
      1,
      runtime.thrustLevel,
      runtime.boostTimer > 0
    );

    // Enemies
    for (const en of runtime.battle.enemies) {
      const isTarget = en.id === runtime.battle.targetId;
      if (isTarget) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(en.x, en.y, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawFighter(en.x, en.y, en.angle, '#be123c', '#fda4af', 0.92, 0.6, false);

      // Enemy hull bar
      const bw = 38;
      const pct = Math.max(0, en.hull / en.maxHull);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(en.x - bw / 2, en.y - 28, bw, 5);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(en.x - bw / 2, en.y - 28, bw * pct, 5);
    }

    // Lasers / Plasma Bolts
    for (const l of runtime.battle.lasers) {
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x - l.vx * 0.032, l.y - l.vy * 0.032);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(l.x, l.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sparks
    for (const sp of runtime.battle.sparks) {
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = Math.max(0, sp.life * 3);
      ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
    ctx.restore();

    renderScanner(state, runtime);
  }

  resize();

  return {
    resize,
    render,
    renderScanner,
    getViewport
  };
}
