/**
 * 夜の星空を、どの向きで見上げるか。
 *
 * 空は遠くにあるので、前へ進んでも星は動かず、向きを変えたときだけ見える星が変わる。
 * ホームから左へ向くブログは、ホームの空から首を左へ向けた空。右へ向く About は右へ向けた空。
 * 正面のままのプロジェクトはホームと同じ空になる。
 * 回廊 (corridor-world) と各ページの背景 (BackgroundCanvas) が同じ決まりを使うので、着いたときに星が一致する。
 * docs/features/project-corridor.md
 */

/**
 * 見上げる向き。方位は北 0 度から東回り、高度は地平線から。
 * yaw は、その向きから首を横へ向ける角度 (正は左)。画面の上向きを軸に回すので、空は傾かず横へ流れる。どれも度
 */
export interface SkyView {
  az: number;
  alt: number;
  yaw: number;
}

/** ホームの空。真南・高度 78 度 (仰ぎ見る角度。地平線は画面の外) */
export const HOME_SKY: SkyView = { az: 180, alt: 78, yaw: 0 };

/** 首を横へ向ける角度 (度)。回廊では 90 度向きを変えるが、空をそこまで回すと画面の半分が地平線の下になる */
const HEAD_TURN = 40;

/** 行き先ごとの空 */
export const LANE_SKY: Record<"projects" | "blog" | "about", SkyView> = {
  projects: HOME_SKY,
  blog: { ...HOME_SKY, yaw: HEAD_TURN },
  about: { ...HOME_SKY, yaw: -HEAD_TURN },
};

/** そのページの空 */
export function skyViewForPath(pathname: string): SkyView {
  if (/^\/blog(\/|$)/.test(pathname)) return LANE_SKY.blog;
  if (/^\/about(\/|$)/.test(pathname)) return LANE_SKY.about;
  return HOME_SKY;
}

/** ホームの空から行き先の空へ首を向ける途中の向き。turn は 0 (ホーム) から 1 (行き先) */
export function skyViewAt(lane: keyof typeof LANE_SKY, turn: number): SkyView {
  const t = Math.min(1, Math.max(0, turn));
  const to = LANE_SKY[lane];
  if (t === 0 || to === HOME_SKY) return HOME_SKY;
  if (t === 1) return to;
  return { ...HOME_SKY, yaw: to.yaw * t };
}
