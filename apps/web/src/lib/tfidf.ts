const CJK_RANGE = /[　-鿿豈-﫿]/;

/** コードブロック・リンク・URL・装飾記法を落として地の文だけにする */
export function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]+`/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/#{1,6}\s/g, "")
    .replace(/[*_~]+/g, "")
    .replace(/https?:\/\/\S+/g, "");
}

function tokenize(text: string): string[] {
  const cleaned = stripMarkdown(text);

  const tokens: string[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (ch === undefined) break;

    if (CJK_RANGE.test(ch)) {
      const next = cleaned[i + 1];
      if (next !== undefined && CJK_RANGE.test(next)) {
        tokens.push(ch + next);
      }
      i++;
    } else {
      let word = "";
      while (i < cleaned.length) {
        const c = cleaned[i];
        if (c === undefined || CJK_RANGE.test(c)) break;
        word += c;
        i++;
      }
      for (const w of word.toLowerCase().split(/[^a-z0-9]+/)) {
        if (w.length > 1) tokens.push(w);
      }
    }
  }

  return tokens;
}

function computeTF(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) ?? 0) + 1);
  }
  for (const [key, value] of tf) {
    tf.set(key, value / tokens.length);
  }
  return tf;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, weight] of a) {
    normA += weight * weight;
    const bWeight = b.get(term);
    if (bWeight !== undefined) dot += weight * bWeight;
  }
  for (const weight of b.values()) {
    normB += weight * weight;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export interface TfidfIndex {
  getSimilarity(idA: string, idB: string): number;
}

/** 対称キーのため、ID ペアをアルファベット順に正規化する */
function pairKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}\0${idB}` : `${idB}\0${idA}`;
}

export function buildTfidfIndex(documents: { id: string; text: string }[]): TfidfIndex {
  if (documents.length === 0) {
    return { getSimilarity: () => 0 };
  }

  const tfs = documents.map((doc) => ({
    id: doc.id,
    tf: computeTF(tokenize(doc.text)),
  }));

  // IDF: log(N / df)
  const n = documents.length;
  const df = new Map<string, number>();
  for (const { tf } of tfs) {
    for (const term of tf.keys()) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  // TF-IDF vectors
  const vectors = new Map<string, Map<string, number>>();
  for (const { id, tf } of tfs) {
    const vec = new Map<string, number>();
    for (const [term, tfVal] of tf) {
      const dfVal = df.get(term);
      if (dfVal === undefined || dfVal === 0) continue;
      vec.set(term, tfVal * Math.log(n / dfVal));
    }
    vectors.set(id, vec);
  }

  // Pre-compute similarity matrix (片方向のみ保存し取得時に正規化)
  const similarities = new Map<string, number>();
  for (let i = 0; i < tfs.length; i++) {
    for (let j = i + 1; j < tfs.length; j++) {
      const a = tfs[i];
      const b = tfs[j];
      if (!a || !b) continue;
      const vecA = vectors.get(a.id);
      const vecB = vectors.get(b.id);
      if (!vecA || !vecB) continue;
      similarities.set(pairKey(a.id, b.id), cosineSimilarity(vecA, vecB));
    }
  }

  return {
    getSimilarity(idA: string, idB: string): number {
      if (idA === idB) return 1;
      return similarities.get(pairKey(idA, idB)) ?? 0;
    },
  };
}
