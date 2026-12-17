import js from "@eslint/js";
import next from "eslint-config-next";
import tseslint from "typescript-eslint";

const effectMessage =
  "useEffect の直接使用は禁止です。レンダー中の計算、イベント処理、useSyncExternalStore を検討してください。";
const reactRestriction = { name: "react", importNames: ["useEffect"], message: effectMessage };

export default tseslint.config(
  {
    ignores: [".next/**", "coverage/**", "node_modules/**", "playwright-report/**", "test-results/**", "next-env.d.ts"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...next,
  {
    rules: {
      "no-restricted-imports": ["error", { paths: [reactRestriction] }],
      "no-restricted-properties": ["error", { object: "React", property: "useEffect", message: effectMessage }],
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    files: ["src/server/services/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            reactRestriction,
            {
              name: "~/server/db",
              message: "サービス層では server/prisma/functions か repository 関数を経由してください。",
            },
            {
              name: "~/server/prisma/client",
              message: "サービス層では server/prisma/functions か repository 関数を経由してください。",
            },
          ],
        },
      ],
    },
  },
);
