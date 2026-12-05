/**
 * shingolab-bg.js（Canvas 2D の背景演出）が window に生やす API の型宣言。
 * 実体は副作用 import で読み込むため、値としての export は持たない。
 */

export interface ShingolabBgOptions {
  /** 'paper' = ライト（文字の雨など）、'night' = ダーク（星座） */
  theme?: () => "paper" | "night";
  /** paper 時の絵柄。letters | graph | neural | circuit ほか計 19 種 */
  day?: string;
  /** letters の語彙。空なら組み込みの既定語が使われる */
  topics?: string[];
  /** night 時の星座。auto は日本の宵の空の季節に追従する */
  season?: "auto" | "random" | "winter" | "spring" | "summer" | "autumn";
  /** article では文字の雨が止まり、words が余白に静止する */
  view?: "home" | "article";
  /** article 時に余白へ配置する語（記事タイトル・見出し） */
  words?: string[];
  /** 配置をページごとに固定するキー */
  slug?: string;
  /** 文字を落とさない領域（ヒーロー文言など）。ビューポート座標 */
  keepOut?: () => { x: number; y: number; rx: number; ry: number };
  /** night 時に見上げる向き (方位は北 0 度から東回り・高度、どちらも度)。既定は真南・高度 78 度。yaw はそこから首を横へ向ける角度 (度。正は左) */
  skyView?: { az: number; alt: number; yaw?: number };
  pointerReact?: boolean;
  nodeCount?: number;
}

export interface ShingolabBgHandle {
  update(options: ShingolabBgOptions): void;
  restart(): void;
  destroy(): void;
}

/** 夜の星空のデータと計算。ホームの回廊が同じ空を 3D の空間に置くのに使う */
export interface ShingolabSky {
  /** 星座ごとの星 [赤経(時), 赤緯(度)]・実視等級・結ぶ線 (星の番号の組) */
  CONSTELLATIONS: Record<
    string,
    { stars: [number, number][]; mag: number[]; lines: [number, number][] }
  >;
  OBSERVER: { lat: number; lon: number };
  TINTS: string[];
  /** 描く空の時刻 (ms)。夜は今、昼はその日の 21 時 */
  skyTime(): number;
  /** グリニッジ平均恒星時 (度) */
  gmstDeg(ms: number): number;
  /** 赤経(時)・赤緯(度) → 高度・方位 (度) */
  altAz(raH: number, decDeg: number, lstDeg: number, latDeg: number): { alt: number; az: number };
  starTint(name: string, index: number): string;
  hash(i: number): number;
  /**
   * 幅 W・高さ H の画面で、夜の星空が「どの星を、どこに、どの大きさと明るさで描くか」。
   * 画面座標は左上が原点の px。画面の外にある星も返す。view は見上げる向き (既定は真南・高度 78 度)
   */
  snapshot(
    W: number,
    H: number,
    view?: { az: number; alt: number; yaw?: number },
  ): {
    stars: SkyStar[];
    figures: Array<{ name: string; stars: SkyStar[]; lines: [number, number][] }>;
  };
}

/** 星空の中の 1 つの星 (画面座標・半径・明るさ・色) */
export interface SkyStar {
  x: number;
  y: number;
  r: number;
  a: number;
  c: string;
  /** 名前のない星の番号 (星ごとに決まった距離を決めるのに使う) */
  id?: number;
}

declare global {
  interface Window {
    ShingolabBg?: ((
      canvas: HTMLCanvasElement,
      options?: ShingolabBgOptions,
    ) => ShingolabBgHandle) & { sky?: ShingolabSky };
  }
}
