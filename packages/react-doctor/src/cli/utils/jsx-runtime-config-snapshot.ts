import * as path from "node:path";
import type { JsxRuntimeConfigSnapshot } from "oxlint-plugin-react-doctor/core";
import { isRecord } from "./git-hook-shared.js";

export const isJsxRuntimeConfigSnapshot = (value: unknown): value is JsxRuntimeConfigSnapshot =>
  Array.isArray(value) &&
  value.every(
    (entry: unknown) =>
      isRecord(entry) &&
      typeof entry.directory === "string" &&
      path.isAbsolute(entry.directory) &&
      typeof entry.stock === "boolean",
  );
