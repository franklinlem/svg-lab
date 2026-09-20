import tseslint from "typescript-eslint";
export default [
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      ".astro/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...tseslint.configs.recommended,
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
];
