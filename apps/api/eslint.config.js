import { defineConfig } from "eslint/config";
import base from "@repo/config/eslint/base.js";
import vitest from "@repo/config/eslint/vitest.js";

export default defineConfig(base, vitest);
