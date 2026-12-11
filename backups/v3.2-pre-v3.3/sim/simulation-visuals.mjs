/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Procedural Animation, Pooled Particle System
   & Dynamic Lighting Canvas Overlay (960x540 Logical Coordinates)
   Reuses official ui-fx-sparkle.webp & ui-fx-burst.webp without distorting art.
   ========================================================================== */

import { STAGE_LOGICAL, SIM_LIMITS } from './simulation-config.mjs';
import { FSM } from './agent-ai.mjs';

/**
 * Compute gentle, art-safe Procedural Animation transform parameters for an agent.
 * Avoids extreme skew/stretch that would break single-illustration artwork (Section 53).
 */
export function computeProceduralPose(agent, simTime, reducedMotion = false) {
  if (reducedMotion) {
    return {
      offsetY: 0,
      scaleX: agent.facing < 0 ? -1 : 1,
      scaleY: 1,
      rotDeg: 0,
      glowAlpha: agent.currentAction?.type === 'skill_glow' ? 0.45 : 0,
      sleepTilt: agent.fsmState === FSM.SLEEPING,
    };
  }

  const t = simTime + (agent.animPhase || 0);
  const mode = agent.locomotion?.mode || 'walk';
  const act = agent.currentAction?.type || 'idle';
  const moving = agent.fsmState === FSM.MOVING;
  const sleeping = agent.fsmState === FSM.SLEEPING;
  const resting = agent.fsmState === FSM.RESTING;

  // Subtle breathing scale (2% max)
  let breath = Math.sin(t * (sleeping ? 1.5 : 2.6)) * (sleeping ? 0.024 : 0.018);
  let offsetY = 0;
  let rotDeg = 0;
  let glowAlpha = 0;

  if (sleeping) {
    offsetY = 4;
    rotDeg = Math.sin(t * 1.1) * 1.4;
  } else if (resting) {
    offsetY = 2 + Math.sin(t * 1.9) * 1.2;
    rotDeg = Math.sin(t * 1.4) * 1.2;
  } else if (moving) {
    if (mode === 'fly' || mode === 'float') {
      offsetY = -8 + Math.sin(t * 4.4) * 5.5;
      rotDeg = Math.sin(t * 3.2) * 3.5;
    } else if (mode === 'hop') {
      offsetY = -Math.abs(Math.sin(t * 7.2)) * 9.5;
      rotDeg = Math.sin(t * 7.2) * 3.2;
    } else {
      offsetY = -Math.abs(Math.sin(t * 5.8)) * 4.2;
      rotDeg = Math.sin(t * 5.8) * 2.4;
    }
  } else {
    // Idle / interacting expressive gestures
    if (mode === 'fly' || mode === 'float') {
      offsetY = -6 + Math.sin(t * 2.8) * 4.5;
    }
    if (act === 'hop' || act === 'play_toy' || act === 'social_play') {
      offsetY = -Math.abs(Math.sin(t * 6.4)) * 10;
      rotDeg = Math.sin(t * 6.4) * 4.2;
    } else if (act === 'skill_sing') {
      offsetY = -Math.abs(Math.sin(t * 4.2)) * 4;
      rotDeg = Math.sin(t * 4.2) * 5.0;
    } else if (act === 'skill_fly') {
      offsetY = -14 + Math.sin(t * 3.8) * 6;
      rotDeg = Math.sin(t * 2.6) * 4.5;
    } else if (act === 'skill_glow' || act === 'skill_magic' || act === 'skill_divine') {
      offsetY = -3 + Math.sin(t * 3.2) * 2.8;
      glowAlpha = 0.55 + Math.sin(t * 4.8) * 0.22;
    } else if (act === 'approach_titi' || act === 'social_greet') {
      offsetY = -Math.abs(Math.sin(t * 5.0)) * 5.2;
      rotDeg = Math.sin(t * 5.0) * 3.0;
    } else if (act === 'look_around' || act === 'inspect_object') {
      rotDeg = Math.sin(t * 2.2) * 3.6;
    }
  }

  // Brief bounce on player tap reaction
  if (agent.reactUntil && agent.reactUntil > simTime) {
    const p = 1 - (agent.reactUntil - simTime) / 1.4;
    offsetY -= Math.sin(Math.min(1, p * 2.2) * Math.PI) * 11;
    glowAlpha = Math.max(glowAlpha, 0.45);
  }

  const sx = (agent.facing < 0 ? -1 : 1) * (1 - breath * 0.6);
  const sy = 1 + breath;
  return {
    offsetY: Math.round(offsetY * 10) / 10,
    scaleX: Math.round(sx * 1000) / 1000,
    scaleY: Math.round(sy * 1000) / 1000,
    rotDeg: Math.round(rotDeg * 10) / 10,
    glowAlpha: Math.round(glowAlpha * 100) / 100,
    sleepTilt: sleeping,
  };
}

/**
 * Depth scale & z-index from logical ground Y coordinate (Section 28 & 56).
 */
export function computeDepthMetrics(y, isBelljar = false) {
  if (isBelljar) return { scale: 1.0, zIndex: 3 };
  const t = Math.min(1, Math.max(0, (y - 310) / 120));
  const scale = Math.round((0.86 + t * 0.20) * 1000) / 1000;
  const zIndex = 10 + Math.round(y);
  return { scale, zIndex };
}

/* ==========================================================================
   POOLED PARTICLE & DYNAMIC LIGHTING CANVAS RENDERER (960x540)
   ========================================================================== */

export class SimulationCanvasRenderer {
  constructor() {
    this.canvas = null;
    this.ctx2d = null;
    this.pool = [];
    this.activeCount = 0;
    this.sparkleImg = null;
    this.burstImg = null;
    this._imagesLoaded = false;
    this._spawnAcc = 0;
  }

  _loadOfficialFx() {
    if (this._imagesLoaded || typeof Image === 'undefined') return;
    this._imagesLoaded = true;
    this.sparkleImg = new Image();
    this.sparkleImg.src = './art/final/ui-fx-sparkle.webp';
    this.burstImg = new Image();
    this.burstImg.src = './art/final/ui-fx-burst.webp';
  }

  attach(canvasEl) {
    this.canvas = canvasEl;
    if (!canvasEl) {
      this.ctx2d = null;
      return;
    }
    this._loadOfficialFx();
    if (canvasEl.width !== STAGE_LOGICAL.width || canvasEl.height !== STAGE_LOGICAL.height) {
      canvasEl.width = STAGE_LOGICAL.width;
      canvasEl.height = STAGE_LOGICAL.height;
    }
    this.ctx2d = canvasEl.getContext('2d');
  }

  clearParticles() {
    for (const p of this.pool) p.alive = false;
    this.activeCount = 0;
  }

  getMaxParticles(density = 'normal', isMobile = false) {
    const base = SIM_LIMITS.particleCaps[density] ?? SIM_LIMITS.particleCaps.normal;
    return Math.max(10, Math.round(isMobile ? base * SIM_LIMITS.mobileParticleScale : base));
  }

  spawnParticle(cfg, maxCap = 56) {
    if (this.activeCount >= maxCap) return;
    let slot = this.pool.find((p) => !p.alive);
    if (!slot) {
      if (this.pool.length >= 110) return;
      slot = {};
      this.pool.push(slot);
    }
    slot.alive = true;
    slot.kind = cfg.kind || 'sparkle';
    slot.x = cfg.x ?? 480;
    slot.y = cfg.y ?? 270;
    slot.vx = cfg.vx ?? 0;
    slot.vy = cfg.vy ?? -10;
    slot.age = 0;
    slot.life = cfg.life ?? 2.4;
    slot.size = cfg.size ?? 14;
    slot.rot = cfg.rot ?? 0;
    slot.vrot = cfg.vrot ?? 0;
    slot.color = cfg.color || '#ffe9b8';
    slot.alpha = cfg.alpha ?? 0.85;
    slot.sway = cfg.sway ?? 8;
    slot.phase = cfg.phase ?? Math.random() * Math.PI * 2;
    this.activeCount++;
  }

  burstAt(x, y, kind = 'sparkle', count = 6, maxCap = 56) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = 14 + Math.random() * 24;
      this.spawnParticle({
        kind,
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        life: 1.2 + Math.random() * 1.1,
        size: kind === 'heart' || kind === 'note' ? 14 : 18 + Math.random() * 12,
        vrot: (Math.random() - 0.5) * 1.6,
        color: kind === 'heart' ? '#ff9fc2' : kind === 'note' ? '#ffd98e' : '#fff0c6',
      }, maxCap);
    }
  }

  /**
   * Advance particles & draw Dynamic Lighting + Ambient Ecology + Phenomena onto the 960x540 canvas.
   */
  renderFrame(dtSec, simTime, state) {
    const {
      mode,           // 'lab' | 'expedition'
      phase = 0,
      areaId = 0,
      ecology = null,
      agents = [],
      phenomena = [],
      envIntensity = 'normal',
      particleDensity = 'normal',
      reducedMotion = false,
      isMobile = false,
      rng,
    } = state;

    const maxCap = reducedMotion ? 12 : this.getMaxParticles(particleDensity, isMobile);
    const intensityScale = envIntensity === 'low' ? 0.55 : envIntensity === 'high' ? 1.3 : 1.0;

    // 1. Ambient particle emitter (throttled & capped)
    this._spawnAcc += dtSec * intensityScale;
    const interval = reducedMotion ? 0.65 : mode === 'expedition' ? 0.16 : 0.24;
    if (this._spawnAcc >= interval) {
      this._spawnAcc = 0;
      this._emitAmbient(mode, phase, areaId, ecology, phenomena, maxCap, rng);
    }

    // 2. Step particles
    let alive = 0;
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.age += dtSec;
      if (p.age >= p.life) {
        p.alive = false;
        continue;
      }
      alive++;
      p.x += (p.vx + Math.sin(simTime * 1.8 + p.phase) * p.sway) * dtSec;
      p.y += p.vy * dtSec;
      p.rot += p.vrot * dtSec;
    }
    this.activeCount = alive;

    if (!this.ctx2d) return;
    const c = this.ctx2d;
    c.clearRect(0, 0, STAGE_LOGICAL.width, STAGE_LOGICAL.height);

    // 3. Dynamic Lighting Layer (lightweight radial/linear gradients; never obscures UI)
    this._drawDynamicLighting(c, simTime, mode, phase, areaId, ecology, agents, phenomena, intensityScale, reducedMotion);

    // 4. Draw Particles
    this._drawParticles(c, reducedMotion);
  }

  _emitAmbient(mode, phase, areaId, ecology, phenomena, maxCap, rng) {
    const r = () => (rng ? rng.next() : Math.random());

    if (mode === 'lab') {
      // Sunbeam dust motes from stained glass & floating workshop sparkles
      const fromWindow = r() < 0.62;
      this.spawnParticle({
        kind: r() < 0.5 ? 'sparkle' : 'mote',
        x: fromWindow ? 290 + r() * 380 : 140 + r() * 680,
        y: fromWindow ? 80 + r() * 250 : 120 + r() * 290,
        vx: fromWindow ? -6 - r() * 8 : (r() - 0.5) * 10,
        vy: fromWindow ? 7 + r() * 8 : -7 - r() * 8,
        life: 3.0 + r() * 2.4,
        size: 10 + r() * 14,
        color: phase === 2 ? '#d7c4ff' : phase === 1 ? '#ffc999' : '#fff0be',
        alpha: 0.65,
        sway: 6,
      }, maxCap);

      // Active lab phenomena emit richer particles around their epicenter
      for (const ph of phenomena) {
        this.spawnParticle({
          kind: ph.particleKind === 'notes' ? 'note' : ph.particleKind === 'crystal' ? 'crystal' : 'sparkle',
          x: ph.x + (r() - 0.5) * 130,
          y: ph.y + (r() - 0.5) * 70,
          vx: (r() - 0.5) * 14,
          vy: -14 - r() * 16,
          life: 1.8 + r() * 1.4,
          size: 14 + r() * 14,
          color: ph.particleKind === 'crystal' ? '#9cf0ff' : ph.particleKind === 'notes' ? '#ffd88a' : '#ffe8c6',
          alpha: 0.85,
          sway: 10,
        }, maxCap);
      }
      return;
    }

    // Expedition regional ecosystems (all 6 unique visuals!)
    const restored = !!ecology?.restored;
    const count = restored ? 2 : 1;
    for (let k = 0; k < count; k++) {
      if (areaId === 0) {
        // Konpeito Forest: golden pollen & drifting pastel sugar petals + starfall
        this.spawnParticle({
          kind: r() < 0.4 ? 'petal' : 'sparkle',
          x: 60 + r() * 640,
          y: 50 + r() * 180,
          vx: 10 + r() * 12,
          vy: 14 + r() * 14,
          life: 3.4 + r() * 2.2,
          size: 11 + r() * 10,
          color: r() < 0.5 ? '#ffd4e6' : '#ffeaa0',
          alpha: restored ? 0.88 : 0.55,
          sway: 14,
        }, maxCap);
      } else if (areaId === 1) {
        // Marshmallow Cloud Sea: drifting wind wisps & rainbow sparkles
        this.spawnParticle({
          kind: r() < 0.35 ? 'cloud' : 'sparkle',
          x: 40 + r() * 220,
          y: 70 + r() * 340,
          vx: 26 + r() * 24,
          vy: (r() - 0.5) * 6,
          life: 4.0 + r() * 2.2,
          size: r() < 0.35 ? 28 + r() * 18 : 14 + r() * 10,
          color: restored ? '#ffe9f8' : '#dfe7ff',
          alpha: restored ? 0.72 : 0.45,
          sway: 4,
        }, maxCap);
      } else if (areaId === 2) {
        // Jewel Crystal Cavern: pulsing crystal prisms & magic glints
        this.spawnParticle({
          kind: 'crystal',
          x: 70 + r() * 620,
          y: 120 + r() * 320,
          vx: (r() - 0.5) * 6,
          vy: -8 - r() * 10,
          life: 2.6 + r() * 2.0,
          size: 10 + r() * 10,
          color: r() < 0.5 ? '#8feaff' : '#d5b3ff',
          alpha: restored ? 0.9 : 0.5,
          sway: 5,
        }, maxCap);
      } else if (areaId === 3) {
        // Mermaid Soda Lake: rising pearlescent bubbles & singing notes
        this.spawnParticle({
          kind: restored && r() < 0.25 ? 'note' : 'bubble',
          x: 70 + r() * 620,
          y: 360 + r() * 130,
          vx: (r() - 0.5) * 8,
          vy: -24 - r() * 22,
          life: 3.2 + r() * 2.2,
          size: 8 + r() * 10,
          color: '#b8fff6',
          alpha: restored ? 0.85 : 0.55,
          sway: 11,
        }, maxCap);
      } else if (areaId === 4) {
        // Moon Rabbit Garden: silver moonlit petals & dream motes
        this.spawnParticle({
          kind: r() < 0.45 ? 'sparkle' : 'petal',
          x: 60 + r() * 640,
          y: 60 + r() * 320,
          vx: -6 + r() * 12,
          vy: phase === 2 ? -10 - r() * 10 : 8 + r() * 8,
          life: 3.4 + r() * 2.2,
          size: 12 + r() * 12,
          color: phase === 2 ? '#e4dcff' : '#d7e3ff',
          alpha: (phase === 2 ? 0.88 : 0.55) * (restored ? 1.1 : 0.8),
          sway: 10,
        }, maxCap);
      } else {
        // Forgotten Dream Amusement Park: golden starlight & dream carousel sparks
        this.spawnParticle({
          kind: 'sparkle',
          x: 60 + r() * 640,
          y: 80 + r() * 340,
          vx: (r() - 0.5) * 14,
          vy: -12 - r() * 16,
          life: 2.8 + r() * 2.2,
          size: 12 + r() * 14,
          color: restored ? (r() < 0.5 ? '#ffe39a' : '#ffb8df') : '#c9b4df',
          alpha: restored ? 0.92 : 0.42,
          sway: 9,
        }, maxCap);
      }
    }
  }

  _drawDynamicLighting(c, simTime, mode, phase, areaId, ecology, agents, phenomena, intensityScale, reducedMotion) {
    c.save();
    c.globalCompositeOperation = 'screen';

    if (mode === 'lab') {
      // 1. Stained glass diagonal light shafts (strongest day/evening, soft moonlight at night)
      const pulse = reducedMotion ? 1 : 0.9 + Math.sin(simTime * 0.7) * 0.1;
      const beamAlpha = (phase === 0 ? 0.13 : phase === 1 ? 0.15 : 0.09) * intensityScale * pulse;
      const beamColor = phase === 0 ? '255, 240, 195' : phase === 1 ? '255, 190, 140' : '175, 185, 255';
      const grad = c.createLinearGradient(510, 40, 290, 430);
      grad.addColorStop(0, `rgba(${beamColor}, ${beamAlpha})`);
      grad.addColorStop(0.65, `rgba(${beamColor}, ${beamAlpha * 0.45})`);
      grad.addColorStop(1, 'rgba(255, 240, 200, 0)');
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(350, 0);
      c.lineTo(680, 0);
      c.lineTo(520, 445);
      c.lineTo(195, 445);
      c.closePath();
      c.fill();

      // 2. Warm lantern & desk lamp local flickering pools (matched to scene-lab.webp lights)
      const flicker = reducedMotion ? 1 : 0.92 + Math.sin(simTime * 3.8) * 0.05 + Math.sin(simTime * 7.1) * 0.03;
      const drawOrb = (x, y, rad, rgb, a) => {
        const g = c.createRadialGradient(x, y, 4, x, y, rad);
        g.addColorStop(0, `rgba(${rgb}, ${a * intensityScale})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, rad, 0, Math.PI * 2);
        c.fill();
      };
      // Hanging ceiling lantern + right desk lamp + foreground bottom-left lantern + magic apparatus flame
      drawOrb(508, 86, 72, '255, 232, 175', (phase === 2 ? 0.24 : 0.12) * flicker);
      drawOrb(815, 224, 96, '255, 212, 138', (phase === 2 ? 0.28 : 0.16) * flicker);
      drawOrb(92, 412, 108, '255, 204, 130', (phase === 2 ? 0.26 : 0.14) * flicker);
      drawOrb(536, 222, 68, '255, 196, 128', 0.16 * flicker);

      // 3. Glowing Toimel skill auras
      for (const a of agents) {
        if (a.currentAction?.type === 'skill_glow' || a.currentAction?.type === 'skill_magic' || a.currentAction?.type === 'skill_divine') {
          drawOrb(a.x, a.y - 36, 78, '255, 232, 176', 0.26 * flicker);
        }
      }
    } else if (mode === 'expedition') {
      const restored = !!ecology?.restored;
      const pulse = reducedMotion ? 1 : 0.88 + Math.sin(simTime * 1.4) * 0.12;
      const boost = (restored ? 1.35 : 0.75) * intensityScale * pulse;

      // Region-specific atmospheric light signature
      if (areaId === 1 && (restored || phenomena.some((p) => p.defId === 'cloud_rainbow'))) {
        // Marshmallow Cloud Sea: translucent rainbow arc across upper sky
        const colors = ['rgba(255,154,182,', 'rgba(255,214,140,', 'rgba(156,240,210,', 'rgba(164,198,255,'];
        colors.forEach((col, i) => {
          c.strokeStyle = `${col}${0.11 * boost})`;
          c.lineWidth = 10;
          c.beginPath();
          c.arc(340, 390, 250 - i * 11, Math.PI * 1.12, Math.PI * 1.88);
          c.stroke();
        });
      } else if (areaId === 2) {
        // Jewel Crystal Cavern: pulsing crystalline resonance waves
        const r = 110 + (reducedMotion ? 20 : Math.sin(simTime * 1.8) * 28);
        const g = c.createRadialGradient(340, 260, 12, 340, 260, r);
        g.addColorStop(0, `rgba(130, 226, 255, ${0.18 * boost})`);
        g.addColorStop(1, 'rgba(130, 226, 255, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(340, 260, r, 0, Math.PI * 2);
        c.fill();
      } else if (areaId === 3) {
        // Mermaid Soda Lake: gentle shimmering water reflection band
        const g = c.createLinearGradient(0, 310, 0, 490);
        g.addColorStop(0, 'rgba(135, 245, 232, 0)');
        g.addColorStop(0.5, `rgba(135, 245, 232, ${0.12 * boost})`);
        g.addColorStop(1, 'rgba(135, 245, 232, 0)');
        c.fillStyle = g;
        c.fillRect(0, 310, 720, 180);
      } else if (areaId === 4) {
        // Moon Rabbit Garden: silvery lunar glow (brightest at night)
        const nightBoost = phase === 2 ? 1.5 : 0.7;
        const g = c.createRadialGradient(340, 110, 14, 340, 110, 250);
        g.addColorStop(0, `rgba(215, 206, 255, ${0.18 * boost * nightBoost})`);
        g.addColorStop(1, 'rgba(215, 206, 255, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(340, 110, 250, 0, Math.PI * 2);
        c.fill();
      } else if (areaId === 5 && restored) {
        // Forgotten Dream Amusement Park: warm festival carousel light once restored
        const g = c.createRadialGradient(360, 240, 20, 360, 240, 260);
        g.addColorStop(0, `rgba(255, 212, 162, ${0.18 * boost})`);
        g.addColorStop(0.6, `rgba(246, 170, 224, ${0.09 * boost})`);
        g.addColorStop(1, 'rgba(255, 212, 162, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(360, 240, 260, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 4. Active Magic Phenomena Luminous Halos
    for (const ph of phenomena) {
      const g = c.createRadialGradient(ph.x, ph.y, 10, ph.x, ph.y, ph.radius * 0.65);
      g.addColorStop(0, ph.lightColor || 'rgba(255, 232, 182, 0.22)');
      g.addColorStop(1, 'rgba(255, 232, 182, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(ph.x, ph.y, ph.radius * 0.65, 0, Math.PI * 2);
      c.fill();

      // Reuse official ui-fx-burst.webp softly at phenomenon core
      if (this.burstImg?.complete && this.burstImg.naturalWidth > 0) {
        c.save();
        c.globalAlpha = 0.24 * intensityScale;
        c.translate(ph.x, ph.y);
        if (!reducedMotion) c.rotate(simTime * 0.22);
        const s = 156;
        c.drawImage(this.burstImg, -s / 2, -s / 2, s, s);
        c.restore();
      }
    }

    c.restore();
  }

  _drawParticles(c) {
    const hasSparkle = this.sparkleImg?.complete && this.sparkleImg.naturalWidth > 0;
    for (const p of this.pool) {
      if (!p.alive) continue;
      const t = p.age / p.life;
      const fade = t < 0.2 ? t / 0.2 : t > 0.7 ? (1 - t) / 0.3 : 1;
      const alpha = Math.max(0, Math.min(1, p.alpha * fade));
      if (alpha <= 0.02) continue;

      c.save();
      c.globalAlpha = alpha;
      c.translate(p.x, p.y);
      c.rotate(p.rot);

      if (p.kind === 'sparkle' && hasSparkle) {
        const s = p.size * (0.8 + fade * 0.35);
        c.drawImage(this.sparkleImg, -s / 2, -s / 2, s, s);
      } else if (p.kind === 'bubble') {
        c.strokeStyle = p.color;
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.45)';
        c.beginPath();
        c.arc(-p.size * 0.14, -p.size * 0.14, p.size * 0.12, 0, Math.PI * 2);
        c.fill();
      } else if (p.kind === 'heart') {
        c.fillStyle = p.color;
        c.font = `bold ${Math.round(p.size)}px sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('♥', 0, 0);
      } else if (p.kind === 'note') {
        c.fillStyle = p.color;
        c.font = `bold ${Math.round(p.size)}px serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('♪', 0, 0);
      } else if (p.kind === 'crystal') {
        c.fillStyle = p.color;
        c.beginPath();
        c.moveTo(0, -p.size * 0.55);
        c.lineTo(p.size * 0.32, 0);
        c.lineTo(0, p.size * 0.55);
        c.lineTo(-p.size * 0.32, 0);
        c.closePath();
        c.fill();
      } else if (p.kind === 'petal') {
        c.fillStyle = p.color;
        c.beginPath();
        c.ellipse(0, 0, p.size * 0.42, p.size * 0.24, 0.3, 0, Math.PI * 2);
        c.fill();
      } else if (p.kind === 'cloud') {
        c.fillStyle = p.color;
        c.beginPath();
        c.ellipse(0, 0, p.size * 0.7, p.size * 0.34, 0, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(0, 0, p.size * 0.22, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }
}
