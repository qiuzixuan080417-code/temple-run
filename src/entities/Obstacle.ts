/* ========================================
   Obstacle - 障碍实体
   bar（头顶横杆，需下滑躲） / log（地面圆木，需跳跃躲）
   ======================================== */

import Phaser from 'phaser';
import {
  ROAD_TOP_Y, ROAD_HEIGHT, LANE_WIDTH, GAME_W,
  OBSTACLE_SIZE, BAR_HEIGHT, LOG_HEIGHT, OBSTACLE_SCALE_MIN,
} from '../config/GameConfig';

export type ObstacleType = 'bar' | 'log';

export class Obstacle {
  lane: number;
  type: ObstacleType;
  y: number; // 当前 Y 坐标（从消失点向下滚动）

  container: Phaser.GameObjects.Container;
  private gfx: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, lane: number, type: ObstacleType) {
    this.lane = lane;
    this.type = type;
    this.y = ROAD_TOP_Y;

    this.gfx = scene.add.graphics();
    this.container = scene.add.container(0, ROAD_TOP_Y);
    this.container.add(this.gfx);
    this.container.setAlpha(0);

    // 远处淡入
    scene.tweens.add({ targets: this.container, alpha: 1, duration: 300 });

    this.draw();
  }

  /* ================================================================
   *  位置更新 & 透视计算
   * ================================================================ */

  /** 更新 X（透视）和 Y（滚动） */
  updatePosition(speed: number): void {
    const cx = GAME_W / 2;
    const t = (this.y - ROAD_TOP_Y) / ROAD_HEIGHT;

    this.container.x = cx + (this.lane - 1) * LANE_WIDTH * t;
    this.container.y = this.y;
  }

  /* ================================================================
   *  绘制（根据当前 Y 的透视缩放）
   * ================================================================ */

  draw(): void {
    const g = this.gfx;
    g.clear();

    const t = (this.y - ROAD_TOP_Y) / ROAD_HEIGHT;
    const scale = OBSTACLE_SCALE_MIN + t * (1 - OBSTACLE_SCALE_MIN);
    const w = OBSTACLE_SIZE.w * scale;
    const h = OBSTACLE_SIZE.h * scale;
    const hw = w / 2;
    const hh = h / 2;

    if (this.type === 'bar') {
      this.drawBar(g, w, h, hw, hh, scale);
    } else {
      this.drawLog(g, w, h, hw, hh, scale);
    }
  }

  /** 头顶横杆（红白警示条纹 + 灰色立柱） */
  private drawBar(g: Phaser.GameObjects.Graphics, w: number, h: number, hw: number, hh: number, scale: number): void {
    const barH = BAR_HEIGHT * scale;
    const pillarW = 8 * scale;
    const barY = -hh + barH;

    // 立柱
    g.fillStyle(0x888888);
    g.fillRect(-hw + 6 * scale, barY, pillarW, hh + barY);
    g.fillRect(hw - 6 * scale - pillarW, barY, pillarW, hh + barY);

    // 横杆（红色底）
    g.fillStyle(0xff4444);
    g.fillRoundedRect(-hw - 2, barY - barH, w + 4, barH, 4 * scale);

    // 黄色警示条纹
    g.fillStyle(0xffcc00);
    for (let sx = -hw; sx < hw; sx += 14 * scale) {
      g.fillRect(sx, barY - barH, 7 * scale, barH);
    }
  }

  /** 地面圆木（棕色木纹） */
  private drawLog(g: Phaser.GameObjects.Graphics, w: number, h: number, hw: number, hh: number, scale: number): void {
    g.fillStyle(0x8B4513);
    g.fillRoundedRect(-hw, hh - LOG_HEIGHT * scale, w, LOG_HEIGHT * scale, 6 * scale);

    // 木纹线
    g.lineStyle(1, 0x6b3410, 0.5);
    for (let ly = hh - LOG_HEIGHT * scale + 6 * scale; ly < hh; ly += 8 * scale) {
      g.beginPath();
      g.moveTo(-hw + 4 * scale, ly);
      g.lineTo(hw - 4 * scale, ly);
      g.strokePath();
    }
  }

  /* ================================================================
   *  碰撞检测
   * ================================================================ */

  /** 获取当前透视缩放系数 */
  private getScale(): number {
    const t = (this.y - ROAD_TOP_Y) / ROAD_HEIGHT;
    return OBSTACLE_SCALE_MIN + t * (1 - OBSTACLE_SCALE_MIN);
  }

  /** 获取障碍在屏幕空间中的命中区域 */
  getHitRegion(): { left: number; right: number; top: number; bottom: number; hitTop: number; hitBot: number } {
    const scale = this.getScale();
    const w = OBSTACLE_SIZE.w * scale;
    const h = OBSTACLE_SIZE.h * scale;
    const hh = h / 2;

    const left = this.container.x - w / 2;
    const right = this.container.x + w / 2;
    const top = this.y - hh;
    const bottom = this.y + hh;

    let hitTop: number, hitBot: number;

    if (this.type === 'bar') {
      // 横杆命中区：上半部
      hitTop = top;
      hitBot = top + BAR_HEIGHT * scale * 2;
    } else {
      // 圆木命中区：下半部
      hitBot = bottom;
      hitTop = bottom - LOG_HEIGHT * scale;
    }

    return { left, right, top: hitTop, bottom: hitBot, hitTop, hitBot };
  }

  /* ================================================================
   *  销毁
   * ================================================================ */

  destroy(): void {
    this.container.destroy();
  }
}
