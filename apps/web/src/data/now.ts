export type NowData = {
  /** ISO の日付。中身を変えたら必ず一緒に更新する(古さが目に見える運用) */
  updatedAt: string;
  /** いましていること。1 行の文で 3 つまで。道具の名前は書かない。空なら About に Now は出ない */
  items: string[];
};

export const now: NowData = {
  updatedAt: "2026-10-19",
  items: [],
};
