import type { ChiptuneSynth } from './chiptune';
import { isReducedMotion, renderSpriteToCanvas } from './pixel-sprites';
import type { FamicomFxSettings } from './settings';

export class SalamanderSelectionOverlay {
  private wrap: HTMLDivElement;
  private viperCanvas: HTMLCanvasElement;
  private beamEl: HTMLDivElement;
  private countEl: HTMLSpanElement;
  private getSettings: () => FamicomFxSettings;
  private sfx: ChiptuneSynth;

  private activeOrigin: 'editor' | 'dom' | null = null;
  private fadeTimer = 0;
  private animTimer = 0;
  private frameFlip = false;
  private isPointerDown = false;

  private boundPointerDown: () => void;
  private boundPointerUp: () => void;
  private boundDomSelection: () => void;

  constructor(getSettings: () => FamicomFxSettings, sfx: ChiptuneSynth) {
    this.getSettings = getSettings;
    this.sfx = sfx;

    this.wrap = document.body.createDiv({
      cls: 'fc-salamander-sel',
      attr: { 'aria-hidden': 'true' },
    });
    this.wrap.createDiv({ cls: 'fc-sal-option-orb' });
    this.viperCanvas = this.wrap.createEl('canvas', {
      cls: 'fc-pixel-canvas',
      attr: { width: '44', height: '20' },
    });
    this.beamEl = this.wrap.createDiv({ cls: 'fc-sal-beam' });
    this.wrap.createDiv({ cls: 'fc-sal-tip' });
    const badge = this.wrap.createDiv({ cls: 'fc-sal-badge' });
    badge.createSpan({ cls: 'fc-sal-lock-pop', text: 'LASER LOCK!' });
    this.countEl = badge.createSpan({ text: '0 字' });

    renderSpriteToCanvas(this.viperCanvas, 'vicViper1', 2, 0, 0);

    this.boundPointerDown = () => {
      this.isPointerDown = true;
    };
    this.boundPointerUp = () => {
      this.isPointerDown = false;
      if (this.wrap.hasClass('is-visible')) {
        this.lockAndScheduleHide();
      }
    };
    this.boundDomSelection = () => this.handleDomSelection();

    window.addEventListener('pointerdown', this.boundPointerDown, true);
    window.addEventListener('pointerup', this.boundPointerUp, true);
    document.addEventListener('selectionchange', this.boundDomSelection);
  }

  public destroy(): void {
    window.removeEventListener('pointerdown', this.boundPointerDown, true);
    window.removeEventListener('pointerup', this.boundPointerUp, true);
    document.removeEventListener('selectionchange', this.boundDomSelection);
    this.stopTimers();
    this.wrap.remove();
  }

  public update(
    leftEdgeX: number,
    topY: number,
    spanWidth: number,
    charCount: number,
    lineCount: number,
    origin: 'editor' | 'dom'
  ): void {
    if (isReducedMotion() || !this.getSettings().enableSalamanderSelection) return;
    this.activeOrigin = origin;

    const label = lineCount > 1 ? `${charCount}字·${lineCount}行` : `${charCount} 字`;
    this.countEl.textContent = label;
    const hasOption = charCount >= 25;
    this.wrap.toggleClass('has-option', hasOption);

    const shipOffset = hasOption ? 60 : 44;
    const maxBeamW = Math.max(44, window.innerWidth - leftEdgeX - 120);
    const beamW = Math.max(36, Math.min(maxBeamW, Math.round(spanWidth)));
    this.beamEl.setCssStyles({ width: `${beamW}px` });

    const leftX = Math.max(
      10,
      Math.min(window.innerWidth - beamW - 145, Math.round(leftEdgeX - shipOffset))
    );
    const clampedTop = Math.max(54, Math.min(window.innerHeight - 36, Math.round(topY - 6)));
    this.wrap.setCssStyles({
      left: `${leftX}px`,
      top: `${clampedTop}px`,
    });

    this.wrap.addClass('is-visible');
    this.wrap.removeClass('is-locked');
    this.startThrusterAnim();

    if (this.fadeTimer) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = 0;
    }
    if (!this.isPointerDown) {
      this.lockAndScheduleHide();
    }
  }

  public clear(origin?: 'editor' | 'dom'): void {
    if (origin && this.activeOrigin && this.activeOrigin !== origin) return;
    this.activeOrigin = null;
    this.wrap.removeClass('is-visible', 'is-locked', 'has-option');
    this.stopTimers();
  }

  public triggerDemo(): void {
    const cx = Math.max(120, Math.round(window.innerWidth / 2 - 140));
    const cy = Math.round(window.innerHeight / 2);
    this.update(cx, cy, 240, 36, 2, 'dom');
    this.lockAndScheduleHide();
  }

  private lockAndScheduleHide(): void {
    this.wrap.addClass('is-locked');
    this.sfx.laser();
    if (this.fadeTimer) window.clearTimeout(this.fadeTimer);
    this.fadeTimer = window.setTimeout(() => {
      this.clear();
    }, 1750);
  }

  private startThrusterAnim(): void {
    if (this.animTimer) return;
    this.animTimer = window.setInterval(() => {
      this.frameFlip = !this.frameFlip;
      renderSpriteToCanvas(this.viperCanvas, this.frameFlip ? 'vicViper1' : 'vicViper2', 2, 0, 0);
    }, 85);
  }

  private stopTimers(): void {
    if (this.fadeTimer) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = 0;
    }
    if (this.animTimer) {
      window.clearInterval(this.animTimer);
      this.animTimer = 0;
    }
  }

  private handleDomSelection(): void {
    if (!this.getSettings().enableSalamanderSelection) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      this.clear('dom');
      return;
    }
    const anchorEl =
      sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement ?? null;
    if (anchorEl?.closest('.cm-editor')) return; // CM6 ViewPlugin handles Live Preview

    const text = sel.toString().trim();
    if (!text) {
      this.clear('dom');
      return;
    }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (rect.width <= 0 && rect.height <= 0) return;

    const lines = text.split(/\n/).filter(Boolean).length;
    const len = text.replace(/\s+/g, '').length;
    if (len < 1) return;

    this.update(rect.left, rect.top, rect.width, len, Math.max(1, lines), 'dom');
  }
}
