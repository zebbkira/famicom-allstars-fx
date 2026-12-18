<div align="center">

# 🕹️ Famicom All-Stars FX — 9999-in-1 Retro Animations for Obsidian

**English** | [简体中文](./README.zh-CN.md)

[![Obsidian Plugin](https://img.shields.io/badge/Obsidian-Plugin-7c3aed?style=for-the-badge&logo=obsidian&logoColor=white)](https://obsidian.md)
[![Version](https://img.shields.io/badge/Version-1.0.1-9c222b?style=for-the-badge)](https://github.com/zebbkira/famicom-allstars-fx/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-b89342?style=for-the-badge)](./LICENSE)

*Classic 1980s Famicom moments wired directly into everyday Markdown actions — 45° 4-tier evolving Hero Sword caret, Pac-Man Backspace chomper, Salamander Vic Viper laser selection, ?-brick coins & 1UP, Mario flagpole reading progress, Dragon Quest RPG notices, Battle City STAGE curtain, Bomberman delete, Duck Hunt search miss, and the Konami 30-Lives secret.*

![Famicom All-Stars FX Full Showcase](./assets/hero-showcase.gif)

</div>

> **🎨 Pairs best with [Famicom All-Stars Theme](https://github.com/zebbkira/famicom-allstars-theme)**, and works standalone on any Obsidian theme. Every effect has an independent toggle, respects `prefers-reduced-motion`, and synthesized 2A03 8-bit sound effects default to **OFF**.

---

## 🎯 Everyday Triggers (Zero Custom Syntax Required)

### 1. 🗡️ 45° Pixel Hero Sword Caret (4-Tier Continuous Typing Evolution)
![45-degree Pixel Hero Sword 4-Tier Evolution](./assets/sword-evolution.gif)
- **Zero-Occlusion Pen Geometry**: Razor-thin blade tip sits right on the caret baseline while the sword angles 45° up-right (**0px below the baseline** — never clashes with IME candidate windows or obscures surrounding text).
- **4-Tier RPG Evolution on Continuous Typing**:
  - `0–11 chars`: **Lv.1 Iron Hero Sword** (silver-gold stardust)
  - `12–27 chars`: **Lv.2 Flame Blade** (fiery orange-red sparks)
  - `28–49 chars`: **Lv.3 Crystal Thunder Blade** (cyan-blue crystal sparks)
  - `50+ chars`: **Lv.4 Legendary Golden Master Sword MAX** (ruby-hilt broadsword + twinkling star aura; cools down to Lv.1 after 4.5s idle)

---

### 2. 🚀 Salamander Laser Selection & 🟡 Pac-Man Backspace Chomper
![Salamander Laser Selection and Pac-Man Delete](./assets/salamander-pacman.gif)
- **🚀 Text Selection (Salamander Vic Viper)**: Highlighting text launches the classic blue-and-white starfighter firing a horizontal cyan-white laser beam across your selection with live char/line count (`18 字` / `128字·4行`). Selecting **25+ characters** summons the glowing orange **Option orb**, flashing `LASER LOCK!` on release.
- **🟡 Backspace / Delete (Pac-Man)**: Pressing Backspace/Delete turns Pac-Man left to chomp deleted characters; deleting an entire selected block triggers a Power Pellet bulk gulp with **`400!`**

---

### 3. 🪙 All-Stars Markdown & Workspace Interactions
![All-Stars Markdown Pop-Out Grid](./assets/allstars-pops.gif)

| Your Action | Classic Cameo | Effect Details |
| --- | :---: | --- |
| **Check Task `- [x]`** | 🪙 Super Mario | Pops spinning coin **`200`**; completing all tasks on the page summons a **1UP Green Mushroom** |
| **Click `[[Wikilink]]`** | 🟢 Super Mario | Classic green warp pipe animation |
| **Click `#tag`** | 🔫 Contra | Winged red **`S`** spread capsule bursts into pixel stars |
| **Fold / Unfold Heading or Callout** | 🔨 Ice Climber | Blue hammer shatters pixel ice blocks |
| **Copy Code / System Notice** | ⚔️ Dragon Quest | Classic double-border blue RPG typewriter dialog |
| **Scroll Long Note** | 🏁 Super Mario | Bottom-right mini World 1-1 track; reaches 100% for flagpole **`STAGE CLEAR!`** fireworks (click to scroll to top) |
| **Create New Note** | 🚜 Battle City | Classic gray **`STAGE XX`** curtain closes & opens |
| **Delete Note** | 💣 Bomberman | Drops blinking bomb with cross pixel flame blast |
| **Zero Search Results** | 🐶 Duck Hunt | Laughing hound pops up from pixel grass |
| **Window Blur** | ⏸️ Classic PAUSE | Dimmed `PAUSE` overlay; resumes on focus or click |
| **Type `↑↑↓↓←→←→BA`** | 🦅 Contra Secret | Triggers **`30 LIVES!`**, unlocking Anniversary Gold Cartridge mode & `♥×30` HUD |
| **Left Ribbon 🎮 Gamepad** | 🕹️ 9999-in-1 Playground | Interactive panel to test every effect and toggle 8-bit synth SFX |

---

## 📦 Installation

### Option 1: Via BRAT Plugin (Recommended)
1. Install and enable **BRAT** from Obsidian Community Plugins.
2. Open **Settings → BRAT → Add Beta Plugin**.
3. Paste this repository URL:
   ```text
   https://github.com/zebbkira/famicom-allstars-fx
   ```
4. Click **Add Plugin**, then enable **Famicom All-Stars FX** under **Settings → Community Plugins**.

### Option 2: Manual Install
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/zebbkira/famicom-allstars-fx/releases).
2. Place them into `<YourVault>/.obsidian/plugins/famicom-allstars-fx/` and enable in Settings.

## 🛠️ Build Locally
```bash
npm install
npm run typecheck
npm run build
```
