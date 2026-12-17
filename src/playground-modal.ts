import { App, Modal } from 'obsidian';
import type FamicomAllStarsPlugin from './main';

interface DemoItem {
  title: string;
  desc: string;
  run: () => void;
}

export class FamicomPlaygroundModal extends Modal {
  private plugin: FamicomAllStarsPlugin;

  constructor(app: App, plugin: FamicomAllStarsPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('fc-playground-modal');

    contentEl.createDiv({
      cls: 'fc-pg-header',
      text: '🕹️ 红白机 9999 合一 · 全明星游乐场',
    });

    const toolbar = contentEl.createDiv({ cls: 'fc-pg-toolbar' });
    const sfxBtn = toolbar.createEl('button', {
      cls: 'fc-pg-toggle-btn',
      text: this.plugin.settings.enableSound ? '🔊 8-bit 音效：已开启' : '🔇 8-bit 音效：已关闭',
    });
    sfxBtn.addEventListener('click', () => {
      void (async () => {
        this.plugin.settings.enableSound = !this.plugin.settings.enableSound;
        await this.plugin.saveSettings();
        sfxBtn.textContent = this.plugin.settings.enableSound
          ? '🔊 8-bit 音效：已开启'
          : '🔇 8-bit 音效：已关闭';
        if (this.plugin.settings.enableSound) this.plugin.sfx.coin();
      })();
    });

    const items: DemoItem[] = [
      {
        title: '🚀 沙罗曼蛇激光划词',
        desc: 'Vic Viper 战机激光束 + 橙色 Option 子机',
        run: () => {
          this.close();
          this.plugin.selectionLaser.triggerDemo();
        },
      },
      {
        title: '🗡️ 勇者剑四阶进化演示',
        desc: 'Lv.1 铁剑 → Lv.2 烈焰剑 → Lv.3 雷光圣剑 → Lv.4 黄金王者剑',
        run: () => {
          this.close();
          this.plugin.fxStage.demoSwordEvolution();
        },
      },
      {
        title: '🪙 超级马力欧顶金币 + 1UP',
        desc: '模拟勾选全部任务弹出旋转金币与绿蘑菇',
        run: () => {
          this.close();
          const rect = new DOMRect(window.innerWidth / 2 - 10, window.innerHeight / 2, 20, 20);
          this.plugin.fxStage.spawnCoinPop(rect, true);
        },
      },
      {
        title: '🚜 坦克大战 STAGE 灰幕',
        desc: '新建笔记经典上下灰幕合拢拉开',
        run: () => {
          this.close();
          this.plugin.stageCurtain.trigger('新笔记');
        },
      },
      {
        title: '💣 炸弹人十字爆破',
        desc: '删除笔记炸出经典像素十字火焰',
        run: () => {
          this.close();
          this.plugin.fxStage.spawnBombermanBlast(window.innerWidth / 2, window.innerHeight / 2);
        },
      },
      {
        title: '🐶 打鸭子嘲讽猎犬',
        desc: '搜索无结果时从像素草丛钻出嘲笑',
        run: () => {
          this.close();
          this.plugin.duckHunt.trigger();
        },
      },
      {
        title: '🏁 马力欧旗杆过关',
        desc: '长文阅读 100% 跳旗杆放礼花 STAGE CLEAR!',
        run: () => {
          this.close();
          this.plugin.readingFlagpole.triggerDemo();
        },
      },
      {
        title: '🔫 魂斗罗 S 散弹飞囊',
        desc: '点击 #标签 飞出带翼红色 S 胶囊',
        run: () => {
          this.close();
          const rect = new DOMRect(window.innerWidth / 2 - 20, window.innerHeight / 2, 40, 20);
          this.plugin.fxStage.spawnContraTag(rect);
        },
      },
      {
        title: '🟢 马力欧钻绿水管',
        desc: '点击 [[双链]] 闪现绿水管瞬移',
        run: () => {
          this.close();
          const rect = new DOMRect(window.innerWidth / 2 - 20, window.innerHeight / 2, 40, 20);
          this.plugin.fxStage.spawnPipeWarp(rect);
        },
      },
      {
        title: '⚔️ 勇者斗恶龙 RPG 框',
        desc: '逐字打印经典双线蓝底提示框',
        run: () => {
          this.close();
          this.plugin.rpgNotice.show('欢迎来到红白机 9999 合一游乐场！');
        },
      },
      {
        title: '🦅 魂斗罗 30 条命秘籍',
        desc: '解锁 / 切换纪念金卡带配色 + 状态栏 ♥×30',
        run: () => {
          this.close();
          void this.plugin.triggerKonamiCode();
        },
      },
    ];

    const grid = contentEl.createDiv({ cls: 'fc-pg-grid' });
    for (const item of items) {
      const card = grid.createEl('button', { cls: 'fc-pg-card' });
      card.createDiv({ cls: 'fc-pg-card-title', text: item.title });
      card.createDiv({ cls: 'fc-pg-card-desc', text: item.desc });
      card.addEventListener('click', item.run);
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
