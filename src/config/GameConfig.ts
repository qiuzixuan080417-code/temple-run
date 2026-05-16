/* ========================================
   游戏全局常量配置
   ======================================== */

/** 画布逻辑尺寸（iPhone 6/7/8 比例） */
export const GAME_W = 750;
export const GAME_H = 1334;

/** 跑道参数 */
export const LANE_COUNT = 3;
export const LANE_WIDTH = 130;        // 底部每条跑道宽度（px）
export const ROAD_TOP_Y = 380;        // 路面消失点 Y 坐标
export const ROAD_TOP_W = 60;         // 消失点处路面半宽
export const ROAD_HEIGHT = GAME_H - ROAD_TOP_Y;
export const ROAD_BOT_W = GAME_W / 2; // 底部路面半宽

/** 三条跑道中心的 X 坐标（底部） */
export const LANES_X: number[] = [
  GAME_W / 2 - LANE_WIDTH,
  GAME_W / 2,
  GAME_W / 2 + LANE_WIDTH,
];

/** 滚动速度 */
export const BASE_SPEED = 6;
export const SPEED_ACCEL = 0.08;       // 每秒加速度

/** 路面段落数量 */
export const SEGMENT_COUNT = 28;
export const SEG_H = ROAD_HEIGHT / SEGMENT_COUNT;

/** 玩家参数 */
export const PLAYER_Y = 1050;          // 玩家 Y 坐标（站立时）
export const PLAYER_W = 50;
export const PLAYER_H = 90;
export const JUMP_HEIGHT = 280;        // 跳跃高度（px）
export const LANE_SWITCH_MS = 180;     // 变道动画时长（ms）
export const JUMP_MS = 420;            // 跳跃动画时长
export const SLIDE_MS = 480;           // 下滑动画时长
export const SLIDE_SCALE_Y = 0.38;     // 下滑时 Y 轴缩放

/** 障碍参数 */
export const OBSTACLE_SIZE = { w: 70, h: 90 };
export const BAR_HEIGHT = 24;
export const LOG_HEIGHT = 36;
export const SPAWN_INTERVAL_INIT = 1800; // 初始生成间隔（ms）
export const SPAWN_INTERVAL_MIN = 600;   // 最短生成间隔
export const SPAWN_RAMP_MS = 60000;      // 难度攀升时间
export const OBSTACLE_SCALE_MIN = 0.25;  // 远处障碍最小缩放

/** 输入参数 */
export const SWIPE_THRESHOLD = 20;       // 滑动检测最小距离

/** 触屏按钮 */
export const TOUCH_BTN_SIZE = 80;
export const TOUCH_BTN_Y = GAME_H - 120;
export const TOUCH_BTN_ALPHA = 0.32;
