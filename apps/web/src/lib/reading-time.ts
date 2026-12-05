const CJK_CHARS_PER_MINUTE = 400;
const LATIN_WORDS_PER_MINUTE = 200;
const CODE_WEIGHT = 1 / 3;

const MERMAID_BLOCK_RE = /```mermaid[\s\S]*?```/g;
const CODE_BLOCK_RE = /```[\s\S]*?```/g;
const MARKDOWN_SYNTAX_RE = /^#{1,6}\s|[*_~`>]|\[([^\]]*)\]\([^)]*\)|!\[([^\]]*)\]\([^)]*\)/gm;
const CJK_RE = /[、-鿿豈-﫿]/g;

function countMinutes(text: string): number {
  const cjkMatches = text.match(CJK_RE);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;

  const latinText = text.replace(CJK_RE, " ").trim();
  const latinWords = latinText ? latinText.split(/\s+/).filter(Boolean).length : 0;

  return cjkCount / CJK_CHARS_PER_MINUTE + latinWords / LATIN_WORDS_PER_MINUTE;
}

export function calculateReadingTime(rawMarkdown: string): number {
  const markdown = rawMarkdown.replace(MERMAID_BLOCK_RE, "");

  let codeMinutes = 0;
  const codeBlocks = markdown.match(CODE_BLOCK_RE);
  if (codeBlocks) {
    for (const block of codeBlocks) {
      const inner = block.replace(/^```[^\n]*\n?/, "").replace(/\n?```$/, "");
      codeMinutes += countMinutes(inner) * CODE_WEIGHT;
    }
  }

  const prose = markdown.replace(CODE_BLOCK_RE, "").replace(MARKDOWN_SYNTAX_RE, "$1$2");

  const proseMinutes = countMinutes(prose);

  return Math.max(1, Math.ceil(proseMinutes + codeMinutes));
}
