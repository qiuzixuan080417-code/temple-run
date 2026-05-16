/* ========================================
   MenuScene - 开始菜单
   ======================================== */

import Phaser from 'phaser';
import {
  GAME_W, GAME_H, ROAD_TOP_Y, ROAD_TOP_W, LANE_WIDTH,
  ROAD_HEIGHT, SEGMENT_COUNT, SEG_H, BASE_SPEED,
} from '../config/GameConfig';

export class MenuScene extends Phaser.Scene {
  private roadSegY: number[] = [];
  private roadGfx!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    this.drawSky();
    this.drawMountains();
    this.drawRoadBase();
    this.initRoad();
    this.drawLaneLines();
    this.drawRoadEdges();
    this.drawTitle();
    this.drawStartButton();
    this.blockScroll();
    this.cameras.main.fadeIn(300, 0, 0, 0);
  }

  update(_t: number, delta: number): void {
    const df = BASE_SPEED * 0.5 * (delta / 16.67);
    const cx = GAME_W / 2;

    for (let i = 0; i < this.roadSegY.length; i++) {
      this.roadSegY[i] += df;
      if (this.roadSegY[i] >= GAME_H) this.roadSegY[i] -= ROAD_HEIGHT;
    }

    this.roadGfx.clear();
    const sorted = [...this.roadSegY].sort((a, b) => a - b);

    for (let i = 0; i < sorted.length; i++) {
      const yTop = Phaser.Math.Clamp(sorted[i], ROAD_TOP_Y, GAME_H);
      const yBot = Phaser.Math.Clamp(yTop + SEG_H + 2, ROAD_TOP_Y, GAME_H);
      if (yBot <= yTop) continue;

      const tTop = (yTop - ROAD_TOP_Y) / ROAD_HEIGHT;
      const tBot = (yBot - ROAD_TOP_Y) / ROAD_HEIGHT;
      const hwTop = ROAD_TOP_W + tTop * (GAME_W / 2 - ROAD_TOP_W);
      const hwBot = ROAD_TOP_W + tBot * (GAME_W / 2 - ROAD_TOP_W);

      const color = i % 2 === 0 ? 0x3d3d3d : 0x353535;
      const bright = 1 - tTop * 0.4;
      const rc = ((color >> 16) & 0xff) * bright;
      const gc = ((color >> 8) & 0xff) * bright;
      const bc = (color & 0xff) * bright;
      const tint = (Math.floor(rc) << 16) | (Math.floor(gc) << 8) | Math.floor(bc);

      this.roadGfx.fillStyle(tint);
      this.roadGfx.beginPath();
      this.roadGfx.moveTo(cx - hwTop, yTop);
      this.roadGfx.lineTo(cx + hwTop, yTop);
      this.roadGfx.lineTo(cx + hwBot, yBot);
      this.roadGfx.lineTo(cx - hwBot, yBot);
      this.roadGfx.closePath();
      this.roadGfx.fillPath();
    }
  }

  /* ---- 场景 ---- */
  private drawSky(): void {
    const sky = this.add.graphics();
    [0x0a0a2e, 0x16213e, 0x1a1a3e, 0x1f3460, 0x2d5a87].forEach((c, i) =>
      sky.fillStyle(c).fillRect(0, i * (GAME_H / 5), GAME_W, GAME_H / 5 + 1));
  }

  private drawMountains(): void {
    const bg = this.add.graphics();
    bg.fillStyle(0x1a1a2e).beginPath(); bg.moveTo(0, ROAD_TOP_Y + 20);
    for (let x = 0; x <= GAME_W; x += 30) bg.lineTo(x, ROAD_TOP_Y + 20 + Math.sin(x * 0.008) * 30 + Math.sin(x * 0.02) * 15);
    bg.lineTo(GAME_W, GAME_H); bg.lineTo(0, GAME_H); bg.closePath(); bg.fillPath();
  }

  private drawRoadBase(): void {
    const b = this.add.graphics(); const cx = GAME_W / 2;
    b.fillStyle(0x2a2a2a).beginPath();
    b.moveTo(cx - ROAD_TOP_W, ROAD_TOP_Y); b.lineTo(cx + ROAD_TOP_W, ROAD_TOP_Y);
    b.lineTo(GAME_W, GAME_H); b.lineTo(0, GAME_H); b.closePath(); b.fillPath();
  }

  private initRoad(): void { this.roadGfx = this.add.graphics(); for (let i = 0; i < SEGMENT_COUNT; i++) this.roadSegY.push(ROAD_TOP_Y + i * SEG_H); }

  private drawLaneLines(): void {
    const l = this.add.graphics(); const cx = GAME_W / 2; l.lineStyle(2, 0xffffff, 0.2);
    l.beginPath(); l.moveTo(cx, ROAD_TOP_Y); l.lineTo(cx - LANE_WIDTH, GAME_H); l.strokePath();
    l.beginPath(); l.moveTo(cx, ROAD_TOP_Y); l.lineTo(cx + LANE_WIDTH, GAME_H); l.strokePath();
  }

  private drawRoadEdges(): void {
    const e = this.add.graphics(); const cx = GAME_W / 2; e.lineStyle(3, 0xffffff, 0.4);
    e.beginPath(); e.moveTo(cx - ROAD_TOP_W, ROAD_TOP_Y); e.lineTo(0, GAME_H); e.strokePath();
    e.beginPath(); e.moveTo(cx + ROAD_TOP_W, ROAD_TOP_Y); e.lineTo(GAME_W, GAME_H); e.strokePath();
  }

  /* ---- 标题 ---- */
  private drawTitle(): void {
    const cx = GAME_W / 2;
    this.add.text(cx + 3, 223, 'TEMPLE RUN', { fontSize: '56px', color: '#000', fontFamily: 'Arial Black, Arial, sans-serif', fontStyle: 'bold' }).setOrigin(0.5).setAlpha(0.3);
    const t = this.add.text(cx, 220, 'TEMPLE RUN', { fontSize: '56px', color: '#ffd700', fontFamily: 'Arial Black, Arial, sans-serif', fontStyle: 'bold', stroke: '#8B4513', strokeThickness: 3 }).setOrigin(0.5);
    this.tweens.add({ targets: t, scaleX: 1.04, scaleY: 1.04, duration: 1200, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
  }

  /* ---- 开始按钮 ---- */
  private drawStartButton(): void {
    const cx = GAME_W / 2, by = 650;
    this.add.text(cx, by + 20, '点击任意位置 开始游戏', { fontSize: '22px', color: '#aaaacc', fontFamily: 'Arial, sans-serif' }).setOrigin(0.5);
    this.tweens.add({ targets: this.add.text(cx, by + 20, '', {}), alpha: 0, duration: 1 }); // no-op placeholder

    // 点击开始
    this.input.on('pointerdown', () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.time.delayedCall(300, () => this.scene.start('GameScene'));
    });
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-ENTER', () => { this.cameras.main.fadeOut(300, 0, 0, 0); this.time.delayedCall(300, () => this.scene.start('GameScene')); });
      this.input.keyboard.on('keydown-SPACE', () => { this.cameras.main.fadeOut(300, 0, 0, 0); this.time.delayedCall(300, () => this.scene.start('GameScene')); });
    }
  }

  private blockScroll(): void {
    const c = this.game.canvas;
    c.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    c.style.touchAction = 'none';
  }
}
