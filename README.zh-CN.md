<div align="center">

# 🕹️ Famicom All-Stars FX · 红白机 9999 合一动效 Obsidian 插件

[English](./README.md) | **简体中文**

[![Obsidian Plugin](https://img.shields.io/badge/Obsidian-动效插件-7c3aed?style=for-the-badge&logo=obsidian&logoColor=white)](https://obsidian.md)
[![Version](https://img.shields.io/badge/Version-1.0.0-9c222b?style=for-the-badge)](https://github.com/zebbkira/famicom-allstars-fx/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-b89342?style=for-the-badge)](./LICENSE)

*把 80、90 后最熟悉的红白机经典瞬间直接绑进每天都在用的 Markdown 操作：45° 四阶进化勇者剑光标、吃豆人删字、沙罗曼蛇战机激光划词、? 砖顶金币 + 1UP、马力欧拉旗杆读进度、勇者斗恶龙 RPG 提示框、坦克大战 STAGE 灰幕、炸弹人删除、打鸭子嘲讽猎犬与魂斗罗 30 条命秘籍！*

![Famicom All-Stars FX 全景动效演示](./assets/hero-showcase.gif)

</div>

> **🎨 推荐搭配独立主题 [Famicom All-Stars Theme](https://github.com/zebbkira/famicom-allstars-theme) 使用**，静素动彩配合最佳；本插件同样支持在任意其他 Obsidian 主题下独立开启，每一项动效均可单独开关，**8-bit 合成音效默认关闭**（随时可在设置或游乐场开启）。

---

## 🎯 全员动效一览（无需任何自定义语法）

### 1. 🗡️ 勇者斗恶龙 / 塞尔达 · 45° 像素勇者剑光标（连续打字四阶进化）
![45度像素勇者剑四阶进化演示](./assets/sword-evolution.gif)
- **防遮挡黄金几何**：细剑尖精准点在光标基线处，剑身 45° 朝右上方斜出——**基线以下 0 像素，完全不撞中文输入法选词框，行中插字也不挡正文**。
- **连续输入四阶进化**：
  - `0–11 字`：**Lv.1 勇者铁剑**（白金星尘）
  - `12–27 字`：**Lv.2 烈焰剑**（橙红火星 + 焰星）
  - `28–49 字`：**Lv.3 雷光圣剑**（青蓝晶刃 + 雷光星尘）
  - `50+ 字`：**Lv.4 黄金王者剑 MAX**（红宝石护手宽刃圣剑 + 金星光环，停笔 4.5 秒冷却回 Lv.1）

---

### 2. 🚀 沙罗曼蛇激光划词 & 🟡 吃豆人反向删字
![沙罗曼蛇激光划词与吃豆人删字演示](./assets/salamander-pacman.gif)
- **🚀 划词选字（沙罗曼蛇 Vic Viper）**：拖选文字时，经典蓝白双翼战机悬停在选区左端，沿选区上方发射等长青蓝白脉冲激光并实时报字数（单行 `18 字` / 多行 `128字·4行`）；**一次选中 ≥ 25 字自动亮出橙色 Option 子机**，松手闪出 `LASER LOCK!` 后淡出。
- **🟡 Backspace / Delete 删字（吃豆人）**：按删字键时吃豆人转身朝左张大嘴把字符吃掉；**选中一整段直接删除**时触发能量豆大嘴吞噬并弹出 **`400!`**。

---

### 3. 🪙 高频交互全明星大联演
![红白机高频交互动效四宫格演示](./assets/allstars-pops.gif)

| 你的操作 | 登场经典 | 动效细节 |
| --- | :---: | --- |
| **勾选任务 `- [x]`** | 🪙 超级马力欧 | 弹出旋转金币 **`200`**；整页任务全部勾完召唤 **1UP 绿蘑菇** |
| **点击 `[[双链]]`** | 🟢 超级马力欧 | 闪现经典绿色大水管瞬移特效 |
| **点击 `#标签`** | 🔫 魂斗罗 | 飞出红色带翼 **S** 散弹胶囊并炸开星花 |
| **折叠 / 展开标题与 Callout** | 🔨 敲冰块 | 弹出小蓝锤敲碎像素冰块 |
| **复制代码 / 系统 Notice** | ⚔️ 勇者斗恶龙 | 按钮旁或右下角弹出经典蓝底双线 RPG 对话框逐字打印 |
| **长文向下滚动阅读** | 🏁 超级马力欧 | 右下角跑酷，滚到 100% 跳旗杆进城堡放礼花 **`STAGE CLEAR!`**，点击一键回顶 |
| **新建笔记** | 🚜 坦克大战 | 上下灰幕合拢拉开 **`STAGE XX`** 过场 |
| **删除笔记** | 💣 炸弹人 | 放下黑炸弹炸出经典像素十字火焰 |
| **搜索无结果** | 🐶 打鸭子 | 草丛里钻出经典猎犬捂嘴咯咯嘲笑 |
| **窗口失焦** | ⏸️ 经典 PAUSE | 屏幕轻暗闪出 `PAUSE`，切回窗口自动继续 |
| **非输入态敲 `↑↑↓↓←→←→BA`** | 🦅 魂斗罗秘籍 | 触发 **`30 LIVES!`**，解锁纪念金卡带配色与状态栏 `♥×30` |
| **左侧栏 🎮 手柄图标** | 🕹️ 9999 合一游乐场 | 在一个面板里一键试玩全部动效与 8-bit 合成音效 |

---

## 📦 安装方式

### 方式一：通过 BRAT 插件一键安装（推荐）
1. 在 Obsidian 社区插件市场安装并启用 **BRAT**。
2. 打开 **设置 → BRAT → Add Beta Plugin（添加测试插件）**。
3. 粘贴本仓库地址：
   ```text
   https://github.com/zebbkira/famicom-allstars-fx
   ```
4. 点击 **Add Plugin**，然后在 **设置 → 第三方插件** 中开启 **Famicom All-Stars FX**。

### 方式二：手动安装
1. 前往本仓库 [Releases 页面](https://github.com/zebbkira/famicom-allstars-fx/releases) 下载最新版本的 `main.js`、`manifest.json`、`styles.css`。
2. 放入 `<你的仓库>/.obsidian/plugins/famicom-allstars-fx/` 目录并在设置中启用。

## 🛠️ 本地开发与构建
```bash
npm install
npm run typecheck
npm run build
```
