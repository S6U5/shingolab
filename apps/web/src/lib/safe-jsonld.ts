/**
 * <script type="application/ld+json"> 内に埋め込む JSON 文字列を生成する。
 *
 * JSON.stringify の出力には `</script>` 等の HTML センシティブな部分文字列がそのまま
 * 残るため、`<` を Unicode エスケープに置換する。U+2028 / U+2029 も JS 文字列リテラル
 * を破壊するため同様に置換する。これによりフロントマター由来の任意文字列を安全に
 * inline 埋め込みできる。
 */
export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
