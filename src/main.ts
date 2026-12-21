import { Notice, Plugin, TFile } from 'obsidian';
import { EditorView, ViewPlugin, type ViewUpdate } from '@codemirror/view';
import {
  destroyCaretMirror,
  getContentEditableCaretCoords,
  getNativeInputCaretCoords,
  isTrackableContentEditable,
  isTrackableNativeInput,
} from './caret-tracker';
import { ChiptuneSynth } from './chiptune';
import { FxStage } from './fx-stage';
import {
  DuckHuntOverlay,
  KonamiOverlay,
  PauseOverlay,
  RpgNoticeOverlay,
  StageCurtainOverlay,
} from './overlays';
import { FamicomPlaygroundModal } from './playground-modal';
import { ReadingFlagpoleOverlay } from './reading-flagpole';
import { SalamanderSelectionOverlay } from './selection-laser';
import {
  DEFAULT_SETTINGS,
  FamicomSettingTab,
  parseSettings,
  type FamicomFxSettings,
} from './settings';

const KONAMI_SEQ = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

export default class FamicomAllStarsPlugin extends Plugin {
  settings: FamicomFxSettings = { ...DEFAULT_SETTINGS };
  sfx!: ChiptuneSynth;
  fxStage!: FxStage;
  selectionLaser!: SalamanderSelectionOverlay;
  readingFlagpole!: ReadingFlagpoleOverlay;
  rpgNotice!: RpgNoticeOverlay;
  stageCurtain!: StageCurtainOverlay;
  duckHunt!: DuckHuntOverlay;
  pauseOverlay!: PauseOverlay;
  konamiOverlay!: KonamiOverlay;

  private statusEl: HTMLElement | null = null;
  private score = 0;
  private coins = 0;
  private layoutReady = false;
  private konamiPos = 0;
  private lastCheckboxMs = 0;
  private lastTagMs = 0;
  private lastLinkMs = 0;
  private lastFoldMs = 0;
  private lastNativeKeyWasDelete = false;
  private pendingNativeDeleteLen = 0;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.sfx = new ChiptuneSynth(() => this.settings);
    this.fxStage = new FxStage(
      () => this.settings,
      this.sfx,
      (pts) => this.addScore(pts)
    );
    this.selectionLaser = new SalamanderSelectionOverlay(() => this.settings, this.sfx);
    this.readingFlagpole = new ReadingFlagpoleOverlay(
      () => this.settings,
      this.sfx,
      this.fxStage,
      (pts) => this.addScore(pts)
    );
    this.rpgNotice = new RpgNoticeOverlay(() => this.settings, this.sfx);
    this.stageCurtain = new StageCurtainOverlay(() => this.settings, this.sfx);
    this.duckHunt = new DuckHuntOverlay(() => this.settings, this.sfx);
    this.pauseOverlay = new PauseOverlay(() => this.settings, this.sfx);
    this.konamiOverlay = new KonamiOverlay();

    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass('fc-hud-status');
    this.statusEl.addEventListener('click', () => this.openPlayground());
    this.syncGoldCartBodyClass();
    this.refreshHudStatus();

    this.registerEditorExtension(this.buildCmExtension());
    this.registerDomHooks();
    this.registerVaultHooks();
    this.registerCommandsAndRibbon();
    this.addSettingTab(new FamicomSettingTab(this.app, this));

    this.app.workspace.onLayoutReady(() => {
      this.layoutReady = true;
    });
  }

  onunload(): void {
    document.body.removeClass('fc-gold-cart');
    destroyCaretMirror();
    this.fxStage?.destroy();
    this.selectionLaser?.destroy();
    this.readingFlagpole?.destroy();
    this.rpgNotice?.destroy();
    this.stageCurtain?.destroy();
    this.duckHunt?.destroy();
    this.pauseOverlay?.destroy();
    this.konamiOverlay?.destroy();
    this.sfx?.destroy();
  }

  public openPlayground(): void {
    new FamicomPlaygroundModal(this.app, this).open();
  }

  public async triggerKonamiCode(): Promise<void> {
    this.settings.goldCartUnlocked = !this.settings.goldCartUnlocked;
    await this.saveSettings();
    this.syncGoldCartBodyClass();
    this.refreshHudStatus();
    if (this.settings.goldCartUnlocked) {
      this.konamiOverlay.show();
      this.sfx.konami();
      this.addScore(3000);
    } else {
      this.rpgNotice.show('已切回经典红白机酒红配色！');
    }
  }

  public async loadSettings(): Promise<void> {
    const raw: unknown = await this.loadData();
    this.settings = parseSettings(raw);
  }

  public async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.syncGoldCartBodyClass();
    this.refreshHudStatus();
    this.readingFlagpole?.onSettingsChanged();
  }

  private syncGoldCartBodyClass(): void {
    document.body.toggleClass('fc-gold-cart', this.settings.goldCartUnlocked);
  }

  private addScore(pts: number): void {
    this.score += pts;
    this.refreshHudStatus();
  }

  private refreshHudStatus(): void {
    if (!this.statusEl) return;
    if (!this.settings.enableHudStatus) {
      this.statusEl.addClass('is-hidden');
      return;
    }
    this.statusEl.removeClass('is-hidden');
    const lives = this.settings.goldCartUnlocked ? '♥×30' : '♥×03';
    this.statusEl.textContent = `1P ${String(this.score).padStart(6, '0')} · 🪙×${String(this.coins).padStart(2, '0')} · ${lives}`;
  }

  private buildCmExtension() {
    const fxStage = this.fxStage;
    const selectionLaser = this.selectionLaser;
    const getSettings = () => this.settings;

    return ViewPlugin.fromClass(
      class {
        private view: EditorView;
        private rafSync = 0;
        private pendingAction: 'none' | 'type' | 'enter' | 'delete' = 'none';
        private pendingDeletedLen = 0;
        private boundScroll: () => void;

        constructor(view: EditorView) {
          this.view = view;
          this.boundScroll = () => {
            selectionLaser.clear('editor');
          };
          view.scrollDOM.addEventListener('scroll', this.boundScroll, { passive: true });
        }

        update(update: ViewUpdate): void {
          const hasFocus =
            update.view.hasFocus || update.view.dom.contains(document.activeElement);

          if (update.focusChanged && !hasFocus) {
            this.pendingAction = 'none';
            this.pendingDeletedLen = 0;
            fxStage.clearCaret();
            selectionLaser.clear('editor');
            return;
          }
          if (!hasFocus) return;

          let action: 'none' | 'type' | 'enter' | 'delete' = 'none';
          let deletedLen = 0;

          if (update.docChanged) {
            const isDelete = update.transactions.some((tr) => tr.isUserEvent('delete'));
            const isInput = update.transactions.some((tr) => tr.isUserEvent('input'));

            let insertedLen = 0;
            let insertedNewline = false;
            update.changes.iterChanges((fromA, toA, _fromB, _toB, inserted) => {
              if (toA > fromA) deletedLen += toA - fromA;
              insertedLen += inserted.length;
              if (inserted.lines > 1) insertedNewline = true;
            });

            if (isDelete || (deletedLen > 0 && insertedLen === 0 && !isInput)) {
              action = 'delete';
            } else if (insertedNewline) {
              action = 'enter';
            } else if (isInput || insertedLen > 0) {
              action = 'type';
            }
          }

          // Accumulate pending action so trailing geometryChanged/selectionSet updates
          // (from image embeds, Tasks widgets, highlights, etc.) NEVER wipe out a typing event!
          if (action !== 'none') {
            if (action === 'enter' || this.pendingAction === 'none') {
              this.pendingAction = action;
            } else if (action === 'delete' && this.pendingAction !== 'enter') {
              this.pendingAction = 'delete';
            } else if (action === 'type' && this.pendingAction === 'delete') {
              this.pendingAction = 'type';
            }
            this.pendingDeletedLen += deletedLen;
          }

          if (action !== 'none' || update.selectionSet || update.geometryChanged) {
            if (!this.rafSync) {
              this.rafSync = window.requestAnimationFrame(() => {
                this.rafSync = 0;
                const act = this.pendingAction;
                const del = this.pendingDeletedLen;
                this.pendingAction = 'none';
                this.pendingDeletedLen = 0;
                this.syncState(act, del);
              });
            }
          }
        }

        private resolveCaretCoords(head: number): { left: number; top: number; bottom: number } | null {
          const direct =
            this.view.coordsAtPos(head, -1) ??
            this.view.coordsAtPos(head, 1) ??
            this.view.coordsAtPos(head);
          if (direct && (direct.bottom > 0 || direct.top > 0)) {
            return direct;
          }
          // Fallback to DOM Selection rect (handles widget / image-embed / IME boundaries)
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0).cloneRange();
            range.collapse(false);
            const rects = range.getClientRects();
            if (rects.length > 0) {
              const r = rects[rects.length - 1];
              if (r.height > 0) return { left: r.left, top: r.top, bottom: r.bottom };
            }
            const br = range.getBoundingClientRect();
            if (br.height > 0) return { left: br.left, top: br.top, bottom: br.bottom };
          }
          return null;
        }

        private syncState(action: 'none' | 'type' | 'enter' | 'delete', deletedLen: number): void {
          const hasFocus =
            this.view.hasFocus || this.view.dom.contains(document.activeElement);
          if (!hasFocus) return;

          const sel = this.view.state.selection.main;
          const coords = this.resolveCaretCoords(sel.head);
          if (!coords) {
            fxStage.clearCaret();
            selectionLaser.clear('editor');
            return;
          }

          const scrollerRect = this.view.scrollDOM.getBoundingClientRect();
          const inside =
            coords.bottom >= scrollerRect.top - 12 &&
            coords.top <= scrollerRect.bottom + 12 &&
            coords.left >= scrollerRect.left - 24 &&
            coords.left <= scrollerRect.right + 24;

          if (!inside) {
            fxStage.clearCaret();
            selectionLaser.clear('editor');
            return;
          }

          // Salamander Laser Selection on highlighted text
          if (!sel.empty && action === 'none') {
            const selectedText = this.view.state.sliceDoc(sel.from, sel.to);
            const nonSpace = selectedText.replace(/\s+/g, '').length;
            const charCount = nonSpace > 0 ? nonSpace : selectedText.replace(/[\r\n]/g, '').length;
            if (charCount >= 1 && getSettings().enableSalamanderSelection) {
              fxStage.clearCaret();
              const fromLine = this.view.state.doc.lineAt(sel.from).number;
              const toLine = this.view.state.doc.lineAt(sel.to).number;
              const lineCount = Math.max(1, toLine - fromLine + 1);

              const fromCoords = this.view.coordsAtPos(sel.from);
              const toCoords = this.view.coordsAtPos(sel.to);
              let leftX = coords.left;
              let topY = coords.top;
              let spanWidth = 120;

              if (fromCoords && toCoords && Math.abs(fromCoords.top - toCoords.top) < 14) {
                leftX = Math.min(fromCoords.left, toCoords.left);
                topY = Math.min(fromCoords.top, toCoords.top);
                spanWidth = Math.max(40, Math.abs(toCoords.right - fromCoords.left));
              } else if (fromCoords) {
                leftX = fromCoords.left;
                topY = Math.max(scrollerRect.top + 8, fromCoords.top);
                spanWidth = Math.max(80, Math.min(340, scrollerRect.width * 0.55));
              }

              selectionLaser.update(leftX, topY, spanWidth, charCount, lineCount, 'editor');
              return;
            }
          }

          selectionLaser.clear('editor');
          const caretY = coords.bottom - Math.min(3, (coords.bottom - coords.top) * 0.1);
          if (action === 'delete') {
            fxStage.onPacManDelete(coords.left, caretY, deletedLen);
          } else if (action === 'enter') {
            fxStage.onMarioType(coords.left, caretY, true);
          } else if (action === 'type') {
            fxStage.onMarioType(coords.left, caretY, false);
          }
        }

        destroy(): void {
          if (this.rafSync) window.cancelAnimationFrame(this.rafSync);
          this.view.scrollDOM.removeEventListener('scroll', this.boundScroll);
        }
      }
    );
  }

  private registerDomHooks(): void {
    // 1. Native inputs & contenteditable (note title, search, command palette)
    this.registerDomEvent(
      document,
      'keydown',
      (e: KeyboardEvent) => {
        const target = e.target;
        const isEditable =
          target instanceof Element &&
          (isTrackableNativeInput(target) ||
            isTrackableContentEditable(target) ||
            !!target.closest('.cm-editor'));

        if (isEditable && target instanceof Element && !target.closest('.cm-editor')) {
          if (e.key === 'Backspace' || e.key === 'Delete') {
            this.lastNativeKeyWasDelete = true;
            if (isTrackableNativeInput(target)) {
              const start = target.selectionStart ?? 0;
              const end = target.selectionEnd ?? 0;
              this.pendingNativeDeleteLen = Math.max(1, end - start);
            } else {
              const sel = window.getSelection();
              this.pendingNativeDeleteLen = Math.max(1, sel?.toString().length ?? 1);
            }
          } else {
            this.lastNativeKeyWasDelete = false;
            this.pendingNativeDeleteLen = 0;
          }
          return;
        }

        // Global Konami Code listener (outside editable inputs)
        if (!isEditable && this.settings.enableKonamiCode) {
          const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
          if (key === KONAMI_SEQ[this.konamiPos]) {
            this.konamiPos++;
            if (this.konamiPos === KONAMI_SEQ.length) {
              this.konamiPos = 0;
              void this.triggerKonamiCode();
            }
          } else {
            this.konamiPos = 0;
          }
        }
      },
      true
    );

    this.registerDomEvent(
      document,
      'input',
      (e: Event) => {
        const el = e.target;
        if (!(el instanceof Element)) return;
        let coords = null;
        if (isTrackableNativeInput(el)) {
          coords = getNativeInputCaretCoords(el);
        } else if (isTrackableContentEditable(el)) {
          coords = getContentEditableCaretCoords(el);
        } else {
          return;
        }
        if (!coords) return;

        if (this.lastNativeKeyWasDelete) {
          this.fxStage.onPacManDelete(coords.x, coords.y, this.pendingNativeDeleteLen);
          this.lastNativeKeyWasDelete = false;
          this.pendingNativeDeleteLen = 0;
        } else {
          this.fxStage.onMarioType(coords.x, coords.y, false);
        }
      },
      true
    );

    // 2. Pointerdown capture for Live Preview task checkboxes before CM6 replaces DOM
    this.registerDomEvent(
      document,
      'pointerdown',
      (e: PointerEvent) => {
        const target = e.target;
        if (!(target instanceof Node) || !target.instanceOf(HTMLElement)) return;

        const cb = target.closest('input.task-list-item-checkbox');
        if (cb && cb.instanceOf(HTMLInputElement)) {
          const now = performance.now();
          if (now - this.lastCheckboxMs < 180) return;
          this.lastCheckboxMs = now;
          const willCheck = !cb.checked;
          const rect = cb.getBoundingClientRect();
          if (willCheck) {
            this.coins++;
            this.refreshHudStatus();
            // Check if all visible task checkboxes in the same leaf are now checked
            const leaf = cb.closest('.workspace-leaf-content');
            let allDone = false;
            if (leaf) {
              const allBoxes = Array.from(
                leaf.querySelectorAll('input.task-list-item-checkbox')
              ).filter((el): el is HTMLInputElement => el.instanceOf(HTMLInputElement));
              const remainingUnchecked = allBoxes.filter((box) => box !== cb && !box.checked).length;
              allDone = allBoxes.length >= 2 && remainingUnchecked === 0;
            }
            this.fxStage.spawnCoinPop(rect, allDone);
            if (allDone) {
              this.rpgNotice.show('本页任务全部完成！获得了 1UP 绿蘑菇！');
            }
          } else {
            this.coins = Math.max(0, this.coins - 1);
            this.refreshHudStatus();
          }
        }
      },
      true
    );

    // 3. Click capture for Copy Code, Tags, Internal Links, and Folds
    this.registerDomEvent(
      document,
      'click',
      (e: MouseEvent) => {
        const target = e.target;
        if (!(target instanceof Node) || !target.instanceOf(HTMLElement)) return;

        // Code block Copy button -> RPG Dialog near button
        const copyBtn = target.closest('.copy-code-button');
        if (copyBtn && copyBtn.instanceOf(HTMLElement)) {
          this.sfx.coin();
          this.rpgNotice.showNear(copyBtn.getBoundingClientRect(), '获得了 代码片段！');
          return;
        }

        // Tags -> Contra S Capsule
        const tagEl = target.closest('a.tag, .cm-hashtag, .multi-select-pill');
        if (tagEl && tagEl.instanceOf(HTMLElement)) {
          const now = performance.now();
          if (now - this.lastTagMs > 180) {
            this.lastTagMs = now;
            this.fxStage.spawnContraTag(tagEl.getBoundingClientRect());
          }
          return;
        }

        // Internal Links -> Mario Green Warp Pipe
        const linkEl = target.closest('a.internal-link, .cm-hmd-internal-link');
        if (linkEl && linkEl.instanceOf(HTMLElement)) {
          const now = performance.now();
          if (now - this.lastLinkMs > 220) {
            this.lastLinkMs = now;
            this.fxStage.spawnPipeWarp(linkEl.getBoundingClientRect());
          }
          return;
        }

        // Fold toggles -> Ice Climber Hammer
        const foldEl = target.closest('.collapse-indicator, .callout-title, .metadata-properties-heading');
        if (foldEl && foldEl.instanceOf(HTMLElement)) {
          const now = performance.now();
          if (now - this.lastFoldMs > 220) {
            this.lastFoldMs = now;
            this.fxStage.spawnIceFold(foldEl.getBoundingClientRect());
          }
        }
      },
      true
    );
  }

  private registerVaultHooks(): void {
    this.registerEvent(
      this.app.vault.on('create', (file) => {
        if (!this.layoutReady) return;
        if (file instanceof TFile && file.extension === 'md') {
          this.stageCurtain.trigger(file.basename);
        }
      })
    );

    this.registerEvent(
      this.app.vault.on('delete', () => {
        if (!this.layoutReady) return;
        this.fxStage.spawnBombermanBlast(
          Math.round(window.innerWidth * 0.18),
          Math.round(window.innerHeight * 0.42)
        );
      })
    );
  }

  private registerCommandsAndRibbon(): void {
    this.addRibbonIcon('gamepad-2', '红白机 9999 合一全明星游乐场', () => {
      this.openPlayground();
    });

    this.addCommand({
      id: 'open-playground',
      name: '打开红白机 9999 合一全明星游乐场',
      callback: () => this.openPlayground(),
    });

    this.addCommand({
      id: 'toggle-8bit-sound',
      name: '开关 8-bit 合成音效',
      callback: () => {
        void (async () => {
          this.settings.enableSound = !this.settings.enableSound;
          await this.saveSettings();
          new Notice(this.settings.enableSound ? '8-bit 音效：已开启' : '8-bit 音效：已关闭');
          if (this.settings.enableSound) this.sfx.coin();
        })();
      },
    });

    this.addCommand({
      id: 'trigger-konami-gold',
      name: '切换魂斗罗 30 条命纪念金卡带模式',
      callback: () => {
        void this.triggerKonamiCode();
      },
    });
  }
}
