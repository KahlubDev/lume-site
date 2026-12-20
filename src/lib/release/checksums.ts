const HEX64 = /^[0-9a-f]{64}$/;

/**
 * Parses `sha256sum` output ("<hex>  <name>" or "<hex> *<name>") into name → hash.
 * Lines that are not exactly that shape are skipped.
 */
export function parseSha256Sums(text: string): Map<string, string> {
  const sums = new Map<string, string>();
  for (const raw of text.split(/\r?\n/)) {
    const match = /^([0-9a-fA-F]{64}) [ *](.+)$/.exec(raw.trim());
    const hex = match?.[1];
    const name = match?.[2]?.trim();
    if (!hex || !name) continue;
    if (name.includes('/') || name.includes('\\')) continue;
    sums.set(name, hex.toLowerCase());
  }
  return sums;
}

/** GitHub's asset `digest` field ("sha256:<hex>") → hex, or null. */
export function digestToSha256(digest: unknown): string | null {
  if (typeof digest !== 'string') return null;
  const match = /^sha256:([0-9a-fA-F]{64})$/.exec(digest.trim());
  return match?.[1]?.toLowerCase() ?? null;
}

export function isSha256(value: string): boolean {
  return HEX64.test(value);
}
