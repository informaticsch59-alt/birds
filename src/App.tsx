import { useEffect, useRef, useState, useCallback } from 'react';

// ===================== TYPES =====================
interface Vec2 { x: number; y: number; }

interface BirdData {
  x: number; y: number;
  vx: number; vy: number;
  radius: number;
  type: 'red' | 'yellow' | 'blue';
  alive: boolean;
  launched: boolean;
  rotation: number;
  trail: { x: number; y: number; alpha: number }[];
}

interface PigData {
  x: number; y: number;
  size: 'small' | 'medium' | 'large';
  radius: number;
  health: number;
  maxHealth: number;
  alive: boolean;
  vx: number; vy: number;
  rotation: number;
  damageState: number;
}

interface BlockData {
  x: number; y: number;
  w: number; h: number;
  type: 'wood' | 'stone' | 'ice';
  health: number;
  maxHealth: number;
  alive: boolean;
  vx: number; vy: number;
  rotation: number;
  angularVel: number;
}

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
}

interface Debris {
  x: number; y: number;
  vx: number; vy: number;
  w: number; h: number;
  color: string;
  rotation: number;
  angularVel: number;
  alpha: number;
  life: number;
}

interface Star {
  x: number; y: number;
  size: number;
  twinkle: number;
}

interface LevelDef {
  birds: ('red' | 'yellow' | 'blue')[];
  pigs: { x: number; y: number; size: 'small' | 'medium' | 'large' }[];
  blocks: { x: number; y: number; w: number; h: number; type: 'wood' | 'stone' | 'ice' }[];
}

// ===================== CONSTANTS =====================
const W = 1200;
const H = 600;
const GRAVITY = 0.4;
const FRICTION = 0.99;
const BOUNCE = 0.4;
const GROUND_Y = H - 60;
const SLINGSHOT: Vec2 = { x: 150, y: GROUND_Y - 80 };
const MAX_PULL = 100;

const BIRD_COLORS: Record<string, { body: string; dark: string; belly: string }> = {
  red: { body: '#e74c3c', dark: '#c0392b', belly: '#f5b7b1' },
  yellow: { body: '#f39c12', dark: '#e67e22', belly: '#fdebd0' },
  blue: { body: '#3498db', dark: '#2980b9', belly: '#aed6f1' },
};

// ===================== LEVELS =====================
const levels: LevelDef[] = [
  {
    birds: ['red', 'red', 'red'],
    pigs: [{ x: 800, y: GROUND_Y - 22, size: 'medium' }],
    blocks: [
      { x: 760, y: GROUND_Y - 60, w: 20, h: 80, type: 'wood' },
      { x: 840, y: GROUND_Y - 60, w: 20, h: 80, type: 'wood' },
      { x: 800, y: GROUND_Y - 110, w: 100, h: 15, type: 'wood' },
    ],
  },
  {
    birds: ['red', 'yellow', 'red'],
    pigs: [
      { x: 850, y: GROUND_Y - 22, size: 'medium' },
      { x: 850, y: GROUND_Y - 140, size: 'small' },
    ],
    blocks: [
      { x: 810, y: GROUND_Y - 60, w: 20, h: 80, type: 'wood' },
      { x: 890, y: GROUND_Y - 60, w: 20, h: 80, type: 'wood' },
      { x: 850, y: GROUND_Y - 110, w: 100, h: 15, type: 'wood' },
      { x: 820, y: GROUND_Y - 160, w: 20, h: 60, type: 'wood' },
      { x: 880, y: GROUND_Y - 160, w: 20, h: 60, type: 'wood' },
      { x: 850, y: GROUND_Y - 200, w: 80, h: 15, type: 'wood' },
    ],
  },
  {
    birds: ['red', 'red', 'yellow', 'blue'],
    pigs: [
      { x: 750, y: GROUND_Y - 22, size: 'small' },
      { x: 900, y: GROUND_Y - 22, size: 'medium' },
      { x: 825, y: GROUND_Y - 145, size: 'large' },
    ],
    blocks: [
      { x: 710, y: GROUND_Y - 60, w: 20, h: 80, type: 'stone' },
      { x: 790, y: GROUND_Y - 60, w: 20, h: 80, type: 'wood' },
      { x: 750, y: GROUND_Y - 110, w: 100, h: 15, type: 'wood' },
      { x: 860, y: GROUND_Y - 60, w: 20, h: 80, type: 'wood' },
      { x: 940, y: GROUND_Y - 60, w: 20, h: 80, type: 'stone' },
      { x: 900, y: GROUND_Y - 110, w: 100, h: 15, type: 'wood' },
      { x: 790, y: GROUND_Y - 150, w: 20, h: 60, type: 'stone' },
      { x: 860, y: GROUND_Y - 150, w: 20, h: 60, type: 'stone' },
      { x: 825, y: GROUND_Y - 190, w: 100, h: 15, type: 'stone' },
      { x: 750, y: GROUND_Y - 130, w: 15, h: 30, type: 'ice' },
      { x: 900, y: GROUND_Y - 130, w: 15, h: 30, type: 'ice' },
    ],
  },
  {
    birds: ['red', 'yellow', 'blue', 'red'],
    pigs: [
      { x: 700, y: GROUND_Y - 22, size: 'small' },
      { x: 800, y: GROUND_Y - 22, size: 'medium' },
      { x: 900, y: GROUND_Y - 22, size: 'small' },
      { x: 800, y: GROUND_Y - 170, size: 'large' },
    ],
    blocks: [
      { x: 670, y: GROUND_Y - 50, w: 15, h: 60, type: 'ice' },
      { x: 730, y: GROUND_Y - 50, w: 15, h: 60, type: 'ice' },
      { x: 700, y: GROUND_Y - 90, w: 80, h: 12, type: 'wood' },
      { x: 760, y: GROUND_Y - 60, w: 20, h: 80, type: 'wood' },
      { x: 840, y: GROUND_Y - 60, w: 20, h: 80, type: 'wood' },
      { x: 800, y: GROUND_Y - 110, w: 100, h: 15, type: 'stone' },
      { x: 770, y: GROUND_Y - 155, w: 20, h: 60, type: 'wood' },
      { x: 830, y: GROUND_Y - 155, w: 20, h: 60, type: 'wood' },
      { x: 800, y: GROUND_Y - 195, w: 80, h: 15, type: 'stone' },
      { x: 870, y: GROUND_Y - 50, w: 15, h: 60, type: 'ice' },
      { x: 930, y: GROUND_Y - 50, w: 15, h: 60, type: 'ice' },
      { x: 900, y: GROUND_Y - 90, w: 80, h: 12, type: 'wood' },
    ],
  },
  {
    birds: ['red', 'yellow', 'red', 'blue', 'yellow'],
    pigs: [
      { x: 650, y: GROUND_Y - 22, size: 'small' },
      { x: 750, y: GROUND_Y - 22, size: 'medium' },
      { x: 850, y: GROUND_Y - 22, size: 'medium' },
      { x: 950, y: GROUND_Y - 22, size: 'small' },
      { x: 800, y: GROUND_Y - 200, size: 'large' },
    ],
    blocks: [
      { x: 650, y: GROUND_Y - 10, w: 80, h: 15, type: 'stone' },
      { x: 950, y: GROUND_Y - 10, w: 80, h: 15, type: 'stone' },
      { x: 620, y: GROUND_Y - 55, w: 15, h: 70, type: 'wood' },
      { x: 680, y: GROUND_Y - 55, w: 15, h: 70, type: 'wood' },
      { x: 650, y: GROUND_Y - 100, w: 80, h: 12, type: 'wood' },
      { x: 720, y: GROUND_Y - 60, w: 20, h: 80, type: 'stone' },
      { x: 880, y: GROUND_Y - 60, w: 20, h: 80, type: 'stone' },
      { x: 800, y: GROUND_Y - 110, w: 180, h: 15, type: 'stone' },
      { x: 760, y: GROUND_Y - 155, w: 20, h: 60, type: 'wood' },
      { x: 840, y: GROUND_Y - 155, w: 20, h: 60, type: 'wood' },
      { x: 800, y: GROUND_Y - 195, w: 100, h: 15, type: 'stone' },
      { x: 780, y: GROUND_Y - 230, w: 15, h: 50, type: 'ice' },
      { x: 820, y: GROUND_Y - 230, w: 15, h: 50, type: 'ice' },
      { x: 800, y: GROUND_Y - 265, w: 60, h: 12, type: 'ice' },
      { x: 920, y: GROUND_Y - 55, w: 15, h: 70, type: 'wood' },
      { x: 980, y: GROUND_Y - 55, w: 15, h: 70, type: 'wood' },
      { x: 950, y: GROUND_Y - 100, w: 80, h: 12, type: 'wood' },
    ],
  },
];

// ===================== HELPERS =====================
function createBird(x: number, y: number, type: 'red' | 'yellow' | 'blue'): BirdData {
  return { x, y, vx: 0, vy: 0, radius: 18, type, alive: true, launched: false, rotation: 0, trail: [] };
}

function createPig(x: number, y: number, size: 'small' | 'medium' | 'large'): PigData {
  const radius = size === 'large' ? 28 : size === 'medium' ? 22 : 16;
  const health = size === 'large' ? 150 : size === 'medium' ? 100 : 60;
  return { x, y, size, radius, health, maxHealth: health, alive: true, vx: 0, vy: 0, rotation: 0, damageState: 0 };
}

function createBlock(x: number, y: number, w: number, h: number, type: 'wood' | 'stone' | 'ice'): BlockData {
  const health = type === 'stone' ? 200 : type === 'wood' ? 100 : 50;
  return { x, y, w, h, type, health, maxHealth: health, alive: true, vx: 0, vy: 0, rotation: 0, angularVel: 0 };
}

function circleRect(cx: number, cy: number, cr: number, rx: number, ry: number, rw: number, rh: number): boolean {
  const closestX = Math.max(rx - rw / 2, Math.min(cx, rx + rw / 2));
  const closestY = Math.max(ry - rh / 2, Math.min(cy, ry + rh / 2));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return (dx * dx + dy * dy) < (cr * cr);
}

function circleCircle(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): boolean {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return (dx * dx + dy * dy) < ((r1 + r2) * (r1 + r2));
}

// ===================== MAIN COMPONENT =====================
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [birdsLeft, setBirdsLeft] = useState(3);
  const [message, setMessage] = useState<{ text: string; btn: string } | null>(null);
  const [gameStarted, setGameStarted] = useState(false);

  // Game state refs (mutable, not triggering re-renders)
  const stateRef = useRef({
    birds: [] as BirdData[],
    currentBird: null as BirdData | null,
    pigs: [] as PigData[],
    blocks: [] as BlockData[],
    particles: [] as Particle[],
    debris: [] as Debris[],
    isDragging: false,
    gameState: 'aiming' as 'aiming' | 'flying' | 'settling' | 'won' | 'lost',
    settleTimer: 0,
    score: 0,
    currentLevel: 1,
    stars: [] as Star[],
    animFrame: 0,
  });

  // Generate stars
  useEffect(() => {
    const s: Star[] = [];
    for (let i = 0; i < 50; i++) {
      s.push({ x: Math.random() * W, y: Math.random() * (H * 0.4), size: Math.random() * 2 + 0.5, twinkle: Math.random() * Math.PI * 2 });
    }
    stateRef.current.stars = s;
  }, []);

  const loadLevel = useCallback((levelNum: number) => {
    const st = stateRef.current;
    const level = levels[levelNum - 1];
    if (!level) {
      st.gameState = 'won';
      setMessage({ text: '🎉 Поздравляем! Вы прошли все уровни!', btn: 'Играть снова' });
      return;
    }

    st.birds = level.birds.map(type => createBird(50, GROUND_Y - 18, type));
    st.pigs = level.pigs.map(p => createPig(p.x, p.y, p.size));
    st.blocks = level.blocks.map(b => createBlock(b.x, b.y, b.w, b.h, b.type));
    st.particles = [];
    st.debris = [];

    st.currentBird = st.birds.shift() || null;
    if (st.currentBird) {
      st.currentBird.x = SLINGSHOT.x;
      st.currentBird.y = SLINGSHOT.y;
    }

    st.gameState = 'aiming';
    setScore(st.score);
    setBirdsLeft(st.birds.length + 1);
    setCurrentLevel(levelNum);
    st.currentLevel = levelNum;
  }, []);

  const createExplosion = useCallback((x: number, y: number, color: string, count: number) => {
    const st = stateRef.current;
    for (let i = 0; i < count; i++) {
      st.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10 - 3,
        radius: Math.random() * 5 + 2,
        color, alpha: 1, life: 60 + Math.random() * 30,
      });
    }
  }, []);

  const createDebrisEffect = useCallback((x: number, y: number, type: string, count: number) => {
    const st = stateRef.current;
    const colors: Record<string, string[]> = {
      wood: ['#d4770b', '#8b4513', '#a04000'],
      stone: ['#85929e', '#5d6d7e', '#2c3e50'],
      ice: ['#aed6f1', '#5dade2', '#85c1e9'],
    };
    const c = colors[type] || colors.wood;
    for (let i = 0; i < count; i++) {
      st.debris.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8 - 4,
        w: Math.random() * 10 + 5,
        h: Math.random() * 10 + 5,
        color: c[Math.floor(Math.random() * c.length)],
        rotation: Math.random() * Math.PI * 2,
        angularVel: (Math.random() - 0.5) * 0.2,
        alpha: 1, life: 80,
      });
    }
  }, []);

  // Start game
  const startGame = useCallback(() => {
    stateRef.current.score = 0;
    setScore(0);
    setCurrentLevel(1);
    setGameStarted(true);
    setMessage(null);
    loadLevel(1);
  }, [loadLevel]);

  const handleNextAction = useCallback(() => {
    const st = stateRef.current;
    setMessage(null);
    if (st.gameState === 'won') {
      const nextLevel = st.currentLevel + 1;
      if (nextLevel > levels.length) {
        st.score = 0;
        st.currentLevel = 1;
        loadLevel(1);
      } else {
        loadLevel(nextLevel);
      }
    } else if (st.gameState === 'lost') {
      loadLevel(st.currentLevel);
    }
  }, [loadLevel]);

  // Main game loop
  useEffect(() => {
    if (!gameStarted) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;

    // ---- UPDATE ----
    const update = () => {
      const st = stateRef.current;
      const bird = st.currentBird;

      // Update bird
      if (bird) {
        if (bird.launched && bird.alive) {
          bird.vy += GRAVITY;
          bird.vx *= FRICTION;
          bird.vy *= FRICTION;
          bird.x += bird.vx;
          bird.y += bird.vy;
          bird.rotation += bird.vx * 0.02;

          if (Math.abs(bird.vx) > 1 || Math.abs(bird.vy) > 1) {
            bird.trail.push({ x: bird.x, y: bird.y, alpha: 1 });
          }
          bird.trail = bird.trail.filter(t => { t.alpha -= 0.02; return t.alpha > 0; });

          if (bird.y + bird.radius > GROUND_Y) {
            bird.y = GROUND_Y - bird.radius;
            bird.vy *= -BOUNCE;
            bird.vx *= 0.8;
            if (Math.abs(bird.vy) < 1) bird.vy = 0;
            if (Math.abs(bird.vx) < 0.5) bird.vx = 0;
          }
          if (bird.x - bird.radius < 0) { bird.x = bird.radius; bird.vx *= -BOUNCE; }
          if (bird.x + bird.radius > W) { bird.x = W - bird.radius; bird.vx *= -BOUNCE; }

          if (bird.launched && Math.abs(bird.vx) < 0.3 && Math.abs(bird.vy) < 0.3 && bird.y >= GROUND_Y - bird.radius - 2) {
            bird.alive = false;
          }
          if (bird.x > W + 50) bird.alive = false;
        }
      }

      // Update pigs
      st.pigs.forEach(pig => {
        if (!pig.alive) return;
        pig.vy += GRAVITY * 0.5;
        pig.x += pig.vx;
        pig.y += pig.vy;
        pig.vx *= 0.95;
        pig.vy *= 0.95;

        if (pig.y + pig.radius > GROUND_Y) {
          pig.y = GROUND_Y - pig.radius;
          pig.vy *= -BOUNCE * 0.5;
          pig.vx *= 0.8;
          if (Math.abs(pig.vy) < 1) pig.vy = 0;
        }
        if (pig.x - pig.radius < 0) { pig.x = pig.radius; pig.vx *= -0.5; }
        if (pig.x + pig.radius > W) { pig.x = W - pig.radius; pig.vx *= -0.5; }

        const hp = pig.health / pig.maxHealth;
        pig.damageState = hp < 0.3 ? 2 : hp < 0.7 ? 1 : 0;

        if (pig.health <= 0) {
          pig.alive = false;
          st.score += pig.size === 'large' ? 5000 : pig.size === 'medium' ? 3000 : 1000;
          createExplosion(pig.x, pig.y, '#27ae60', 15);
          setScore(st.score);
        }
      });

      // Update blocks
      st.blocks.forEach(block => {
        if (!block.alive) return;
        block.vy += GRAVITY * 0.3;
        block.x += block.vx;
        block.y += block.vy;
        block.vx *= 0.95;
        block.vy *= 0.95;
        block.rotation += block.angularVel;
        block.angularVel *= 0.95;

        if (block.y + block.h / 2 > GROUND_Y) {
          block.y = GROUND_Y - block.h / 2;
          block.vy *= -BOUNCE * 0.3;
          block.vx *= 0.8;
          block.angularVel *= 0.8;
          if (Math.abs(block.vy) < 1) block.vy = 0;
        }
        if (block.x - block.w / 2 < 0) { block.x = block.w / 2; block.vx *= -0.5; }
        if (block.x + block.w / 2 > W) { block.x = W - block.w / 2; block.vx *= -0.5; }

        if (block.health <= 0) {
          block.alive = false;
          st.score += block.type === 'stone' ? 500 : block.type === 'wood' ? 300 : 100;
          createDebrisEffect(block.x, block.y, block.type, 8);
          setScore(st.score);
        }
      });

      // Collisions
      if (bird && bird.launched && bird.alive) {
        const speed = Math.sqrt(bird.vx * bird.vx + bird.vy * bird.vy);
        const damage = speed * 8;

        st.blocks.forEach(block => {
          if (!block.alive) return;
          if (circleRect(bird.x, bird.y, bird.radius, block.x, block.y, block.w, block.h)) {
            block.health -= damage;
            block.vx += (Math.random() - 0.5) * 3;
            block.vy -= Math.random() * 2;
            block.angularVel += (Math.random() - 0.5) * 0.1;
            bird.vx *= 0.5;
            bird.vy *= 0.5;
            createExplosion(bird.x, bird.y, '#ff6b6b', 5);
          }
        });

        st.pigs.forEach(pig => {
          if (!pig.alive) return;
          if (circleCircle(bird.x, bird.y, bird.radius, pig.x, pig.y, pig.radius)) {
            pig.health -= damage * 1.5;
            pig.vx += (Math.random() - 0.5) * 5;
            pig.vy -= Math.random() * 3;
            bird.vx *= 0.4;
            bird.vy *= 0.4;
            createExplosion(pig.x, pig.y, '#2ecc71', 8);
          }
        });
      }

      // Block vs Pig collisions
      st.blocks.forEach(block => {
        if (!block.alive) return;
        const bs = Math.sqrt(block.vx * block.vx + block.vy * block.vy);
        if (bs < 1) return;
        st.pigs.forEach(pig => {
          if (!pig.alive) return;
          if (circleRect(pig.x, pig.y, pig.radius, block.x, block.y, block.w, block.h)) {
            pig.health -= bs * 5;
            pig.vx += (Math.random() - 0.5) * 3;
            pig.vy -= Math.random() * 2;
            block.health -= bs * 3;
          }
        });
      });

      // Particles update
      st.particles = st.particles.filter(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.2;
        p.alpha -= 1 / p.life; p.radius *= 0.98;
        return p.alpha > 0;
      });
      st.debris = st.debris.filter(d => {
        d.x += d.vx; d.y += d.vy; d.vy += 0.3;
        d.rotation += d.angularVel; d.alpha -= 1 / d.life;
        if (d.y > GROUND_Y) { d.y = GROUND_Y; d.vy *= -0.3; d.vx *= 0.8; }
        return d.alpha > 0;
      });

      // Game state
      if (st.gameState === 'flying' && bird && !bird.alive) {
        st.gameState = 'settling';
        st.settleTimer = 60;
      }

      if (st.gameState === 'settling') {
        st.settleTimer--;
        if (st.settleTimer <= 0) {
          const alivePigs = st.pigs.filter(p => p.alive);
          if (alivePigs.length === 0) {
            st.gameState = 'won';
            st.score += st.birds.length * 10000;
            setScore(st.score);
            setMessage({ text: '⭐ Уровень пройден! ⭐', btn: 'Следующий уровень' });
          } else if (st.birds.length > 0) {
            st.currentBird = st.birds.shift()!;
            st.currentBird.x = SLINGSHOT.x;
            st.currentBird.y = SLINGSHOT.y;
            st.gameState = 'aiming';
            setBirdsLeft(st.birds.length + 1);
          } else {
            st.gameState = 'lost';
            setMessage({ text: '💔 Попробуйте ещё раз!', btn: 'Заново' });
          }
        }
      }
    };

    // ---- DRAW ----
    const draw = () => {
      const st = stateRef.current;

      // Sky
      const gradient = ctx.createLinearGradient(0, 0, 0, H);
      gradient.addColorStop(0, '#1a1a3e');
      gradient.addColorStop(0.3, '#2d4a7a');
      gradient.addColorStop(0.6, '#4a90d9');
      gradient.addColorStop(1, '#87ceeb');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, W, H);

      // Stars
      const time = Date.now() * 0.001;
      st.stars.forEach(star => {
        const alpha = 0.3 + Math.sin(time + star.twinkle) * 0.3;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Clouds
      const drawCloud = (cx: number, cy: number, scale: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.arc(25, -5, 20, 0, Math.PI * 2);
        ctx.arc(-25, 0, 20, 0, Math.PI * 2);
        ctx.arc(10, -15, 18, 0, Math.PI * 2);
        ctx.arc(-10, 5, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawCloud(200, 80, 1);
      drawCloud(500, 120, 0.7);
      drawCloud(900, 60, 1.2);
      drawCloud(1050, 140, 0.8);

      // Hills
      ctx.fillStyle = '#2d5016';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= W; x += 50) {
        ctx.lineTo(x, GROUND_Y - 20 - Math.sin(x * 0.01) * 30 - Math.sin(x * 0.005) * 20);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Ground
      ctx.fillStyle = '#4a7c23';
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = '#5d9e2a';
      ctx.fillRect(0, GROUND_Y, W, 5);
      ctx.fillStyle = '#3d6b1c';
      for (let x = 0; x < W; x += 30) {
        ctx.fillRect(x, GROUND_Y + 10, 15, 3);
        ctx.fillRect(x + 10, GROUND_Y + 25, 12, 3);
      }

      // Slingshot
      const drawSlingshot = () => {
        const bird = st.currentBird;
        // Back band
        if (st.isDragging && bird) {
          ctx.strokeStyle = '#3d2b1f';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(SLINGSHOT.x + 12, SLINGSHOT.y - 15);
          ctx.lineTo(bird.x, bird.y);
          ctx.stroke();
        }

        // Body
        ctx.fillStyle = '#5d3a1a';
        ctx.strokeStyle = '#3d2b1f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(SLINGSHOT.x - 8, GROUND_Y);
        ctx.lineTo(SLINGSHOT.x - 5, SLINGSHOT.y + 10);
        ctx.lineTo(SLINGSHOT.x + 5, SLINGSHOT.y + 10);
        ctx.lineTo(SLINGSHOT.x + 8, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Left fork
        ctx.beginPath();
        ctx.moveTo(SLINGSHOT.x - 5, SLINGSHOT.y + 10);
        ctx.lineTo(SLINGSHOT.x - 15, SLINGSHOT.y - 20);
        ctx.lineTo(SLINGSHOT.x - 10, SLINGSHOT.y - 22);
        ctx.lineTo(SLINGSHOT.x, SLINGSHOT.y + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Right fork
        ctx.beginPath();
        ctx.moveTo(SLINGSHOT.x + 5, SLINGSHOT.y + 10);
        ctx.lineTo(SLINGSHOT.x + 15, SLINGSHOT.y - 20);
        ctx.lineTo(SLINGSHOT.x + 10, SLINGSHOT.y - 22);
        ctx.lineTo(SLINGSHOT.x, SLINGSHOT.y + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Front band
        if (st.isDragging && bird) {
          ctx.strokeStyle = '#3d2b1f';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(SLINGSHOT.x - 12, SLINGSHOT.y - 15);
          ctx.lineTo(bird.x, bird.y);
          ctx.stroke();
        } else if (bird && !bird.launched) {
          ctx.strokeStyle = '#3d2b1f';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(SLINGSHOT.x - 12, SLINGSHOT.y - 15);
          ctx.quadraticCurveTo(SLINGSHOT.x, SLINGSHOT.y - 5, SLINGSHOT.x + 12, SLINGSHOT.y - 15);
          ctx.stroke();
        }
      };
      drawSlingshot();

      // Trajectory preview
      if (st.isDragging && st.currentBird) {
        const bird = st.currentBird;
        const dx = SLINGSHOT.x - bird.x;
        const dy = SLINGSHOT.y - bird.y;
        const power = 0.18;
        let px = SLINGSHOT.x, py = SLINGSHOT.y;
        let pvx = dx * power, pvy = dy * power;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        for (let i = 0; i < 30; i++) {
          pvx *= FRICTION; pvy *= FRICTION; pvy += GRAVITY;
          px += pvx; py += pvy;
          if (py > GROUND_Y) break;
          if (i % 3 === 0) {
            ctx.beginPath();
            ctx.arc(px, py, 3 - i * 0.08, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Waiting birds
      st.birds.forEach((b, i) => {
        b.x = 50 + i * 35;
        b.y = GROUND_Y - b.radius;
        drawBird(ctx, b);
      });

      // Blocks
      st.blocks.forEach(block => {
        if (!block.alive) return;
        ctx.save();
        ctx.translate(block.x, block.y);
        ctx.rotate(block.rotation);
        const hp = block.health / block.maxHealth;

        if (block.type === 'wood') {
          ctx.fillStyle = hp < 0.5 ? '#a04000' : '#d4770b';
          ctx.fillRect(-block.w / 2, -block.h / 2, block.w, block.h);
          ctx.strokeStyle = '#8b4513';
          ctx.lineWidth = 2;
          ctx.strokeRect(-block.w / 2, -block.h / 2, block.w, block.h);
          ctx.strokeStyle = 'rgba(139, 69, 19, 0.3)';
          ctx.lineWidth = 1;
          for (let i = 0; i < 3; i++) {
            const yy = -block.h / 2 + (block.h / 4) * (i + 0.5);
            ctx.beginPath();
            ctx.moveTo(-block.w / 2 + 3, yy);
            ctx.lineTo(block.w / 2 - 3, yy);
            ctx.stroke();
          }
        } else if (block.type === 'stone') {
          ctx.fillStyle = hp < 0.5 ? '#5d6d7e' : '#85929e';
          ctx.fillRect(-block.w / 2, -block.h / 2, block.w, block.h);
          ctx.strokeStyle = '#2c3e50';
          ctx.lineWidth = 2;
          ctx.strokeRect(-block.w / 2, -block.h / 2, block.w, block.h);
          ctx.fillStyle = 'rgba(44, 62, 80, 0.2)';
          ctx.fillRect(-block.w / 4, -block.h / 4, block.w / 3, block.h / 3);
        } else {
          ctx.fillStyle = `rgba(174, 214, 241, ${0.7 + hp * 0.3})`;
          ctx.fillRect(-block.w / 2, -block.h / 2, block.w, block.h);
          ctx.strokeStyle = '#5dade2';
          ctx.lineWidth = 2;
          ctx.strokeRect(-block.w / 2, -block.h / 2, block.w, block.h);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.fillRect(-block.w / 2 + 3, -block.h / 2 + 3, block.w * 0.3, block.h * 0.2);
        }

        if (hp < 0.7) {
          ctx.strokeStyle = 'rgba(0,0,0,0.4)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-block.w * 0.2, -block.h * 0.3);
          ctx.lineTo(block.w * 0.1, block.h * 0.1);
          ctx.lineTo(-block.w * 0.1, block.h * 0.3);
          ctx.stroke();
        }
        ctx.restore();
      });

      // Pigs
      st.pigs.forEach(pig => {
        if (!pig.alive) return;
        ctx.save();
        ctx.translate(pig.x, pig.y);
        ctx.rotate(pig.rotation);

        const green = pig.damageState === 2 ? '#1e8449' : pig.damageState === 1 ? '#229954' : '#27ae60';
        ctx.beginPath();
        ctx.arc(0, 0, pig.radius, 0, Math.PI * 2);
        ctx.fillStyle = green;
        ctx.fill();
        ctx.strokeStyle = '#1e8449';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#2ecc71';
        ctx.beginPath(); ctx.arc(-5, -8, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(8, 3, 3, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#58d68d';
        ctx.beginPath();
        ctx.ellipse(0, 3, pig.radius * 0.4, pig.radius * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1e8449'; ctx.lineWidth = 1; ctx.stroke();

        ctx.fillStyle = '#1e8449';
        ctx.beginPath(); ctx.ellipse(-4, 3, 2.5, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(4, 3, 2.5, 3, 0, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = 'white';
        ctx.beginPath(); ctx.ellipse(-7, -6, 6, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(7, -6, 6, 7, 0, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = 'black';
        ctx.beginPath(); ctx.arc(-6, -5, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(8, -5, 3, 0, Math.PI * 2); ctx.fill();

        if (pig.damageState >= 1) {
          ctx.strokeStyle = '#1a5276'; ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-8, -15); ctx.lineTo(-3, -10); ctx.lineTo(-6, -8);
          ctx.stroke();
        }
        if (pig.damageState >= 2) {
          ctx.beginPath();
          ctx.moveTo(5, -14); ctx.lineTo(8, -9); ctx.lineTo(4, -7);
          ctx.stroke();
        }

        ctx.fillStyle = green;
        ctx.beginPath(); ctx.ellipse(-pig.radius + 3, -pig.radius + 5, 5, 7, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(pig.radius - 3, -pig.radius + 5, 5, 7, 0.3, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
      });

      // Current bird
      if (st.currentBird) {
        drawBird(ctx, st.currentBird);
      }

      // Particles
      st.particles.forEach(p => {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      st.debris.forEach(d => {
        ctx.save();
        ctx.globalAlpha = d.alpha;
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rotation);
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    };

    // Bird drawing function
    const drawBird = (c: CanvasRenderingContext2D, bird: BirdData) => {
      const col = BIRD_COLORS[bird.type];

      // Trail
      bird.trail.forEach(t => {
        c.beginPath();
        c.arc(t.x, t.y, 4, 0, Math.PI * 2);
        c.fillStyle = `rgba(255, 200, 100, ${t.alpha * 0.5})`;
        c.fill();
      });

      c.save();
      c.translate(bird.x, bird.y);
      c.rotate(bird.rotation);

      // Body
      c.beginPath();
      c.arc(0, 0, bird.radius, 0, Math.PI * 2);
      c.fillStyle = col.body;
      c.fill();
      c.strokeStyle = col.dark;
      c.lineWidth = 2;
      c.stroke();

      // Belly
      c.beginPath();
      c.arc(0, 4, bird.radius * 0.6, 0, Math.PI * 2);
      c.fillStyle = col.belly;
      c.fill();

      // Eyes
      c.fillStyle = 'white';
      c.beginPath(); c.ellipse(-6, -5, 6, 7, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(6, -5, 6, 7, 0, 0, Math.PI * 2); c.fill();

      c.fillStyle = 'black';
      c.beginPath(); c.arc(-4, -4, 3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(8, -4, 3, 0, Math.PI * 2); c.fill();

      // Eyebrows
      c.strokeStyle = '#2c3e50';
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(-12, -12); c.lineTo(-2, -9); c.stroke();
      c.beginPath(); c.moveTo(12, -12); c.lineTo(2, -9); c.stroke();

      // Beak
      c.fillStyle = '#f39c12';
      c.beginPath();
      c.moveTo(-4, 2); c.lineTo(4, 2); c.lineTo(0, 10);
      c.closePath(); c.fill();

      // Tail
      c.fillStyle = col.dark;
      c.beginPath();
      c.moveTo(-bird.radius + 2, -5);
      c.lineTo(-bird.radius - 10, -12);
      c.lineTo(-bird.radius - 8, -2);
      c.lineTo(-bird.radius - 12, 5);
      c.lineTo(-bird.radius + 2, 3);
      c.closePath(); c.fill();

      c.restore();
    };

    // Animation loop
    const loop = () => {
      if (!running) return;
      update();
      draw();
      st.animFrame = requestAnimationFrame(loop);
    };

    const st = stateRef.current;
    st.animFrame = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(st.animFrame);
    };
  }, [gameStarted, createExplosion, createDebrisEffect]);

  // Mouse/Touch handlers
  useEffect(() => {
    if (!gameStarted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getPos = (e: MouseEvent | Touch) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (W / rect.width),
        y: (e.clientY - rect.top) * (H / rect.height),
      };
    };

    const onDown = (mx: number, my: number) => {
      const st = stateRef.current;
      if (st.gameState !== 'aiming' || !st.currentBird) return;
      const bird = st.currentBird;
      const dx = mx - bird.x;
      const dy = my - bird.y;
      if (Math.sqrt(dx * dx + dy * dy) < 50) {
        st.isDragging = true;
      }
    };

    const onMove = (mx: number, my: number) => {
      const st = stateRef.current;
      if (!st.isDragging || !st.currentBird) return;
      const dx = mx - SLINGSHOT.x;
      const dy = my - SLINGSHOT.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > MAX_PULL) {
        st.currentBird.x = SLINGSHOT.x + (dx / dist) * MAX_PULL;
        st.currentBird.y = SLINGSHOT.y + (dy / dist) * MAX_PULL;
      } else {
        st.currentBird.x = mx;
        st.currentBird.y = my;
      }
    };

    const onUp = () => {
      const st = stateRef.current;
      if (!st.isDragging || !st.currentBird) return;
      st.isDragging = false;
      const bird = st.currentBird;
      const dx = SLINGSHOT.x - bird.x;
      const dy = SLINGSHOT.y - bird.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 10) {
        bird.vx = dx * 0.18;
        bird.vy = dy * 0.18;
        bird.launched = true;
        st.gameState = 'flying';
      } else {
        bird.x = SLINGSHOT.x;
        bird.y = SLINGSHOT.y;
      }
    };

    const mouseDown = (e: MouseEvent) => { const p = getPos(e); onDown(p.x, p.y); };
    const mouseMove = (e: MouseEvent) => { const p = getPos(e); onMove(p.x, p.y); };
    const mouseUp = () => onUp();

    const touchStart = (e: TouchEvent) => { e.preventDefault(); const p = getPos(e.touches[0]); onDown(p.x, p.y); };
    const touchMove = (e: TouchEvent) => { e.preventDefault(); const p = getPos(e.touches[0]); onMove(p.x, p.y); };
    const touchEnd = (e: TouchEvent) => { e.preventDefault(); onUp(); };

    canvas.addEventListener('mousedown', mouseDown);
    canvas.addEventListener('mousemove', mouseMove);
    window.addEventListener('mouseup', mouseUp);
    canvas.addEventListener('touchstart', touchStart, { passive: false });
    canvas.addEventListener('touchmove', touchMove, { passive: false });
    canvas.addEventListener('touchend', touchEnd, { passive: false });

    return () => {
      canvas.removeEventListener('mousedown', mouseDown);
      canvas.removeEventListener('mousemove', mouseMove);
      window.removeEventListener('mouseup', mouseUp);
      canvas.removeEventListener('touchstart', touchStart);
      canvas.removeEventListener('touchmove', touchMove);
      canvas.removeEventListener('touchend', touchEnd);
    };
  }, [gameStarted]);

  // Start screen
  if (!gameStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#1a1a3e] to-[#4a90d9] flex flex-col items-center justify-center">
        <div className="text-center">
          <h1 className="text-7xl font-bold text-red-500 mb-2 drop-shadow-lg" style={{ textShadow: '3px 3px 0 #c0392b, 6px 6px 0 rgba(0,0,0,0.3)' }}>
            ANGRY BIRDS
          </h1>
          <p className="text-2xl text-yellow-300 mb-8 font-semibold">🐦 vs 🐷</p>
          <div className="mb-8">
            <div className="text-6xl animate-bounce">🐦</div>
          </div>
          <button
            onClick={startGame}
            className="px-12 py-4 bg-red-500 hover:bg-red-600 text-white text-2xl font-bold rounded-2xl shadow-lg transform hover:scale-105 transition-all duration-200 border-b-4 border-red-700 active:border-b-0 active:translate-y-1"
          >
            🎮 ИГРАТЬ
          </button>
          <div className="mt-8 text-white/70 text-sm max-w-md mx-auto">
            <p>Тяните птицу назад от рогатки и отпускайте для запуска!</p>
            <p>Уничтожьте всех свиней, чтобы пройти уровень.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1a1a2e] flex flex-col items-center justify-center p-2">
      <div className="relative w-full max-w-[1200px] rounded-xl overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full h-auto block cursor-crosshair"
        />
        {/* UI Overlay */}
        <div className="absolute top-2 left-2 right-2 flex justify-between items-center pointer-events-none">
          <div className="bg-black/60 px-4 py-2 rounded-full text-white font-bold text-sm backdrop-blur-sm">
            🏆 Очки: {score}
          </div>
          <div className="bg-black/60 px-4 py-2 rounded-full text-white font-bold text-sm backdrop-blur-sm">
            📍 Уровень: {currentLevel}
          </div>
          <div className="bg-black/60 px-4 py-2 rounded-full text-white font-bold text-sm backdrop-blur-sm">
            🐦 Птицы: {birdsLeft}
          </div>
        </div>

        {/* Instructions */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/60 px-4 py-2 rounded-full text-white/80 text-xs backdrop-blur-sm pointer-events-none">
          🎯 Тяните птицу назад от рогатки и отпускайте для запуска!
        </div>

        {/* Message overlay */}
        {message && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-black/85 text-white px-12 py-8 rounded-2xl text-center border border-white/20 shadow-2xl">
              <div className="text-3xl font-bold mb-4">{message.text}</div>
              <button
                onClick={handleNextAction}
                className="px-8 py-3 bg-red-500 hover:bg-red-600 text-white text-lg font-bold rounded-xl transition-all duration-150 hover:scale-105 border-b-4 border-red-700 active:border-b-0 active:translate-y-1"
              >
                {message.btn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
