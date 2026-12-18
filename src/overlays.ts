import type { ChiptuneSynth } from './chiptune';
import { isReducedMotion, renderSpriteToCanvas } from './pixel-sprites';
import type { FamicomFxSettings } from './settings';

/* ============================================================================
   1. Dragon Quest RPG Typewriter Notice (Global + Anchored near Copy Button)
   ============================================================================ */
export class RpgNoticeOverlay {
  private wrap: HTMLDivElement;
  private textEl: HTMLSpanElement;
  private getSettings: () => FamicomFxSettings;
  private sfx: ChiptuneSynth;

  private typeInterval = 0;
  private hideTimer = 0;
  private lastAnchoredMs = 0;
  private observer: MutationObserver | null = null;

  constructor(getSettings: () => FamicomFxSettings, sfx: ChiptuneSynth) {
    this.getSettings = getSettings;
    this.sfx = sfx;

    this.wrap = document.body.createDiv({
      cls: 'fc-rpg-notice',
      attr: { 'aria-hidden': 'true' },
    });
    this.textEl = this.wrap.createSpan({ cls: 'fc-rpg-notice-text' });
    this.wrap.createSpan({ cls: 'fc-rpg-tri', text: '▼' });
    this.wrap.addEventListener('click', () => this.hide());

    this.startObserver();
  }

  public show(message: string): void {
    if (!this.getSettings().enableRpgNotice) return;
    this.wrap.removeClass('is-anchored');
    this.wrap.setCssStyles({ left: '', top: '', right: '', bottom: '' });
    this.runTypewriter(message, 3400);
  }

  public showNear(rect: DOMRect, message: string): void {
    if (!this.getSettings().enableRpgNotice) return;
    this.lastAnchoredMs = performance.now();
    const boxW = 240;
    const left = Math.max(12, Math.min(window.innerWidth - boxW - 12, rect.left + rect.width / 2 - boxW / 2));
    const preferTop = rect.top - 56;
    const top = preferTop >= 44 ? preferTop : Math.min(window.innerHeight - 70, rect.bottom + 8);
    this.wrap.addClass('is-anchored');
    this.wrap.setCssStyles({
      left: `${Math.round(left)}px`,
      top: `${Math.round(top)}px`,
      right: 'auto',
      bottom: 'auto',
    });
    this.runTypewriter(message, 2500);
  }

  public hide(): void {
    if (this.typeInterval) {
      window.clearInterval(this.typeInterval);
      this.typeInterval = 0;
    }
    if (this.hideTimer) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = 0;
    }
    this.wrap.removeClass('is-visible');
  }

  public destroy(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.hide();
    this.wrap.remove();
  }

  private runTypewriter(message: string, durationMs: number): void {
    this.hide();
    const clean = message.replace(/\s+/g, ' ').trim();
    const display = clean.length > 42 ? `${clean.slice(0, 40)}…` : clean;
    this.wrap.addClass('is-visible');

    if (isReducedMotion()) {
      this.textEl.textContent = display;
    } else {
      this.textEl.textContent = '';
      let idx = 0;
      this.typeInterval = window.setInterval(() => {
        if (idx < display.length) {
          this.textEl.textContent += display[idx++];
          if (idx % 2 === 1) this.sfx.rpgBeep();
        } else {
          window.clearInterval(this.typeInterval);
          this.typeInterval = 0;
        }
      }, 34);
    }

    this.hideTimer = window.setTimeout(() => this.hide(), durationMs);
  }

  private startObserver(): void {
    this.observer = new MutationObserver((mutations) => {
      if (!this.getSettings().enableRpgNotice) return;
      if (performance.now() - this.lastAnchoredMs < 500) return;
      for (const m of mutations) {
        for (const node of Array.from(m.addedNodes)) {
          if (!node.instanceOf(HTMLElement)) continue;
          if (node.classList.contains('notice')) {
            window.setTimeout(() => {
              if (performance.now() - this.lastAnchoredMs < 500) return;
              const txt = node.textContent?.trim();
              if (txt) this.show(txt);
            }, 0);
          }
        }
      }
    });
    this.observer.observe(document.body, { childList: true, subtree: true });
  }
}

/* ============================================================================
   3. Battle City STAGE Curtain (New Note)
   ============================================================================ */
export class StageCurtainOverlay {
  private wrap: HTMLDivElement;
  private labelEl: HTMLDivElement;
  private getSettings: () => FamicomFxSettings;
  private sfx: ChiptuneSynth;
  private stageCount = 0;
  private closeTimer = 0;
  private cleanupTimer = 0;

  constructor(getSettings: () => FamicomFxSettings, sfx: ChiptuneSynth) {
    this.getSettings = getSettings;
    this.sfx = sfx;

    this.wrap = document.body.createDiv({
      cls: 'fc-stage-curtain',
      attr: { 'aria-hidden': 'true' },
    });
    this.wrap.createDiv({ cls: 'fc-curtain-top' });
    this.wrap.createDiv({ cls: 'fc-curtain-bottom' });
    const textWrap = this.wrap.createDiv({ cls: 'fc-curtain-text' });
    this.labelEl = textWrap.createDiv({ cls: 'fc-curtain-stage', text: 'STAGE 01' });
    textWrap.createDiv({ cls: 'fc-curtain-sub', text: 'PLAYER 1 READY' });
  }

  public trigger(noteTitle?: string): void {
    if (isReducedMotion() || !this.getSettings().enableStageCurtain) return;
    this.stageCount++;
    this.labelEl.textContent = noteTitle
      ? `STAGE ${String(this.stageCount).padStart(2, '0')} · ${noteTitle.slice(0, 14)}`
      : `STAGE ${String(this.stageCount).padStart(2, '0')}`;

    if (this.closeTimer) window.clearTimeout(this.closeTimer);
    if (this.cleanupTimer) window.clearTimeout(this.cleanupTimer);

    this.wrap.addClass('is-active');
    window.requestAnimationFrame(() => this.wrap.addClass('is-closed'));
    this.sfx.stage();

    this.closeTimer = window.setTimeout(() => {
      this.wrap.removeClass('is-closed');
      this.cleanupTimer = window.setTimeout(() => {
        this.wrap.removeClass('is-active');
      }, 320);
    }, 780);
  }

  public destroy(): void {
    if (this.closeTimer) window.clearTimeout(this.closeTimer);
    if (this.cleanupTimer) window.clearTimeout(this.cleanupTimer);
    this.wrap.remove();
  }
}

/* ============================================================================
   4. Duck Hunt Laughing Dog (Zero Search Results)
   ============================================================================ */
export class DuckHuntOverlay {
  private wrap: HTMLDivElement;
  private dogCanvas: HTMLCanvasElement;
  private getSettings: () => FamicomFxSettings;
  private sfx: ChiptuneSynth;

  private observer: MutationObserver | null = null;
  private animTimer = 0;
  private hideTimer = 0;
  private frameFlip = false;
  private lastTriggerMs = 0;

  constructor(getSettings: () => FamicomFxSettings, sfx: ChiptuneSynth) {
    this.getSettings = getSettings;
    this.sfx = sfx;

    this.wrap = document.body.createDiv({
      cls: 'fc-duck-popup',
      attr: { 'aria-hidden': 'true' },
    });
    this.wrap.createDiv({ cls: 'fc-duck-msg', text: '没找到笔记！HEH HEH!' });
    this.dogCanvas = this.wrap.createEl('canvas', {
      cls: 'fc-pixel-canvas fc-duck-dog',
      attr: { width: '72', height: '64' },
    });
    this.wrap.createDiv({ cls: 'fc-duck-grass' });
    this.wrap.addEventListener('click', () => this.hide());
    renderSpriteToCanvas(this.dogCanvas, 'duckDog1', 4, 0, 0);

    this.startObserver();
  }

  public trigger(anchorRect?: DOMRect): void {
    if (isReducedMotion() || !this.getSettings().enableDuckHuntSearch) return;
    const now = performance.now();
    if (now - this.lastTriggerMs < 1600) return;
    this.lastTriggerMs = now;

    if (anchorRect && anchorRect.width > 0) {
      const left = Math.max(12, Math.min(window.innerWidth - 220, anchorRect.left));
      const top = Math.max(52, Math.min(window.innerHeight - 130, anchorRect.bottom + 8));
      this.wrap.setCssStyles({ left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, right: 'auto', bottom: 'auto' });
    } else {
      this.wrap.setCssStyles({ left: '', top: '', right: '24px', bottom: '44px' });
    }

    this.wrap.addClass('is-visible');
    this.sfx.duck();
    if (this.animTimer) window.clearInterval(this.animTimer);
    this.animTimer = window.setInterval(() => {
      this.frameFlip = !this.frameFlip;
      renderSpriteToCanvas(this.dogCanvas, this.frameFlip ? 'duckDog1' : 'duckDog2', 4, 0, 0);
    }, 140);

    if (this.hideTimer) window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => this.hide(), 3100);
  }

  public hide(): void {
    this.wrap.removeClass('is-visible');
    if (this.animTimer) {
      window.clearInterval(this.animTimer);
      this.animTimer = 0;
    }
    if (this.hideTimer) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = 0;
    }
  }

  public destroy(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.hide();
    this.wrap.remove();
  }

  private startObserver(): void {
    this.observer = new MutationObserver((mutations) => {
      if (!this.getSettings().enableDuckHuntSearch) return;
      for (const m of mutations) {
        for (const node of Array.from(m.addedNodes)) {
          if (!node.instanceOf(HTMLElement)) continue;
          const emptyEl =
            node.classList.contains('search-empty-state') || node.classList.contains('suggestion-empty')
              ? node
              : node.querySelector('.search-empty-state, .suggestion-empty');
          if (emptyEl && emptyEl.instanceOf(HTMLElement)) {
            this.trigger(emptyEl.getBoundingClientRect());
            return;
          }
        }
      }
    });
    this.observer.observe(document.body, { childList: true, subtree: true });
  }
}

/* ============================================================================
   5. Classic PAUSE on Window Blur
   ============================================================================ */
export class PauseOverlay {
  private wrap: HTMLDivElement;
  private getSettings: () => FamicomFxSettings;
  private sfx: ChiptuneSynth;
  private blurTimer = 0;
  private boundBlur: () => void;
  private boundFocus: () => void;

  constructor(getSettings: () => FamicomFxSettings, sfx: ChiptuneSynth) {
    this.getSettings = getSettings;
    this.sfx = sfx;

    this.wrap = document.body.createDiv({
      cls: 'fc-pause-overlay',
      attr: { 'aria-hidden': 'true' },
    });
    this.wrap.createDiv({ cls: 'fc-pause-text', text: 'PAUSE' });
    this.wrap.createDiv({ cls: 'fc-pause-sub', text: '点击任意位置或切回窗口继续写作' });
    this.wrap.addEventListener('click', () => this.hide());

    this.boundBlur = () => {
      if (!this.getSettings().enablePauseOnBlur) return;
      if (this.blurTimer) window.clearTimeout(this.blurTimer);
      // Delay briefly so document.activeElement settles; ignore focus moving into
      // embedded <webview> / <iframe> (e.g., Obsidian Web Viewer or HTML previews)
      this.blurTimer = window.setTimeout(() => {
        this.blurTimer = 0;
        if (!this.getSettings().enablePauseOnBlur) return;
        if (document.hasFocus()) return;
        if (this.isFocusInsideEmbeddedFrame()) return;
        this.show();
      }, 80);
    };
    this.boundFocus = () => {
      if (this.blurTimer) {
        window.clearTimeout(this.blurTimer);
        this.blurTimer = 0;
      }
      this.hide();
    };

    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('focus', this.boundFocus);
  }

  public show(): void {
    this.wrap.addClass('is-visible');
    this.sfx.pause();
  }

  public hide(): void {
    this.wrap.removeClass('is-visible');
  }

  public destroy(): void {
    if (this.blurTimer) {
      window.clearTimeout(this.blurTimer);
      this.blurTimer = 0;
    }
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('focus', this.boundFocus);
    this.wrap.remove();
  }

  private isFocusInsideEmbeddedFrame(): boolean {
    const active = document.activeElement;
    if (active) {
      const tag = active.tagName.toUpperCase();
      if (tag === 'WEBVIEW' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
        return true;
      }
      if (active.closest('webview, iframe, .webview-container')) {
        return true;
      }
    }
    // Also guard when the pointer is hovering directly over an embedded webpage/HTML pane
    if (document.querySelector('webview:hover, iframe:hover')) {
      return true;
    }
    return false;
  }
}

/* ============================================================================
   6. Contra Konami Code 30-Lives Banner
   ============================================================================ */
export class KonamiOverlay {
  private wrap: HTMLDivElement;
  private hideTimer = 0;

  constructor() {
    this.wrap = document.body.createDiv({
      cls: 'fc-konami-overlay',
      attr: { 'aria-hidden': 'true' },
    });
    this.wrap.createDiv({ cls: 'fc-konami-title', text: '🦅 30 LIVES!' });
    this.wrap.createDiv({
      cls: 'fc-konami-sub',
      text: '魂斗罗秘籍生效 · 已切换纪念金卡带配色与 ♥×30！',
    });
  }

  public show(): void {
    this.wrap.addClass('is-visible');
    if (this.hideTimer) window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      this.wrap.removeClass('is-visible');
    }, 2600);
  }

  public destroy(): void {
    if (this.hideTimer) window.clearTimeout(this.hideTimer);
    this.wrap.remove();
  }
}
