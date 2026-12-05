import type { Element as HastElement } from "hast";

export type CalloutSlug =
  | "note"
  | "tip"
  | "important"
  | "warning"
  | "caution"
  | "info"
  | "success"
  | "question"
  | "failure"
  | "danger"
  | "example"
  | "quote"
  | "summary";

type Child = [tag: string, attrs: Record<string, string>];

function svg(children: Child[]): HastElement {
  return {
    type: "element",
    tagName: "svg",
    properties: {
      xmlns: "http://www.w3.org/2000/svg",
      width: 18,
      height: 18,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
    },
    children: children.map(([tag, props]) => ({
      type: "element",
      tagName: tag,
      properties: props,
      children: [],
    })),
  };
}

// 元データは Lucide (https://lucide.dev) v0 系の正規パス。
// ライセンス: ISC (docs/references/LICENSES.md と整合)。
const ICONS: Record<CalloutSlug | "chevron", () => HastElement> = {
  note: () =>
    svg([
      ["circle", { cx: "12", cy: "12", r: "10" }],
      ["path", { d: "M12 16v-4" }],
      ["path", { d: "M12 8h.01" }],
    ]),
  info: () =>
    svg([
      ["circle", { cx: "12", cy: "12", r: "10" }],
      ["path", { d: "M12 16v-4" }],
      ["path", { d: "M12 8h.01" }],
    ]),
  tip: () =>
    svg([
      [
        "path",
        {
          d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
        },
      ],
      ["path", { d: "M9 18h6" }],
      ["path", { d: "M10 22h4" }],
    ]),
  important: () =>
    svg([
      ["path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" }],
      ["path", { d: "M12 7v2" }],
      ["path", { d: "M12 13h.01" }],
    ]),
  warning: () =>
    svg([
      ["path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }],
      ["path", { d: "M12 9v4" }],
      ["path", { d: "M12 17h.01" }],
    ]),
  caution: () =>
    svg([
      ["path", { d: "M12 16h.01" }],
      ["path", { d: "M12 8v4" }],
      [
        "path",
        {
          d: "M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z",
        },
      ],
    ]),
  success: () =>
    svg([
      ["circle", { cx: "12", cy: "12", r: "10" }],
      ["path", { d: "m9 12 2 2 4-4" }],
    ]),
  question: () =>
    svg([
      ["circle", { cx: "12", cy: "12", r: "10" }],
      ["path", { d: "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" }],
      ["path", { d: "M12 17h.01" }],
    ]),
  failure: () =>
    svg([
      ["circle", { cx: "12", cy: "12", r: "10" }],
      ["path", { d: "m15 9-6 6" }],
      ["path", { d: "m9 9 6 6" }],
    ]),
  danger: () =>
    svg([
      [
        "path",
        {
          d: "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z",
        },
      ],
    ]),
  example: () =>
    svg([
      ["path", { d: "M3 12h.01" }],
      ["path", { d: "M3 18h.01" }],
      ["path", { d: "M3 6h.01" }],
      ["path", { d: "M8 12h13" }],
      ["path", { d: "M8 18h13" }],
      ["path", { d: "M8 6h13" }],
    ]),
  quote: () =>
    svg([
      [
        "path",
        {
          d: "M16 3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2 2 2 0 0 0-2 2v1a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V11.06a8 8 0 0 1 4.45-7.16A2 2 0 0 1 16 3Z",
        },
      ],
      [
        "path",
        {
          d: "M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 2 2 0 0 1 2 2v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1V11.06A8 8 0 0 0 5.55 3.9 2 2 0 0 0 5 3Z",
        },
      ],
    ]),
  summary: () =>
    svg([
      ["rect", { width: "8", height: "4", x: "8", y: "2", rx: "1", ry: "1" }],
      ["path", { d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" }],
      ["path", { d: "M12 11h4" }],
      ["path", { d: "M12 16h4" }],
      ["path", { d: "M8 11h.01" }],
      ["path", { d: "M8 16h.01" }],
    ]),
  chevron: () => svg([["path", { d: "m9 18 6-6-6-6" }]]),
};

export function getCalloutIcon(slug: CalloutSlug): HastElement {
  return ICONS[slug]();
}

export function getChevronIcon(): HastElement {
  return ICONS.chevron();
}
