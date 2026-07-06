// ===========================================================
// Pryme Socials — Hero canvas animation
// Scattered points converge into a connected, rising network —
// visualising "hidden chaos becoming visible structure".
// ===========================================================

(function () {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width, height, dpr;
  let nodes = [];
  // base dot definitions (shared across layers) and per-layer wrappers
  let bgDots = [];
  let bgLayers = [];
  let animationFrame;
  let startTime = null;
  const CONVERGE_DURATION = 2600; // ms — scattered to organised
  const NODE_COUNT_DESKTOP = 46;
  const NODE_COUNT_MOBILE = 26;

  const COLOR_PRIMARY = '206, 158, 43';
  const COLOR_SECONDARY = '206, 158, 43';
  // Background dot grid settings
  const BG_SPACING_BASE = 36; // base spacing in CSS pixels
  const BG_MIN_SCALE = 0.18; // smallest scale at far distance
  const BG_MAX_SCALE = 1.0;  // nearest scale
  const BG_SPEED = 0.00006;  // how fast dots move into distance
  // Vertical undulation scale for the target path (fraction of canvas height)
  const VERTICAL_UNDULATION_SCALE = 0.035; // tuned per user request

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildNodes();
  }

  function buildNodes() {
    const count = width < 760 ? NODE_COUNT_MOBILE : NODE_COUNT_DESKTOP;
    nodes = [];

    // Target positions: an upward-sweeping organised path (echoes the arrow-up mark)
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const targetX = width * (0.08 + t * 0.86);
      const targetY = height * (0.74 - Math.pow(t, 1.5) * 0.5) + (Math.sin(t * Math.PI * 3) * height * VERTICAL_UNDULATION_SCALE);

      // Scattered start position: random across the canvas
      const startX = Math.random() * width;
      const startY = Math.random() * height;

      nodes.push({
        x: startX,
        y: startY,
        startX,
        startY,
        targetX,
        targetY,
        radius: 1.6 + Math.random() * 2.2,
        delay: Math.random() * 500,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.0006 + Math.random() * 0.0004,
        driftAmp: 6 + Math.random() * 8,
        connectIndex: i, // used for sequential connection drawing
      });
    }

    // Build background dot grid (loose grid with jitter)
    bgDots = [];
    const spacing = Math.max(18, Math.floor(BG_SPACING_BASE));
    const cols = Math.ceil(width / spacing) + 1;
    const rows = Math.ceil(height / spacing) + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const xBase = c * spacing + (Math.random() - 0.5) * spacing * 0.4;
        const yBase = r * spacing + (Math.random() - 0.5) * spacing * 0.4;
        // z is depth 0..1 (0 near, 1 far)
        const z = Math.random();
        const speed = BG_SPEED * (0.6 + Math.random() * 0.9);
        // per-dot animated noise parameters for richer 3D motion
        const noisePhase = Math.random() * Math.PI * 2;
        const noiseFreq = 0.0006 + Math.random() * 0.0022;
        const noiseAmpX = spacing * (0.06 + Math.random() * 0.22);
        const noiseAmpY = spacing * (0.04 + Math.random() * 0.14);
        const noiseAmpZ = 0.08 + Math.random() * 0.42; // depth perturbation
        bgDots.push({ xBase, yBase, z, speed, baseRadius: 0.6 + Math.random() * 1.2, noisePhase, noiseFreq, noiseAmpX, noiseAmpY, noiseAmpZ });
      }
    }

    // Create three visual layers that use the same base dots but render separately.
    // Layer 0: original (no glitch), full opacity
    // Layer 1: subtle glitch, opacity 0.5
    // Layer 2: stronger glitch, opacity 0.25
    bgLayers = [
      { id: 0, opacityMult: 1.0, glitchIntensity: 0, nextGlitchAt: 0, glitchEnd: 0 },
      { id: 1, opacityMult: 0.5, glitchIntensity: 1, nextGlitchAt: 0, glitchEnd: 0 },
      { id: 2, opacityMult: 0.25, glitchIntensity: 2, nextGlitchAt: 0, glitchEnd: 0 },
    ];
    // schedule first glitch times (staggered)
    const now = performance.now();
    bgLayers.forEach((L, idx) => {
      L.nextGlitchAt = now + 1200 + Math.random() * 4000 + idx * 300;
    });
  }

  function easeOutExpo(x) {
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
  }

  function draw(timestamp) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;

    ctx.clearRect(0, 0, width, height);

    // Draw background dots (three overlapping layers) with perspective depth and occasional glitch bursts
    if (bgDots && bgDots.length && bgLayers && bgLayers.length) {
      for (let L = 0; L < bgLayers.length; L++) {
        const layer = bgLayers[L];

        // schedule or trigger glitch events for layers that support it
        const isGlitchCapable = layer.glitchIntensity && layer.glitchIntensity > 0;
        const now = timestamp;
        if (isGlitchCapable) {
          if (!layer.glitchEnd || now >= layer.nextGlitchAt) {
            // start a glitch
            const dur = 140 + Math.random() * 260; // split-second burst
            layer.glitchEnd = now + dur;
            // next glitch in 2.5s - 8s (staggered)
            layer.nextGlitchAt = now + 2500 + Math.random() * 5500 + L * 300;
          }
        }
        const isGlitching = isGlitchCapable && now < layer.glitchEnd;

        // per-layer modifiers when glitching
        const ampBase = isGlitching ? (1 + layer.glitchIntensity * 6) : 1; // big amplitude boost during glitch
        const freqMult = isGlitching ? 0.25 : 1; // longer period (slower, more violent swing)

        for (let i = 0; i < bgDots.length; i++) {
          const d = bgDots[i];
          // base z progression (move into distance) with wrapping
          const zBase = (d.z + (timestamp * d.speed) % 1 + 1) % 1;
          // animated noise per-dot (apply layer multipliers locally)
          const nx = Math.sin(timestamp * d.noiseFreq * freqMult + d.noisePhase) * d.noiseAmpX * ampBase;
          const ny = Math.cos(timestamp * d.noiseFreq * 1.17 * freqMult + d.noisePhase * 1.29) * d.noiseAmpY * ampBase;
          const nz = Math.sin(timestamp * d.noiseFreq * 0.71 * freqMult - d.noisePhase * 0.77) * d.noiseAmpZ * ampBase;

          // combine base depth and noise (clamped)
          const depth = Math.min(1, Math.max(0, zBase + nz * 0.22));

          // perspective scale/alpha respond to depth; then apply layer opacity multiplier
          const scale = BG_MIN_SCALE + (1 - depth) * (BG_MAX_SCALE - BG_MIN_SCALE);
          const alpha = (0.04 + (1 - depth) * 0.26) * layer.opacityMult;

          const x = d.xBase + nx;
          const y = d.yBase + ny + (zBase - 0.5) * 6; // base parallax from zBase

          ctx.fillStyle = `rgba(206,158,43,${alpha})`;
          ctx.beginPath();
          ctx.arc(x, y, d.baseRadius * scale * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Compute current position of each node
    nodes.forEach((n) => {
      const localElapsed = Math.max(0, elapsed - n.delay);
      const progress = Math.min(localElapsed / CONVERGE_DURATION, 1);
      const eased = easeOutExpo(progress);

      const baseX = n.startX + (n.targetX - n.startX) * eased;
      const baseY = n.startY + (n.targetY - n.startY) * eased;

      // Once converged, add a persistent ambient drift (x and y) so motion continues
      const driftStrength = 0.25 + eased * 0.9; // always keep a base motion, then ramp in
      const driftY = Math.sin(timestamp * n.driftSpeed + n.driftPhase) * n.driftAmp * driftStrength;
      const driftX = Math.cos(timestamp * (n.driftSpeed * 0.9) - n.driftPhase) * (n.driftAmp * 0.5) * (0.35 + driftStrength * 0.65);

      n.x = baseX + driftX;
      n.y = baseY + driftY;
      n._progress = progress;
    });

    // Draw connecting lines between nearby converged nodes — render in three visual layers
    ctx.lineWidth = 1;
    if (bgLayers && bgLayers.length) {
      for (let L = 0; L < bgLayers.length; L++) {
        const layer = bgLayers[L];
        const now = timestamp;
        const isGlitchCapable = layer.glitchIntensity && layer.glitchIntensity > 0;
        const isGlitching = isGlitchCapable && now < (layer.glitchEnd || 0);

        for (let i = 0; i < nodes.length - 1; i++) {
          const a = nodes[i];
          const b = nodes[i + 1];
          const connectProgress = Math.min(a._progress, b._progress);
          if (connectProgress < 0.6) continue;
          let alpha = (connectProgress - 0.6) / 0.4 * 0.35;
          alpha = alpha * (layer.opacityMult || 1);

          // when glitching, add a temporary extra offset to make the line violently swing
          let ax = a.x, ay = a.y, bx = b.x, by = b.y;
          if (isGlitching) {
            const intensity = layer.glitchIntensity || 1;
            const ampA = (a.driftAmp || 8) * intensity * 4;
            const ampB = (b.driftAmp || 8) * intensity * 4;
            const phase = now * (0.0009 * (1 / (intensity + 0.5))) + (a.driftPhase || 0) * (1 + intensity);
            const phaseB = now * (0.00095 * (1 / (intensity + 0.5))) + (b.driftPhase || 0) * (1 + intensity);
            ax += Math.sin(phase) * ampA;
            ay += Math.cos(phase * 0.9) * (ampA * 0.55);
            bx += Math.sin(phaseB) * ampB;
            by += Math.cos(phaseB * 0.9) * (ampB * 0.55);
          }

          ctx.strokeStyle = `rgba(${COLOR_PRIMARY}, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
    } else {
      // fallback single-layer rendering
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const connectProgress = Math.min(a._progress, b._progress);
        if (connectProgress < 0.6) continue;
        const alpha = (connectProgress - 0.6) / 0.4 * 0.35;
        ctx.strokeStyle = `rgba(${COLOR_PRIMARY}, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Occasional longer cross-links for a "network" feel — render in layers with glitch offsets
    if (bgLayers && bgLayers.length) {
      for (let L = 0; L < bgLayers.length; L++) {
        const layer = bgLayers[L];
        const now = timestamp;
        const isGlitchCapable = layer.glitchIntensity && layer.glitchIntensity > 0;
        const isGlitching = isGlitchCapable && now < (layer.glitchEnd || 0);

        for (let i = 0; i < nodes.length; i += 5) {
          const a = nodes[i];
          const b = nodes[(i + 7) % nodes.length];
          const connectProgress = Math.min(a._progress, b._progress);
          if (connectProgress < 0.85) continue;
          let alpha = (connectProgress - 0.85) / 0.15 * 0.12;
          alpha = alpha * (layer.opacityMult || 1);

          let ax = a.x, ay = a.y, bx = b.x, by = b.y;
          if (isGlitching) {
            const intensity = layer.glitchIntensity || 1;
            const ampA = (a.driftAmp || 8) * intensity * 3.5;
            const ampB = (b.driftAmp || 8) * intensity * 3.5;
            const phase = now * (0.00095 * (1 / (intensity + 0.3))) + (a.driftPhase || 0) * (1.2 + intensity);
            const phaseB = now * (0.00105 * (1 / (intensity + 0.3))) + (b.driftPhase || 0) * (1.2 + intensity);
            ax += Math.cos(phase) * ampA;
            ay += Math.sin(phase * 0.88) * (ampA * 0.45);
            bx += Math.cos(phaseB) * ampB;
            by += Math.sin(phaseB * 0.88) * (ampB * 0.45);
          }

          ctx.strokeStyle = `rgba(${COLOR_SECONDARY}, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
    } else {
      for (let i = 0; i < nodes.length; i += 5) {
        const a = nodes[i];
        const b = nodes[(i + 7) % nodes.length];
        const connectProgress = Math.min(a._progress, b._progress);
        if (connectProgress < 0.85) continue;
        const alpha = (connectProgress - 0.85) / 0.15 * 0.12;
        ctx.strokeStyle = `rgba(${COLOR_SECONDARY}, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Draw nodes
    nodes.forEach((n) => {
      const glow = 0.4 + n._progress * 0.6;
      const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.radius * 5);
      grad.addColorStop(0, `rgba(${COLOR_PRIMARY}, ${0.9 * glow})`);
      grad.addColorStop(1, `rgba(${COLOR_PRIMARY}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius * 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 255, 255, ${0.55 + n._progress * 0.45})`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    animationFrame = requestAnimationFrame(draw);
  }

  function drawStatic() {
    // Reduced-motion fallback: render the converged state immediately, no animation
    ctx.clearRect(0, 0, width, height);
    nodes.forEach((n) => {
      n.x = n.targetX;
      n.y = n.targetY;
      n._progress = 1;
    });
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i], b = nodes[i + 1];
      ctx.strokeStyle = `rgba(${COLOR_PRIMARY}, 0.3)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    nodes.forEach((n) => {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function start() {
    resize();
    if (prefersReducedMotion) {
      drawStatic();
    } else {
      startTime = null;
      animationFrame = requestAnimationFrame(draw);
    }
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      cancelAnimationFrame(animationFrame);
      start();
    }, 200);
  });

  start();
})();
