import { describe, expect, it } from "vitest";
import {
  type CorridorProject,
  corridorWordSpots,
  fillCorridorSlots,
  GATE_PACE,
  gatePace,
  gateStopWordSpots,
  gateYears,
  isCorridorLane,
  MAX_SHOTS,
  pickCorridorPosts,
  pickCorridorShots,
  RINGS_NARROW,
  RINGS_WIDE,
  ringsForWidth,
  SLOTS_PER_RING,
  screenRay,
  shotLoadStages,
  shouldRender,
  WORD_CLEAR_X,
  WORD_CLEAR_Y,
} from "../corridor";
import { HOME_SKY, LANE_SKY, skyViewAt, skyViewForPath } from "../sky-view";

const project = (
  id: string,
  over: Partial<CorridorProject<string>> = {},
): CorridorProject<string> => ({
  id,
  draft: false,
  featured: false,
  pubDate: new Date("2026-01-01"),
  images: [`${id}-1`],
  ...over,
});

describe("PC-AC01 並べる画面の選び方", () => {
  it("PC-U01: featured かつ live、featured、live、残りの順に並び、同じ順位は新しい順", () => {
    const shots = pickCorridorShots([
      project("plain"),
      project("live", { status: "live" }),
      project("featured", { featured: true }),
      project("both-old", { featured: true, status: "live", pubDate: new Date("2026-02-01") }),
      project("both-new", { featured: true, status: "live", pubDate: new Date("2026-06-01") }),
      project("wip", { status: "wip", pubDate: new Date("2026-09-01") }),
    ]);
    expect(shots).toEqual(["both-new-1", "both-old-1", "featured-1", "live-1", "wip-1", "plain-1"]);
  });

  it("PC-U02: 下書きと画像の無い制作物は並べない", () => {
    const shots = pickCorridorShots([
      project("draft", { draft: true, featured: true, status: "live" }),
      project("no-image", { images: [] }),
      project("shown"),
    ]);
    expect(shots).toEqual(["shown-1"]);
  });
});

describe("PC-AC01 ブログの列に並べる記事", () => {
  it("PC-U06: 下書きを除き、新しい順に 8 件まで並べる", () => {
    const post = (title: string, date: string, draft = false) => ({
      title,
      draft,
      pubDate: new Date(date),
    });
    const picked = pickCorridorPosts([
      post("old", "2026-01-01"),
      post("draft", "2026-05-01", true),
      post("new", "2026-03-01"),
    ]);
    expect(picked.map((p) => p.title)).toEqual(["new", "old"]);

    const many = Array.from({ length: 20 }, (_, i) => post(`p${i}`, `2026-01-${10 + i}`));
    expect(pickCorridorPosts(many)).toHaveLength(MAX_SHOTS);
    expect(isCorridorLane("blog")).toBe(true);
    expect(isCorridorLane("about")).toBe(true);
    expect(isCorridorLane("contact")).toBe(false);
  });
});

describe("PC-AC02 読み込む種類の上限と、枠の埋め方", () => {
  it("PC-U03: 1 枚目を全制作物から取ってから 2 枚目へ進み、1 件 4 枚まで・全部で 16 種で打ち切る", () => {
    const shots = pickCorridorShots([
      project("a", { featured: true, images: ["a-1", "a-2", "a-3", "a-4", "a-5"] }),
      project("b", { images: ["b-1", "b-2", "b-3", "b-4", "b-5"] }),
    ]);
    // 1 件につき 4 枚まで。5 枚目は取らない
    expect(shots).toEqual(["a-1", "b-1", "a-2", "b-2", "a-3", "b-3", "a-4", "b-4"]);

    // 6 件 × 4 枚 = 24 枚あっても、16 種で止まる。一巡ずつ取るので、どの制作物も 2 枚は入る
    const many = pickCorridorShots(
      ["a", "b", "c", "d", "e", "f"].map((id) =>
        project(id, { images: [1, 2, 3, 4].map((n) => `${id}-${n}`) }),
      ),
    );
    expect(many).toHaveLength(MAX_SHOTS);
    expect(MAX_SHOTS).toBe(16);
    expect(many.slice(0, 6)).toEqual(["a-1", "b-1", "c-1", "d-1", "e-1", "f-1"]);
    expect(many.filter((shot) => shot.startsWith("f-"))).toHaveLength(2);
  });

  it("PC-U04: 画面が少なくても全部の枠が埋まり、同じ画面が奥へ一直線に並ばない", () => {
    for (const count of [1, 2, 3, 4, 8, 16]) {
      const slots = fillCorridorSlots(count, RINGS_WIDE);
      expect(slots).toHaveLength(RINGS_WIDE * SLOTS_PER_RING);
      expect(slots.every((s) => s >= 0 && s < count)).toBe(true);
      if (count === 1) continue;
      for (let i = SLOTS_PER_RING; i < slots.length; i++) {
        expect(slots[i]).not.toBe(slots[i - SLOTS_PER_RING]);
      }
    }
    expect(fillCorridorSlots(0, RINGS_WIDE)).toEqual([]);
    expect(ringsForWidth(390)).toBe(RINGS_NARROW);
    expect(ringsForWidth(1280)).toBe(RINGS_WIDE);
  });
});

describe("PC-AC06 星は、着く先のページに描かれる星と同じ場所に映る", () => {
  it("PC-U07: 画面の位置から向きを決めると、同じ視野で映したとき元の位置に戻る", () => {
    const W = 1280;
    const H = 800;
    const FOV = 55;
    // 画面の中心は正面
    const [cx, cy, cz] = screenRay(W / 2, H / 2, W, H, FOV);
    expect(cx).toBeCloseTo(0, 9);
    expect(cy).toBeCloseTo(0, 9);
    expect(cz).toBeCloseTo(-1, 9);
    // 右は +x、上は +y
    expect(screenRay(W, H / 2, W, H, FOV)[0]).toBeGreaterThan(0);
    expect(screenRay(W / 2, 0, W, H, FOV)[1]).toBeGreaterThan(0);

    // 向きの先 (どの距離でも) に置いた点を同じ視野で映すと、元の画面の位置に戻る
    const focal = H / 2 / Math.tan((FOV * Math.PI) / 360);
    for (const [x, y] of [
      [100, 50],
      [640, 400],
      [1279, 799],
      [-200, 900],
    ] as const) {
      for (const distance of [85, 320]) {
        const [dx, dy, dz] = screenRay(x, y, W, H, FOV).map((v) => v * distance);
        expect(W / 2 + ((dx ?? 0) / -(dz ?? 1)) * focal).toBeCloseTo(x, 6);
        expect(H / 2 - ((dy ?? 0) / -(dz ?? 1)) * focal).toBeCloseTo(y, 6);
      }
    }
  });

  it("PC-U13: 向きを変えたぶんだけ首を横へ向け、向き終えると着く先のページの空になる", () => {
    // 正面へ進むプロジェクトは、ずっとホームと同じ空
    for (const turn of [0, 0.3, 1]) expect(skyViewAt("projects", turn)).toEqual(HOME_SKY);
    for (const lane of ["blog", "about"] as const) {
      expect(skyViewAt(lane, 0)).toEqual(HOME_SKY);
      expect(skyViewAt(lane, 1)).toEqual(LANE_SKY[lane]);
      let previous = 0;
      for (let i = 1; i <= 20; i++) {
        const view = skyViewAt(lane, i / 20);
        // 見上げる方位と高度はそのままで、首だけを横へ向ける (空が傾かない)。戻らない
        expect(view.az).toBe(HOME_SKY.az);
        expect(view.alt).toBe(HOME_SKY.alt);
        expect(Math.abs(view.yaw)).toBeGreaterThan(previous);
        previous = Math.abs(view.yaw);
      }
    }
    // 左へ向くブログは左 (正)、右へ向く About は右 (負)。着いたページも同じ向きで空を描く
    expect(LANE_SKY.blog.yaw).toBeGreaterThan(0);
    expect(LANE_SKY.about.yaw).toBe(-LANE_SKY.blog.yaw);
    expect(skyViewForPath("/blog/")).toEqual(LANE_SKY.blog);
    expect(skyViewForPath("/blog/hello-world/")).toEqual(LANE_SKY.blog);
    expect(skyViewForPath("/about/")).toEqual(LANE_SKY.about);
    expect(skyViewForPath("/projects/")).toEqual(HOME_SKY);
    expect(skyViewForPath("/")).toEqual(HOME_SKY);
  });
});

describe("PC-AC04 About の列は、生まれた年を見せてから駆け抜け、今年の前で一瞬止まる", () => {
  it("PC-U10: 進み方は戻らず、最初の門の前でほぼ止まり、最後の門の前で止まってから入る", () => {
    const first = 0.06;
    const last = 0.9;
    expect(gatePace(0, first, last)).toBe(0);
    expect(gatePace(1, first, last)).toBeCloseTo(1, 6);
    // 戻らない
    let previous = 0;
    for (let i = 0; i <= 200; i++) {
      const now = gatePace(i / 200, first, last);
      expect(now).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = now;
    }
    // 生まれた年を見せているあいだは、ほとんど進まない
    const shown = gatePace(GATE_PACE.go, first, last) - gatePace(GATE_PACE.show, first, last);
    expect(shown).toBeLessThan(0.02);
    // 今年の門の前で止まる
    expect(gatePace(GATE_PACE.arrive, first, last)).toBeCloseTo(last, 6);
    expect(gatePace(GATE_PACE.enter, first, last)).toBeCloseTo(last, 6);
    // 駆け抜けるあいだは、後半ほど速い
    const mid = (GATE_PACE.go + GATE_PACE.arrive) / 2;
    const early = gatePace(mid, first, last) - gatePace(GATE_PACE.go, first, last);
    const late = gatePace(GATE_PACE.arrive, first, last) - gatePace(mid, first, last);
    expect(late).toBeGreaterThan(early * 2);
  });
});

describe("PC-AC04 今年の門の前で止まったとき、語が視界に入る", () => {
  it("PC-U12: 語は止まる位置の先に、中央を空けて左右へ交互に並ぶ", () => {
    const spots = gateStopWordSpots(16, 50, 6);
    expect(spots).toHaveLength(16);
    spots.forEach((spot, i) => {
      // 中央 (着く先のページが見えているところ) には置かない
      expect(Math.abs(spot.x)).toBeGreaterThanOrEqual(2.3);
      expect(Math.abs(spot.x)).toBeLessThanOrEqual(5.2);
      expect(Math.sign(spot.x)).toBe(i % 2 === 0 ? -1 : 1);
      // 止まる位置 (50) より先、門 (56) までのあいだ
      expect(spot.z).toBeLessThanOrEqual(-52.2);
      expect(spot.z).toBeGreaterThanOrEqual(-56);
    });
    expect(gateStopWordSpots(16, 50, 6)).toEqual(spots);
  });
});

describe("PC-AC06 明るい配色では、語を回廊の中に浮かべる", () => {
  it("PC-U09: 語は通り道を避けて、手前から奥まで決まった場所に並ぶ", () => {
    const spots = corridorWordSpots(40, 65);
    expect(spots).toHaveLength(40);
    for (const spot of spots) {
      expect(Math.abs(spot.x) < WORD_CLEAR_X && Math.abs(spot.y) < WORD_CLEAR_Y).toBe(false);
      expect(spot.z).toBeLessThanOrEqual(-4);
      expect(spot.z).toBeGreaterThanOrEqual(-65);
    }
    // 手前から奥へ順に並ぶ (奥行きが途切れない)
    for (let i = 1; i < spots.length; i++) {
      expect(spots[i]?.z ?? 0).toBeLessThan(spots[i - 1]?.z ?? 0);
    }
    // 開くたびに同じ場所
    expect(corridorWordSpots(40, 65)).toEqual(spots);
  });
});

describe("PC-AC04 About の列に立てる門の年", () => {
  it("PC-U08: 生まれた年から今年まで、1 年ずつ並ぶ", () => {
    expect(gateYears(2001, 2004)).toEqual([2001, 2002, 2003, 2004]);
    expect(gateYears(2001, 2026)).toHaveLength(26);
    expect(gateYears(2001, 1999)).toEqual([2001]);
  });
});

describe("PC-AC03 画面は手前の列から段階的に読み込む", () => {
  it("PC-U11: 1 段目は手前の列の 4 枚、2 段目は次の列で初めて出る画面、3 段目は残り", () => {
    expect(shotLoadStages(16, RINGS_WIDE)).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11, 12, 13, 14, 15],
    ]);
    // 種類が少ないときは、後ろの段が短くなるか空になる。同じ画面を二度は読まない
    expect(shotLoadStages(5, RINGS_WIDE)).toEqual([[0, 1, 2, 3], [4], []]);
    expect(shotLoadStages(2, RINGS_WIDE)).toEqual([[0, 1], [], []]);
    expect(shotLoadStages(0, RINGS_WIDE)).toEqual([[], [], []]);
    for (const count of [1, 3, 7, 16]) {
      expect(
        shotLoadStages(count, RINGS_NARROW)
          .flat()
          .sort((a, b) => a - b),
      ).toEqual(Array.from({ length: count }, (_, i) => i));
    }
  });
});

describe("PC-AC08 止まっているときは描き直さない", () => {
  const still = {
    flying: false,
    dirty: false,
    look: { x: 0.2, y: -0.1 },
    target: { x: 0.2, y: -0.1 },
  };

  it("PC-U05: 動きの再生中・描き直す理由があるとき・視点が目標へ寄っている途中だけ描く", () => {
    expect(shouldRender(still)).toBe(false);
    expect(shouldRender({ ...still, flying: true })).toBe(true);
    expect(shouldRender({ ...still, dirty: true })).toBe(true);
    expect(shouldRender({ ...still, target: { x: 0.5, y: -0.1 } })).toBe(true);
    expect(shouldRender({ ...still, target: { x: 0.2, y: 0.3 } })).toBe(true);
  });
});
