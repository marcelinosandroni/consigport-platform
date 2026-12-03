import globals from "globals";
import pluginJs from "@eslint/js";
import pluginTs from "@typescript-eslint/eslint-plugin";
import parserTs from "@typescript-eslint/parser";
import pluginReactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  pluginJs.configs.recommended,
  ...tseslint.config(
    {
      files: ["**/*.{ts,tsx}"],
      languageOptions: {
        parser: parserTs,
        parserOptions: { ecmaVersion: 2022, sourceType: "module" },
        globals: { ...globals.browser, ...globals.node },
      },
    },
    {
      files: ["**/*.{ts,tsx}"],
      plugins: {
        "@typescript-eslint": pluginTs,
        "react-hooks": pluginReactHooks,
      },
      rules: {
        ...pluginTs.configs.recommended.rules,
        "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
        ...pluginReactHooks.configs.recommended.rules,
        "react-hooks/exhaustive-deps": "warn",
      },
    }
  ),
);
