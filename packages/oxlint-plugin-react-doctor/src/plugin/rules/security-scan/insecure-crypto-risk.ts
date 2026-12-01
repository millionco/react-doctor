import { DEMO_CONTEXT_PATTERN } from "../../constants/security-scan.js";
import { createRandomErrorProseFilter } from "../../utils/create-random-error-prose-filter.js";
import { defineRule } from "../../utils/define-rule.js";
import type { ScanFinding } from "../../utils/file-scan.js";
import { getLocationAtIndex } from "./utils/get-location-at-index.js";
import { getScannableContent } from "./utils/scan-by-pattern.js";
import { isProductionSourcePath } from "./utils/is-production-source-path.js";

const WEAK_HASH_PATTERN = /createHash\s*\(\s*["'](?:md5|sha1)["']|\bmd5\s*\(/gi;

const SECURITY_CONTEXT_PATTERN =
  /\b(?:password|token|secret|signature|signing|auth|credential|session|cookie|csrf|api.?key)\b/i;

// `(?<!cipher\.)` keeps node-forge's `forge.cipher.createCipher("AES-GCM")`
// out — only node:crypto's top-level createCipher/createDecipher is deprecated.
const DEPRECATED_CIPHER_API_PATTERN = /(?<!cipher\.)\bcreate(?:Cipher|Decipher)\s*\(/;

const WEAK_CIPHER_ALGORITHM_PATTERN =
  /\bcreate(?:Cipher|Decipher)iv\s*\(\s*["'](?:des|des3|des-?ede3?|rc4|rc2|bf|blowfish)\b/i;

// Case-sensitive on purpose: the case-insensitive form matches the French
// word "des" and similar prose in string literals and comments.
const WEAK_CIPHER_NAME_PATTERN = /\b(?:DES|RC4|Blowfish)\b/;

const CIPHER_CONTEXT_PATTERN = /\b(?:cipher|decipher|encrypt|decrypt|crypto)\b/i;

// `{0,100}` (not `*`) before the `signature` literal: the unbounded run is
// O(n²) over any long identifier-shaped blob (a hex constant, a low-entropy
// data URI), which measurably hangs the scan on large generated files —
// real identifiers never approach 100 chars.
const UNSAFE_SIGNATURE_COMPARISON_PATTERN =
  /[A-Za-z_$][\w$.]{0,100}signature[\w$]*(?:\([^)]*\))?\s*(?:===?|!==?)\s*[A-Za-z_$][\w$.]*(?:\([^)]*\))?|[A-Za-z_$][\w$.]{0,100}(?:\([^)]*\))?\s*(?:===?|!==?)\s*[A-Za-z_$][\w$.]{0,100}signature[\w$]*(?:\([^)]*\))?/i;

// `signature !== PluginSignatureStatus.valid` compares enum/status members and
// `signatureMethod === SIGNATURE_METHOD_RSA_SHA1` compares against a module
// constant — neither side is a digest value.
const ENUM_MEMBER_COMPARAND_PATTERN =
  /(?:===?|!==?)\s*[A-Z](?:[a-z]|[A-Z0-9_]*\b(?!\s*[.(]))|^[A-Z](?:[a-z]|[A-Z0-9_]*\b(?!\s*[.(]))[\w$.]*(?:\([^)]*\))?\s*(?:===?|!==?)/;

// `signatureMethod`/`signatureType` name which algorithm is in use, not a
// computed signature value.
const SIGNATURE_METADATA_IDENTIFIER_PATTERN =
  /signature(?:Method|Type|Status|Algorithm|Kind|Mode|Version)\b/i;

// `typedSignatureEnabled === false` / `isSignatureValid === false` compare a
// boolean flag, not a digest.
const BOOLEAN_COMPARAND_PATTERN = /(?:===?|!==?)\s*(?:true|false|null|undefined)\b/;

// `got.length !== state.serverSignature.length` is the public length guard
// that precedes a constant-time comparison — lengths are not secret, so the
// comparison leaks nothing.
const LENGTH_COMPARAND_PATTERN =
  /\.(?:length|size|byteLength)\s*(?:===?|!==?)|\.(?:length|size|byteLength)\s*$/;

// A variable merely NAMED `signature` is routinely a UI dedup/staleness token
// (`conditionSignatureRef.current === requestConditionSignature`,
// `healthSignature(prev) === healthSignature(health)`) — change detection, not
// verification. Only judge the comparison when the file shows cryptographic
// provenance: a crypto import/API, hmac/digest derivation, or webhook
// signature-header handling.
const CRYPTOGRAPHIC_PROVENANCE_PATTERN =
  /\bcrypto\b|createH(?:mac|ash)|createSign|createVerify|\bsubtle\b|\bhmac\b|\bdigest\b|\bsha-?(?:1|256|384|512)\b|\bmd5\b|\bwebhook|x-(?:hub-)?signature/i;

// Timing-unsafe comparison is a server-side oracle; a comparison inside a
// rendered component runs on the attacker's own machine.
const CLIENT_COMPONENT_FILE_PATTERN = /\.[cm]?[jt]sx$/i;

const TIMING_SAFE_COMPARISON_PATTERN = /timingSafeEqual|timing.?safe/i;

// Gravatar, HTTP Digest auth (RFC 7616), OAuth 1.0, and PKCS#12/S-MIME
// (RFC 7292 mandates SHA1-based PBE with 3DES/RC2 to decrypt existing
// certificate files) mandate weak primitives by protocol, and `_id`/etag/
// cache-key derivation hashes for uniqueness, not secrecy; flagging those
// teaches users to ignore the rule.
const PROTOCOL_MANDATED_HASH_CONTEXT_PATTERN =
  /gravatar|digest[-_ ]?auth|oauth[-_ ]?1|pkcs#?12|smime|\b_id\b|\betag\b|checksum|cache[-_ ]?key|fingerprint/i;

// No bare `key` (React key props) or `hash` (location.hash, hash maps) —
// both turn every component file with Math.random into a hit. No word
// boundaries: the context word usually sits inside a camelCase identifier
// (`sessionToken`), and the same-line requirement bounds the blast radius.
const SECURITY_RANDOM_CONTEXT_PATTERN = /token|secret|password|nonce|salt|csrf|credential|otp/i;

// `focusNonce: Math.random()` is a UI re-render trigger, not auth material.
const UI_NONCE_CONTEXT_PATTERN =
  /(?:focus|render|refresh|remount|redraw|animation|layout|cache|update)[-_]?nonce/i;

const MATH_RANDOM_CALL_PATTERN = /Math\.random\s*\(/g;

const SECURITY_CONTEXT_WINDOW_CHARS = 250;

// Every detection pass below requires one of these substrings, so a file
// without any of them can never report — bail before stripping comments and
// running the multi-pass scan. Comment stripping only blanks characters
// (positions preserved), so a token present in stripped content is always
// present in the raw content too.
const CRYPTO_SURFACE_TRIGGER_PATTERN =
  /createHash|md5|cipher|encrypt|decrypt|crypto|signature|Math\.random/i;

// File-level co-occurrence is a trap: any OAuth service mentions `token`
// somewhere, so the context word must sit near the flagged call itself.
const findMatchIndexNearContext = (
  content: string,
  pattern: RegExp,
  contextPattern: RegExp,
  excludeContextPattern?: RegExp,
): number => {
  for (const callMatch of content.matchAll(pattern)) {
    const surroundingText = content.slice(
      Math.max(0, callMatch.index - SECURITY_CONTEXT_WINDOW_CHARS),
      callMatch.index + SECURITY_CONTEXT_WINDOW_CHARS,
    );
    if (!contextPattern.test(surroundingText)) continue;
    if (excludeContextPattern?.test(surroundingText)) continue;
    return callMatch.index;
  }
  return -1;
};

// A 250-char window around Math.random still bleeds across statements (LLM
// "tokens" streamed with jittered delays); the security word must share the
// statement that consumes the random value.
const findRandomCallIndexWithSameLineContext = (
  content: string,
  pattern: RegExp,
  contextPattern: RegExp,
  excludeContextPattern: RegExp,
  isUnrelatedErrorProse: ReturnType<typeof createRandomErrorProseFilter>,
): number => {
  for (const callMatch of content.matchAll(pattern)) {
    const lineStartIndex = content.lastIndexOf("\n", callMatch.index) + 1;
    const lineEndCandidate = content.indexOf("\n", callMatch.index);
    const lineEndIndex = lineEndCandidate < 0 ? content.length : lineEndCandidate;
    const lineText = content.slice(lineStartIndex, lineEndIndex);
    if (excludeContextPattern.test(lineText)) continue;
    if (!contextPattern.test(lineText)) continue;
    if (isUnrelatedErrorProse(callMatch.index, lineStartIndex, lineEndIndex)) continue;
    return callMatch.index;
  }
  return -1;
};

export const insecureCryptoRisk = defineRule({
  id: "insecure-crypto-risk",
  title: "Weak cryptography in security context",
  severity: "warn",
  recommendation:
    "Use modern primitives, `crypto.randomBytes` / Web Crypto randomness, and timing-safe comparisons for signatures, digests, tokens, and auth material.",
  scan: (file) => {
    if (file.isGeneratedBundle || !isProductionSourcePath(file.relativePath)) return [];
    if (DEMO_CONTEXT_PATTERN.test(file.relativePath)) return [];

    // The protocol marker often lives in the file name (`digest-auth.ts`),
    // not within the 250-char window around the hash call.
    if (PROTOCOL_MANDATED_HASH_CONTEXT_PATTERN.test(file.relativePath)) return [];

    if (!CRYPTO_SURFACE_TRIGGER_PATTERN.test(file.content)) return [];

    // Match against comment-stripped content (positions preserved) — migration
    // notes and doc comments are exactly where `md5` / `DES` prose concentrates,
    // and a `// TODO: stop hashing the password with md5(value)` must not fire.
    const content = getScannableContent(file);

    let matchIndex = findMatchIndexNearContext(
      content,
      WEAK_HASH_PATTERN,
      SECURITY_CONTEXT_PATTERN,
      PROTOCOL_MANDATED_HASH_CONTEXT_PATTERN,
    );
    if (matchIndex < 0) matchIndex = content.search(WEAK_CIPHER_ALGORITHM_PATTERN);
    if (matchIndex < 0) matchIndex = content.search(DEPRECATED_CIPHER_API_PATTERN);
    if (matchIndex < 0 && CIPHER_CONTEXT_PATTERN.test(content)) {
      matchIndex = content.search(WEAK_CIPHER_NAME_PATTERN);
    }
    if (
      matchIndex < 0 &&
      !TIMING_SAFE_COMPARISON_PATTERN.test(content) &&
      !CLIENT_COMPONENT_FILE_PATTERN.test(file.relativePath) &&
      CRYPTOGRAPHIC_PROVENANCE_PATTERN.test(content)
    ) {
      const comparisonMatch = UNSAFE_SIGNATURE_COMPARISON_PATTERN.exec(content);
      if (
        comparisonMatch !== null &&
        !ENUM_MEMBER_COMPARAND_PATTERN.test(comparisonMatch[0]) &&
        !SIGNATURE_METADATA_IDENTIFIER_PATTERN.test(comparisonMatch[0]) &&
        !BOOLEAN_COMPARAND_PATTERN.test(comparisonMatch[0]) &&
        !LENGTH_COMPARAND_PATTERN.test(comparisonMatch[0])
      ) {
        matchIndex = comparisonMatch.index;
      }
    }
    const isRandomContext = matchIndex < 0;
    if (isRandomContext) {
      matchIndex = findRandomCallIndexWithSameLineContext(
        content,
        MATH_RANDOM_CALL_PATTERN,
        SECURITY_RANDOM_CONTEXT_PATTERN,
        UI_NONCE_CONTEXT_PATTERN,
        createRandomErrorProseFilter({
          filename: file.absolutePath,
          sourceText: file.content,
          scannableContent: content,
          contextPattern: SECURITY_RANDOM_CONTEXT_PATTERN,
        }),
      );
    }
    if (matchIndex < 0) return [];

    const location = getLocationAtIndex(content, matchIndex);
    const finding: ScanFinding = {
      message: isRandomContext
        ? "Math.random() appears on the same line as security-related text. Check whether the value must be hard to guess."
        : "Code uses weak hashes, deprecated ciphers, timing-unsafe comparisons, or Math.random in a security-shaped context.",
      ...(isRandomContext && {
        title: "Potentially unsafe use of Math.random",
        help: "Use cryptographic randomness for security tokens and CSP nonces. If the value only names a temporary file or directory, create it exclusively inside a trusted directory.",
      }),
      line: location.line,
      column: location.column,
    };
    return [finding];
  },
});
