/**
 * 公開される文に残った `[ ]` の空欄を探す(AGENTS.md「公開される文章の決まり」)。
 *
 * 空欄の形は「角かっこ・空白・書くことの手がかり・空白・角かっこ」か、中身の無い `[ ]`。
 * Markdown のリンク `[文](url)`、チェックボックス `- [ ]`、コードの中は空欄と数えない。
 * フロントマターで値が `[` から始まる行は YAML の並び(`tags: [ a, b ]`)なので数えない。
 */
const BLANK_RE = /\[ (?:[^\]\n]* )?\](?![([:])/g;
const TASK_ITEM_RE = /^\s*(?:[-*+]|\d+[.)])\s+\[ \]/;
const FLOW_SEQUENCE_RE = /^\s*[\w-]+:\s*\[/;
const FENCE_RE = /^\s*(```|~~~)/;
const INLINE_CODE_RE = /`[^`\n]*`/g;

export interface Blank {
  /** 1 始まりの行番号 */
  line: number;
  text: string;
}

export function findBlanks(source: string): Blank[] {
  const blanks: Blank[] = [];
  const lines = source.split(/\r?\n/);
  let inFrontmatter = lines[0] === "---";
  let inFence = false;

  lines.forEach((raw, i) => {
    if (i > 0 && inFrontmatter && raw === "---") {
      inFrontmatter = false;
      return;
    }
    if (!inFrontmatter && FENCE_RE.test(raw)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    if (inFrontmatter && FLOW_SEQUENCE_RE.test(raw)) return;
    if (TASK_ITEM_RE.test(raw)) return;

    const line = raw.replace(INLINE_CODE_RE, "");
    for (const match of line.matchAll(BLANK_RE)) {
      blanks.push({ line: i + 1, text: match[0] });
    }
  });
  return blanks;
}
