/**
 * ホームの回廊（制作物の画面を奥へ並べた 3D の空間）で使う、DOM に触らない決まりごと。
 * 仕様: docs/features/project-corridor.md
 */

/**
 * 読み込む画面の種類の上限。これを超えた分は読み込まない。
 * 止まっているとき視界に入る板は 16 枚ほど (4 か所 × 手前の 4 列) なので、
 * それより少ないと同じ画面が視界に 2 回ずつ出る
 */
export const MAX_SHOTS = 16;
/** 1 つの制作物から集める画像の上限 */
export const MAX_IMAGES_PER_PROJECT = 4;

/**
 * 手前の 2 列 (8 枠) に貼られる画面の数。先頭からこの数までの画面は、止まっているとき大きく映るので、
 * 大きい画像で配る。それより後ろの画面は遠くに小さく映るだけなので、小さい画像で足りる
 */
export const NEAR_SHOTS = 8;

/** 1 列に置く枠の数（左右 × 上下 2 段） */
export const SLOTS_PER_RING = 4;
/** 奥へ並べる列の数 */
export const RINGS_WIDE = 9;
export const RINGS_NARROW = 5;
/** これ未満の幅では列を減らす */
export const NARROW_WIDTH = 640;

/** 回廊の列。入口のリンクの data-corridor-go がこの名前を指す */
export const CORRIDOR_LANES = ["projects", "blog", "about"] as const;
export type CorridorLane = (typeof CORRIDOR_LANES)[number];

export function isCorridorLane(value: unknown): value is CorridorLane {
  return CORRIDOR_LANES.includes(value as CorridorLane);
}

/** ブログの列に並べる記事を選ぶ。下書きを除き、新しい順に max 件 */
export function pickCorridorPosts<Post extends { draft: boolean; pubDate: Date }>(
  posts: Post[],
  max: number = MAX_SHOTS,
): Post[] {
  return posts
    .filter((post) => !post.draft)
    .sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf())
    .slice(0, max);
}

/** About の列に立てる門の年。from から to まで 1 年ずつ */
export function gateYears(from: number, to: number): number[] {
  const years: number[] = [];
  for (let year = from; year <= Math.max(from, to); year++) years.push(year);
  return years;
}

/** 視点の通り道。語はこの筒の中には置かない (進むときに顔へぶつかって見えるため) */
export const WORD_CLEAR_X = 1.4;
export const WORD_CLEAR_Y = 1.1;

/**
 * 明るい配色で回廊に浮かべる語の置き場所を決める (列の中の座標。奥が -z)。
 * 乱数ではなく番号から決めるので、開くたびに同じ場所に出る
 */
export function corridorWordSpots(
  count: number,
  length: number,
  halfWidth = 6.5,
  halfHeight = 3.4,
): Array<{ x: number; y: number; z: number }> {
  const hash = (i: number) => {
    const s = Math.sin(i * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const spots: Array<{ x: number; y: number; z: number }> = [];
  for (let i = 0; i < count; i++) {
    let x = (hash(i * 3 + 1) * 2 - 1) * halfWidth;
    const y = (hash(i * 3 + 2) * 2 - 1) * halfHeight;
    // 通り道に入ったものは、横へ押し出す
    if (Math.abs(x) < WORD_CLEAR_X && Math.abs(y) < WORD_CLEAR_Y) {
      x = (x < 0 ? -1 : 1) * (WORD_CLEAR_X + hash(i * 3 + 4) * 1.5);
    }
    // 奥行きは均等に割ってから少しばらす (手前から奥まで途切れずに並ぶ)
    const z = -4 - ((i + hash(i * 3 + 3)) / count) * (length - 4);
    spots.push({ x, y, z });
  }
  return spots;
}

/**
 * About の列 (年の門) の進み方。時間 t (0〜1) から、列のどこまで進んだか (0〜1) を返す。
 * 最初の門 (生まれた年) の前で一度見せ、そこから一気に加速して年を駆け抜け、
 * 最後の門 (今年) の前で一瞬止まってから、すっと入る。
 * first・last は、最初と最後の門の手前で止まる位置 (列の長さに対する割合)
 */
export const GATE_PACE = { show: 0.2, go: 0.36, arrive: 0.74, enter: 0.86 } as const;
export function gatePace(t: number, first: number, last: number): number {
  const x = Math.min(1, Math.max(0, t));
  const { show, go, arrive, enter } = GATE_PACE;
  // 最初の門の前へ寄る (すっと近づいて止まる)
  if (x < show) return first * (1 - (1 - x / show) ** 3);
  // 生まれた年を見せる (止まっては見えないよう、ごくわずかに進み続ける)
  const drift = (last - first) * 0.012;
  if (x < go) return first + (drift * (x - show)) / (go - show);
  // 一気に加速して年を駆け抜け、今年の門の前でぴたりと止まる
  if (x < arrive) return first + drift + (last - first - drift) * ((x - go) / (arrive - go)) ** 2.6;
  // 今年の門の前で一瞬止まる
  if (x < enter) return last;
  // すっと入る
  return last + (1 - last) * ((x - enter) / (1 - enter)) ** 2;
}

/**
 * About の列で、今年の門の前に止まったとき視界に入るように置く語の場所 (列の中の座標。奥が -z)。
 * 止まる位置 (stop) の少し先から門までのあいだに、中央を空けて左右へ置く。
 * 中央には着く先のページが見えているので、そこには重ねない
 */
export function gateStopWordSpots(
  count: number,
  stop: number,
  depth: number,
  clear = 2.3,
  halfWidth = 5.2,
  halfHeight = 2.7,
): Array<{ x: number; y: number; z: number }> {
  const hash = (i: number) => {
    const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const spots: Array<{ x: number; y: number; z: number }> = [];
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    spots.push({
      x: side * (clear + hash(i * 3 + 1) * (halfWidth - clear)),
      y: (hash(i * 3 + 2) * 2 - 1) * halfHeight,
      // 近すぎると大きくなりすぎるので、止まる位置から少し離す
      z: -(stop + 2.2 + hash(i * 3 + 3) * (depth - 2.2)),
    });
  }
  return spots;
}

/**
 * 画面の上の位置 (左上が原点の px) を、そこを通る視線の向きに直す (長さ 1。正面が -z、右が +x、上が +y)。
 * 回廊の星は、着く先のページに描かれる星の画面上の位置からこれで向きを決め、その向きの先に置く。
 * こうすると、視点が基準の位置・基準の視野にあるとき、星はページの星とちょうど同じ場所に映る
 */
export function screenRay(
  x: number,
  y: number,
  width: number,
  height: number,
  fovDeg: number,
): [x: number, y: number, z: number] {
  // 視野 (縦) から決まる、画面までの距離 (px)
  const focal = height / 2 / Math.tan((fovDeg * Math.PI) / 360);
  const dx = (x - width / 2) / focal;
  const dy = -(y - height / 2) / focal;
  const length = Math.hypot(dx, dy, 1);
  return [dx / length, dy / length, -1 / length];
}

export interface CorridorProject<Image> {
  id: string;
  draft: boolean;
  featured: boolean;
  status?: string;
  pubDate: Date;
  /** heroImage → galleries → screens の順に集めた画像 */
  images: Image[];
}

/** 順位は小さいほど手前。featured かつ live が最も手前に来る */
function rank(project: Pick<CorridorProject<unknown>, "featured" | "status">): number {
  const live = project.status === "live";
  if (project.featured && live) return 0;
  if (project.featured) return 1;
  if (live) return 2;
  return 3;
}

/**
 * 並べる画面を選ぶ。下書きを除き、順位 → pubDate の新しい順に制作物を並べ、
 * 各制作物の 1 枚目、2 枚目…と一巡ずつ取って max 種で打ち切る。
 */
export function pickCorridorShots<Image>(
  projects: CorridorProject<Image>[],
  max: number = MAX_SHOTS,
): Image[] {
  const ordered = projects
    .filter((p) => !p.draft && p.images.length > 0)
    .sort((a, b) => rank(a) - rank(b) || b.pubDate.valueOf() - a.pubDate.valueOf());

  const shots: Image[] = [];
  for (let round = 0; round < MAX_IMAGES_PER_PROJECT && shots.length < max; round++) {
    for (const project of ordered) {
      const image = project.images[round];
      if (image === undefined) continue;
      shots.push(image);
      if (shots.length >= max) break;
    }
  }
  return shots;
}

/**
 * 枠ごとに、どの画面を貼るかを決める（画面の番号の並びを返す）。
 * 画面が枠より少なければ繰り返す。1 列ごとに 1 つずらして、同じ画面が奥へ一直線に並ばないようにする。
 */
export function fillCorridorSlots(shotCount: number, rings: number): number[] {
  if (shotCount <= 0) return [];
  const slots: number[] = [];
  const shift = SLOTS_PER_RING % shotCount === 0 ? 1 : 0;
  for (let ring = 0; ring < rings; ring++) {
    for (let slot = 0; slot < SLOTS_PER_RING; slot++) {
      slots.push((ring * (SLOTS_PER_RING + shift) + slot) % shotCount);
    }
  }
  return slots;
}

/**
 * 画面を読み込む順番を、段に分けて返す (画面の番号の並び)。
 * 1 段目はいちばん手前の列に貼られる画面、2 段目はその次の列で初めて出る画面、3 段目は残り。
 * 1 段目が届いた時点で回廊を出し、あとは裏で順に足していく
 */
export function shotLoadStages(shotCount: number, rings: number): number[][] {
  const slots = fillCorridorSlots(shotCount, rings);
  const seen = new Set<number>();
  const take = (from: number, to: number) => {
    const stage: number[] = [];
    for (const shot of slots.slice(from, to)) {
      if (seen.has(shot)) continue;
      seen.add(shot);
      stage.push(shot);
    }
    return stage;
  };
  return [
    take(0, SLOTS_PER_RING),
    take(SLOTS_PER_RING, SLOTS_PER_RING * 2),
    take(SLOTS_PER_RING * 2, slots.length),
  ];
}

export function ringsForWidth(width: number): number {
  return width < NARROW_WIDTH ? RINGS_NARROW : RINGS_WIDE;
}

export interface RenderState {
  /** 動きを再生している */
  flying: boolean;
  /** 画像の到着・大きさや配色の変更など、一度描き直す理由がある */
  dirty: boolean;
  /** マウスに合わせた視点の、いまの位置と目標の位置 */
  look: { x: number; y: number };
  target: { x: number; y: number };
}

/** 視点が目標にこれより近ければ、止まっているとみなす */
export const LOOK_EPSILON = 0.001;

/** いま 1 枚描くべきか。止まっていて理由が無ければ描かない */
export function shouldRender(state: RenderState): boolean {
  if (state.flying || state.dirty) return true;
  return (
    Math.abs(state.look.x - state.target.x) > LOOK_EPSILON ||
    Math.abs(state.look.y - state.target.y) > LOOK_EPSILON
  );
}
