import * as fs from "node:fs";
import * as path from "node:path";
import { hasStockBatchedReactDomClient } from "./has-alternate-installed-react-provider.js";
import { hasConfiguredReactHookOverride } from "./has-configured-react-import-override.js";

export const hasQualifiedSharedWindowTimeoutReactHost = (filename: string | undefined): boolean => {
  if (!filename || !path.isAbsolute(filename)) return false;
  try {
    const physicalFilename = fs.realpathSync.native(filename);
    return (
      !hasConfiguredReactHookOverride(filename) &&
      (physicalFilename === filename || !hasConfiguredReactHookOverride(physicalFilename)) &&
      hasStockBatchedReactDomClient(filename)
    );
  } catch {
    return false;
  }
};
