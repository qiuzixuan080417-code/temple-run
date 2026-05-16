/* ========================================
   InputManager - 统一输入管理
   支持：键盘方向键 / WASD / 触屏滑动 / 触屏按钮
   ======================================== */

import Phaser from 'phaser';
import { SWIPE_THRESHOLD, TOUCH_BTN_SIZE, TOUCH_BTN_Y, TOUCH_BTN_ALPHA, GAME_W } from '../config/GameConfig';

/** 玩家可执行的动作 */
export type PlayerAction = 'left' | 'right' | 'jump' | 'slide';

export class InputManager {
  private scene: Phaser.Scene;

  /* 键盘 */
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;

  /* 滑动 */
  private pointerDown = new Phaser.Math.Vector2(-1, -1);

  /* 触屏按钮容器 */
  private btnContainer!: Phaser.GameObjects.Container;
  private btnVisible = true;

  /** 外部注入的动作回调 */
  onAction?: (action: PlayerAction) => void;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /* ================================================================
   *  初始化
   * ================================================================ */

  /** 绑定键盘 + 滑动 + 触屏按钮 */
  setup(): void {
    this.setupKeyboard();
    this.setupSwipe();
    this.createTouchButtons();
    this.blockPageScroll();
  }

  /** 显示/隐藏触屏按钮 */
  setButtonsVisible(v: boolean): void {
    this.btnVisible = v;
    this.btnContainer.setVisible(v);
  }

  /* ================================================================
   *  每帧轮询
   * ================================================================ */

  /** 在 Scene.update 中调用，检查键盘 JustDown */
  pollKeyboard(): void {
    if (!this.onAction) return;

    if (Phaser.Input.Keyboard.JustDown(this.cursors.left) ||
        Phaser.Input.Keyboard.JustDown(this.keyA)) {
      this.onAction('left');
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.right) ||
        Phaser.Input.Keyboard.JustDown(this.keyD)) {
      this.onAction('right');
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
        Phaser.Input.Keyboard.JustDown(this.keyW)) {
      this.onAction('jump');
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.down) ||
        Phaser.Input.Keyboard.JustDown(this.keyS)) {
      this.onAction('slide');
    }
  }

  /* ================================================================
   *  键盘
   * ================================================================ */

  private setupKeyboard(): void {
    const kb = this.scene.input.keyboard;
    if (!kb) return;

    this.cursors = kb.createCursorKeys();
    this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
  }

  /* ================================================================
   *  滑动检测（屏幕中上部，避开底部按钮区）
   * ================================================================ */

  private setupSwipe(): void {
    this.scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      // 只在非按钮区域记录滑动起点
      if (p.y < TOUCH_BTN_Y - TOUCH_BTN_SIZE) {
        this.pointerDown.set(p.x, p.y);
      }
    });

    this.scene.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.pointerDown.x < 0 || !this.onAction) return;

      const dx = p.x - this.pointerDown.x;
      const dy = p.y - this.pointerDown.y;

      // 距离不够 → 忽略
      if (Math.abs(dx) < SWIPE_THRESHOLD && Math.abs(dy) < SWIPE_THRESHOLD) return;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.onAction(dx > 0 ? 'right' : 'left');
      } else {
        this.onAction(dy > 0 ? 'slide' : 'jump');
      }

      this.pointerDown.set(-1, -1);
    });
  }

  /* ================================================================
   *  底部触屏按钮（◀ ▶ ▲ ▼）
   * ================================================================ */

  private createTouchButtons(): void {
    this.btnContainer = this.scene.add.container(0, 0).setDepth(90);

    // 左 ◀   右 ▶   上 ▲   下 ▼
    this.addTouchBtn(80,  TOUCH_BTN_Y, '◀', () => this.onAction?.('left'));
    this.addTouchBtn(190, TOUCH_BTN_Y, '▶', () => this.onAction?.('right'));
    this.addTouchBtn(GAME_W - 190, TOUCH_BTN_Y, '▲', () => this.onAction?.('jump'));
    this.addTouchBtn(GAME_W - 80,  TOUCH_BTN_Y, '▼', () => this.onAction?.('slide'));
  }

  /** 绘制单个触屏按钮 */
  private addTouchBtn(x: number, y: number, symbol: string, cb: () => void): void {
    const r = TOUCH_BTN_SIZE / 2;
    const bg = this.scene.add.graphics();

    const draw = (alpha: number) => {
      bg.clear();
      bg.fillStyle(0xffffff, alpha);
      bg.fillRoundedRect(x - r, y - r, TOUCH_BTN_SIZE, TOUCH_BTN_SIZE, 16);
      bg.lineStyle(2, 0xffffff, alpha + 0.12);
      bg.strokeRoundedRect(x - r, y - r, TOUCH_BTN_SIZE, TOUCH_BTN_SIZE, 16);
    };
    draw(TOUCH_BTN_ALPHA);

    const label = this.scene.add.text(x, y, symbol, {
      fontSize: '30px',
      color: '#1a1a2e',
      fontFamily: 'Arial, sans-serif',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const zone = this.scene.add.zone(x, y, TOUCH_BTN_SIZE, TOUCH_BTN_SIZE)
      .setInteractive({ useHandCursor: true });

    zone.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event?.preventDefault();
      draw(0.55);
      cb();
    });
    zone.on('pointerout', () => draw(TOUCH_BTN_ALPHA));
    zone.on('pointerup', () => draw(TOUCH_BTN_ALPHA));

    this.btnContainer.add([bg, label, zone]);
  }

  /* ================================================================
   *  阻止页面滚动
   * ================================================================ */

  private blockPageScroll(): void {
    const canvas = this.scene.game.canvas;
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    canvas.style.touchAction = 'none';
  }
}
