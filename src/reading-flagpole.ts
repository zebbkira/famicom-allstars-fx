import type { ChiptuneSynth } from './chiptune';
import type { FxStage } from './fx-stage';
import { drawSprite, isReducedMotion } from './pixel-sprites';
import type { FamicomFxSettings } from './settings';

export class ReadingFlagpoleOverlay {
  private wrap: HTMLDivElement;
  private labelEl: HTMLSpanElement;
  private pctEl: HTMLSpanElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private getSettings: () => FamicomFxSettings;
  private sfx: ChiptuneSynth;
  private fxStage: FxStage;
  private onScore: (pts: number) => void;

  private activeScroller: HTMLElement | null = null;
  private hideTimer = 0;
  private clearedOnce = false;
  private boundScroll: (e: Event) => void;
  private boundResize: () => void;

  constructor(
    getSettings: () => FamicomFxSettings,
    sfx: ChiptuneSynth,
    fxStage: FxStage,
    onScore: (pts: number) => void
  ) {
    this.getSettings = getSettings;
    this.sfx = sfx;
    this.fxStage = fxStage;
    this.onScore = onScore;

    this.wrap = document.body.createDiv({
      cls: 'fc-flagpole-widget',
      attr: { title: '马力欧阅读进度 · 点击回到顶部' },
    });
    const topBar = this.wrap.createDiv({ cls: 'fc-fp-top' });
    this.labelEl = topBar.createSpan({ text: 'WORLD 1-1' });
    this.pctEl = topBar.createSpan({ text: '0%' });

    this.canvas = this.wrap.createEl('canvas', {
      cls: 'fc-pixel-canvas fc-fp-canvas',
      attr: { width: '240', height: '62' },
    });
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Famicom All-Stars FX: Failed to create flagpole canvas');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;

    this.wrap.addEventListener('click', () => {
      if (this.activeScroller && this.activeScroller.isConnected) {
        this.activeScroller.scrollTo({ top: 0, behavior: 'smooth' });
        this.sfx.jump();
      }
    });

    this.boundScroll = (e: Event) => this.handleScroll(e);
    this.boundResize = () => this.repositionInsideNote();
    document.addEventListener('scroll', this.boundScroll, true);
    window.addEventListener('resize', this.boundResize);
  }

  public destroy(): void {
    document.removeEventListener('scroll', this.boundScroll, true);
    window.removeEventListener('resize', this.boundResize);
    if (this.hideTimer) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = 0;
    }
    this.wrap.remove();
  }

  public onSettingsChanged(): void {
    if (!this.getSettings().enableFlagpoleReading) {
      this.wrap.removeClass('is-visible');
    }
  }

  public triggerDemo(): void {
    this.wrap.setCssStyles({
      left: `${Math.max(12, window.innerWidth - 270)}px`,
      top: `${Math.max(50, window.innerHeight - 130)}px`,
    });
    this.wrap.addClass('is-visible');
    this.pctEl.textContent = '100%';
    this.labelEl.textContent = 'STAGE CLEAR!';
    this.drawScene(100);
    this.sfx.flagClear();
    const r = this.wrap.getBoundingClientRect();
    this.fxStage.spawnFireworks(r.left + 190, r.top - 8, 'STAGE CLEAR!');
    if (this.hideTimer) window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => this.wrap.removeClass('is-visible'), 3000);
  }

  private handleScroll(e: Event): void {
    if (isReducedMotion() || !this.getSettings().enableFlagpoleReading) return;
    const el = e.target;
    if (!(el instanceof Node) || !el.instanceOf(HTMLElement)) return;

    const isNoteScroller =
      el.classList.contains('cm-scroller') || el.classList.contains('markdown-preview-view');
    if (!isNoteScroller) return;

    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll < 260) return;

    if (this.activeScroller !== el) {
      this.activeScroller = el;
      this.clearedOnce = false;
    }

    const pct = Math.min(100, Math.max(0, Math.round((el.scrollTop / maxScroll) * 100)));
    this.repositionInsideNote();
    this.wrap.addClass('is-visible');
    this.pctEl.textContent = `${pct}%`;
    this.drawScene(pct);

    if (pct >= 98) {
      this.labelEl.textContent = 'STAGE CLEAR!';
      if (!this.clearedOnce) {
        this.clearedOnce = true;
        this.sfx.flagClear();
        const r = this.wrap.getBoundingClientRect();
        this.fxStage.spawnFireworks(r.left + 190, r.top - 8, 'STAGE CLEAR!');
        this.onScore(1000);
      }
    } else {
      this.labelEl.textContent = 'WORLD 1-1';
      if (pct < 92) this.clearedOnce = false;
    }

    if (this.hideTimer) window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      if (pct < 98) this.wrap.removeClass('is-visible');
    }, 2800);
  }

  private repositionInsideNote(): void {
    if (!this.activeScroller || !this.activeScroller.isConnected) return;
    const leaf = this.activeScroller.closest('.workspace-leaf-content') ?? this.activeScroller;
    const rect = leaf.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const bottomClearance = rect.bottom > window.innerHeight - 44 ? 42 : 14;
    const left = Math.max(
      Math.max(12, rect.left + 12),
      Math.min(rect.right - 258, window.innerWidth - 258)
    );
    const top = Math.max(
      Math.max(48, rect.top + 12),
      Math.min(rect.bottom - 90 - bottomClearance, window.innerHeight - 110)
    );

    this.wrap.setCssStyles({
      left: `${Math.round(left)}px`,
      top: `${Math.round(top)}px`,
    });
  }

  private drawScene(pct: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 240, 62);
    ctx.fillStyle = '#5c94fc';
    ctx.fillRect(0, 0, 240, 52);
    ctx.fillStyle = '#fcfcfc';
    ctx.fillRect(24, 8, 28, 8);
    ctx.fillRect(30, 4, 16, 4);
    ctx.fillRect(112, 6, 36, 8);
    ctx.fillRect(120, 2, 20, 4);

    // Ground bricks
    ctx.fillStyle = '#c84c0c';
    ctx.fillRect(0, 52, 240, 10);
    ctx.fillStyle = '#881400';
    for (let x = 0; x < 240; x += 16) ctx.fillRect(x, 52, 2, 10);
    ctx.fillStyle = '#fca044';
    ctx.fillRect(0, 52, 240, 2);

    // Flagpole
    ctx.fillStyle = '#00a800';
    ctx.fillRect(172, 8, 4, 44);
    ctx.fillStyle = '#f8d800';
    ctx.fillRect(170, 4, 8, 6);
    ctx.fillStyle = '#d82800';
    ctx.fillRect(158, pct >= 98 ? 38 : 12, 14, 10);

    // Mini Castle
    ctx.fillStyle = '#c84c0c';
    ctx.fillRect(196, 26, 36, 26);
    ctx.fillRect(202, 18, 24, 8);
    ctx.fillStyle = '#101014';
    ctx.fillRect(208, 38, 12, 14);

    // Mario running along track
    const mx = 6 + Math.round((pct / 100) * 144);
    const sp = pct >= 98 ? 'marioJump' : Math.floor(pct / 3) % 2 === 0 ? 'marioRun' : 'marioStand';
    drawSprite(ctx, sp, mx, pct >= 98 ? 18 : 20, 2);
  }
}
