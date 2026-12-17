import { App, PluginSettingTab, Setting } from 'obsidian';
import type FamicomAllStarsPlugin from './main';

export interface FamicomFxSettings {
  enableSound: boolean;
  soundVolume: number;
  enableMarioCaret: boolean;
  enableSwordEvolution: boolean;
  enablePacManDelete: boolean;
  enableSalamanderSelection: boolean;
  enableBrickCoins: boolean;
  enablePipeLinks: boolean;
  enableContraTags: boolean;
  enableIceFolds: boolean;
  enableStageCurtain: boolean;
  enableBombermanDelete: boolean;
  enableFlagpoleReading: boolean;
  enableRpgNotice: boolean;
  enableDuckHuntSearch: boolean;
  enablePauseOnBlur: boolean;
  enableKonamiCode: boolean;
  enableHudStatus: boolean;
  goldCartUnlocked: boolean;
}

export const DEFAULT_SETTINGS: FamicomFxSettings = {
  enableSound: false,
  soundVolume: 0.55,
  enableMarioCaret: true,
  enableSwordEvolution: true,
  enablePacManDelete: true,
  enableSalamanderSelection: true,
  enableBrickCoins: true,
  enablePipeLinks: true,
  enableContraTags: true,
  enableIceFolds: true,
  enableStageCurtain: true,
  enableBombermanDelete: true,
  enableFlagpoleReading: true,
  enableRpgNotice: true,
  enableDuckHuntSearch: true,
  enablePauseOnBlur: true,
  enableKonamiCode: true,
  enableHudStatus: true,
  goldCartUnlocked: false,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSettings(raw: unknown): FamicomFxSettings {
  const result: FamicomFxSettings = { ...DEFAULT_SETTINGS };
  if (!isRecord(raw)) return result;

  const boolKeys: Array<keyof FamicomFxSettings> = [
    'enableSound',
    'enableMarioCaret',
    'enableSwordEvolution',
    'enablePacManDelete',
    'enableSalamanderSelection',
    'enableBrickCoins',
    'enablePipeLinks',
    'enableContraTags',
    'enableIceFolds',
    'enableStageCurtain',
    'enableBombermanDelete',
    'enableFlagpoleReading',
    'enableRpgNotice',
    'enableDuckHuntSearch',
    'enablePauseOnBlur',
    'enableKonamiCode',
    'enableHudStatus',
    'goldCartUnlocked',
  ];

  for (const key of boolKeys) {
    const val = raw[key];
    if (typeof val === 'boolean') {
      (result as unknown as Record<string, boolean>)[key] = val;
    }
  }

  if (typeof raw.soundVolume === 'number' && Number.isFinite(raw.soundVolume)) {
    result.soundVolume = Math.max(0.1, Math.min(1, raw.soundVolume));
  }

  return result;
}

export class FamicomSettingTab extends PluginSettingTab {
  private plugin: FamicomAllStarsPlugin;

  constructor(app: App, plugin: FamicomAllStarsPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl).setName('基础与音效').setHeading();

    new Setting(containerEl)
      .setName('8-bit 合成音效（默认关闭）')
      .setDesc('使用 WebAudio 现场合成红白机 2A03 风格音效，不含外部音频文件')
      .addToggle((t) =>
        t.setValue(this.plugin.settings.enableSound).onChange((v) => {
          void (async () => {
            this.plugin.settings.enableSound = v;
            await this.plugin.saveSettings();
            if (v) this.plugin.sfx.coin();
          })();
        })
      );

    new Setting(containerEl)
      .setName('音效音量')
      .setDesc('调节 8-bit 合成音效输出音量')
      .addSlider((s) =>
        s
          .setLimits(0.1, 1, 0.05)
          .setValue(this.plugin.settings.soundVolume)
          .setDynamicTooltip()
          .onChange((v) => {
            void (async () => {
              this.plugin.settings.soundVolume = v;
              await this.plugin.saveSettings();
            })();
          })
      );

    new Setting(containerEl)
      .setName('状态栏红白机 HUD')
      .setDesc('在底部状态栏显示 1P 分数、金币数与剩余生命')
      .addToggle((t) =>
        t.setValue(this.plugin.settings.enableHudStatus).onChange((v) => {
          void (async () => {
            this.plugin.settings.enableHudStatus = v;
            await this.plugin.saveSettings();
          })();
        })
      );

    new Setting(containerEl).setName('写作与编辑动效').setHeading();

    this.addBoolSetting(
      containerEl,
      '勇者斗恶龙 / 塞尔达 · 45° 像素勇者剑光标',
      '细剑尖轻点光标、剑身 45° 朝右上斜出（不挡正文也不撞中文输入法），每打字甩出 8-bit 金色星尘',
      'enableMarioCaret'
    );
    this.addBoolSetting(
      containerEl,
      '勇者剑 · 连续打字四阶进化',
      '连续输入时勇者剑自动升级：Lv.1 铁剑 → Lv.2 烈焰剑 → Lv.3 雷光圣剑 → Lv.4 黄金王者剑（停笔 4.5 秒冷却回 Lv.1）',
      'enableSwordEvolution'
    );
    this.addBoolSetting(
      containerEl,
      '吃豆人 · Backspace / Delete 删字吃字',
      '按删除键时吃豆人朝左张嘴把文字吃掉；选中整段删除触发大嘴吞噬',
      'enablePacManDelete'
    );
    this.addBoolSetting(
      containerEl,
      '沙罗曼蛇 · 划词选字战机激光',
      '拖选文字时蓝白战机 Vic Viper 发射脉冲激光报字数，选满 25 字亮出橙色 Option 子机',
      'enableSalamanderSelection'
    );

    new Setting(containerEl).setName('Markdown 与笔记交互').setHeading();

    this.addBoolSetting(
      containerEl,
      '超级马力欧 · ? 砖复选框顶金币 & 1UP',
      '勾选任务弹出旋转金币 +200，整篇任务全勾完召唤 1UP 绿蘑菇',
      'enableBrickCoins'
    );
    this.addBoolSetting(
      containerEl,
      '超级马力欧 · 双链钻绿水管',
      '点击内部双链 [[链接]] 时闪现绿水管瞬移特效',
      'enablePipeLinks'
    );
    this.addBoolSetting(
      containerEl,
      '魂斗罗 · 点击标签 S 散弹飞囊',
      '点击 #标签 飞出红色带翅膀的 S 胶囊并炸开星花',
      'enableContraTags'
    );
    this.addBoolSetting(
      containerEl,
      '敲冰块 · 折叠/展开敲冰砖',
      '折叠或展开标题、列表、Callout 时弹出小蓝锤敲碎冰砖',
      'enableIceFolds'
    );
    this.addBoolSetting(
      containerEl,
      '勇者斗恶龙 · RPG 打字机提示框',
      '复制代码或触发系统提示时，弹出经典双线蓝框逐字打印',
      'enableRpgNotice'
    );
    this.addBoolSetting(
      containerEl,
      '超级马力欧 · 长文滚动拉旗杆',
      '在长笔记中向下滚动时右下角跑酷，到底 100% 跳旗杆放烟花，点击一键回顶',
      'enableFlagpoleReading'
    );

    new Setting(containerEl).setName('文件、搜索与彩蛋').setHeading();

    this.addBoolSetting(
      containerEl,
      '坦克大战 · 新建笔记 STAGE 灰幕',
      '创建新笔记时合拢拉开经典灰色过场幕布',
      'enableStageCurtain'
    );
    this.addBoolSetting(
      containerEl,
      '炸弹人 · 删除笔记十字爆破',
      '删除笔记文件时炸出像素十字火焰',
      'enableBombermanDelete'
    );
    this.addBoolSetting(
      containerEl,
      '打鸭子 · 搜索无结果猎犬嘲笑',
      '搜索面板或命令面板无匹配结果时，草丛里钻出猎犬捂嘴嘲笑',
      'enableDuckHuntSearch'
    );
    this.addBoolSetting(
      containerEl,
      '经典 PAUSE · 窗口失焦暂停',
      '切出 Obsidian 窗口时显示 PAUSE 遮罩，切回自动继续',
      'enablePauseOnBlur'
    );
    this.addBoolSetting(
      containerEl,
      '魂斗罗秘籍 · ↑↑↓↓←→←→BA',
      '在非输入状态下敲出 Konami 秘籍，解锁 30 条命与纪念金卡带配色',
      'enableKonamiCode'
    );

    new Setting(containerEl).setName('体验台').setHeading();

    new Setting(containerEl)
      .setName('打开 9999 合一全明星游乐场')
      .setDesc('在一个面板里一键试玩全部动效和彩蛋')
      .addButton((b) =>
        b
          .setButtonText('打开游乐场')
          .setCta()
          .onClick(() => this.plugin.openPlayground())
      );
  }

  private addBoolSetting(
    containerEl: HTMLElement,
    name: string,
    desc: string,
    key: keyof FamicomFxSettings
  ): void {
    new Setting(containerEl)
      .setName(name)
      .setDesc(desc)
      .addToggle((t) =>
        t.setValue(Boolean(this.plugin.settings[key])).onChange((v) => {
          void (async () => {
            (this.plugin.settings as unknown as Record<string, boolean>)[key] = v;
            await this.plugin.saveSettings();
          })();
        })
      );
  }
}
