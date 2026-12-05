// Playwright のテストだけを見る ESLint。整形と一般のルールは Biome に任せる。
// Biome 2 の noFloatingPromises は Playwright の型を追えず、
// expect(...).toBeVisible() や locator.click() の await 忘れを拾えないため、ここで見る。
import tsParser from "@typescript-eslint/parser";
import playwright from "eslint-plugin-playwright";

const recommended = playwright.configs["flat/recommended"];

export default [
  { ignores: ["node_modules/", "playwright-report/", "test-results/"] },
  {
    ...recommended,
    files: ["**/*.ts"],
    languageOptions: { ...recommended.languageOptions, parser: tsParser },
  },
];
