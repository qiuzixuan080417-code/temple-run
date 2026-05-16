/* ========================================
   ObstacleManager - 障碍物管理器
   生成策略 / 难度攀升 / 滚动更新 / 碰撞检测
   ======================================== */

import Phaser from 'phaser';
import {
  ROAD_TOP_Y, ROAD_HEIGHT, GAME_H, LANE_WIDTH, PLAYER_Y, PLAYER_W, PLAYER_H,
  OBSTACLE_SIZE, BAR_HEIGHT, LOG_HEIGHT, OBSTACLE_SCALE_MIN,
  SPAWN_INTERVAL_INIT, SPAWN_INTERVAL_MIN, SPAWN_RAMP_MS,
} from '../config/GameConfig';
import { Obstacle, ObstacleType } from '../entities/Obstacle';
import type { Player } from '../entities/Player';

export class ObstacleManager {
  private scene: Phaser.Scene;
  private obstacles: Obstacle[] = [];

  private spawnTimer = 0;
  private spawnInterval = SPAWN_INTERVAL_INIT;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /* ================================================================
   *  每帧更新
   * ================================================================ */

  /** 生成 + 移动 + 移除 */
  update(delta: number, speed: number, elapsedTime: number): void {
    const df = speed * (delta / 16.67);

    this.spawnIfReady(delta, elapsedTime);
    this.moveAll(df);
  }

  /* ================================================================
   *  生成逻辑
   * ================================================================ */

  private spawnIfReady(delta: number, elapsedTime: number): void {
    // 难度攀升：间隔从 INIT 线性降到 MIN
    const rampProgress = Math.min(elapsedTime / SPAWN_RAMP_MS, 1);
    this.spawnInterval = SPAWN_INTERVAL_INIT - (SPAWN_INTERVAL_INIT - SPAWN_INTERVAL_MIN) * rampProgress;

    this.spawnTimer += delta;
    if (this.spawnTimer < this.spawnInterval) return;
    this.spawnTimer = 0;

    // 只在空闲跑道生成（避免同跑道堆叠）
    const freeLanes = this.getFreeLanes();
    if (freeLanes.length === 0) return;

    const lane = freeLanes[Phaser.Math.Between(0, freeLanes.length - 1)];
    const type: ObstacleType = Math.random() > 0.5 ? 'bar' : 'log';

    const obs = new Obstacle(this.scene, lane, type);
    this.obstacles.push(obs);
  }

  /** 返回当前没有障碍堵在玩家前方的跑道索引 */
  private getFreeLanes(): number[] {
    const free = [0, 1, 2];
    for (const obs of this.obstacles) {
      // 只关注玩家前方（消失点 ~ 玩家身前 100px）
      if (obs.y >= ROAD_TOP_Y && obs.y <= PLAYER_Y + 100) {
        const idx = free.indexOf(obs.lane);
        if (idx !== -1) free.splice(idx, 1);
      }
    }
    return free;
  }

  /* ================================================================
   *  移动 & 回收
   * ================================================================ */

  private moveAll(df: number): void {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.y += df;

      // 超出屏幕底部 → 回收
      if (obs.y > GAME_H + 40) {
        obs.destroy();
        this.obstacles.splice(i, 1);
        continue;
      }

      obs.updatePosition(df);
      obs.draw();
    }
  }

  /* ================================================================
   *  碰撞检测
   * ================================================================ */

  /**
   * 检查玩家与所有障碍的碰撞
   * @returns true 表示发生碰撞（死亡）
   */
  checkCollision(player: Player): boolean {
    const playerLeft = player.container.x - PLAYER_W / 2;
    const playerRight = player.container.x + PLAYER_W / 2;
    const playerTop = player.container.y - PLAYER_H / 2;
    const playerBot = player.container.y + PLAYER_H / 2;

    for (const obs of this.obstacles) {
      // 只检测同跑道
      if (obs.lane !== player.lane) continue;

      const region = obs.getHitRegion();

      // X 轴重叠检查
      const overlapX = playerRight > region.left && playerLeft < region.right;
      if (!overlapX) continue;

      // Y 轴重叠检查
      const overlapY = playerBot > region.hitTop && playerTop < region.hitBot;
      if (!overlapY) continue;

      // 根据障碍类型和玩家状态判定是否命中
      if (obs.type === 'bar' && player.isSliding) continue;  // 下滑躲横杆
      if (obs.type === 'log' && player.isJumping) continue;  // 跳跃躲圆木

      return true; // 命中
    }

    return false;
  }

  /* ================================================================
   *  清空
   * ================================================================ */

  /** 销毁所有障碍，重置生成器 */
  reset(): void {
    for (const obs of this.obstacles) obs.destroy();
    this.obstacles = [];
    this.spawnTimer = 0;
    this.spawnInterval = SPAWN_INTERVAL_INIT;
  }
}
