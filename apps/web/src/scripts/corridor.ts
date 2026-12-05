/**
 * ホームの回廊の入口。ここは軽く保ち、3D の本体 (corridor-world) は表示が落ち着いてから読み込む。
 * 仕様: docs/features/project-corridor.md
 */
import { type CorridorLane, isCorridorLane } from "../lib/corridor";
import type { CorridorWorld } from "./corridor-world";

/** 着く先のスタイルシートを待つ上限 (ms)。過ぎたら待たずに進める */
const STYLE_WAIT_MS = 3000;
/** 準備が終わる前に押されたとき、準備を待つ上限 (ms)。これを過ぎたら待たせずに移る */
const WAIT_MS = 2000;
/** 動きのこの割合までに着く先の写しが用意できれば、突き当たりに立てる。過ぎたら地の色に溶かす */
const PANE_UNTIL = 0.5;
/** About の動きの長さ (ms)。生まれた年を見せ、今年の前で一瞬止まるぶん長い */
const GATES_FLIGHT_MS = 2600;
/** 3D の本体と同時に取りはじめる画面の数 (いちばん手前の列の 4 枚) */
const FIRST_SHOTS = 4;
/** 動きが始まってから、この時間 (ms) は「飛ばす」入力を受け付けない */
const SKIP_GRACE_MS = 500;
/** ロゴが描き終わるまでの時間 (LogoAnimated の最後の点が出終わるのが 2.3 秒) */
const LOGO_MS = 2400;
/** 動きの長さ (ms) */
const FLIGHT_MS = 1700;
/** 最後の列を抜けるころ (動きのこの割合) から、画面を地の色へ溶かしはじめる */
const VEIL_FROM = 0.58;

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/**
 * 着く先のページを取ってきて、その見た目の写しを作る。
 * iframe は使わない (本番は X-Frame-Options: DENY で、アクセス解析も二重に数えてしまう)。
 * 取ってきた HTML の本文をこのページに差し込むだけで、中の script は動かさない。
 */
async function buildArrivalPane(href: string): Promise<HTMLElement | null> {
  const response = await fetch(href, { credentials: "same-origin" });
  if (!response.ok) return null;
  const doc = new DOMParser().parseFromString(await response.text(), "text/html");
  const main = doc.querySelector("main");
  if (!main) return null;

  // 着く先だけが持つスタイルを足す。同じスタイルシートは足さない。
  // 置き場所は head とは限らないので、ページ全体から拾う
  const pending: Promise<void>[] = [];
  for (const el of doc.querySelectorAll<HTMLElement>('link[rel="stylesheet"], style')) {
    if (el instanceof HTMLLinkElement) {
      const url = absolute(el.getAttribute("href") ?? "");
      const known = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')];
      if (known.some((link) => link.href === url)) continue;
      const copy = document.importNode(el, true);
      copy.href = url;
      // 読み込みが終わるまで写しを出さない。スタイルの無いまま出すと、
      // 大きさの決まっていないアイコンが画面いっぱいに広がるなど、崩れた姿が見えてしまう
      pending.push(
        new Promise((resolve) => {
          copy.addEventListener("load", () => resolve(), { once: true });
          copy.addEventListener("error", () => resolve(), { once: true });
          window.setTimeout(resolve, STYLE_WAIT_MS);
        }),
      );
      document.head.append(copy);
    } else {
      document.head.append(document.importNode(el, true));
    }
  }
  await Promise.all(pending);

  // 取ってきたページから見た相対の URL を、このページでも同じ場所を指すように直す
  function absolute(url: string) {
    return new URL(url, href).href;
  }

  // 画像の場所を、着く先のページから見たものに直す (写しに取り込む前に)
  for (const img of doc.querySelectorAll("main img, body > footer img")) {
    const src = img.getAttribute("src");
    const srcset = img.getAttribute("srcset");
    if (src) img.setAttribute("src", absolute(src));
    if (srcset) {
      img.setAttribute(
        "srcset",
        srcset
          .split(",")
          .map((entry) => {
            const [url = "", ...size] = entry.trim().split(/\s+/);
            return [absolute(url), ...size].join(" ");
          })
          .join(", "),
      );
    }
  }

  const pane = document.createElement("div");
  pane.id = "corridor-arrival";
  pane.className = doc.body.className;
  pane.setAttribute("aria-hidden", "true");
  pane.inert = true;

  // 着く先が背景 (文字の雨・星空) を敷くページなら、写しにもそれを引き継ぐ。
  // 引き継がないと、近づいてくるあいだは地の色だけで、切り替わった瞬間に背景がぱっと現れて見える。
  // 明るい配色では写しに同じ文字の雨を敷き、暗い配色では地を透かして回廊の星を見せる (startPaneBackground)
  const background = doc.getElementById("site-bg");
  if (background instanceof HTMLCanvasElement) {
    const canvas = document.createElement("canvas");
    canvas.className = "corridor-arrival-bg";
    canvas.dataset.topics = background.dataset.topics ?? "[]";
    canvas.dataset.view = background.dataset.view ?? "home";
    pane.append(canvas);
  }

  // ヘッダーは動きが始まるときに、今のページのものを写して足す (addLiveHeader)
  pane.append(document.importNode(main, true));
  const footer = doc.querySelector("body > footer");
  if (footer) pane.append(document.importNode(footer, true));

  // 写しは見た目だけ。script を動かさず、id の重複で本物の要素を取り違えないようにする
  for (const script of pane.querySelectorAll("script")) script.remove();
  for (const el of pane.querySelectorAll("[id]")) el.removeAttribute("id");
  // 画像は押される前に取っておく
  for (const img of pane.querySelectorAll("img")) img.loading = "eager";

  // ページにはまだ足さない。同じヘッダーや本文が二つあると、ほかの script や検査が取り違える。
  // 動きが始まるときに足す (画像はページに足さなくても読み込まれる)
  return pane;
}

/**
 * 写しの先頭に、今のページのヘッダーを写して足す。
 * 配色の切り替えボタンの絵など script が付けた状態ごと揃えたいので、押された時点のものを写す
 */
function addLiveHeader(pane: HTMLElement) {
  pane.querySelector(":scope > header")?.remove();
  const header = document.querySelector("body > header");
  if (!header) return;
  const copy = header.cloneNode(true) as HTMLElement;
  for (const el of copy.querySelectorAll("[id]")) el.removeAttribute("id");
  pane.prepend(copy);
}

/** 回廊を進んで移るリンク。data-corridor-go が進む列を指す */
interface Gate {
  link: HTMLAnchorElement;
  lane: CorridorLane;
  /** 着く先のページの写し。回廊の突き当たりに立て、近づいて画面いっぱいになったら本物へ移る */
  pane: HTMLElement | null;
  paneRequested: boolean;
  waiting: boolean;
}

/**
 * 行き先のページを、動いているあいだに裏で先に組み立てておいてもらう (Speculation Rules の prerender)。
 * 呼ぶのは動きが始まったときだけ (押される前には通信しない)。
 * 着いた瞬間は組み立て済みのページに差し替えるだけになり、移ってから描かれるまでの間が無くなる。
 * 対応していないブラウザは、この指定を無視して今までどおり読み込む
 */
function prerender(href: string) {
  if (!HTMLScriptElement.supports?.("speculationrules")) return;
  const rules = document.createElement("script");
  rules.type = "speculationrules";
  rules.textContent = JSON.stringify({
    prerender: [{ source: "list", urls: [new URL(href).pathname], eagerness: "immediate" }],
  });
  document.head.append(rules);
}

/** その画像をブラウザが読めるか。読めなければ false */
function canDecode(src: string | undefined): Promise<boolean> {
  if (!src) return Promise.resolve(false);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.width > 0);
    image.onerror = () => resolve(false);
    image.src = src;
  });
}

/**
 * 回廊を出せないと分かったとき、元の背景 (文字の雨・星座) に描いてもらう。
 * ホームの背景は回廊が受け持つので、BackgroundCanvas はこの合図が来るまで描かない
 */
/** アドレスバーが引っ込んだときの画面の高さ (px)。バーの無い環境では、見えている高さと同じ */
function largeViewportHeight(): number {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none";
  document.body.append(probe);
  const height = probe.offsetHeight;
  probe.remove();
  return height;
}

function wantBackground() {
  document.documentElement.dataset.bgWanted = "true";
  document.dispatchEvent(new CustomEvent("shingolab:bg-start"));
}

/**
 * 写しの背景を、いまの配色に合わせる。写しをページに足したあとで呼ぶ。
 * 進んでいる途中で配色が変わっても合わせ直す (動き出してすぐの切り替えは飛ばす入力として扱わないので、起こりうる)
 */
function startPaneBackground(pane: HTMLElement, href: string) {
  const canvas = pane.querySelector<HTMLCanvasElement>("canvas.corridor-arrival-bg");
  const factory = window.ShingolabBg;
  if (!canvas || !factory || canvas.dataset.started) return;
  canvas.dataset.started = "true";
  let raining = false;
  const sync = () => {
    // 暗い配色では、回廊の星がそのまま着く先のページの星空になる (同じ星が同じ場所に収まる)。
    // 写しに別の星空を重ねず、地を透かして回廊の星を見せる。空は一つだけにする
    const dark = document.documentElement.classList.contains("dark");
    pane.classList.toggle("corridor-arrival--open", dark);
    if (dark || raining) return;
    raining = true;
    let topics: string[] = [];
    try {
      topics = JSON.parse(canvas.dataset.topics ?? "[]");
    } catch {
      topics = [];
    }
    // 着く先のページ (BackgroundCanvas) と同じ指定で描く
    factory(canvas, {
      theme: () => "paper",
      day: "letters",
      topics,
      view: canvas.dataset.view === "article" ? "article" : "home",
      words: [],
      slug: new URL(href).pathname,
    });
  };
  sync();
  new MutationObserver(sync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
}

function init(canvas: HTMLCanvasElement, veil: HTMLElement | null) {
  const gates: Gate[] = [];
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-corridor-go]")) {
    const lane = link.dataset.corridorGo;
    if (isCorridorLane(lane)) {
      gates.push({ link, lane, pane: null, paneRequested: false, waiting: false });
    }
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    canvas.dataset.state = "off";
    wantBackground();
    return;
  }

  let shots: Partial<Record<CorridorLane, string[]>> = {};
  try {
    shots = JSON.parse(canvas.dataset.shots ?? "{}");
  } catch {
    shots = {};
  }
  if (!Object.values(shots).some((list) => Array.isArray(list) && list.length > 0)) {
    canvas.dataset.state = "unavailable";
    wantBackground();
    return;
  }

  // 回廊に浮かべる語。記事の語は元の背景がビルド時に拾ったものを借り、
  // About の語は About に書いてある本人の文から拾ったものを使う
  const words = (json: string | undefined): string[] => {
    try {
      const list = JSON.parse(json ?? "[]");
      return Array.isArray(list) ? list.filter((word) => typeof word === "string") : [];
    } catch {
      return [];
    }
  };
  const topics = () => ({
    posts: words(document.getElementById("site-bg")?.dataset.topics),
    about: words(canvas.dataset.aboutTopics),
  });

  let world: CorridorWorld | null = null;

  // 回廊を見せるのは、入口のあるヒーローの範囲まで。その下の一覧に画面が重なると読みにくい。
  // ヒーローの下端で消える切れ目 (CSS の mask) の位置を、読み進めに合わせて動かす
  const hero = gates[0]?.link.closest("section") ?? null;
  const fadeWithScroll = () => {
    if (!world) return;
    canvas.style.opacity = "1";
    if (!hero) return;
    const box = hero.getBoundingClientRect();
    canvas.style.setProperty("--corridor-cut", `${Math.max(0, box.bottom)}px`);
  };
  // 奥行きの中心を、画面の中心ではなくヒーローの中心に合わせる (縦に長い画面で下へずれないように)
  const centerOnHero = () => {
    if (!world || !hero) return;
    const box = hero.getBoundingClientRect();
    const heroCenter = box.top + window.scrollY + box.height / 2;
    world.setCenter(Math.min(0, heroCenter - world.viewHeight() / 2));
  };

  // ロゴが描かれていくあいだは、3D の空間を組み立てない。組み立て (WebGL の用意・画像を絵として
  // 取り込む処理) は画面の描画と同じところで走るので、重なるとロゴの動きが一瞬止まる (遅い端末で目立つ)。
  // 取ってくるだけ (3D の本体と画像の通信) は先に進めておき、組み立てだけをロゴが描き終わるまで待つ。
  // 入口に触れた・押したときは待たない
  let hurry = () => {};
  const logoSettled = new Promise<void>((resolve) => {
    hurry = resolve;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return resolve();
    const painted = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
    setTimeout(resolve, Math.max(0, painted + LOGO_MS - performance.now()));
  });

  /** 一度だけ読み込む。読み込みが終わったら (成否によらず) 解決する。urgent なら、ロゴを待たずに組み立てる */
  let loading: Promise<void> | null = null;
  const load = (urgent = false) => {
    if (urgent) hurry();
    loading ??= loadWorld();
    return loading;
  };
  const loadWorld = async () => {
    canvas.dataset.state = "loading";
    try {
      // 3D の本体と、最初に見える画面を同時に取りはじめる (順番に取ると、そのぶん出るのが遅れる)
      const avif = await canDecode(canvas.dataset.avifProbe);
      const best = Object.fromEntries(
        Object.entries(shots).map(([lane, list]) => [
          lane,
          avif ? list.map((src) => src.replace(/\.webp$/, ".avif")) : list,
        ]),
      );
      const frontLane = (["projects", "blog"] as const).find((lane) => best[lane]?.length);
      for (const src of (frontLane ? (best[frontLane] ?? []) : []).slice(0, FIRST_SHOTS)) {
        new Image().src = src;
      }
      const { createWorld } = await import("./corridor-world");
      await logoSettled;
      world = await createWorld(canvas, best, topics());
      canvas.dataset.state = "ready";
      fadeWithScroll();
      centerOnHero();
    } catch {
      canvas.dataset.state = "unavailable";
      wantBackground();
    }
  };

  // ページの中身が読み終わるのを待ってから、手の空いたときに読み込みはじめる。
  // ページ全体の読み込み完了 (画像やフォントまで) を待つと、遅い回線でそのぶん回廊が出るのが遅れるので、
  // 待つのは HTML の読み終わりまでにする。最初の表示を邪魔しないよう、手の空いたときに始めるのは変えない
  const schedule = () => {
    if ("requestIdleCallback" in window)
      window.requestIdleCallback(() => void load(), { timeout: 1500 });
    else setTimeout(() => void load(), 300);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schedule, { once: true });
  } else schedule();

  window.addEventListener("scroll", fadeWithScroll, { passive: true });
  window.addEventListener("resize", () => {
    fadeWithScroll();
    centerOnHero();
  });

  // 着く先のページの写しは、押されて動きが始まってから作る。
  // 押されなければ、行き先の HTML も画像も取りに行かない (無駄な通信をしない)
  const preparePane = (gate: Gate) => {
    if (gate.paneRequested) return;
    gate.paneRequested = true;
    void buildArrivalPane(gate.link.href)
      .catch(() => null)
      .then((built) => {
        gate.pane = built;
        if (built) gate.link.dataset.corridorArrival = "ready";
      });
  };

  let leaving = false;
  const leave = (href: string, seamless: boolean) => {
    if (leaving) return;
    leaving = true;
    // 移るあいだに描き続けると、着くのが遅れる
    world?.stop();
    // 写しが画面いっぱいになってから移るとき (seamless) は、着いた先に「何も動かさない」と伝える
    // (背景をゆっくり出す演出も止める。写しですでに見えているものが、いったん消えて見えるため)。
    // そうでないときは、着いた先で一覧を近づくように出してもらう
    try {
      sessionStorage.setItem("corridor-arrive", seamless ? "seamless" : "1");
    } catch {
      // 保存できない環境では、着いた先は普通に出る
    }
    window.location.assign(href);
  };

  const fly = (gate: Gate) => {
    const w = world;
    if (!w) return;
    const href = gate.link.href;
    canvas.dataset.state = "flying";
    canvas.style.opacity = "1";
    document.documentElement.classList.add("corridor-flying");
    // 行き先のページを裏で組み立てはじめるのは、押されて動きが始まってから。
    // マウスを載せただけの段階で始めると、押されなかったときの通信が無駄になる
    prerender(href);
    // 写しがまだ無ければ今から作る。遠くて小さいうち (PANE_UNTIL まで) に間に合えば立てる
    preparePane(gate);
    let wall: HTMLElement | null = null;
    const raise = () => {
      wall = gate.pane;
      if (!wall) return;
      addLiveHeader(wall);
      // 写しを、本物のページの body が占める場所にぴったり重ねる。
      // html に余白がある環境でも、画面いっぱいになった姿が切り替わったあとと同じ位置になる
      const body = document.body.getBoundingClientRect();
      const left = body.left + window.scrollX;
      const top = body.top + window.scrollY;
      wall.style.left = `${left}px`;
      wall.style.top = `${top}px`;
      wall.style.width = `${body.width}px`;
      // 高さは、アドレスバーが引っ込んだときの画面の高さまで取る。
      // スマホ (iPhone の Safari など) では、バーが出ているあいだ見えている高さがそれより短い。
      // 見えている高さで切ると、写しの下がバーのところで途切れ、着いた先でページが下へ伸びて見える
      wall.style.height = `${Math.max(window.innerHeight, largeViewportHeight()) - top}px`;
      wall.style.transformOrigin = `${window.innerWidth / 2 - left}px ${window.innerHeight / 2 - top}px`;
      document.body.append(wall);
      wall.style.visibility = "visible";
      startPaneBackground(wall, href);
    };
    raise();

    // 途中でもう一度押す・キーを押すと、打ち切ってすぐ移る。
    // ただし始まった直後の入力は無視する。入口を続けて押す癖 (ダブルクリックや連打) で、
    // 意図せず動きが飛んでしまうのを防ぐ
    const skip = () => leave(href, false);
    const armSkip = window.setTimeout(() => {
      document.addEventListener("click", skip);
      document.addEventListener("keydown", skip);
    }, SKIP_GRACE_MS);

    void w
      .fly(gate.lane, gate.lane === "about" ? GATES_FLIGHT_MS : FLIGHT_MS, (t, approach) => {
        if (!wall && t < PANE_UNTIL) raise();
        if (wall) {
          wall.style.transform = `scale(${approach.scale})`;
          wall.style.opacity = String(approach.clarity);
        } else if (veil) {
          // 写しを用意できなかったときは、地の色に溶かしてから移る
          veil.style.opacity = String(smooth((t - VEIL_FROM) / (1 - VEIL_FROM)));
        }
      })
      .then(() => leave(href, wall !== null));

    // 戻るで帰ってきたとき (bfcache) は、動きの前の状態に戻す
    window.addEventListener(
      "pageshow",
      (e) => {
        if (!e.persisted) return;
        window.clearTimeout(armSkip);
        document.removeEventListener("click", skip);
        document.removeEventListener("keydown", skip);
        document.documentElement.classList.remove("corridor-flying");
        if (veil) veil.style.opacity = "0";
        if (wall) {
          wall.remove();
          wall.style.visibility = "hidden";
          wall.style.opacity = "0";
        }
        w.reset();
        leaving = false;
        canvas.dataset.state = "ready";
        fadeWithScroll();
      },
      { once: true },
    );
  };

  for (const gate of gates) {
    const { link } = gate;

    // 押しそうな気配 (マウスを載せる・触れる・フォーカスする) があれば、待たずに読み込みはじめる
    for (const type of ["pointerenter", "touchstart", "focus"] as const) {
      link.addEventListener(
        type,
        () => {
          // 取りはじめるのは回廊そのもの (どのみち読み込むもの) だけ。行き先のページには、押されるまで触らない
          void load(true);
        },
        { once: true, passive: true },
      );
    }

    link.addEventListener("click", (e) => {
      const state = canvas.dataset.state;
      // 3D が使えないときは、普通のリンクとして働く
      if (state === "unavailable" || state === "flying") return;
      // 新しいタブで開くなどの操作はブラウザに任せる
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      // 回廊はあるが、この行き先の列だけ作れなかったときも、普通のリンクとして働く
      if (world && !world.has(gate.lane)) return;
      e.preventDefault();
      // 画像は段階的に読み込むので、回廊が出ていても、この列の画像はまだ届いていないことがある
      if (world && state === "ready" && world.isLaneReady(gate.lane)) {
        fly(gate);
        return;
      }
      // 待っているあいだにもう一度押されたら、すぐ移る
      if (gate.waiting) {
        leave(link.href, false);
        return;
      }

      // 準備の途中で押された。読み込み中だと見せながら少しだけ待ち、間に合えば動きを再生する。
      // 画像の貼られていない板の間を進む動きは見せない
      gate.waiting = true;
      link.dataset.corridorWaiting = "true";
      link.setAttribute("aria-busy", "true");
      const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, WAIT_MS));
      const prepared = load(true).then(() => world?.whenLaneReady(gate.lane));
      void Promise.race([prepared, timeout]).then(() => {
        gate.waiting = false;
        delete link.dataset.corridorWaiting;
        link.removeAttribute("aria-busy");
        if (leaving) return;
        if (world?.isLaneReady(gate.lane) && canvas.dataset.state === "ready") fly(gate);
        else leave(link.href, false);
      });
    });
  }
}

const canvas = document.getElementById("corridor");
if (canvas instanceof HTMLCanvasElement) init(canvas, document.getElementById("corridor-veil"));
