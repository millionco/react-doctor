import * as path from "node:path";

export const getSourceRootCompilerConfigs = (filename: string, configName: string): string[] => {
  const configPaths: string[] = [];
  for (
    let directory = path.dirname(filename);
    path.dirname(directory) !== directory;
    directory = path.dirname(directory)
  ) {
    if (path.basename(directory) === "src")
      configPaths.push(path.join(path.dirname(directory), configName));
  }
  return configPaths;
};
