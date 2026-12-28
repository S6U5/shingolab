import { readFileSync } from "node:fs";
import { join } from "node:path";
import satori, { type SatoriOptions } from "satori";
import sharp from "sharp";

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

const fontDataBold = readFileSync(join(process.cwd(), "src/assets/fonts/NotoSansJP-Bold.ttf"));

const ACCENT = "#6929FF";
const GOLD = "#C9772F";
const PAPER = "#FAFAFA";
const NIGHT = "#0A0A0A";
const NIGHT_2 = "#1A1A2E";

const satoriFonts: SatoriOptions["fonts"] = [
  {
    name: "Noto Sans JP",
    data: fontDataBold,
    weight: 700,
    style: "normal",
  },
];

async function renderPng(node: SatoriNode, width: number, height: number): Promise<Buffer> {
  const svg = await satori(node satisfies SatoriNode as unknown as Parameters<typeof satori>[0], {
    width,
    height,
    fonts: satoriFonts,
  } satisfies SatoriOptions);
  return await sharp(Buffer.from(svg)).png().toBuffer();
}

/**
 * プロジェクト用カード画像 (3:2 / 1200x800)。
 * 「実験標本」風: 暗背景 + 回路風グリッド + PRJ-NNN + タイトル。
 * heroImage 未設定プロジェクトのフォールバック。
 */
export async function generateProjectCardImage(
  title: string,
  projectCode: string,
  year: number | string,
): Promise<Buffer> {
  const titleFontSize = title.length > 24 ? 64 : title.length > 14 ? 80 : 96;

  // 回路風の薄いグリッド線を装飾として配置 (絶対配置)
  const gridLines: SatoriNode[] = [];
  for (let i = 0; i < 12; i++) {
    gridLines.push({
      type: "div",
      props: {
        style: {
          position: "absolute",
          left: `${(i / 12) * 100}%`,
          top: 0,
          width: "1px",
          height: "100%",
          background: "rgba(105, 41, 255, 0.08)",
        },
        children: "",
      },
    });
  }
  for (let i = 0; i < 8; i++) {
    gridLines.push({
      type: "div",
      props: {
        style: {
          position: "absolute",
          left: 0,
          top: `${(i / 8) * 100}%`,
          width: "100%",
          height: "1px",
          background: "rgba(105, 41, 255, 0.08)",
        },
        children: "",
      },
    });
  }

  return renderPng(
    {
      type: "div",
      props: {
        style: {
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          background: `linear-gradient(135deg, ${NIGHT} 0%, ${NIGHT_2} 100%)`,
          fontFamily: "Noto Sans JP",
          color: PAPER,
          padding: "72px 80px",
          position: "relative",
        },
        children: [
          ...gridLines,
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 28,
                letterSpacing: "0.24em",
                color: GOLD,
                fontWeight: 700,
                zIndex: 1,
              },
              children: [
                {
                  type: "div",
                  props: { style: { display: "flex" }, children: projectCode },
                },
                {
                  type: "div",
                  props: { style: { display: "flex" }, children: String(year) },
                },
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                flex: 1,
                alignItems: "center",
                zIndex: 1,
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: titleFontSize,
                      fontWeight: 700,
                      lineHeight: 1.15,
                      color: PAPER,
                    },
                    children: title,
                  },
                },
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                alignItems: "center",
                gap: "16px",
                fontSize: 22,
                letterSpacing: "0.2em",
                color: "rgba(229, 229, 229, 0.7)",
                fontWeight: 700,
                zIndex: 1,
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      width: "60px",
                      height: "3px",
                      background: ACCENT,
                    },
                    children: "",
                  },
                },
                {
                  type: "div",
                  props: { style: { display: "flex" }, children: "SHINGOLAB / PROJECT" },
                },
              ],
            },
          },
        ],
      },
    },
    1200,
    800,
  );
}
