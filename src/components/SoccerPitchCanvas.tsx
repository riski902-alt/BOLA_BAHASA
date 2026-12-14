import { useEffect, useRef } from 'react';
import type { BallEvent, GamePhase, TeamId } from '../shared/types';

interface SoccerPitchCanvasProps {
  phase: GamePhase;
  lastBallEvent: BallEvent | null;
  lockedTeams: TeamId[];
  redScore: number;
  blueScore: number;
}

interface TrailPoint {
  x: number;
  y: number;
  z: number;
  alpha: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rotation: number;
  vRot: number;
}

interface ActiveShot {
  id: string;
  type: BallEvent['type'];
  team: TeamId | null;
  shooterName?: string;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  bounceX: number;
  bounceY: number;
  peakZ: number;
  startTime: number;
  durationMs: number;
}

function quadBezier(
  p0: number,
  p1: number,
  p2: number,
  t: number,
): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function SoccerPitchCanvas({
  phase,
  lastBallEvent,
  lockedTeams,
}: SoccerPitchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeShotRef = useRef<ActiveShot | null>(null);
  const lastEventIdRef = useRef<string | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const trailRef = useRef<TrailPoint[]>([]);
  const netDeformRef = useRef<{ left: number; right: number }>({
    left: 0,
    right: 0,
  });
  const calloutRef = useRef<{
    text: string;
    subtext: string;
    color: string;
    alpha: number;
    until: number;
  } | null>(null);
  const keeperDiveRef = useRef<{
    team: TeamId | null;
    dir: number;
    until: number;
  }>({ team: null, dir: 0, until: 0 });
  const impactTriggeredRef = useRef<string | null>(null);

  const phaseRef = useRef<GamePhase>(phase);
  const lockedRef = useRef<TeamId[]>(lockedTeams);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    lockedRef.current = lockedTeams;
  }, [lockedTeams]);

  // Trigger ball animation whenever lastBallEvent changes
  useEffect(() => {
    if (!lastBallEvent || lastBallEvent.id === lastEventIdRef.current) {
      return;
    }
    lastEventIdRef.current = lastBallEvent.id;
    trailRef.current = [];

    const now = performance.now();
    if (lastBallEvent.type === 'kickoff') {
      activeShotRef.current = {
        id: lastBallEvent.id,
        type: 'kickoff',
        team: null,
        startX: 0.5,
        startY: 0.16,
        ctrlX: 0.5,
        ctrlY: 0.35,
        endX: 0.5,
        endY: 0.5,
        bounceX: 0.5,
        bounceY: 0.5,
        peakZ: 28,
        startTime: now,
        durationMs: 650,
      };
      calloutRef.current = {
        text: 'KICKOFF!',
        subtext: 'Siap berebut bola',
        color: '#FBBF24',
        alpha: 1,
        until: now + 1150,
      };
      return;
    }

    const attackingRight = lastBallEvent.team === 'red';
    const startX = attackingRight ? 0.14 : 0.86;
    const startY = 0.5;

    if (lastBallEvent.type === 'goal') {
      const targetX = attackingRight ? 0.955 : 0.045;
      const targetY = 0.43 + Math.random() * 0.14;
      const ctrlX = 0.5;
      const ctrlY = targetY + (Math.random() > 0.5 ? -0.24 : 0.24);

      activeShotRef.current = {
        id: lastBallEvent.id,
        type: 'goal',
        team: lastBallEvent.team,
        shooterName: lastBallEvent.shooterName,
        startX,
        startY,
        ctrlX,
        ctrlY,
        endX: targetX,
        endY: targetY,
        bounceX: targetX,
        bounceY: targetY,
        peakZ: 38,
        startTime: now,
        durationMs: 620,
      };
      keeperDiveRef.current = {
        team: attackingRight ? 'blue' : 'red',
        dir: targetY < 0.5 ? 1 : -1,
        until: now + 750,
      };
    } else if (lastBallEvent.type === 'save') {
      const keeperX = attackingRight ? 0.905 : 0.095;
      const keeperY = 0.43 + Math.random() * 0.14;
      const ctrlX = 0.5;
      const ctrlY = keeperY + (Math.random() > 0.5 ? -0.18 : 0.18);
      const bounceX = attackingRight ? 0.72 : 0.28;
      const bounceY = keeperY > 0.5 ? 0.78 : 0.22;

      activeShotRef.current = {
        id: lastBallEvent.id,
        type: 'save',
        team: lastBallEvent.team,
        shooterName: lastBallEvent.shooterName,
        startX,
        startY,
        ctrlX,
        ctrlY,
        endX: keeperX,
        endY: keeperY,
        bounceX,
        bounceY,
        peakZ: 28,
        startTime: now,
        durationMs: 560,
      };
      keeperDiveRef.current = {
        team: attackingRight ? 'blue' : 'red',
        dir: keeperY < 0.5 ? -1 : 1,
        until: now + 750,
      };
    } else {
      const postX = attackingRight ? 0.925 : 0.075;
      const goTop = Math.random() > 0.5;
      const postY = goTop ? 0.35 : 0.65;
      const ctrlX = 0.5;
      const ctrlY = goTop ? 0.2 : 0.8;
      const bounceX = attackingRight ? 0.76 : 0.24;
      const bounceY = goTop ? 0.14 : 0.86;

      activeShotRef.current = {
        id: lastBallEvent.id,
        type: 'miss',
        team: lastBallEvent.team,
        shooterName: lastBallEvent.shooterName,
        startX,
        startY,
        ctrlX,
        ctrlY,
        endX: postX,
        endY: postY,
        bounceX,
        bounceY,
        peakZ: 30,
        startTime: now,
        durationMs: 560,
      };
    }
  }, [lastBallEvent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let bgCanvas: HTMLCanvasElement | null = null;

    const buildStaticPitchCache = (w: number, h: number, dpr: number) => {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (!octx) return null;

      const padX = Math.max(24 * dpr, w * 0.055);
      const padY = Math.max(16 * dpr, h * 0.08);
      const pitchX = padX;
      const pitchY = padY;
      const pitchW = w - padX * 2;
      const pitchH = h - padY * 2;

      octx.fillStyle = '#260713';
      octx.fillRect(0, 0, w, h);

      const stripeCount = 10;
      const stripeW = pitchW / stripeCount;
      for (let i = 0; i < stripeCount; i += 1) {
        octx.fillStyle = i % 2 === 0 ? '#6D1533' : '#7E193C';
        octx.fillRect(pitchX + i * stripeW, pitchY, stripeW + 1, pitchH);
      }

      const turfGlow = octx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        pitchH * 0.1,
        w * 0.5,
        h * 0.5,
        pitchW * 0.65,
      );
      turfGlow.addColorStop(0, 'rgba(255, 240, 245, 0.11)');
      turfGlow.addColorStop(1, 'rgba(38, 7, 19, 0.35)');
      octx.fillStyle = turfGlow;
      octx.fillRect(pitchX, pitchY, pitchW, pitchH);

      octx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      octx.lineWidth = Math.max(1.5, 2 * dpr);
      octx.strokeRect(pitchX, pitchY, pitchW, pitchH);

      const midX = pitchX + pitchW / 2;
      const midY = pitchY + pitchH / 2;
      octx.beginPath();
      octx.moveTo(midX, pitchY);
      octx.lineTo(midX, pitchY + pitchH);
      octx.stroke();

      const centerR = Math.min(pitchW, pitchH) * 0.18;
      octx.beginPath();
      octx.arc(midX, midY, centerR, 0, Math.PI * 2);
      octx.stroke();

      octx.beginPath();
      octx.arc(midX, midY, 3.5 * dpr, 0, Math.PI * 2);
      octx.fillStyle = '#FFFFFF';
      octx.fill();

      const penW = pitchW * 0.145;
      const penH = pitchH * 0.56;
      const penTop = midY - penH / 2;
      octx.strokeRect(pitchX, penTop, penW, penH);
      octx.strokeRect(pitchX + pitchW - penW, penTop, penW, penH);

      const gaW = pitchW * 0.055;
      const gaH = pitchH * 0.34;
      const gaTop = midY - gaH / 2;
      octx.strokeRect(pitchX, gaTop, gaW, gaH);
      octx.strokeRect(pitchX + pitchW - gaW, gaTop, gaW, gaH);

      octx.font = `700 ${Math.round(10 * dpr)}px "Plus Jakarta Sans", sans-serif`;
      octx.fillStyle = 'rgba(248, 113, 113, 0.95)';
      octx.textAlign = 'left';
      octx.fillText('GAWANG NEXUS', pitchX, pitchY - 5 * dpr);
      octx.fillStyle = 'rgba(96, 165, 250, 0.95)';
      octx.textAlign = 'right';
      octx.fillText('GAWANG GENIUS', pitchX + pitchW, pitchY - 5 * dpr);

      return off;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(200, Math.floor(rect.height * dpr));
      bgCanvas = buildStaticPitchCache(canvas.width, canvas.height, dpr);
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    const spawnBurst = (
      x: number,
      y: number,
      colors: string[],
      count: number,
    ) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 5.2;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 4.5,
          color: colors[i % colors.length],
          alpha: 1,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
        });
      }
    };

    const drawSoccerBall = (
      bx: number,
      by: number,
      radius: number,
      zHeight: number,
      spin: number,
    ) => {
      const shadowScale = Math.max(0.45, 1 - zHeight / 70);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        bx,
        by + radius * 0.72,
        radius * 0.95 * shadowScale,
        radius * 0.42 * shadowScale,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = `rgba(0, 0, 0, ${0.32 * shadowScale})`;
      ctx.fill();
      ctx.restore();

      const drawY = by - zHeight;
      const drawR = radius * (1 + zHeight / 150);

      ctx.save();
      ctx.translate(bx, drawY);
      ctx.rotate(spin);

      const grad = ctx.createRadialGradient(
        -drawR * 0.3,
        -drawR * 0.3,
        drawR * 0.1,
        0,
        0,
        drawR,
      );
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.75, '#E2E8F0');
      grad.addColorStop(1, '#94A3B8');

      ctx.beginPath();
      ctx.arc(0, 0, drawR, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#1E293B';
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const px = Math.cos(a) * drawR * 0.42;
        const py = Math.sin(a) * drawR * 0.42;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i += 1) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * drawR * 0.42, Math.sin(a) * drawR * 0.42);
        ctx.lineTo(Math.cos(a) * drawR * 0.92, Math.sin(a) * drawR * 0.92);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawPlayer = (
      px: number,
      py: number,
      team: TeamId,
      num: string,
      isKicking: boolean,
      isLocked: boolean,
      t: number,
    ) => {
      const bob = Math.sin(t * 0.005 + (team === 'red' ? 0 : 2)) * 2.2;
      const bodyColor = team === 'red' ? '#DC2626' : '#2563EB';
      const rimColor = '#FFFFFF';

      ctx.save();
      ctx.translate(px, py + bob);
      if (isLocked) {
        ctx.globalAlpha = 0.6;
      }

      ctx.beginPath();
      ctx.ellipse(0, 14, 13, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(42, 8, 30, 0.42)';
      ctx.fill();

      if (isKicking) {
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.95)';
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
      ctx.fillStyle = bodyColor;
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = rimColor;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(num, 0, 0.5);
      ctx.restore();
    };

    const render = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      ctx.save();
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0);
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      const padX = Math.max(24 * dpr, w * 0.055);
      const padY = Math.max(16 * dpr, h * 0.08);
      const pitchX = padX;
      const pitchY = padY;
      const pitchW = w - padX * 2;
      const pitchH = h - padY * 2;
      const midX = pitchX + pitchW / 2;
      const midY = pitchY + pitchH / 2;

      const goalDepth = Math.max(16 * dpr, padX * 0.58);
      const goalH = pitchH * 0.32;
      const goalTop = midY - goalH / 2;
      const goalBot = midY + goalH / 2;

      netDeformRef.current.left *= 0.9;
      netDeformRef.current.right *= 0.9;

      const leftBulge = netDeformRef.current.left;
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.beginPath();
      ctx.moveTo(pitchX, goalTop);
      ctx.quadraticCurveTo(
        pitchX - goalDepth - leftBulge,
        midY,
        pitchX - goalDepth,
        goalTop,
      );
      ctx.lineTo(pitchX - goalDepth - leftBulge * 0.7, midY);
      ctx.lineTo(pitchX - goalDepth, goalBot);
      ctx.lineTo(pitchX, goalBot);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1 * dpr;
      for (let i = 1; i < 6; i += 1) {
        const ny = goalTop + (goalH * i) / 6;
        ctx.beginPath();
        ctx.moveTo(pitchX, ny);
        ctx.lineTo(pitchX - goalDepth - leftBulge * 0.65, ny);
        ctx.stroke();
      }
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3 * dpr;
      ctx.beginPath();
      ctx.moveTo(pitchX, goalTop);
      ctx.lineTo(pitchX - goalDepth, goalTop);
      ctx.lineTo(pitchX - goalDepth - leftBulge * 0.5, midY);
      ctx.lineTo(pitchX - goalDepth, goalBot);
      ctx.lineTo(pitchX, goalBot);
      ctx.stroke();
      ctx.restore();

      const rightBulge = netDeformRef.current.right;
      ctx.save();
      ctx.fillStyle = 'rgba(59, 130, 246, 0.14)';
      ctx.beginPath();
      ctx.moveTo(pitchX + pitchW, goalTop);
      ctx.lineTo(pitchX + pitchW + goalDepth, goalTop);
      ctx.lineTo(pitchX + pitchW + goalDepth + rightBulge * 0.7, midY);
      ctx.lineTo(pitchX + pitchW + goalDepth, goalBot);
      ctx.lineTo(pitchX + pitchW, goalBot);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1 * dpr;
      for (let i = 1; i < 6; i += 1) {
        const ny = goalTop + (goalH * i) / 6;
        ctx.beginPath();
        ctx.moveTo(pitchX + pitchW, ny);
        ctx.lineTo(pitchX + pitchW + goalDepth + rightBulge * 0.65, ny);
        ctx.stroke();
      }
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3 * dpr;
      ctx.beginPath();
      ctx.moveTo(pitchX + pitchW, goalTop);
      ctx.lineTo(pitchX + pitchW + goalDepth, goalTop);
      ctx.lineTo(pitchX + pitchW + goalDepth + rightBulge * 0.5, midY);
      ctx.lineTo(pitchX + pitchW + goalDepth, goalBot);
      ctx.lineTo(pitchX + pitchW, goalBot);
      ctx.stroke();
      ctx.restore();

      // ONLY TWO PLAYERS ON THE PITCH: 1 at Gawang Nexus (left), 1 at Gawang Genius (right)
      ctx.save();
      const shot = activeShotRef.current;
      const redShooting =
        shot && shot.team === 'red' && now - shot.startTime < 450;
      const blueShooting =
        shot && shot.team === 'blue' && now - shot.startTime < 450;

      const dive = keeperDiveRef.current;
      const redDiveOffset =
        dive.team === 'red' && now < dive.until ? dive.dir * 26 * dpr : 0;
      const blueDiveOffset =
        dive.team === 'blue' && now < dive.until ? dive.dir * 26 * dpr : 0;

      const redLocked = lockedRef.current.includes('red');
      const blueLocked = lockedRef.current.includes('blue');

      const drawScaledPlayer = (
        nx: number,
        ny: number,
        team: TeamId,
        num: string,
        isKicking: boolean,
        isLocked: boolean,
        yOffset = 0,
      ) => {
        const px = pitchX + nx * pitchW;
        const py = pitchY + ny * pitchH + yOffset;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(dpr, dpr);
        ctx.translate(-px, -py);
        drawPlayer(px, py, team, num, isKicking, isLocked, now);
        ctx.restore();
      };

      drawScaledPlayer(
        redShooting ? 0.145 : 0.085,
        0.5,
        'red',
        'N',
        Boolean(redShooting),
        redLocked,
        redDiveOffset,
      );

      drawScaledPlayer(
        blueShooting ? 0.855 : 0.915,
        0.5,
        'blue',
        'G',
        Boolean(blueShooting),
        blueLocked,
        blueDiveOffset,
      );
      ctx.restore();

      let ballNX = 0.5;
      let ballNY = 0.5;
      let ballZ = 0;
      let ballSpin = now * 0.0012;

      if (shot) {
        const elapsed = now - shot.startTime;
        const tRaw = Math.min(1, elapsed / shot.durationMs);
        const t = easeOutCubic(tRaw);

        if (tRaw < 1) {
          ballNX = quadBezier(shot.startX, shot.ctrlX, shot.endX, t);
          ballNY = quadBezier(shot.startY, shot.ctrlY, shot.endY, t);
          ballZ = Math.sin(t * Math.PI) * shot.peakZ * dpr;
          ballSpin = now * 0.024;

          const bx = pitchX + ballNX * pitchW;
          const by = pitchY + ballNY * pitchH;
          const trailColor =
            shot.team === 'red'
              ? 'rgba(248, 113, 113, 0.85)'
              : shot.team === 'blue'
                ? 'rgba(96, 165, 250, 0.85)'
                : 'rgba(251, 191, 36, 0.8)';

          trailRef.current.push({
            x: bx,
            y: by - ballZ,
            z: ballZ,
            alpha: 0.75,
            color: trailColor,
          });
        } else {
          if (impactTriggeredRef.current !== shot.id) {
            impactTriggeredRef.current = shot.id;
            const impactX = pitchX + shot.endX * pitchW;
            const impactY = pitchY + shot.endY * pitchH;

            if (shot.type === 'goal') {
              if (shot.team === 'red') {
                netDeformRef.current.right = 24 * dpr;
              } else {
                netDeformRef.current.left = 24 * dpr;
              }
              const colors =
                shot.team === 'red'
                  ? ['#EF4444', '#FBBF24', '#FFFFFF', '#F87171']
                  : ['#3B82F6', '#FBBF24', '#FFFFFF', '#60A5FA'];
              spawnBurst(impactX, impactY, colors, 42);
              const teamTitle = shot.team === 'red' ? 'TIM NEXUS' : 'TIM GENIUS';
              calloutRef.current = {
                text: `GOL ${teamTitle}!`,
                subtext: shot.shooterName
                  ? `${shot.shooterName} membobol gawang!`
                  : 'Tendangan tepat sasaran!',
                color: shot.team === 'red' ? '#F87171' : '#60A5FA',
                alpha: 1,
                until: now + 1100,
              };
            } else if (shot.type === 'save') {
              spawnBurst(impactX, impactY, ['#FFFFFF', '#FBBF24'], 16);
              calloutRef.current = {
                text: 'DITEPIS!',
                subtext: 'Jawaban salah — Bola ditepis di depan gawang!',
                color: '#FBBF24',
                alpha: 1,
                until: now + 950,
              };
            } else if (shot.type === 'miss') {
              spawnBurst(impactX, impactY, ['#F59E0B', '#CBD5E1'], 16);
              calloutRef.current = {
                text: 'MELENCENG!',
                subtext: 'Jawaban salah — Bola membentur tiang!',
                color: '#FB923C',
                alpha: 1,
                until: now + 950,
              };
            }
          }

          if (shot.type === 'goal' || shot.type === 'kickoff') {
            ballNX = shot.endX;
            ballNY = shot.endY;
            ballZ = 0;
            ballSpin = 0;
          } else {
            const postT = Math.min(1, (elapsed - shot.durationMs) / 550);
            const easePost = easeOutCubic(postT);
            ballNX = shot.endX + (shot.bounceX - shot.endX) * easePost;
            ballNY = shot.endY + (shot.bounceY - shot.endY) * easePost;
            ballZ = Math.sin(postT * Math.PI) * 14 * dpr;
            ballSpin = postT < 1 ? now * 0.015 : 0;
          }
        }
      } else if (phaseRef.current === 'question') {
        ballNX = 0.5 + Math.sin(now * 0.002) * 0.006;
        ballNY = 0.5 + Math.cos(now * 0.0024) * 0.006;
      }

      for (let i = trailRef.current.length - 1; i >= 0; i -= 1) {
        const pt = trailRef.current[i];
        pt.alpha -= 0.045;
        if (pt.alpha <= 0) {
          trailRef.current.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (4 + pt.alpha * 5) * dpr, 0, Math.PI * 2);
        ctx.fillStyle = pt.color.replace(/[\d.]+\)$/, `${pt.alpha * 0.5})`);
        ctx.fill();
      }

      drawSoccerBall(
        pitchX + ballNX * pitchW,
        pitchY + ballNY * pitchH,
        10.5 * dpr,
        ballZ,
        ballSpin,
      );

      for (let i = particlesRef.current.length - 1; i >= 0; i -= 1) {
        const p = particlesRef.current[i];
        p.x += p.vx * dpr;
        p.y += p.vy * dpr;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.rotation += p.vRot;
        p.alpha -= 0.018;
        if (p.alpha <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(
          -p.size * 0.5 * dpr,
          -p.size * 0.35 * dpr,
          p.size * dpr,
          p.size * 0.7 * dpr,
        );
        ctx.restore();
      }

      const callout = calloutRef.current;
      if (callout && now < callout.until) {
        const remaining = callout.until - now;
        const alpha = remaining < 300 ? remaining / 300 : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(38, 7, 19, 0.92)';
        const boxW = Math.min(pitchW * 0.68, 320 * dpr);
        const boxH = 54 * dpr;
        const boxX = midX - boxW / 2;
        const boxY = midY - boxH / 2;

        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 10 * dpr);
        ctx.fill();
        ctx.lineWidth = 1.5 * dpr;
        ctx.strokeStyle = callout.color;
        ctx.stroke();

        ctx.fillStyle = callout.color;
        ctx.font = `800 ${Math.round(20 * dpr)}px "Bricolage Grotesque", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(callout.text, midX, midY - 8 * dpr);

        ctx.fillStyle = '#FFE4EC';
        ctx.font = `500 ${Math.round(11 * dpr)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(callout.subtext, midX, midY + 13 * dpr);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="relative w-full h-56 sm:h-64 lg:h-72 rounded-xl overflow-hidden border-2 border-[#9F2449]/75 bg-[#260713] shadow-lg shadow-black/40">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        aria-label="Lapangan sepak bola animasi bertema warna burgundy pertandingan tata bahasa"
      />
    </div>
  );
}
