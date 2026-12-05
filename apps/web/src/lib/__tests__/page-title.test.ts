import { describe, expect, it } from "vitest";
import { pageTitle } from "../page-title";

describe("SEO-AC06 タイトルにサイト名を重ねない", () => {
  it("SEO-U01: ページ名の後ろにサイト名を付ける", () => {
    expect(pageTitle("Hello World", "Blog")).toBe("Hello World - ShingoLab");
  });

  it("SEO-U02: ページ名がサイト名と同じときは区分名を付ける", () => {
    expect(pageTitle("ShingoLab", "Projects")).toBe("ShingoLab - Projects");
  });
});
