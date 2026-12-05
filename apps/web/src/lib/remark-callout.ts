import type { Element as HastElement, Properties as HastProperties } from "hast";
import type { Blockquote, Paragraph, Root, Text } from "mdast";
import { visit } from "unist-util-visit";
import { type CalloutSlug, getCalloutIcon, getChevronIcon } from "./remark-callout-icons.ts";

const CALLOUT_RE = /^\[!(?<type>[A-Za-z]+)\](?<fold>[-+]?)(?:[ \t]+(?<title>.+?))?[ \t]*$/;

const ALIAS: Record<string, CalloutSlug> = {
  note: "note",
  tip: "tip",
  important: "important",
  warning: "warning",
  caution: "caution",
  info: "info",
  success: "success",
  check: "success",
  done: "success",
  question: "question",
  help: "question",
  faq: "question",
  failure: "failure",
  fail: "failure",
  missing: "failure",
  danger: "danger",
  error: "danger",
  bug: "danger",
  example: "example",
  quote: "quote",
  cite: "quote",
  summary: "summary",
  tldr: "summary",
  abstract: "summary",
  attention: "warning",
};

const DEFAULT_TITLE: Record<CalloutSlug, string> = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
  info: "Info",
  success: "Success",
  question: "Question",
  failure: "Failure",
  danger: "Danger",
  example: "Example",
  quote: "Quote",
  summary: "Summary",
};

interface ParsedHeader {
  slug: CalloutSlug;
  fold: "" | "-" | "+";
  title: string;
}

function parseHeader(raw: string): ParsedHeader | null {
  const match = raw.match(CALLOUT_RE);
  if (!match?.groups) return null;
  const typeKey = match.groups.type?.toLowerCase() ?? "";
  const slug = ALIAS[typeKey];
  if (!slug) return null;
  const fold = (match.groups.fold ?? "") as "" | "-" | "+";
  const title = (match.groups.title ?? "").trim() || DEFAULT_TITLE[slug];
  return { slug, fold, title };
}

function transformBlockquote(node: Blockquote): void {
  const firstChild = node.children[0];
  if (!firstChild || firstChild.type !== "paragraph") return;
  const paragraph = firstChild as Paragraph;
  const firstInline = paragraph.children[0];
  if (!firstInline || firstInline.type !== "text") return;
  const textNode = firstInline as Text;

  const newlineIdx = textNode.value.indexOf("\n");
  const headerLine = newlineIdx === -1 ? textNode.value : textNode.value.slice(0, newlineIdx);
  const remainder = newlineIdx === -1 ? "" : textNode.value.slice(newlineIdx + 1);

  const parsed = parseHeader(headerLine);
  if (!parsed) return;

  if (remainder.length > 0) {
    textNode.value = remainder;
  } else {
    paragraph.children.shift();
    if (paragraph.children.length === 0) {
      node.children.shift();
    }
  }

  const isFolded = parsed.fold === "-" || parsed.fold === "+";
  const isOpen = parsed.fold === "+";
  const containerTag = isFolded ? "details" : "aside";
  const titleTag = isFolded ? "summary" : "div";

  const titleHChildren: HastElement[] = [
    {
      type: "element",
      tagName: "span",
      properties: { className: ["callout-icon"], ariaHidden: "true" },
      children: [getCalloutIcon(parsed.slug)],
    },
    {
      type: "element",
      tagName: "span",
      properties: { className: ["callout-title-text"] },
      children: [{ type: "text", value: parsed.title }],
    },
  ];

  if (isFolded) {
    titleHChildren.push({
      type: "element",
      tagName: "span",
      properties: { className: ["callout-chevron"], ariaHidden: "true" },
      children: [getChevronIcon()],
    });
  }

  const titleNode: Paragraph = {
    type: "paragraph",
    children: [],
    data: {
      hName: titleTag,
      hProperties: { className: ["callout-title"] },
      hChildren: titleHChildren,
    },
  };

  const contentNode: Blockquote = {
    type: "blockquote",
    children: node.children,
    data: {
      hName: "div",
      hProperties: { className: ["callout-content"] },
    },
  };

  const containerProps: HastProperties = {
    className: ["callout", `callout-${parsed.slug}`],
    "data-callout-type": parsed.slug,
  };
  if (isOpen) containerProps.open = true;

  node.children = [titleNode, contentNode];
  node.data = {
    hName: containerTag,
    hProperties: containerProps,
  };
}

export function remarkCallout() {
  return (tree: Root) => {
    visit(tree, "blockquote", (node) => {
      if (node.data?.hName) return;
      transformBlockquote(node);
    });
  };
}
