/* ========================================
   Player - 玩家实体
   管理位置 / 状态 / 动作 / 绘制
   ======================================== */

import Phaser from 'phaser';
import {
  PLAYER_Y, PLAYER_W, PLAYER_H,
  JUMP_HEIGHT, LANE_SWITCH_MS, JUMP_MS, SLIDE_MS, SLIDE_SCALE_Y,
  LANES_X,
} from '../config/GameConfig';

export class Player {
  private scene: Phaser.Scene;

  /** Phaser 容器（位置 + 缩放由容器控制） */
  container: Phaser.GameObjects.Container;

  /** 玩家图形（可动态重绘） */
  private gfx: Phaser.GameObjects.Graphics;

  /* ---- 状态 ---- */
  lane = 1;             // 0=左  1=中  2=右
  isJumping = false;
  isSliding = false;
  isMoving = false;     // 变道中

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    // 绘制玩家形状
    this.gfx = scene.add.graphics();
    this.drawShape(0x00d4ff);

    // 容器定位
    this.container = scene.add.container(LANES_X[this.lane], PLAYER_Y);
    this.container.add(this.gfx);
    this.container.setSize(PLAYER_W, PLAYER_H);
  }

  /* ================================================================
   *  绘制
   * ================================================================ */

  /** 重新绘制玩家造型（bodyColor 用于死亡变红） */
  drawShape(bodyColor: number): void {
    const g = this.gfx;
    g.clear();
    const hw = PLAYER_W / 2;
    const hh = PLAYER_H / 2;

    // 身体（圆角矩形）
    g.fillStyle(bodyColor);
    g.fillRoundedRect(-hw, -hh + 10, PLAYER_W, PLAYER_H - 20, 8);

    // 头部（金色圆）
    g.fillStyle(0xffd700);
    g.fillCircle(0, -hh + 5, 16);

    // 护目镜
    g.fillStyle(0x333333);
    g.fillRect(-12, -hh - 2, 10, 6);
    g.fillRect(2, -hh - 2, 10, 6);
  }

  /* ================================================================
   *  动作
   * ================================================================ */

  /** 左移 */
  moveLeft(): boolean {
    if (this.isMoving || this.lane <= 0) return false;
    this.lane--;
    this.tweenToLane();
    return true;
  }

  /** 右移 */
  moveRight(): boolean {
    if (this.isMoving || this.lane >= 2) return false;
    this.lane++;
    this.tweenToLane();
    return true;
  }

  /** 跳跃 */
  jump(): boolean {
    if (this.isJumping || this.isSliding || this.isMoving) return false;
    this.isJumping = true;

    this.scene.tweens.add({
      targets: this.container,
      y: PLAYER_Y - JUMP_HEIGHT,
      duration: JUMP_MS / 2,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => { this.isJumping = false; },
    });
    return true;
  }

  /** 下滑 */
  slide(): boolean {
    if (this.isSliding || this.isJumping || this.isMoving) return false;
    this.isSliding = true;

    this.scene.tweens.add({
      targets: this.container,
      scaleY: SLIDE_SCALE_Y,
      duration: SLIDE_MS / 2,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => {
        this.container.setScale(1);
        this.isSliding = false;
      },
    });
    return true;
  }

  /** 变道 Tween */
  private tweenToLane(): void {
    this.isMoving = true;
    this.scene.tweens.add({
      targets: this.container,
      x: LANES_X[this.lane],
      duration: LANE_SWITCH_MS,
      ease: 'Quad.easeOut',
      onComplete: () => { this.isMoving = false; },
    });
  }

  /* ================================================================
   *  重置
   * ================================================================ */

  /** 重置到初始状态 */
  reset(): void {
    this.lane = 1;
    this.isJumping = false;
    this.isSliding = false;
    this.isMoving = false;
    this.container.setPosition(LANES_X[1], PLAYER_Y);
    this.container.setScale(1);
    this.drawShape(0x00d4ff);
  }
}
