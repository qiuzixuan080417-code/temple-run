/* ========================================
   GameScene - 主游戏场景
   场景渲染 / 路面滚动 / 障碍管理 / 碰撞 / 死亡 / HUD
   ======================================== */

import Phaser from 'phaser';
import {
  GAME_W, GAME_H, LANE_WIDTH, ROAD_TOP_Y, ROAD_TOP_W,
  ROAD_HEIGHT, SEGMENT_COUNT, SEG_H, BASE_SPEED, SPEED_ACCEL,
  PLAYER_Y, LANES_X,
} from '../config/GameConfig';
import { Player } from '../entities/Player';
import { InputManager, PlayerAction } from '../systems/InputManager';
import { ObstacleManager } from '../systems/ObstacleManager';

export class GameScene extends Phaser.Scene {
  /* ---- 路面 ---- */
  private roadSegY: number[] = [];
  private roadGfx!: Phaser.GameObjects.Graphics;
  private currentSpeed = BASE_SPEED;
  private elapsedTime = 0;

  /* ---- 实体 & 系统 ---- */
  private player!: Player;
  private inputMgr!: InputManager;
  private obstacleMgr!: ObstacleManager;

  /* ---- 状态 ---- */
  private isDead = false;
  private static bestScore = 0;

  /* ---- UI ---- */
  private hudScore!: Phaser.GameObjects.Text;
  private gameOverGroup!: Phaser.GameObjects.Container;
  private scoreTextGO!: Phaser.GameObjects.Text;
  private bestTextGO!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'GameScene' });
  }

  /* ================================================================
   *  Phaser 生命周期
   * ================================================================ */

  create(): void {
    // 1. 场景
    this.drawSky();
    this.drawMountains();
    this.drawRoadBase();
    this.initRoadSegments();
    this.drawLaneLines();
    this.drawRoadEdges();

    // 2. 玩家
    this.player = new Player(this);

    // 3. 输入
    this.inputMgr = new InputManager(this);
    this.inputMgr.setup();
    this.inputMgr.onAction = (a: PlayerAction) => this.handleAction(a);

    // 4. 障碍
    this.obstacleMgr = new ObstacleManager(this);

    // 5. UI
    this.createHUD();
    this.createGameOverUI();

    // 6. 入场
    this.cameras.main.fadeIn(300, 0, 0, 0);
  }

  update(_time: number, delta: number): void {
    if (this.isDead) return;

    // 时间 & 速度
    this.elapsedTime += delta;
    this.currentSpeed = BASE_SPEED + this.elapsedTime / 1000 * SPEED_ACCEL;

    // 各子系统
    this.scrollRoad(delta);
    this.obstacleMgr.update(delta, this.currentSpeed, this.elapsedTime);
    this.updateHUD();
    this.inputMgr.pollKeyboard();

    // 碰撞检测
    if (this.obstacleMgr.checkCollision(this.player)) {
      this.die();
    }
  }

  /* ================================================================
   *  场景绘制（天空 / 远山 / 道路 / 分割线）
   * ================================================================ */

  private drawSky(): void {
    const sky = this.add.graphics();
    const colors = [0x0a0a2e, 0x16213e, 0x1a1a3e, 0x1f3460, 0x2d5a87];
    const step = GAME_H / colors.length;
    colors.forEach((c, i) => sky.fillStyle(c).fillRect(0, i * step, GAME_W, step + 1));
  }

  private drawMountains(): void {
    const bg = this.add.graphics();
    bg.fillStyle(0x1a1a2e);
    bg.beginPath();
    bg.moveTo(0, ROAD_TOP_Y + 20);
    for (let x = 0; x <= GAME_W; x += 30) {
      bg.lineTo(x, ROAD_TOP_Y + 20 + Math.sin(x * 0.008) * 30 + Math.sin(x * 0.02) * 15);
    }
    bg.lineTo(GAME_W, GAME_H);
    bg.lineTo(0, GAME_H);
    bg.closePath();
    bg.fillPath();

    bg.fillStyle(0x16213e);
    bg.beginPath();
    bg.moveTo(0, ROAD_TOP_Y + 60);
    for (let x = 0; x <= GAME_W; x += 25) {
      bg.lineTo(x, ROAD_TOP_Y + 60 + Math.sin(x * 0.012 + 1) * 25 + Math.sin(x * 0.025) * 12);
    }
    bg.lineTo(GAME_W, GAME_H);
    bg.lineTo(0, GAME_H);
    bg.closePath();
    bg.fillPath();
  }

  private drawRoadBase(): void {
    const base = this.add.graphics();
    const cx = GAME_W / 2;
    base.fillStyle(0x2a2a2a);
    base.beginPath();
    base.moveTo(cx - ROAD_TOP_W, ROAD_TOP_Y);
    base.lineTo(cx + ROAD_TOP_W, ROAD_TOP_Y);
    base.lineTo(GAME_W, GAME_H);
    base.lineTo(0, GAME_H);
    base.closePath();
    base.fillPath();
  }

  private drawLaneLines(): void {
    const lines = this.add.graphics();
    const cx = GAME_W / 2;
    lines.lineStyle(2, 0xffffff, 0.3);
    lines.beginPath(); lines.moveTo(cx, ROAD_TOP_Y); lines.lineTo(cx - LANE_WIDTH, GAME_H); lines.strokePath();
    lines.beginPath(); lines.moveTo(cx, ROAD_TOP_Y); lines.lineTo(cx + LANE_WIDTH, GAME_H); lines.strokePath();
  }

  private drawRoadEdges(): void {
    const edges = this.add.graphics();
    const cx = GAME_W / 2;
    edges.lineStyle(3, 0xffffff, 0.45);
    edges.beginPath(); edges.moveTo(cx - ROAD_TOP_W, ROAD_TOP_Y); edges.lineTo(0, GAME_H); edges.strokePath();
    edges.beginPath(); edges.moveTo(cx + ROAD_TOP_W, ROAD_TOP_Y); edges.lineTo(GAME_W, GAME_H); edges.strokePath();
  }

  /* ================================================================
   *  路面段落
   * ================================================================ */

  private initRoadSegments(): void {
    this.roadGfx = this.add.graphics();
    for (let i = 0; i < SEGMENT_COUNT; i++) this.roadSegY.push(ROAD_TOP_Y + i * SEG_H);
  }

  private scrollRoad(delta: number): void {
    const df = this.currentSpeed * (delta / 16.67);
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

  /* ================================================================
   *  输入 → 动作
   * ================================================================ */

  private handleAction(action: PlayerAction): void {
    if (this.isDead) return;
    switch (action) {
      case 'left':  this.player.moveLeft();  break;
      case 'right': this.player.moveRight(); break;
      case 'jump':  this.player.jump();      break;
      case 'slide': this.player.slide();     break;
    }
  }

  /* ================================================================
   *  HUD
   * ================================================================ */

  private createHUD(): void {
    // 顶栏背景
    const hudBg = this.add.graphics();
    hudBg.fillStyle(0x000000, 0.35);
    hudBg.fillRect(0, 0, GAME_W, 66);
    hudBg.setDepth(100);

    this.add.text(32, 16, '距离', {
      fontSize: '18px', color: '#8888aa', fontFamily: 'Arial, sans-serif',
    }).setDepth(100);

    this.hudScore = this.add.text(32, 36, '0 m', {
      fontSize: '26px', color: '#ffffff', fontFamily: 'Arial, sans-serif', fontStyle: 'bold',
    }).setDepth(100);
  }

  private updateHUD(): void {
    const meters = Math.floor(this.elapsedTime / 100) * 10;
    this.hudScore.setText(`${meters} m`);
  }

  /* ================================================================
   *  死亡
   * ================================================================ */

  private die(): void {
    if (this.isDead) return;
    this.isDead = true;

    // 停掉玩家动画
    this.tweens.killTweensOf(this.player.container);

    // 玩家变红
    this.player.drawShape(0xff2222);

    // 震屏
    this.cameras.main.shake(400, 0.015);

    // 弹跳死亡
    this.tweens.add({
      targets: this.player.container,
      y: this.player.container.y - 60,
      duration: 150,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => {
        this.time.delayedCall(400, () => this.showGameOver());
      },
    });
  }

  /* ================================================================
   *  Game Over UI
   * ================================================================ */

  private createGameOverUI(): void {
    const cx = GAME_W / 2;
    const cy = GAME_H / 2;
    this.gameOverGroup = this.add.container(cx, cy).setVisible(false).setAlpha(0).setDepth(200);

    // 遮罩
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.65);
    overlay.fillRect(-cx, -cy, GAME_W, GAME_H);
    overlay.setInteractive(new Phaser.Geom.Rectangle(-cx, -cy, GAME_W, GAME_H), Phaser.Geom.Rectangle.Contains);
    this.gameOverGroup.add(overlay);

    // 标题
    this.gameOverGroup.add(
      this.add.text(0, -160, 'GAME OVER', {
        fontSize: '52px', color: '#ff4444', fontFamily: 'Arial Black, Arial, sans-serif',
        fontStyle: 'bold', stroke: '#000', strokeThickness: 4,
      }).setOrigin(0.5)
    );

    // 分数
    this.scoreTextGO = this.add.text(0, -80, '', {
      fontSize: '24px', color: '#cccccc', fontFamily: 'Arial, sans-serif',
    }).setOrigin(0.5);
    this.gameOverGroup.add(this.scoreTextGO);

    // 最佳记录
    this.bestTextGO = this.add.text(0, -42, '', {
      fontSize: '22px', color: '#ffd700', fontFamily: 'Arial, sans-serif',
    }).setOrigin(0.5);
    this.gameOverGroup.add(this.bestTextGO);

    // 分割线
    const div = this.add.graphics();
    div.lineStyle(1, 0xffffff, 0.15);
    div.beginPath(); div.moveTo(-160, 10); div.lineTo(160, 10); div.strokePath();
    this.gameOverGroup.add(div);

    // 按钮
    this.addGOButton(0x00d4ff, 52, '再来一次', () => this.restartGame());
    this.addGOButton(0x555577, 128, '返回菜单', () => this.goToMenu());
  }

  private addGOButton(color: number, y: number, label: string, cb: () => void): void {
    const btnBg = this.add.graphics();
    btnBg.fillStyle(color, 0.9);
    btnBg.fillRoundedRect(-110, y - 24, 220, 48, 12);
    this.gameOverGroup.add(btnBg);

    this.gameOverGroup.add(
      this.add.text(0, y, label, {
        fontSize: '24px', color: '#ffffff', fontFamily: 'Arial, sans-serif', fontStyle: 'bold',
      }).setOrigin(0.5)
    );

    const zone = this.add.zone(0, y, 220, 48).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => { btnBg.clear(); btnBg.fillStyle(color, 1); btnBg.fillRoundedRect(-110, y - 24, 220, 48, 12); });
    zone.on('pointerout', () => { btnBg.clear(); btnBg.fillStyle(color, 0.9); btnBg.fillRoundedRect(-110, y - 24, 220, 48, 12); });
    zone.on('pointerdown', cb);
    this.gameOverGroup.add(zone);
  }

  private showGameOver(): void {
    this.tweens.killAll();
    this.inputMgr.setButtonsVisible(false);

    const meters = Math.floor(this.elapsedTime / 100) * 10;
    if (meters > GameScene.bestScore) GameScene.bestScore = meters;

    this.scoreTextGO.setText(`本次距离  ${meters} m`);
    this.bestTextGO.setText(`最佳记录  ${GameScene.bestScore} m`);

    this.gameOverGroup.setVisible(true);
    this.tweens.add({ targets: this.gameOverGroup, alpha: 1, duration: 400, ease: 'Quad.easeOut' });
  }

  /* ================================================================
   *  重启 / 返回菜单
   * ================================================================ */

  private restartGame(): void {
    this.obstacleMgr.reset();
    this.player.reset();
    this.inputMgr.setButtonsVisible(true);

    this.isDead = false;
    this.elapsedTime = 0;
    this.currentSpeed = BASE_SPEED;
    this.hudScore.setText('0 m');

    this.roadSegY = [];
    for (let i = 0; i < SEGMENT_COUNT; i++) this.roadSegY.push(ROAD_TOP_Y + i * SEG_H);

    this.gameOverGroup.setVisible(false).setAlpha(0);
    this.cameras.main.fadeIn(200, 0, 0, 0);
  }

  private goToMenu(): void {
    this.obstacleMgr.reset();
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.time.delayedCall(300, () => this.scene.start('MenuScene'));
  }
}
