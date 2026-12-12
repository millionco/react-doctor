const POSITIVE_WIDTH_DESCRIPTOR = /^[0-9]+w$/;
const POSITIVE_DENSITY_DESCRIPTOR = /^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?x$/;

const IMAGE_SOURCE_PROTOCOLS = new Set(["http:", "https:", "data:", "blob:", "file:"]);

const isPossibleSrcsetUrl = (sourceUrl: string): boolean => {
  const address = sourceUrl.replace(/^\p{Cc}+/u, "");
  if (!address || address.startsWith("#")) return false;
  try {
    return IMAGE_SOURCE_PROTOCOLS.has(new URL(sourceUrl, "https://example.invalid").protocol);
  } catch {
    return false;
  }
};

const hasPositiveSrcsetDescriptor = (descriptor: string): boolean => {
  if (
    !POSITIVE_WIDTH_DESCRIPTOR.test(descriptor) &&
    !POSITIVE_DENSITY_DESCRIPTOR.test(descriptor)
  ) {
    return false;
  }
  const magnitude = Number(descriptor.slice(0, -1));
  return Number.isFinite(magnitude) && magnitude > 0;
};

export const hasStaticSrcsetCandidate = (sourceSet: string): boolean => {
  // srcset collects the URL through ASCII whitespace, including internal commas.
  const candidateStart = /[,\t\n\f\r ]*([^,\t\n\f\r ][^\t\n\f\r ]*)/y;
  const candidateDescriptors = /(?:[^,(]|\([^)]*(?:\)|$))*/y;
  let candidate = candidateStart.exec(sourceSet);
  while (candidate) {
    const sourceUrlToken = candidate[1];
    let urlEnd = sourceUrlToken.length;
    while (sourceUrlToken[urlEnd - 1] === ",") urlEnd -= 1;
    const endsWithSeparator = urlEnd !== sourceUrlToken.length;
    const sourceUrl = sourceUrlToken.slice(0, urlEnd);
    let descriptors: string[] = [];
    if (!endsWithSeparator) {
      candidateDescriptors.lastIndex = candidateStart.lastIndex;
      const descriptorText = candidateDescriptors.exec(sourceSet)?.[0] ?? "";
      candidateStart.lastIndex = candidateDescriptors.lastIndex;
      descriptors = descriptorText.match(/[^\t\n\f\r ]+/g) ?? [];
    }
    if (
      (descriptors.length === 0 ||
        (descriptors.length === 1 && hasPositiveSrcsetDescriptor(descriptors[0]))) &&
      isPossibleSrcsetUrl(sourceUrl)
    ) {
      return true;
    }
    candidate = candidateStart.exec(sourceSet);
  }
  return false;
};
