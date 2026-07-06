// ===========================================================
// Pryme Socials — Homepage-specific behavior
// Self-selection cards (Section 4) jump to and activate the
// matching service tab/panel (Section 5).
// ===========================================================

document.addEventListener('DOMContentLoaded', () => {
  initServiceTabs();
  initSelectCards();
  initNetworkGraphic();
});

/* Network graphic canvas: swirly dot array + undulating connector lines */
function initNetworkGraphic() {
  const wrap = document.querySelector('.network-graphic');
  if (!wrap) return;
  const canvas = document.getElementById('network-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let dpr = Math.max(1, window.devicePixelRatio || 1);
  let width = 0, height = 0, cx = 0, cy = 0, maxR = 0;

  const centerEl = wrap.querySelector('.network-center');
  const nodeEls = Array.from(wrap.querySelectorAll('.network-node'));

  const particles = [];
  const PARTICLE_COLOR = '206,158,43';
  const PARTICLE_COUNT = 120;

  function setupParticles() {
    particles.length = 0;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const t = i / PARTICLE_COUNT;
      const baseAngle = t * Math.PI * 6; // several turns
      const baseRadius = 30 + t * (maxR - 40);
      // per-particle randomness for a less-ordered swirl
      const phase = Math.random() * Math.PI * 2;
      const jitter = 0.2 + Math.random() * 0.9;
      const speed = 0.00015 + Math.random() * 0.0006 + t * 0.00025;
      const offset = (Math.random() - 0.5) * 20 * dpr;
      const freq = 0.0008 + Math.random() * 0.002;
      particles.push({ i, baseAngle, baseRadius, speed, phase, jitter, offset, freq });
    }
  }

  function resize() {
    const rect = wrap.getBoundingClientRect();
    width = Math.max(100, Math.floor(rect.width * dpr));
    height = Math.max(100, Math.floor(rect.height * dpr));
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    cx = width / 2;
    cy = height / 2;
    maxR = Math.min(width, height) / 2;
    setupParticles();
    // Position network nodes evenly around a heptagon (JS-driven placement)
    try {
      const wrapRect = wrap.getBoundingClientRect();
      const cxPx = wrapRect.width / 2;
      const cyPx = wrapRect.height / 2;
      // radius in CSS pixels (leave margin for node boxes)
      // reduce the inner margin so nodes sit further from the center
      const radius = Math.min(wrapRect.width, wrapRect.height) / 2 - 24;
      const count = nodeEls.length || 7;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (i * (2 * Math.PI / count));
        const x = cxPx + Math.cos(angle) * radius;
        const y = cyPx + Math.sin(angle) * radius;
        const el = nodeEls[i];
        if (el) {
          el.style.left = x + 'px';
          el.style.top = y + 'px';
        }
      }
    } catch (err) {}
  }

  window.addEventListener('resize', resize);
  resize();

  function getNodePositions() {
    const wrapRect = wrap.getBoundingClientRect();
    const positions = nodeEls.map((el) => {
      const r = el.getBoundingClientRect();
      const x = (r.left - wrapRect.left + r.width / 2) * dpr;
      const y = (r.top - wrapRect.top + r.height / 2) * dpr;
      return { x, y };
    });
    const cr = centerEl.getBoundingClientRect();
    const cxPos = (cr.left - wrapRect.left + cr.width / 2) * dpr;
    const cyPos = (cr.top - wrapRect.top + cr.height / 2) * dpr;
    return { nodes: positions, center: { x: cxPos, y: cyPos } };
  }

  let last = performance.now();
  // Separate time scales so connectors and particles can be tuned independently.
  // Lower values = slower motion. Change these as needed.
  const TIME_SCALE_CONNECTORS = 1; // affects connector undulation + travel
  const TIME_SCALE_PARTICLES = 0.25;  // affects spiral particle motion

  function draw(now) {
    const dt = now - last;
    last = now;
    const scaledConnectors = now * TIME_SCALE_CONNECTORS;
    const scaledParticles = now * TIME_SCALE_PARTICLES;
    ctx.clearRect(0, 0, width, height);

    // subtle background vignette
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
    g.addColorStop(0, 'rgba(6,8,16,0)');
    g.addColorStop(1, 'rgba(6,8,16,0)');
    ctx.fillStyle = g;
    //ctx.fillRect(0,0,width,height);

    // draw connector curves between center and nodes
    const pos = getNodePositions();
    pos.nodes.forEach((n, idx) => {
      const midX = (pos.center.x + n.x) / 2;
      const midY = (pos.center.y + n.y) / 2;
      // perpendicular offset for undulation
      const vx = n.x - pos.center.x;
      const vy = n.y - pos.center.y;
      const len = Math.sqrt(vx * vx + vy * vy) || 1;
      const nx = -vy / len;
      const ny = vx / len;
      const amp = 10 + Math.min(60, len * 0.06);
      const phase = scaledConnectors * 0.002 + idx * 0.8;
      const off = Math.sin(phase) * amp;
      const cxp = midX + nx * off;
      const cyp = midY + ny * off;

      ctx.strokeStyle = 'rgba(206,158,43,0.12)';
      ctx.lineWidth = 1.4 * dpr;
      ctx.beginPath();
      ctx.moveTo(pos.center.x, pos.center.y);
      ctx.quadraticCurveTo(cxp, cyp, n.x, n.y);
      ctx.stroke();

      // moving particle along the curve
      const travel = ((scaledConnectors * 0.00035) + idx * 0.14) % 1;
      const t = travel;
      const p0x = pos.center.x, p0y = pos.center.y;
      const cpx = cxp, cpy = cyp;
      const p1x = n.x, p1y = n.y;
      const px = (1 - t) * (1 - t) * p0x + 2 * (1 - t) * t * cpx + t * t * p1x;
      const py = (1 - t) * (1 - t) * p0y + 2 * (1 - t) * t * cpy + t * t * p1y;

      ctx.fillStyle = 'rgba(206,158,43,0.95)';
      ctx.beginPath();
      ctx.arc(px, py, 3 * dpr, 0, Math.PI * 2);
      ctx.fill();
    });

    // draw spiral particles with added noise/offset for organic motion
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const wobble = Math.sin(scaledParticles * p.freq + p.phase) * (0.6 + p.jitter * 1.2);
      const angle = p.baseAngle + scaledParticles * p.speed + wobble;
      const noiseR = Math.sin(scaledParticles * (0.0016 + p.jitter * 0.0012) + i * 0.17 + p.phase) * (6 + p.jitter * 6) * dpr;
      const r = p.baseRadius + noiseR + p.offset;
      const angPerturb = Math.cos(scaledParticles * (0.0009 + p.jitter * 0.0008) + i * 0.11) * (0.12 + p.jitter * 0.18);
      const x = cx + r * Math.cos(angle + angPerturb);
      const y = cy + r * Math.sin(angle + angPerturb);

      const depth = 1 - Math.min(1, p.baseRadius / maxR);
      const alpha = 0.55 * (0.25 + depth * 0.9);
      ctx.fillStyle = `rgba(206,158,43,${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, (1.2 + p.jitter * 0.9) * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
}

function initServiceTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.service-panel');
  if (!tabs.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => activateTab(tab.dataset.tab));
  });

  function activateTab(key) {
    tabs.forEach((t) => {
      const active = t.dataset.tab === key;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    panels.forEach((p) => {
      p.classList.toggle('is-active', p.dataset.panel === key);
    });
  }

  // Expose for the self-select cards to call
  window.__primeSocialsActivateTab = activateTab;
}

function initSelectCards() {
  const cards = document.querySelectorAll('.select-card');
  const servicesSection = document.getElementById('services-match');
  if (!cards.length || !servicesSection) return;

  cards.forEach((card) => {
    card.addEventListener('click', () => {
      const target = card.dataset.target;
      if (window.__primeSocialsActivateTab) {
        window.__primeSocialsActivateTab(target);
      }
      const headerH = document.querySelector('.site-header')?.offsetHeight || 0;
      const top = servicesSection.getBoundingClientRect().top + window.scrollY - headerH - 16;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}
