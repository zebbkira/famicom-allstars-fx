import type { ChiptuneSynth } from './chiptune';
import {
  drawSprite,
  isReducedMotion,
  type SpriteName,
} from './pixel-sprites';
import type { FamicomFxSettings } from './settings';

interface PixelParticle {
  kind: 'px';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface TextParticle {
  kind: 'text';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

interface SpriteParticle {
  kind: 'sprite';
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  life: number;
  maxLife: number;
  sprite: SpriteName;
  scale: number;
}

interface FlameParticle {
  kind: 'flame';
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

type FxParticle = PixelParticle | TextParticle | SpriteParticle | FlameParticle;

type SwordLevel = 1 | 2 | 3 | 4;

const SWORD_SPRITE: Record<SwordLevel, SpriteName> = {
  1: 'heroSwordLv1',
  2: 'heroSwordLv2',
  3: 'heroSwordLv3',
  4: 'heroSwordLv4',
};

const SWORD_STAR: Record<SwordLevel, SpriteName> = {
  1: 'starTiny',
  2: 'starFire',
  3: 'starCyan',
  4: 'starTiny',
};

const SWORD_COLORS: Record<SwordLevel, string[]> = {
  1: ['#f8d800', '#fcfcfc', '#fca044'],
  2: ['#f83800', '#e45c10', '#f8d800', '#fcfcfc'],
  3: ['#00e8d8', '#5c94fc', '#fcfcfc'],
  4: ['#f8d800', '#fcfcfc', '#d82800', '#00e8d8'],
};

function calcSwordLevel(streak: number): SwordLevel {
  if (streak >= 50) return 4;
  if (streak >= 28) return 3;
  if (streak >= 12) return 2;
  return 1;
}

export class FxStage {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private getSettings: () => FamicomFxSettings;
  private sfx: ChiptuneSynth;
  private onScore: (pts: number) => void;

  private particles: FxParticle[] = [];
  private rafId = 0;
  private lastFrameMs = 0;
  private boundResize: () => void;

  // Caret Actor (45° Evolving Hero Sword on typing, Pac-Man on deleting)
  private caretVisible = false;
  private caretMode: 'sword' | 'pacman' = 'sword';
  private caretX = 0;
  private caretY = 0;
  private stride = 0;
  private tapT = 0;
  private tapMax = 4;
  private chompT = 0;
  private bigPacT = 0;
  private lastCaretActiveMs = 0;

  // Sword Continuous-Typing Evolution State
  private typingStreak = 0;
  private swordLevel: SwordLevel = 1;
  private streakResetTimer = 0;
  private demoTimers: number[] = [];

  constructor(
    getSettings: () => FamicomFxSettings,
    sfx: ChiptuneSynth,
    onScore: (pts: number) => void
  ) {
    this.getSettings = getSettings;
    this.sfx = sfx;
    this.onScore = onScore;

    this.canvas = document.body.createEl('canvas', {
      cls: 'fc-fx-canvas fc-pixel-canvas',
      attr: { 'aria-hidden': 'true' },
    });
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Famicom All-Stars FX: Failed to create FX canvas');
    this.ctx = ctx;

    this.boundResize = () => this.resize();
    this.resize();
    window.addEventListener('resize', this.boundResize);
  }

  public destroy(): void {
    window.removeEventListener('resize', this.boundResize);
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.streakResetTimer) {
      window.clearTimeout(this.streakResetTimer);
      this.streakResetTimer = 0;
    }
    this.clearDemoTimers();
    this.canvas.remove();
  }

  public clearCaret(): void {
    this.caretVisible = false;
  }

  public onMarioType(x: number, y: number, isEnter = false): void {
    if (isReducedMotion()) return;
    const s = this.getSettings();
    if (!s.enableMarioCaret) return;

    this.caretVisible = true;
    this.caretMode = 'sword';
    this.caretX = x;
    this.caretY = y;
    this.lastCaretActiveMs = performance.now();
    this.stride++;

    // Advance sword evolution streak when enabled
    if (s.enableSwordEvolution) {
      this.typingStreak++;
      if (this.streakResetTimer) window.clearTimeout(this.streakResetTimer);
      this.streakResetTimer = window.setTimeout(() => {
        this.typingStreak = 0;
        this.swordLevel = 1;
      }, 4500);

      const nextLevel = calcSwordLevel(this.typingStreak);
      if (nextLevel > this.swordLevel) {
        this.swordLevel = nextLevel;
        this.triggerLevelUpBurst(x, y, nextLevel);
      }
    } else {
      this.swordLevel = 1;
    }

    const lv = this.swordLevel;
    if (isEnter) {
      this.tapMax = 5;
      this.tapT = 5;
      this.spawnStardust(x + 2, y - 4, 6 + lv, lv, true);
      this.spawnSprite(x + 2, y - 14, SWORD_STAR[lv], 2, 1.5, -2.6, 13, 0.08);
      this.sfx.jump();
    } else {
      this.tapMax = 3;
      this.tapT = 3;
      this.spawnStardust(x + 2, y - 4, lv >= 4 ? 4 : 3, lv, false);
      const starEvery = lv >= 4 ? 3 : lv >= 3 ? 4 : 5;
      if (this.stride % starEvery === 0) {
        this.spawnSprite(x + 4, y - 10, SWORD_STAR[lv], lv >= 4 ? 2 : 1, 1.2, -2.2, 12, 0.05);
      }
      this.sfx.step();
    }
    this.onScore(10 * lv);
    this.ensureRunning();
  }

  public demoSwordEvolution(): void {
    if (isReducedMotion()) return;
    this.clearDemoTimers();
    const cx = Math.round(window.innerWidth / 2 - 20);
    const cy = Math.round(window.innerHeight / 2 + 12);
    const levels: SwordLevel[] = [1, 2, 3, 4];
    levels.forEach((lv, idx) => {
      const id = window.setTimeout(() => {
        this.caretVisible = true;
        this.caretMode = 'sword';
        this.caretX = cx;
        this.caretY = cy;
        this.swordLevel = lv;
        this.tapMax = 5;
        this.tapT = 5;
        this.lastCaretActiveMs = performance.now();
        if (lv === 1) {
          this.spawnText(cx - 8, cy - 42, 'LV.1 勇者铁剑', '#e8e4dc');
          this.spawnStardust(cx + 2, cy - 4, 6, 1, true);
          this.sfx.step();
        } else {
          this.triggerLevelUpBurst(cx, cy, lv);
        }
        this.ensureRunning();
      }, idx * 950);
      this.demoTimers.push(id);
    });
  }

  public onPacManDelete(x: number, y: number, deletedLen = 1): void {
    if (isReducedMotion() || !this.getSettings().enablePacManDelete) return;
    this.caretVisible = true;
    this.caretMode = 'pacman';
    this.caretX = x;
    this.caretY = y;
    this.chompT = 6;
    this.lastCaretActiveMs = performance.now();

    if (deletedLen >= 4) {
      this.bigPacT = 12;
      this.spawnSprite(x - 16, y - 16, 'coin', 2, 2.4, -1, 6, 0);
      this.spawnText(x + 8, y - 42, '400!', '#00e8d8');
      this.spawnPixels(x, y - 10, ['#f8d800', '#0058f8', '#fcfcfc'], 10, 3.6);
      this.sfx.gulp();
      this.onScore(400);
    } else {
      this.spawnPixels(x - 2, y - 8, ['#f8d800', '#fcfcfc'], 3, 2);
      this.sfx.waka();
    }
    this.ensureRunning();
  }

  public spawnCoinPop(rect: DOMRect, trigger1Up = false): void {
    if (isReducedMotion() || !this.getSettings().enableBrickCoins) return;
    this.spawnSprite(rect.left + 2, rect.top - 16, 'coin', 2, 0, -5.5, 16, 0.45);
    this.spawnText(rect.left + 2, rect.top - 26, '200', '#f8d800');
    this.sfx.coin();
    this.onScore(200);

    if (trigger1Up) {
      this.spawnSprite(rect.left - 4, rect.top - 30, 'mushroom1up', 2, 1.5, -2.5, 34, 0.08);
      this.spawnText(rect.left + 10, rect.top - 48, '1UP!', '#58d854');
      this.sfx.oneUp();
    }
    this.ensureRunning();
  }

  public spawnContraTag(rect: DOMRect): void {
    if (isReducedMotion() || !this.getSettings().enableContraTags) return;
    this.spawnSprite(rect.left - 20, rect.top - 18, 'contraS', 2, 5.5, -1.2, 24, 0.05);
    this.spawnPixels(rect.left + rect.width / 2, rect.top, ['#f8d800', '#d82800', '#fcfcfc'], 10, 3.6);
    this.spawnText(rect.left + 8, rect.top - 14, 'SPREAD S!', '#d82800');
    this.sfx.contraS();
    this.onScore(500);
    this.ensureRunning();
  }

  public spawnPipeWarp(rect: DOMRect): void {
    if (isReducedMotion() || !this.getSettings().enablePipeLinks) return;
    const cx = rect.left + rect.width / 2;
    this.spawnSprite(cx - 12, rect.top - 24, 'pipe', 2, 0, 0, 22, 0);
    this.spawnSprite(cx - 12, rect.top - 44, 'marioStand', 2, 0, 2.2, 16, 0);
    this.sfx.pipe();
    this.ensureRunning();
  }

  public spawnIceFold(rect: DOMRect): void {
    if (isReducedMotion() || !this.getSettings().enableIceFolds) return;
    this.spawnSprite(rect.left + 8, rect.top - 20, 'iceHammer', 2, 0.8, 0.4, 14, 0.15);
    this.spawnPixels(rect.left + 18, rect.top + 8, ['#5c94fc', '#00e8d8', '#fcfcfc'], 8, 3.0);
    this.sfx.ice();
    this.ensureRunning();
  }

  public spawnBombermanBlast(x: number, y: number): void {
    if (isReducedMotion() || !this.getSettings().enableBombermanDelete) return;
    this.spawnSprite(x - 12, y - 12, 'bomb', 2, 0, 0, 12, 0);
    this.ensureRunning();
    window.setTimeout(() => {
      const offsets: Array<[number, number]> = [
        [0, 0],
        [1, 0],
        [2, 0],
        [-1, 0],
        [-2, 0],
        [0, 1],
        [0, 2],
        [0, -1],
        [0, -2],
      ];
      for (const [dx, dy] of offsets) {
        this.particles.push({
          kind: 'flame',
          x: x + dx * 16,
          y: y + dy * 16,
          life: 0,
          maxLife: 14,
        });
      }
      this.sfx.bomb();
      this.ensureRunning();
    }, 480);
  }

  public spawnFireworks(x: number, y: number, label?: string): void {
    if (isReducedMotion()) return;
    this.spawnPixels(x, y, ['#f8d800', '#d82800', '#58d854', '#fcfcfc'], 18, 4.5);
    if (label) {
      this.spawnText(x - 70, y - 10, label, '#f8d800');
    }
    this.ensureRunning();
  }

  public spawnText(x: number, y: number, text: string, color = '#f8d800'): void {
    this.particles.push({ kind: 'text', x, y, vx: 0, vy: -1.6, life: 0, maxLife: 24, text, color });
    this.ensureRunning();
  }

  public spawnPixels(x: number, y: number, colors: string[], count = 8, speed = 3.2): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1 + Math.random() * speed;
      this.particles.push({
        kind: 'px',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.5,
        life: 0,
        maxLife: 16 + Math.floor(Math.random() * 10),
        color: colors[i % colors.length],
        size: 4 + (i % 2) * 2,
      });
    }
    this.ensureRunning();
  }

  public spawnSprite(
    x: number,
    y: number,
    sprite: SpriteName,
    scale: number,
    vx: number,
    vy: number,
    maxLife: number,
    gravity = 0
  ): void {
    this.particles.push({ kind: 'sprite', x, y, vx, vy, gravity, life: 0, maxLife, sprite, scale });
    this.ensureRunning();
  }

  private triggerLevelUpBurst(x: number, y: number, level: SwordLevel): void {
    const labels: Record<SwordLevel, [string, string]> = {
      1: ['LV.1 铁剑', '#e8e4dc'],
      2: ['LV.2 烈焰剑!', '#f85800'],
      3: ['LV.3 雷光圣剑!', '#00e8d8'],
      4: ['MAX! 黄金王者剑 ★', '#f8d800'],
    };
    const [label, color] = labels[level];
    this.spawnText(x + 4, y - 42, label, color);
    this.spawnStardust(x + 4, y - 10, 10, level, true);
    this.spawnSprite(x + 6, y - 22, SWORD_STAR[level], 2, 1.8, -2.8, 16, 0.06);
    if (level === 4) {
      this.sfx.oneUp();
      this.onScore(500);
    } else {
      this.sfx.fruit();
      this.onScore(150);
    }
  }

  private spawnStardust(
    x: number,
    y: number,
    count: number,
    level: SwordLevel,
    isBurst: boolean
  ): void {
    const colors = SWORD_COLORS[level];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (0.12 + Math.random() * 0.55);
      const speed = (isBurst ? 2.2 : 1.4) + Math.random() * (isBurst ? 2.6 : 1.6);
      this.particles.push({
        kind: 'px',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: (isBurst ? 14 : 10) + Math.floor(Math.random() * 6),
        color: colors[i % colors.length],
        size: i % 2 === 0 ? 3 : 2,
      });
    }
  }

  private clearDemoTimers(): void {
    for (const id of this.demoTimers) window.clearTimeout(id);
    this.demoTimers = [];
  }

  private resize(): void {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.ctx.imageSmoothingEnabled = false;
  }

  private ensureRunning(): void {
    if (!this.rafId) {
      this.rafId = window.requestAnimationFrame((ts) => this.tick(ts));
    }
  }

  private tick(ts: number): void {
    this.rafId = 0;
    if (ts - this.lastFrameMs < 66) {
      this.rafId = window.requestAnimationFrame((t) => this.tick(t));
      return;
    }
    this.lastFrameMs = ts;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.caretVisible) {
      if (ts - this.lastCaretActiveMs > 2600) {
        this.caretVisible = false;
      } else if (this.caretMode === 'sword') {
        let lift = 0;
        if (this.tapT > 0) {
          lift = Math.round(Math.sin((this.tapT / this.tapMax) * Math.PI) * 6);
          this.tapT--;
        } else {
          lift = Math.floor(ts / 380) % 2 === 0 ? 1 : 0;
        }
        const sp = SWORD_SPRITE[this.swordLevel];
        const drawX = Math.min(this.caretX + 2 + lift, this.canvas.width - 34);
        const drawY = Math.max(4, this.caretY - 34 - lift);
        drawSprite(this.ctx, sp, drawX, drawY, 2);

        // Lv.4 Legendary Sword gets a subtle twinkling mini-star aura near the hilt!
        if (this.swordLevel === 4 && Math.floor(ts / 180) % 2 === 0) {
          drawSprite(this.ctx, 'starTiny', drawX + 22, Math.max(2, drawY - 4), 1);
        }
      } else {
        const sc = this.bigPacT > 0 ? 3 : 2;
        if (this.bigPacT > 0) this.bigPacT--;
        const open = this.chompT > 0 && this.chompT % 2 === 1;
        if (this.chompT > 0) this.chompT--;
        const sp: SpriteName = open ? 'pacLeftOpen' : 'pacLeftClosed';
        drawSprite(this.ctx, sp, this.caretX + 2, this.caretY - 14 * sc + 4, sc);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life++;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'px') {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      } else if (p.kind === 'text') {
        p.x += p.vx;
        p.y += p.vy;
        this.ctx.font = "900 13px Consolas, 'Courier New', monospace";
        this.ctx.fillStyle = '#101014';
        this.ctx.fillText(p.text, Math.round(p.x) + 2, Math.round(p.y) + 2);
        this.ctx.fillStyle = p.color;
        this.ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      } else if (p.kind === 'sprite') {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        drawSprite(this.ctx, p.sprite, p.x, p.y, p.scale);
      } else {
        this.ctx.fillStyle = p.life % 2 === 0 ? '#f8d800' : '#f83800';
        this.ctx.fillRect(Math.round(p.x - 8), Math.round(p.y - 8), 16, 16);
        this.ctx.fillStyle = '#fcfcfc';
        this.ctx.fillRect(Math.round(p.x - 4), Math.round(p.y - 4), 8, 8);
      }
    }

    if (this.caretVisible || this.particles.length > 0) {
      this.rafId = window.requestAnimationFrame((t) => this.tick(t));
    }
  }
}
