export const SITE_NAME = "ShingoLab";

/**
 * ページの `<title>` を「ページ名 - ShingoLab」の形で組み立てる。
 * ページ名がサイト名と同じとき（例: プロジェクト「ShingoLab」）は
 * 「ShingoLab - ShingoLab」と重ならないよう、サイト名の代わりに区分名を付ける。
 */
export function pageTitle(name: string, section: string): string {
  if (name.trim() === SITE_NAME) return `${SITE_NAME} - ${section}`;
  return `${name} - ${SITE_NAME}`;
}
