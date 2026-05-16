/* ========================================
   入口文件 - Phaser 游戏初始化
   ======================================== */

import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 750,
  height: 1334,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',

  /* 自适应缩放 */
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 750,
    height: 1334,
  },

  /* 60 FPS */
  fps: {
    target: 60,
    forceSetTimeOut: false,
  },

  /* 渲染 */
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: false,
  },

  scene: [MenuScene, GameScene],
};

new Phaser.Game(config);
