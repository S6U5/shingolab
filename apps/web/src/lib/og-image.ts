import { readFileSync } from "node:fs";
import { join } from "node:path";
import satori, { type SatoriOptions } from "satori";
import sharp from "sharp";

/** satori 用の軽量 vDOM 型 — React 依存を避けるためのローカル型定義 */
type SatoriNode =
  | string
  | {
      type: string;
      props: {
        style?: Record<string, unknown>;
        children?: SatoriNode | SatoriNode[];
        [key: string]: unknown;
      };
    };

// NOTE: ビルド時 (Astro prerender) では import.meta.url ベースの解決が機能しないため
// CWD ベースで読む。Astro の build/dev はどちらも apps/web を CWD として起動するため安全。
const fontData = readFileSync(join(process.cwd(), "src/assets/fonts/NotoSansJP-Bold.ttf"));
const logoSvg = readFileSync(join(process.cwd(), "public/og-fullogo.svg"), "utf-8");
const logoDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(logoSvg)}`;

export async function generateOgImage(title: string): Promise<Buffer> {
  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          padding: "60px 80px",
          background: "linear-gradient(135deg, #0A0A0A 0%, #1A1A2E 100%)",
          color: "#E5E5E5",
          fontFamily: "Noto Sans JP",
          alignItems: "center",
          gap: "48px",
        },
        children: [
          {
            type: "img",
            props: {
              src: logoDataUrl,
              width: 280,
              height: 280,
              style: { display: "block", flexShrink: 0 },
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                flex: 1,
                gap: "24px",
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: title.length > 30 ? 44 : 56,
                      fontWeight: 700,
                      lineHeight: 1.35,
                    },
                    children: title,
                  },
                },
                {
                  type: "div",
                  props: {
                    style: {
                      width: "60px",
                      height: "4px",
                      background: "#C9772F",
                      borderRadius: "2px",
                    },
                    children: "",
                  },
                },
              ],
            },
          },
        ],
      },
    } satisfies SatoriNode as unknown as Parameters<typeof satori>[0],
    {
      width: 1200,
      height: 630,
      fonts: [
        {
          name: "Noto Sans JP",
          data: fontData,
          weight: 700,
          style: "normal",
        },
      ],
    } satisfies SatoriOptions,
  );

  return await sharp(Buffer.from(svg)).png().toBuffer();
}
