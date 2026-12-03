const hasOnlyWidthCandidates = (sourceSet: string): boolean => {
  // A URL token ends at ASCII whitespace. Interior commas belong to the URL.
  // An explicit positive width must follow each URL for this refinement.
  const widthCandidate =
    /[\t\n\f\r ]*([^,\t\n\f\r ][^\t\n\f\r ]*)[\t\n\f\r ]+0*[1-9]\d*w[\t\n\f\r ]*(?:,|$)/y;
  let position = 0;
  while (true) {
    widthCandidate.lastIndex = position;
    const url = widthCandidate.exec(sourceSet)?.[1];
    if (!url) return position > 0 && /^[\t\n\f\r ]*$/.test(sourceSet.slice(position));
    if (url.endsWith(",")) return false;
    position = widthCandidate.lastIndex;
  }
};

export const getStaticSrcsetDescriptorKinds = (sourceSet: string): Set<string> | null => {
  if (sourceSet.includes("data:")) return null;
  const descriptorKinds = new Set<string>();
  for (const candidate of sourceSet.split(",")) {
    const parts = candidate.trim().split(/\s+/);
    const descriptor = parts.length > 1 ? (parts.at(-1) ?? "") : "";
    if (/^\d+w$/.test(descriptor)) descriptorKinds.add("width");
    else if (/^(?:\d+(?:\.\d+)?|\.\d+)x$/.test(descriptor) || descriptor === "") {
      descriptorKinds.add("density");
    } else {
      return null;
    }
  }

  if (descriptorKinds.size > 1 && hasOnlyWidthCandidates(sourceSet)) {
    descriptorKinds.delete("density");
  }
  return descriptorKinds;
};
