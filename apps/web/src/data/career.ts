export type CareerEntry = {
  /** "2026.4 - 現在" の形 */
  period: string;
  /** 役職。英語表記(System Engineer など) */
  title: string;
  /** 所属。会社名は書かず、業種で書く */
  organization?: string;
  /** 1 行の説明(閉じた状態で読める) */
  description: string;
  /** 現在のポジションか。最初から開き、ドットの色が変わる */
  isCurrent?: boolean;
  /**
   * 開いたときに見せる詳細。道具や製品の名前は書かず、
   * 規模・役割・判断・成果を書く。無い項目は省く。
   * 本人が書くまでは detail 自体を置かない(空欄のまま公開しない。AGENTS.md「公開される文章の決まり」)。
   */
  detail?: {
    /** チーム人数・期間・利用者の規模 */
    scale?: string;
    /** 設計のどこを担当したか・レビュー・運用 */
    role?: string;
    /** 自分が決めたこと 1 つと、その理由 */
    decision?: string;
    /** 数字で言える成果 */
    outcome?: string;
  };
};

export const careerEntries: CareerEntry[] = [
  {
    period: "2026.4 - 現在",
    title: "System Engineer",
    organization: "SIer",
    description: "業務システムの設計・開発に従事",
    isCurrent: true,
    // detail: { scale: "", role: "", decision: "", outcome: "" },
  },
  {
    period: "2025.4 - 2026.3",
    title: "SOC Analyst",
    organization: "SIer",
    description: "セキュリティ運用・監視業務に従事",
  },
  {
    period: "2021.4 - 2025.3",
    title: "University",
    organization: "Engineering",
    description: "機械・電気・情報を横断して工学を学び、研究はインタラクションデザイン",
  },
];
