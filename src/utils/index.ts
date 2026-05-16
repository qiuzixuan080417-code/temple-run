/* ========================================
   通用工具函数
   ======================================== */

/**
 * 将值限制在 [min, max] 区间内
 */
export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * 线性插值
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
