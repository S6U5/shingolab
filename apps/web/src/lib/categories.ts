export const CATEGORY_IDS = ["tech", "note"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const CATEGORIES: Record<CategoryId, { label: string; badgeClass: string }> = {
  tech: { label: "Tech", badgeClass: "bg-category-tech-bg text-category-tech" },
  note: { label: "Note", badgeClass: "bg-category-note-bg text-category-note" },
};
