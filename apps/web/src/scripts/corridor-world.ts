/**
 * ホームの回廊の 3D の本体。corridor.ts から動的に読み込まれる。
 * 画面を左右 × 上下 2 段で奥へ並べた列を、行き先ごとに 1 本ずつ持つ。
 * 制作物の列は正面、ブログの列は左手、About の列は右手へ伸び、視点はその間を進む。
 * 向きは、ホームの入口の並び (左 = ブログ、中央 = プロジェクト、右 = About) と揃えてある。
 * 仕様: docs/features/project-corridor.md
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Fog,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import {
  type CorridorLane,
  corridorWordSpots,
  fillCorridorSlots,
  GATE_PACE,
  gatePace,
  gateStopWordSpots,
  gateYears,
  NARROW_WIDTH,
  type RenderState,
  ringsForWidth,
  screenRay,
  shotLoadStages,
  shouldRender,
} from "../lib/corridor";
import { HOME_SKY, type SkyView, skyViewAt } from "../lib/sky-view";

/** 回廊の突き当たりに立つ面 (着く先のページ) の、いまの見え方 */
export interface Approach {
  /** 画面いっぱいを 1 とした大きさ。着いたとき 1 になる */
  scale: number;
  /** 霞の抜け具合。0 は霞の向こうで見えない、1 ははっきり見える */
  clarity: number;
}

export interface CorridorWorld {
  /** その列があるか */
  has(lane: CorridorLane): boolean;
  /**
   * その列の画像が出そろうのを待つ。画像は手前から段階的に読み込むので、
   * 回廊が出た時点では、まだ奥の画面や、正面でない列の画面が届いていないことがある
   */
  whenLaneReady(lane: CorridorLane): Promise<void>;
  isLaneReady(lane: CorridorLane): boolean;
  /** 列の中を進む動きを再生する。終わったら解決する */
  fly(
    lane: CorridorLane,
    durationMs: number,
    onProgress: (t: number, approach: Approach) => void,
  ): Promise<void>;
  /**
   * 止まっているあいだ、空間の中心を画面の中心から縦に何 px ずらして見せるか (上が負)。
   * 入口の文字の後ろに奥行きの中心を合わせるのに使う。動き出したら画面の中心へ戻る
   */
  /** 回廊を描いている高さ (px)。スマホではアドレスバーの出入りに付いていかないので、画面の高さと違うことがある */
  viewHeight(): number;
  setCenter(offsetY: number): void;
  /** 動きを打ち切る。以後は描かない */
  stop(): void;
  /** 動きの前の位置に戻す */
  reset(): void;
}

/** 列ごとの置き方 */
interface LaneLayout {
  /** 列が伸びる向き (ラジアン、上から見て左回りが正)。0 は正面、π/2 は左、-π/2 は右 */
  angle: number;
  /** いちばん手前の列までの距離 */
  first: number;
  /** 板の縦横 */
  width: number;
  height: number;
}

/** About の列の最初の門の年 (本人の生まれた年)。今年まで 1 年ずつ門を立てる */
const FIRST_GATE_YEAR = 2001;
/** About の列で、門を並べる長さ */
const GATES_LENGTH = 56;
/** 最後の門 (今年) と、その手前の門のあいだ。止まる位置 (GATE_VIEW) より広く取り、去年の門を通り過ぎてから止まる */
const LAST_GATE_GAP = 7.5;
/** 最後の門をくぐったあと、列の終わりまでの距離 */
const GATE_TAIL = 3;
/** 年の札の大きさ */
const PLATE_WIDTH = 2.3;
const PLATE_HEIGHT = 1;
/** 門の手前で止まるとき、門からどれだけ離れるか (年の札が視界に収まる距離) */
const GATE_VIEW = 6;

const LAYOUT: Record<CorridorLane, LaneLayout> = {
  projects: { angle: 0, first: 11, width: 6, height: 4 },
  // 左へ直角に伸ばす。斜めにすると、手前の板が制作物の列の通り道に入り込む。
  // 記事の画像は OGP と同じ横長 (1200×630)
  blog: { angle: Math.PI / 2, first: 14, width: 6, height: 3.15 },
  // 右へ直角に伸ばす。画面ではなく、年を書いた門をくぐっていく (width・height は門の大きさ)
  about: { angle: -Math.PI / 2, first: 10, width: 10.4, height: 6.2 },
};

const FOV = 55;
/** 速いあいだに広げる視野の量 (度) */
const FOV_RUSH = 26;
/** 列の間隔 */
const RING_GAP = 6;
/** 最後の列を抜けたあと、突き当たりの面までに残す距離。着いたとき面はこの距離で画面いっぱいになる */
const WALL_GAP = 10;
const FOG_FAR = 62;
/**
 * 描く細かさの上限 (画面の画素の倍率)。1.5 にしていたときは、3 倍の画面のスマホで半分の細かさになり、
 * 板の文字が荒れて見えた。2 までは画面どおりに描く
 */
const MAX_PIXEL_RATIO = 2;
/** 1 コマがこれ (ms) より長くかかったら「遅いコマ」と数える (60 コマ/秒なら 1 コマ 16.7ms) */
const SLOW_FRAME_MS = 30;
/** 遅いコマがこの回数続いたら、描く細かさを一段下げる */
const SLOW_FRAMES_BEFORE_EASING = 5;
/** 暗い配色のとき、画面の明るさに掛ける量 */
const DARK_DIM = 0.7;
/**
 * 星までの距離の幅。向きは実際の空のとおりにし、距離だけ星ごとに変える (本物の星も距離はばらばら)。
 * 止まっているときは実際の星空と同じ並びに見え、進むと近い星ほど大きくずれて、奥行きが分かる。
 * いちばん近い星でも回廊 (長さ 65 前後) の外に置く
 */
const SKY_NEAR = 85;
const SKY_FAR = 320;
/** 名前のある星の、淡い光の半径 (芯の何倍か)。元の背景と同じ */
const HALO_RATIO = 3.2;
/** 元の背景の canvas (#site-bg) の濃さ。星の明るさをこれに合わせる */
const SKY_OPACITY = 0.72;
/** 動きのこの割合までに、行き先の列の向きへ向き終える */
const TURN_UNTIL = 0.45;

const cssColor = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};
/** 最初と最後をゆるめ、真ん中で一気に進む */
const ease = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);

/** 点を四角でなく、にじんだ丸で描くための絵 */
/**
 * 星の絵。元の背景 (shingolab-bg の tickNight) と同じ描き方にする。
 * 名前のない星は、縁のくっきりした小さな円。名前のある星は、同じ円のまわりに
 * 半径 3.2 倍・濃さ 18% の淡い光を重ねる。にじんだ玉にはしない (星は点に見えるのが自然)
 */
function starTexture(halo: boolean): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const center = size / 2;
    context.fillStyle = "#ffffff";
    if (halo) {
      context.globalAlpha = 0.18;
      context.beginPath();
      context.arc(center, center, center * 0.98, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }
    context.beginPath();
    context.arc(center, center, (center * 0.98) / (halo ? HALO_RATIO : 1), 0, Math.PI * 2);
    context.fill();
  }
  return new CanvasTexture(canvas);
}

let starMaps: { plain: CanvasTexture; glowing: CanvasTexture } | undefined;
/** 星の絵は一度だけ作って使い回す (向きを変えるあいだ、星空を毎こま置き直すので) */
function starTextures() {
  starMaps ??= { plain: starTexture(false), glowing: starTexture(true) };
  return starMaps;
}

/**
 * 元の背景 (shingolab-bg) が描く星空を、3D の空間に置く。暗い配色のときだけ見せる。
 *
 * 元の背景に「この画面の大きさなら、どの星を、画面のどこに、どの大きさと明るさで描くか」を聞き
 * (sky.snapshot)、その画面上の位置を通る視線の先に星を置く。距離は星ごとに変える。
 * こうすると、星は元の背景がその向き (view) で描く星とちょうど同じ場所に映る。
 * 星空は視点に付いて動く。空は遠いので、前へ進んでも星は動かず、向きを変えたときだけ見える星が変わる。
 * 向きを変えるあいだは view を少しずつ回して置き直し、向き終えたときに着く先のページの星空と一致する
 */
function buildSky(width: number, height: number, view: SkyView): Group {
  const group = new Group();
  const sky = window.ShingolabBg?.sky;
  if (!sky) return group;
  const snapshot = sky.snapshot(width, height, view);

  /** 星ごとに決まった距離。乱数ではなく番号から決めるので、開くたびに同じ */
  const distance = (seed: number) => SKY_NEAR + sky.hash(seed) * (SKY_FAR - SKY_NEAR);
  const place = (star: { x: number; y: number }, seed: number) => {
    const [x, y, z] = screenRay(star.x, star.y, width, height, FOV);
    return new Vector3(x, y, z).multiplyScalar(distance(seed));
  };

  // 点の大きさは材質ごとにしか変えられないので、半径 (px) の段ごとに星をまとめる。
  // 明るさは星ごとに違うので、色に掛けて持たせる (光を足し合わせる描き方なので、暗い色 = 淡い星)
  const tiers = new Map<
    string,
    { radius: number; halo: boolean; positions: number[]; colors: number[] }
  >();
  const add = (at: Vector3, radius: number, halo: boolean, brightness: number, tint: string) => {
    const key = `${halo ? "h" : "f"}${radius}`;
    let tier = tiers.get(key);
    if (!tier) {
      tier = { radius, halo, positions: [], colors: [] };
      tiers.set(key, tier);
    }
    tier.positions.push(at.x, at.y, at.z);
    // 元の背景の canvas は 72% の濃さで敷かれているので、明るさも同じだけ落とす
    const color = new Color(tint).multiplyScalar(brightness * SKY_OPACITY);
    tier.colors.push(color.r, color.g, color.b);
  };
  /** 半径を、いちばん近い段に寄せる */
  const snap = (radius: number, steps: number[]) =>
    steps.reduce((best, step) => (Math.abs(step - radius) < Math.abs(best - radius) ? step : best));

  // 名前のない星 (ほとんどが小さく淡い)
  for (const star of snapshot.stars) {
    add(
      place(star, (star.id ?? 0) * 11 + 17),
      snap(star.r, [0.45, 0.7, 1, 1.4]),
      false,
      star.a,
      star.c,
    );
  }

  // 星座。同じ星座の星も、それぞれ別の距離に置く。基準の位置から見れば形は実際のとおりで、進むと形が崩れていく
  const lines: number[] = [];
  snapshot.figures.forEach((figure, n) => {
    const placed = figure.stars.map((star, i) => {
      const at = place(star, (n + 1) * 101 + i * 7 + 3);
      add(at, snap(star.r, [1.2, 1.7, 2.3, 3, 3.7]), true, star.a, star.c);
      return at;
    });
    for (const [a, b] of figure.lines) {
      const from = placed[a];
      const to = placed[b];
      if (from && to) lines.push(from.x, from.y, from.z, to.x, to.y, to.z);
    }
  });

  const { plain, glowing } = starTextures();
  for (const tier of tiers.values()) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(tier.positions), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(tier.colors), 3));
    group.add(
      new Points(
        geometry,
        new PointsMaterial({
          // 距離で大きさを変えない (星は点。近い星も遠い星も、明るさで決めた大きさのまま)。
          // 絵の中の円の直径が、星の直径 (半径 × 2) になるようにする
          size: tier.radius * 2 * (tier.halo ? HALO_RATIO : 1) * (1 / 0.98),
          sizeAttenuation: false,
          map: tier.halo ? glowing : plain,
          vertexColors: true,
          transparent: true,
          // 元の背景と同じく、光を足し合わせる (重なった星は明るくなる)
          blending: AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      ),
    );
  }
  const lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute("position", new BufferAttribute(new Float32Array(lines), 3));
  group.add(
    new LineSegments(
      lineGeometry,
      // 星座の線は、元の背景と同じ淡い青
      new LineBasicMaterial({
        color: 0x9fb4d6,
        transparent: true,
        opacity: 0.28 * SKY_OPACITY,
        fog: false,
      }),
    ),
  );
  return group;
}

/** 語を縦書きで描いた絵 (降ってくる途中の文字の並び)。白で描き、色は材質で配色に合わせる */
function wordTexture(word: string, cell = 96): { texture: CanvasTexture; ratio: number } {
  const letters = [...word];
  const canvas = document.createElement("canvas");
  canvas.width = cell;
  canvas.height = cell * letters.length;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#ffffff";
    context.font = `500 ${cell * 0.8}px "Noto Sans JP", "Inter", sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    letters.forEach((letter, i) => {
      context.fillText(letter, cell / 2, cell * (i + 0.5));
    });
  }
  return { texture: new CanvasTexture(canvas), ratio: letters.length };
}

/**
 * 門の上に出す年の札。白い字で描いておき、色は材質で配色に合わせる。
 * scale は絵の細かさ。前で止まって大きく見せる札は、細かく描かないと字の縁が荒れる
 */
function yearTexture(year: number, scale = 2): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256 * scale;
  canvas.height = 112 * scale;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#ffffff";
    context.font = `700 ${84 * scale}px "Inter", "Noto Sans JP", sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(year), 128 * scale, 60 * scale);
  }
  return new CanvasTexture(canvas);
}

/** 届いた画面を、ふわっと出すのにかける時間 (ms) */
const SHOT_FADE_MS = 350;

export async function createWorld(
  canvas: HTMLCanvasElement,
  shots: Partial<Record<CorridorLane, string[]>>,
  topics: { posts: string[]; about: string[] } = { posts: [], about: [] },
): Promise<CorridorWorld> {
  const narrow = window.innerWidth < NARROW_WIDTH;

  // 画像は段階的に読み込む。まず正面の列の、いちばん手前の列に貼られる画面だけを取って回廊を出す。
  // 残り (その奥の画面と、正面でない列の画面) は、回廊を出したあと裏で順に足していく
  const rings = ringsForWidth(window.innerWidth);
  const loader = new TextureLoader();
  const names = (["projects", "blog"] as const).filter((name) => shots[name]?.length);
  const front = names[0];
  if (!front) throw new Error("corridor: no image to show");
  const frontShots = shots[front] ?? [];
  const [firstStage = []] = shotLoadStages(frontShots.length, rings);
  const first = await Promise.allSettled(
    firstStage.map((shot) => loader.loadAsync(frontShots[shot] ?? "")),
  );
  if (!first.some((result) => result.status === "fulfilled")) {
    throw new Error("corridor: no image could be loaded");
  }

  // WebGL が使えない環境ではここで例外になり、呼び出し側が unavailable にする
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));

  // 板は視線に対して斜めに立っている。斜めの面は、そのままだと奥行き方向にぼけて描かれるので、
  // 斜めでもくっきり描く設定 (異方性フィルタ) を端末の上限まで上げる。読み込む量は変わらない
  const sharpest = renderer.capabilities.getMaxAnisotropy();

  const scene = new Scene();
  const fog = new Fog(0xffffff, 6, FOG_FAR);
  scene.fog = fog;
  // 星を置く天球の向こう側まで描く
  const camera = new PerspectiveCamera(FOV, 1, 0.1, SKY_FAR * 2);

  const edgeMaterial = new LineBasicMaterial();
  // 回廊を描く大きさ。ふだんは画面の大きさそのもの。
  // スマホでは、読み進めるとアドレスバーが出入りして画面の高さだけが少し変わる。そのたびに合わせ直すと、
  // 後ろの画面が縦にも横にもがたつく (高さが変わると縦横の比も変わるので)。
  // 触って使う端末では、高さだけの小さな変化には付いていかず、回廊が見えていないときか、進みはじめるときに合わせ直す
  const view = { width: window.innerWidth, height: window.innerHeight };
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const BAR_HEIGHT = 160;
  let sky = buildSky(view.width, view.height, HOME_SKY);
  scene.add(sky);
  let skyView: SkyView = HOME_SKY;
  /** 星空を、この向きで置き直す (向きも画面の大きさも同じなら何もしない) */
  const placeSky = (to: SkyView, force = false) => {
    if (!force && to.yaw === skyView.yaw && to.az === skyView.az && to.alt === skyView.alt) return;
    skyView = to;
    const { position, rotation } = sky;
    scene.remove(sky);
    for (const child of sky.children) {
      const part = child as Points | LineSegments;
      part.geometry.dispose();
      (part.material as PointsMaterial | LineBasicMaterial).dispose();
    }
    sky = buildSky(view.width, view.height, to);
    sky.position.copy(position);
    sky.rotation.copy(rotation);
    sky.visible = document.documentElement.classList.contains("dark");
    scene.add(sky);
  };
  const materials: MeshBasicMaterial[] = [];
  const wordMaterials: MeshBasicMaterial[] = [];

  // 縦長の画面では左右の列を中央へ寄せ、板も小さくする
  const panelScale = narrow ? 0.7 : 1;
  const side = narrow ? 3.3 : 8.6;
  const rise = narrow ? 1.9 : 2.3;
  const places: Array<[x: number, y: number, turn: number]> = [
    [-side, rise, 1],
    [side, rise, -1],
    [-side, -rise, 1],
    [side, -rise, -1],
  ];

  /** 列ごとの、最後の列を抜けきるまでの距離 */
  const travel = new Map<CorridorLane, number>();

  /** 画面ごとの材質と、それを貼った板。画像が届くまで板は隠しておく */
  const laneShots = new Map<
    CorridorLane,
    Array<{ material: MeshBasicMaterial; panels: Group[] }>
  >();
  /** ふわっと出している途中の画面 */
  const fading: Array<{ material: MeshBasicMaterial; from: number }> = [];

  for (const name of names) {
    const layout = LAYOUT[name];
    const lane = new Group();
    lane.rotation.y = layout.angle;

    const hw = (layout.width * panelScale) / 2;
    const hh = (layout.height * panelScale) / 2;
    const panelGeometry = new PlaneGeometry(hw * 2, hh * 2);
    const edgeGeometry = new BufferGeometry().setFromPoints([
      new Vector3(-hw, -hh, 0),
      new Vector3(hw, -hh, 0),
      new Vector3(hw, hh, 0),
      new Vector3(-hw, hh, 0),
    ]);
    const count = shots[name]?.length ?? 0;
    const entries = Array.from({ length: count }, () => ({
      material: new MeshBasicMaterial(),
      panels: [] as Group[],
    }));
    laneShots.set(name, entries);
    materials.push(...entries.map((entry) => entry.material));

    fillCorridorSlots(count, rings).forEach((shot, i) => {
      const place = places[i % places.length];
      const entry = entries[shot];
      if (!place || !entry) return;
      const [x, y, turn] = place;
      const ring = Math.floor(i / places.length);
      const panel = new Group();
      panel.add(new Mesh(panelGeometry, entry.material));
      // 明るい画像が地の色に溶けないよう、薄い縁だけ付ける
      panel.add(new LineLoop(edgeGeometry, edgeMaterial));
      panel.position.set(x, y, -layout.first - ring * RING_GAP);
      panel.rotation.y = turn;
      // 画像が届くまでは出さない (何も貼っていない板は見せない)
      panel.visible = false;
      entry.panels.push(panel);
      lane.add(panel);
    });
    const length = layout.first + rings * RING_GAP;
    travel.set(name, length);

    scene.add(lane);
  }

  /** 届いた画像を板に貼って見せる。fade が真なら、ふわっと出す */
  const showShot = (lane: CorridorLane, shot: number, texture: Texture, fade: boolean) => {
    const entry = laneShots.get(lane)?.[shot];
    if (!entry) return;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = sharpest;
    entry.material.map = texture;
    entry.material.needsUpdate = true;
    if (fade) {
      entry.material.transparent = true;
      entry.material.opacity = 0;
      fading.push({ material: entry.material, from: performance.now() });
    }
    for (const panel of entry.panels) panel.visible = true;
  };
  first.forEach((result, i) => {
    const shot = firstStage[i];
    if (result.status === "fulfilled" && shot !== undefined) {
      showShot(front, shot, result.value, false);
    }
  });

  /** About の列で、最初と最後の門の手前に止まる位置 (列の長さに対する割合) */
  const gateStops = { first: 0, last: 1, lastAt: 0 };
  // About の列。年を書いた門を、生まれた年から今年まで順にくぐる
  // 門の枠は細い無彩色にする (星や語と同じ色の仲間。紫は「押せるもの」の色なので使わない)。
  // 今年の門は色を変えず、枠を少し濃く・年の札を大きくして「今」を目立たせる
  const gateMaterial = new LineBasicMaterial({ transparent: true, opacity: 0.3 });
  const nowGateMaterial = new LineBasicMaterial({ transparent: true, opacity: 0.7 });
  const yearMaterials: MeshBasicMaterial[] = [];
  {
    const layout = LAYOUT.about;
    const lane = new Group();
    lane.rotation.y = layout.angle;
    const years = gateYears(FIRST_GATE_YEAR, new Date().getFullYear());
    // 最後の門 (今年) だけ、手前の門から離して置く。その前で止まったとき、
    // 去年の門はもう通り過ぎていて、今年の門だけが目の前に残る
    const gap =
      years.length > 2
        ? Math.min(RING_GAP, (GATES_LENGTH - LAST_GATE_GAP) / (years.length - 2))
        : RING_GAP;
    const gateAt = (i: number) =>
      i < years.length - 1 || years.length < 2
        ? layout.first + i * gap
        : layout.first + (years.length - 2) * gap + LAST_GATE_GAP;
    const hw = (layout.width * (narrow ? 0.55 : 1)) / 2;
    const hh = layout.height / 2;
    const frame = new BufferGeometry().setFromPoints([
      new Vector3(-hw, -hh, 0),
      new Vector3(hw, -hh, 0),
      new Vector3(hw, hh, 0),
      new Vector3(-hw, hh, 0),
    ]);
    const plate = new PlaneGeometry(PLATE_WIDTH, PLATE_HEIGHT);
    years.forEach((year, i) => {
      const gate = new Group();
      const isNow = i === years.length - 1;
      gate.add(new LineLoop(frame, isNow ? nowGateMaterial : gateMaterial));
      // 前で止まる 2 つの門 (生まれた年と今年) の札は、大きく映るので細かく描く
      const stopsHere = i === 0 || i === years.length - 1;
      const plateTexture = yearTexture(year, stopsHere ? 6 : 2);
      plateTexture.anisotropy = sharpest;
      const material = new MeshBasicMaterial({
        map: plateTexture,
        transparent: true,
        depthWrite: false,
      });
      yearMaterials.push(material);
      const label = new Mesh(plate, material);
      // 門の枠の内側、上の辺のすぐ下に札を掛ける
      label.position.set(0, hh - 0.75, 0);
      gate.add(label);
      gate.position.z = -gateAt(i);
      // 今年の門は札を大きくして、「今」を強く見せる
      if (isNow) {
        // 今年の札は、止まったとき About の写しの「上」に、重ならずに全部見えるように置く。
        // 幅は画面に収まる大きさまで (縦長の画面では小さくする)。高さは、写しの上端のすぐ上
        const viewWidth =
          2 *
          GATE_VIEW *
          Math.tan((FOV * Math.PI) / 360) *
          (window.innerWidth / window.innerHeight);
        const scale = Math.min(1.25, (viewWidth * 0.82) / PLATE_WIDTH);
        // 止まったとき、写しは奥 (WALL_GAP + 残りの距離) にあって、その上端はこの高さに映る
        const paneTop =
          (WALL_GAP / (WALL_GAP + GATE_VIEW + GATE_TAIL)) *
          Math.tan((FOV * Math.PI) / 360) *
          GATE_VIEW;
        label.scale.setScalar(scale);
        label.position.y = paneTop + 0.22 + (PLATE_HEIGHT * scale) / 2;
      }
      lane.add(gate);
    });
    const length = gateAt(years.length - 1) + GATE_TAIL;
    travel.set("about", length);
    // 門の手前で止まる位置。年の札が視界に収まるだけ離れる
    gateStops.first = (layout.first - GATE_VIEW) / length;
    gateStops.last = (gateAt(years.length - 1) - GATE_VIEW) / length;
    gateStops.lastAt = gateAt(years.length - 1) - GATE_VIEW;

    scene.add(lane);
  }

  // 回廊の中に浮かべる語。止まっているあいだは動かず、進むと横を流れていく。
  // 制作物とブログの列には、元の背景で降っていた語 (記事から拾ったもの) を置く。明るい配色だけ
  // (暗い配色は星が受け持つ)。About の列には、About に書いてある本人の文から拾った語を置く。
  // こちらは「本人の世界」を通っていく列なので、配色によらず見せる
  const words = new Group();
  const aboutWords = new Group();
  const wordMaterial = new MeshBasicMaterial({
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const perLane = narrow ? 14 : 26;
  const halfWidth = narrow ? 2.6 : 6.5;
  for (const [name, length] of travel) {
    const list = name === "about" ? topics.about : topics.posts;
    if (list.length === 0) continue;
    const drawn = list.map((topic) => {
      const { texture, ratio } = wordTexture(topic);
      const material = wordMaterial.clone();
      material.map = texture;
      return { material, ratio };
    });
    wordMaterials.push(...drawn.map((word) => word.material));
    const lane = new Group();
    lane.rotation.y = LAYOUT[name].angle;
    corridorWordSpots(perLane, length, halfWidth).forEach((spot, n) => {
      const word = drawn[n % drawn.length];
      if (!word) return;
      // About の列では、今年の門の前で止まったとき視界に入るあたりに、通り過ぎる語を置かない。
      // 止まっているあいだは今年の年がいちばん目立つところで、語が数字に重なると目につく。
      // そこには、数字を避けて左右に置いた語 (gateStopWordSpots) だけを見せる
      if (name === "about" && -spot.z > gateStops.lastAt - 1) return;
      const size = 0.34;
      const mesh = new Mesh(new PlaneGeometry(size, size * word.ratio), word.material);
      mesh.position.set(spot.x, spot.y, spot.z);
      lane.add(mesh);
    });
    (name === "about" ? aboutWords : words).add(lane);
  }
  // 今年の門の前で止まるあいだに読めるよう、止まる位置の先に本人の語をまとめて置く。
  // 通り過ぎる語より大きく濃くして、止まった一瞬で目に入るようにする
  if (topics.about.length > 0) {
    const lane = new Group();
    lane.rotation.y = LAYOUT.about.angle;
    const stopMaterial = wordMaterial.clone();
    stopMaterial.opacity = 0.6;
    const spots = gateStopWordSpots(
      narrow ? 8 : 16,
      gateStops.lastAt,
      GATE_VIEW,
      narrow ? 1.1 : 2.3,
      narrow ? 2.3 : 5.2,
    );
    spots.forEach((spot, n) => {
      // 止まって読ませる語なので、細かく描く
      const { texture, ratio } = wordTexture(topics.about[n % topics.about.length] ?? "", 160);
      const material = stopMaterial.clone();
      material.map = texture;
      wordMaterials.push(material);
      const size = 0.3;
      const mesh = new Mesh(new PlaneGeometry(size, size * ratio), material);
      mesh.position.set(spot.x, spot.y, spot.z);
      lane.add(mesh);
    });
    aboutWords.add(lane);
  }
  scene.add(aboutWords);
  scene.add(words);

  const state: RenderState = {
    flying: false,
    dirty: true,
    look: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
  };
  /** 動きの進み具合 (0〜1) と、進んでいる列 */
  let progress = 0;
  let heading: CorridorLane = "projects";
  let frame = 0;
  /** 止まっているあいだの、空間の中心の縦のずれ (px) */
  let centerY = 0;

  const applyTheme = () => {
    const bg = new Color(cssColor("--color-bg"));
    scene.background = bg;
    fog.color = bg;
    edgeMaterial.color.set(cssColor("--color-border"));
    const dark = document.documentElement.classList.contains("dark");
    // 星と星座は夜の配色だけ、語は明るい配色だけ。
    // 意味のない点は散らさない (空間の手がかりは、夜は星、昼は語が受け持つ)
    sky.visible = dark;
    words.visible = !dark;
    for (const material of wordMaterials) material.color.set(cssColor("--color-text"));
    // 暗い配色では、白っぽい画面がまぶしく浮くので少し沈める
    gateMaterial.color.set(cssColor("--color-text"));
    nowGateMaterial.color.set(cssColor("--color-text"));
    for (const material of yearMaterials) material.color.set(cssColor("--color-text"));
    const dim = dark ? DARK_DIM : 1;
    for (const material of materials) material.color.setScalar(dim);
    request();
  };

  const resize = (force = false) => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const barOnly = coarse && width === view.width && Math.abs(height - view.height) < BAR_HEIGHT;
    // 回廊が見えているあいだは、アドレスバーの出入りぶんの高さの変化に付いていかない
    if (barOnly && !force && window.scrollY <= view.height) return;
    if (view.width !== width || view.height !== height) {
      view.width = width;
      view.height = height;
      // 元の背景は画面の大きさで描く星が変わるので、こちらも置き直す
      placeSky(skyView, true);
    }
    renderer.setSize(view.width, view.height, false);
    // 見た目の大きさも決めておく (画面いっぱいに任せると、高さが変わったとき絵が縦に伸び縮みする)
    canvas.style.width = `${view.width}px`;
    canvas.style.height = `${view.height}px`;
    camera.aspect = view.width / view.height;
    camera.updateProjectionMatrix();
    request();
  };

  // 列ごとの進み方。About は年を見せてから駆け抜け、今年の前で一瞬止まる。ほかは最初と最後をゆるめるだけ
  const advance = () =>
    heading === "about" ? gatePace(progress, gateStops.first, gateStops.last) : ease(progress);
  /** 動きのこの割合までに、行き先の列の向きへ向き終える */
  const turnUntil = () => (heading === "about" ? GATE_PACE.show : TURN_UNTIL);

  const draw = () => {
    const e = advance();
    const { angle } = LAYOUT[heading];
    const distance = (travel.get(heading) ?? 0) * e;
    // 先に行き先の列の向きへ向き、そのまま列の中を進む
    const turned = smooth(progress / turnUntil());
    const yaw = angle * turned;
    // マウスに合わせた視点のずれは、動き出したら消す
    const calm = 1 - smooth(progress / 0.15);
    state.look.x += (state.target.x - state.look.x) * 0.06;
    state.look.y += (state.target.y - state.look.y) * 0.06;
    const ox = state.look.x * 1.6 * calm;
    const oy = -state.look.y * calm;
    camera.position.set(-Math.sin(angle) * distance + ox, oy, -Math.cos(angle) * distance);
    // 星空は視点に付いて動く (空は遠いので、進んでも星は動かない)。向きを変えたぶんだけ、見上げる向きを回す。
    // 向き終えたときの見え方が、着く先のページに描かれる星空と同じになる
    placeSky(skyViewAt(heading, turned));
    sky.position.set(-Math.sin(angle) * distance, 0, -Math.cos(angle) * distance);
    sky.rotation.y = yaw;
    camera.rotation.set(0, yaw - ox * 0.012, 0);
    camera.fov = FOV + FOV_RUSH * Math.sin(Math.PI * e);
    // 止まっているあいだは空間の中心を入口の文字の後ろへ寄せ、動き出したら画面の中心へ戻す。
    // 着く先の写しは画面の中心に立つので、そこへ向かって進んで見えるようにする
    const lift = centerY * (1 - smooth(progress / 0.3));
    camera.setViewOffset(view.width, view.height, 0, -lift, view.width, view.height);
    // 届いたばかりの画面は、ふわっと濃くする。出しきったら透明の扱いをやめる
    const now = performance.now();
    for (let i = fading.length - 1; i >= 0; i--) {
      const item = fading[i];
      if (!item) continue;
      const shown = Math.min(1, (now - item.from) / SHOT_FADE_MS);
      item.material.opacity = shown;
      if (shown >= 1) {
        item.material.transparent = false;
        item.material.needsUpdate = true;
        fading.splice(i, 1);
      }
    }
    renderer.render(scene, camera);
    // 出している途中の画面があるあいだは、描き続ける
    state.dirty = fading.length > 0;
  };

  // 突き当たりの面を、同じ視点から見たときの大きさと霞み方
  const tanHalf = (deg: number) => Math.tan((deg * Math.PI) / 360);
  const approach = (): Approach => {
    const distance = WALL_GAP + (travel.get(heading) ?? 0) * (1 - advance());
    return {
      scale: (WALL_GAP / distance) * (tanHalf(FOV) / tanHalf(camera.fov)),
      // 向き終えるまでは、突き当たりはまだ正面に無いので見せない
      clarity:
        smooth((FOG_FAR - distance) / (FOG_FAR - WALL_GAP - 12)) * smooth(progress / turnUntil()),
    };
  };

  // 動きの最中に、1 コマにかかる時間を見張る。続けて遅いコマが出たら、描く細かさを一段下げる。
  // 速い動きの最中は細かさより滑らかさのほうが目につくので、着地が引っかかるより荒いほうがよい
  let lastFrameAt = 0;
  let slowFrames = 0;
  const easeLoad = (now: number) => {
    const took = lastFrameAt ? now - lastFrameAt : 0;
    lastFrameAt = now;
    slowFrames = took > SLOW_FRAME_MS ? slowFrames + 1 : 0;
    if (slowFrames < SLOW_FRAMES_BEFORE_EASING) return;
    slowFrames = 0;
    const ratio = renderer.getPixelRatio();
    if (ratio <= 1) return;
    renderer.setPixelRatio(Math.max(1, ratio - 0.5));
    renderer.setSize(view.width, view.height, false);
  };

  // 止まっていて描き直す理由が無いあいだは、ループを回さない
  const tick = () => {
    frame = 0;
    if (!shouldRender(state)) return;
    draw();
    frame = requestAnimationFrame(tick);
  };
  function request() {
    state.dirty = true;
    if (!frame) frame = requestAnimationFrame(tick);
  }

  // 残りの画像を、手前の段から順に読み込んで足していく。列ごとに「出そろった」を知らせる
  const settled = new Map<CorridorLane, Promise<void>>();
  const ready = new Set<CorridorLane>(["about"]);
  const loadStage = (lane: CorridorLane, stage: number[]) =>
    Promise.allSettled(
      stage.map(async (shot) => {
        showShot(lane, shot, await loader.loadAsync(shots[lane]?.[shot] ?? ""), true);
        request();
      }),
    );
  const frontRest = (async () => {
    const [, second = [], rest = []] = shotLoadStages(frontShots.length, rings);
    await loadStage(front, second);
    await loadStage(front, rest);
    ready.add(front);
  })();
  settled.set(front, frontRest);
  for (const name of names) {
    if (name === front) continue;
    // 正面でない列は止まっているとき見えないので、正面の列のあとに読み込む
    settled.set(
      name,
      frontRest.then(async () => {
        await loadStage(name, shotLoadStages(shots[name]?.length ?? 0, rings).flat());
        ready.add(name);
      }),
    );
  }
  void Promise.all(settled.values()).then(() => {
    canvas.dataset.loaded = "all";
  });

  window.addEventListener("resize", () => resize());
  // 読み進めて回廊が見えなくなったら、そのときの画面の高さに合わせ直しておく (見えていないので、がたつきは見えない)
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > view.height && window.innerHeight !== view.height) resize();
    },
    { passive: true },
  );
  window.addEventListener("pointermove", (e) => {
    // 触って動かす端末と、下へ読み進めて空間が消えているあいだは追わない
    if (e.pointerType !== "mouse" || state.flying || window.scrollY > window.innerHeight) return;
    state.target.x = (e.clientX / window.innerWidth - 0.5) * 2;
    state.target.y = (e.clientY / window.innerHeight - 0.5) * 2;
    if (!frame) frame = requestAnimationFrame(tick);
  });
  new MutationObserver(applyTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  applyTheme();
  resize(true);
  draw();

  return {
    has: (lane) => travel.has(lane),
    isLaneReady: (lane) => ready.has(lane),
    whenLaneReady: (lane) => settled.get(lane) ?? Promise.resolve(),
    fly(lane, durationMs, onProgress) {
      return new Promise((resolve) => {
        // 着く先の写しは実際の画面いっぱいに広がるので、進む前に画面の大きさを合わせ直す
        resize(true);
        heading = lane;
        state.flying = true;
        lastFrameAt = 0;
        slowFrames = 0;
        const startedAt = performance.now();
        const step = (now: number) => {
          if (!state.flying) {
            resolve();
            return;
          }
          progress = Math.min(1, (now - startedAt) / durationMs);
          // 動きがもたつく端末では、描く細かさを下げて滑らかさを優先する
          easeLoad(now);
          draw();
          onProgress(progress, approach());
          if (progress < 1) requestAnimationFrame(step);
          else {
            state.flying = false;
            resolve();
          }
        };
        requestAnimationFrame(step);
      });
    },
    viewHeight: () => view.height,
    setCenter(offsetY) {
      if (offsetY === centerY) return;
      centerY = offsetY;
      request();
    },
    stop() {
      state.flying = false;
    },
    reset() {
      state.flying = false;
      progress = 0;
      heading = "projects";
      state.target = { x: 0, y: 0 };
      state.look = { x: 0, y: 0 };
      request();
    },
  };
}
