import { stripMarkdown } from "./tfidf";

/**
 * 背景演出（BackgroundCanvas）で降らせる語をブログ記事から拾う。
 *
 * 辞書は使わず、ラテン語・カタカナ語・漢語をそれぞれ字種のまとまりとして取り出し、
 * 出現回数の多い順に返す。TF-IDF (`tfidf.ts`) は CJK を文字バイグラムに割るため
 * 「静的サ」のような断片になり、読ませる語としては使えない。
 */

/** 記事の中身を表さない語 */
const STOP_WORDS = new Set(
  [
    // マークアップ・URL の残骸
    "http https com www html css img src alt div span svg",
    // 英語の機能語
    "the and for with this that from into not but you are was can all any its has have will your out use",
    // 内容を持たない漢語
    "場合 以下 以上 必要 実際 今回 自分 一部 部分 方法 理由 内容 状態 程度 以外 同様 最終 最初 最後 現在 対応 確認",
  ].flatMap((line) => line.split(" ")),
);

/** ライブラリ側が縦組みで扱える長さ（`tickStill` の 12 文字上限に合わせる） */
const MAX_LENGTH = 12;

const LATIN = /[A-Za-z][A-Za-z0-9+#.]*/g;
const KATAKANA = /[ァ-ヴ][ァ-ヴー]{2,}/g;
const KANJI = /[一-龥]{2,4}/g;

export interface BackgroundWordSource {
  /** 記事本文（Markdown のまま渡してよい） */
  body?: string | undefined;
}

interface Entry {
  /** 画面に出す表記。同じ語が大小混在したときは大文字を含む方を採る（tag の astro より本文の Astro） */
  display: string;
  score: number;
}

/** `v4` `h2` のようなバージョン片・見出し記号は語として読めない */
const FRAGMENT = /^[A-Za-z]\d+$/;

function collect(entries: Map<string, Entry>, raw: string): void {
  const word = raw.trim().replace(/[.]+$/, "");
  if (word.length < 2 || word.length > MAX_LENGTH) return;

  const key = word.toLowerCase();
  if (STOP_WORDS.has(key) || FRAGMENT.test(word)) return;
  // 数字だけ・記号だけの塊は語として意味を成さない
  if (!/[A-Za-zァ-ヴ一-龥]/.test(word)) return;

  const found = entries.get(key);
  if (found) {
    found.score += 1;
    if (found.display === key && word !== key) found.display = word;
    return;
  }
  entries.set(key, { display: word, score: 1 });
}

/**
 * 記事本文から語を拾い、出現回数の多い順に返す。
 *
 * 拾うのは本文だけで、frontmatter のタグやタイトルは見ない。
 * 実際に書かれた地の文から採ることで、記事で使っている語がそのまま降る。
 */
export function extractBackgroundWords(sources: BackgroundWordSource[], limit = 24): string[] {
  const entries = new Map<string, Entry>();

  for (const source of sources) {
    const text = stripMarkdown(source.body ?? "");
    for (const pattern of [LATIN, KATAKANA, KANJI]) {
      for (const match of text.matchAll(pattern)) collect(entries, match[0]);
    }
  }

  return [...entries.values()]
    .sort((a, b) => b.score - a.score || a.display.localeCompare(b.display))
    .slice(0, limit)
    .map((entry) => entry.display);
}
