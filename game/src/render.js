// Starlight Cartographer — all drawing: the starfield, the burning star, the seven
// worlds, the skiff, the asteroids, the HUD with its fuel, hull, survey data and
// discovery log, and the title, pause and mission-end screens.

import { CANISTER, FIELD, FLARE, PALETTE, SHIP, STAR, STATION } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function formatTime(seconds) {
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, fraction, colour, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fraction < 0.25 ? '#e5534b' : colour;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, fraction))), h - 2);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 9);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 9);
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(state) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of state.nebulae) {
      const g = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      g.addColorStop(0, nebula.colour);
      g.addColorStop(1, 'rgba(5,7,15,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = g;
      ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }
    ctx.globalAlpha = 1;
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * 1.7 + star.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#dfe8ff';
      ctx.fillRect(star.x, star.y, star.r, star.r);
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(state) {
    // Orbit rings, one per world, faint guides across the sector.
    ctx.strokeStyle = 'rgba(120,150,200,0.16)';
    ctx.lineWidth = 1;
    for (const planet of state.planets) {
      ctx.beginPath();
      ctx.arc(STAR.x, STAR.y, planet.orbit, 0, Math.PI * 2);
      ctx.stroke();
    }
    const burning = state.flare.phase === 'burn';
    const warning = state.flare.phase === 'warn';
    const glowR = burning ? STAR.radius + 90 : STAR.radius + 46;
    const glow = ctx.createRadialGradient(STAR.x, STAR.y, STAR.radius * 0.4, STAR.x, STAR.y, glowR);
    glow.addColorStop(0, burning ? 'rgba(255,150,60,0.85)' : 'rgba(255,214,120,0.75)');
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, glowR, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(STAR.x - 10, STAR.y - 12, 4, STAR.x, STAR.y, STAR.radius);
    body.addColorStop(0, '#fff6d8');
    body.addColorStop(0.6, '#ffd76a');
    body.addColorStop(1, '#f08c1e');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, STAR.radius, 0, Math.PI * 2);
    ctx.fill();
    if (burning || warning) {
      // Flare arcs licking out of the star.
      ctx.strokeStyle = burning ? 'rgba(255,120,40,0.9)' : 'rgba(255,190,90,0.7)';
      ctx.lineWidth = burning ? 5 : 3;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + state.time * 0.7;
        const r1 = STAR.radius + 4;
        const r2 = STAR.radius + (burning ? 66 : 34) + Math.sin(state.time * 3 + i * 2) * 8;
        ctx.beginPath();
        ctx.moveTo(STAR.x + Math.cos(a) * r1, STAR.y + Math.sin(a) * r1);
        ctx.quadraticCurveTo(
          STAR.x + Math.cos(a + 0.25) * (r2 + 20), STAR.y + Math.sin(a + 0.25) * (r2 + 20),
          STAR.x + Math.cos(a + 0.5) * r2, STAR.y + Math.sin(a + 0.5) * r2,
        );
        ctx.stroke();
      }
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('HELIOS PRIME', STAR.x, STAR.y + STAR.radius + 8);
  }

  function drawPlanet(ctx, planet, state) {
    const g = ctx.createRadialGradient(planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.4, planet.radius * 0.1, planet.x, planet.y, planet.radius);
    g.addColorStop(0, planet.colour);
    g.addColorStop(1, planet.deep);
    if (planet.ringed) {
      ctx.strokeStyle = 'rgba(200,230,220,0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(planet.x, planet.y, planet.radius * 1.7, planet.radius * 0.45, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = planet.deep;
    for (const spot of planet.spots) {
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(planet.x + Math.cos(spot.a) * spot.d * planet.radius, planet.y + Math.sin(spot.a) * spot.d * planet.radius, spot.r * planet.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = planet.charted ? '#7ee0d2' : 'rgba(180,200,230,0.35)';
    ctx.lineWidth = planet.charted ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 2, 0, Math.PI * 2);
    ctx.stroke();
    if (planet.scanProgress > 0 && !planet.charted) {
      ctx.strokeStyle = PALETTE.scan;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.radius + 9, -Math.PI / 2, -Math.PI / 2 + planet.scanProgress * Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(planet.name.toUpperCase(), planet.x, planet.y - planet.radius - 6);
    ctx.fillStyle = planet.charted ? '#7ee0d2' : PALETTE.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(planet.charted ? '✓ CHARTED' : `UNCHARTED · ${planet.value} DATA`, planet.x, planet.y + planet.radius + 16);
  }

  function drawStation(ctx, state) {
    const x = STATION.x;
    const y = STATION.y;
    ctx.strokeStyle = '#8fb7e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, STATION.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#22365c';
    ctx.beginPath();
    ctx.arc(x, y, STATION.radius - 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8fb7e8';
    ctx.beginPath();
    ctx.moveTo(x - STATION.radius - 16, y);
    ctx.lineTo(x + STATION.radius + 16, y);
    ctx.stroke();
    if (state.docked) {
      ctx.strokeStyle = 'rgba(126,224,210,0.8)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(x, y, STATION.dockRange, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('BEACON STATION', x, y - STATION.radius - 6);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('DOCK HERE TO REFUEL', x, y + STATION.radius + 6);
  }

  function drawAsteroid(ctx, rock) {
    ctx.fillStyle = '#6b5a4e';
    ctx.strokeStyle = '#8a7568';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < rock.verts.length; i += 1) {
      const a = rock.rot + (i / rock.verts.length) * Math.PI * 2;
      const r = rock.r * rock.verts[i];
      const px = rock.x + Math.cos(a) * r;
      const py = rock.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawCanister(ctx, can, time) {
    const bob = Math.sin(can.bob) * 3;
    const pulse = 0.6 + 0.4 * Math.sin(time * 3 + can.bob);
    ctx.save();
    ctx.translate(can.x, can.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.globalAlpha = 0.5 + 0.5 * pulse;
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(-3.5, -3.5, 7, 7);
    ctx.restore();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('He-3', can.x, can.y + bob + 12);
  }

  function drawShip(ctx, state) {
    const ship = state.ship;
    if (ship.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) return;
    // A soft halo, so the skiff reads as the hero of the frame at a glance.
    const halo = ctx.createRadialGradient(ship.x, ship.y, 4, ship.x, ship.y, SHIP.radius + 26);
    halo.addColorStop(0, 'rgba(126,200,247,0.30)');
    halo.addColorStop(1, 'rgba(126,200,247,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, SHIP.radius + 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flick = 20 + Math.sin(state.time * 40) * 6;
      const flame = ctx.createLinearGradient(-SHIP.radius, 0, -SHIP.radius - flick, 0);
      flame.addColorStop(0, '#ffd76a');
      flame.addColorStop(1, 'rgba(240,140,30,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-SHIP.radius + 2, -5);
      ctx.lineTo(-SHIP.radius - flick, 0);
      ctx.lineTo(-SHIP.radius + 2, 5);
      ctx.closePath();
      ctx.fill();
    }
    const hull = ctx.createLinearGradient(0, -SHIP.radius, 0, SHIP.radius);
    hull.addColorStop(0, '#dfe8ff');
    hull.addColorStop(1, '#7d9cc9');
    ctx.fillStyle = hull;
    ctx.strokeStyle = '#2b3d63';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(SHIP.radius + 6, 0);
    ctx.lineTo(-SHIP.radius, -9);
    ctx.lineTo(-SHIP.radius + 5, 0);
    ctx.lineTo(-SHIP.radius, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2b6cb0';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Scan beam while the scanner runs.
    const near = state.scanTarget;
    if (near) {
      ctx.strokeStyle = 'rgba(126,224,210,0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(near.x, near.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // The nav target, set by clicking the sector.
    if (state.target) {
      ctx.strokeStyle = 'rgba(242,201,76,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.target.x, state.target.y, 10 + Math.sin(state.time * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(state.target.x - 16, state.target.y);
      ctx.lineTo(state.target.x - 6, state.target.y);
      ctx.moveTo(state.target.x + 6, state.target.y);
      ctx.lineTo(state.target.x + 16, state.target.y);
      ctx.moveTo(state.target.x, state.target.y - 16);
      ctx.lineTo(state.target.x, state.target.y - 6);
      ctx.moveTo(state.target.x, state.target.y + 6);
      ctx.lineTo(state.target.x, state.target.y + 16);
      ctx.stroke();
    }
  }

  function drawParticles(ctx, state) {
    for (const p of state.particles) {
      ctx.globalAlpha = 1 - p.life / p.maxLife;
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(ctx, state) {
    drawPanel(ctx, 12, 12, 300, 64);
    bar(ctx, 26, 34, 130, 12, state.ship.fuel / 100, PALETTE.fuel, 'FUEL', `${Math.round(state.ship.fuel)}`);
    bar(ctx, 172, 34, 126, 12, state.ship.hull / 100, PALETTE.hull, 'HULL', `${Math.round(state.ship.hull)}`);
    drawPanel(ctx, 330, 12, 260, 64);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SURVEY DATA', 346, 30);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(String(state.data), 346, 56);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('WORLDS', 574, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`${state.charted} / ${state.planets.length}`, 574, 56);
    drawPanel(ctx, 608, 12, 150, 64);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MISSION TIME', 622, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(formatTime(state.time), 622, 56);

    // Discovery log, bottom-left: what was found, newest last.
    const logLines = [];
    ctx.font = '13px system-ui, sans-serif';
    for (const entry of state.log) logLines.push(...wrapText(ctx, entry, 330));
    const shown = logLines.slice(-5);
    const logH = 26 + shown.length * 17;
    drawPanel(ctx, 12, FIELD.height - logH - 12, 360, logH);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('DISCOVERY LOG', 24, FIELD.height - logH - 12 + 8);
    ctx.fillStyle = PALETTE.log;
    ctx.font = '13px system-ui, sans-serif';
    shown.forEach((line, i) => {
      ctx.fillText(line, 24, FIELD.height - logH - 12 + 28 + i * 17);
    });

    // Controls hint, bottom-right.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('WASD / arrows thrust · hold E to scan · click to set course · P pause · M mute', FIELD.width - 12, FIELD.height - 12);

    if (state.flare.phase === 'warn') {
      ctx.fillStyle = '#ffb347';
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('⚠ SOLAR FLARE INCOMING — KEEP CLEAR OF THE STAR ⚠', FIELD.width / 2, 88);
    } else if (state.flare.phase === 'burn') {
      ctx.fillStyle = '#ff7a45';
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('☀ SOLAR FLARE BURNING ☀', FIELD.width / 2, 88);
    }
  }

  function overlay(ctx, title, lines, accent) {
    ctx.fillStyle = 'rgba(4,6,12,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // A dark panel behind the words, so the title stays readable over the star.
    const panelTop = 178;
    const panelBottom = 310 + lines.length * 28 + 18;
    ctx.fillStyle = 'rgba(4,6,12,0.55)';
    ctx.fillRect(FIELD.width / 2 - 470, panelTop, 940, panelBottom - panelTop);
    ctx.strokeStyle = 'rgba(120,150,200,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(FIELD.width / 2 - 470 + 0.5, panelTop + 0.5, 940, panelBottom - panelTop);
    ctx.fillStyle = accent;
    ctx.font = '700 58px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '17px system-ui, sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, FIELD.width / 2, 310 + i * 28);
    });
  }

  function draw(state, screen, best) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

    drawSky(state);
    drawStar(state);
    for (const planet of state.planets) drawPlanet(ctx, planet, state);
    drawStation(ctx, state);
    for (const can of state.canisters) if (can.active) drawCanister(ctx, can, state.time);
    for (const rock of state.asteroids) drawAsteroid(ctx, rock);
    drawParticles(ctx, state);
    if (screen !== SCREEN_TITLE) drawShip(ctx, state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, state);

    if (screen === SCREEN_TITLE) {
      overlay(ctx, 'STARLIGHT CARTOGRAPHER', [
        'Pilot the survey skiff across the Helios sector.',
        'Chart all seven worlds, harvest Helium-3, mind your fuel —',
        'and keep clear of the rocks and the burning star.',
        '',
        'WASD / arrows to thrust · hold E near a world to scan it',
        'Click the sector to set a course · dock at Beacon Station to refuel',
        '',
        'Press SPACE or click to launch',
      ], '#7ec8f7');
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      if (best > 0) ctx.fillText(`Best survey yet: ${best} data`, FIELD.width / 2, 560);
    } else if (screen === SCREEN_PAUSED) {
      overlay(ctx, 'PAUSED', ['The sector waits. Press P or SPACE to fly on.'], PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      if (state.over === 'won') {
        overlay(ctx, 'SECTOR CHARTED', [
          `All seven worlds mapped in ${formatTime(state.time)} — ${state.data} survey data.`,
          `Best survey yet: ${Math.max(best, state.data)} data.`,
          '',
          'Press SPACE or click to fly the sector again',
        ], '#7ee0d2');
      } else if (state.over === 'fuel') {
        overlay(ctx, 'OUT OF FUEL', [
          'The skiff drifts, dark and silent, between the worlds.',
          `Survey data gathered: ${state.data} · Worlds charted: ${state.charted} / 7`,
          '',
          'Press SPACE or click to try again',
        ], '#e5534b');
      } else {
        overlay(ctx, 'HULL DESTROYED', [
          'The skiff broke apart among the rocks of the Helios sector.',
          `Survey data gathered: ${state.data} · Worlds charted: ${state.charted} / 7`,
          '',
          'Press SPACE or click to try again',
        ], '#e5534b');
      }
    }
  }

  return { draw };
}
