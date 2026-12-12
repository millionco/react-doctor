import * as fs from "node:fs";
import * as path from "node:path";
import {
  buildRuleSeverityControls,
  resolveRuleSeverityOverride,
  type ReactDoctorConfig,
} from "@react-doctor/core";

export const mayUseR3fPointerProof = (
  directory: string,
  config: ReactDoctorConfig | null,
): boolean =>
  resolveRuleSeverityOverride(
    { ruleKey: "react-doctor/r3f-no-state-in-pointer-move", category: "Performance" },
    buildRuleSeverityControls(config),
  ) !== "off" &&
  [".package-lock.json", "@react-three/fiber/package.json", "vite/package.json"].every((filename) =>
    fs.existsSync(path.join(directory, "node_modules", filename)),
  );
