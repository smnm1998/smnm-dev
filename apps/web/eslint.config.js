import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import base from "@repo/config/eslint/base.js";
import vitest from "@repo/config/eslint/vitest.js";

// #fff, #ffffff80, rgb(...), oklch(...)
const rawColor =
  "(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\\b|\\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\()";
// text-[#fff], shadow-[0_0_4px_#000], [color:#fff]
const arbitraryColor = `(-\\[|\\[[a-z-]+:)[^\\]]*${rawColor}`;
// text-red-500, bg-white
const paletteColor =
  "\\b(text|bg|border|ring|outline|fill|stroke|from|via|to|shadow|accent|caret|decoration|divide|placeholder)-([a-z]+-(50|[1-9]00|950)|white|black)\\b";

// 문자열은 AST에서 두 종류: "..."는 Literal, `...`의 글자 부분은 TemplateElement
const strings = (pattern, parent = "") =>
  `${parent} Literal[value=/${pattern}/i], ${parent} TemplateElement[value.raw=/${pattern}/i]`;

const useToken =
  "색은 globals.css의 토큰으로 씁니다 (예: text-foreground, var(--primary)).";

const colorRules = {
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-syntax": [
      "error",
      { selector: strings(arbitraryColor), message: useToken },
      {
        selector: strings(paletteColor),
        message: `기본 팔레트는 지워서 CSS가 만들어지지 않습니다. ${useToken}`,
      },
      {
        selector: strings(
          rawColor,
          "JSXAttribute[name.name=/^(style|color|fill|stroke)$/]",
        ),
        message: useToken,
      },
    ],
  },
};

const restrictImports = (files, regex, message) => ({
  files,
  rules: {
    "no-restricted-imports": ["error", { patterns: [{ regex, message }] }],
  },
});

// app → features → components → lib 한 방향으로만 import
const importRules = [
  restrictImports(
    ["src/features/**"],
    "^(@/(app|features)/|\\.\\./)",
    "features는 app과 다른 기능을 import하지 않습니다. 조합은 app에서 하고, 같은 기능은 ./로 가져옵니다.",
  ),
  restrictImports(
    ["src/components/**"],
    "^(@|\\.\\.(/\\.\\.)*)/(app|features)/",
    "components는 app과 features를 import하지 않습니다.",
  ),
  restrictImports(
    ["src/lib/**"],
    "^(@|\\.\\.(/\\.\\.)*)/(app|features|components)/",
    "lib는 app, features, components를 import하지 않습니다.",
  ),
];

export default defineConfig(
  globalIgnores(["next-env.d.ts"]),
  next,
  base,
  vitest,
  colorRules,
  importRules,
  {
    // 커밋 hook은 저장소 루트에서 ESLint를 실행하므로 앱 위치를 알려 줌
    settings: { next: { rootDir: import.meta.dirname } },
  },
);
