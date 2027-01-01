export const DEFAULT_ADDRESS = "http://localhost:45869";

/**
 * Address of the client API as typed by a person, made ready for requests:
 * with a scheme, and without the slash that would double the one of the paths.
 */
export function normalizeAddress(input: string): string {
  let address = input.trim();
  while (address.endsWith("/")) address = address.slice(0, -1);
  if (!address) return "";
  return /^https?:/i.test(address) ? address : `http://${address}`;
}

export function isSecureAddress(address: string): boolean {
  return /^https:/i.test(address.trim());
}

/** Same address with http instead of https, or the other way around. */
export function swapScheme(address: string): string {
  const normalized = normalizeAddress(address);
  return isSecureAddress(normalized)
    ? normalized.replace(/^https:/i, "http:")
    : normalized.replace(/^http:/i, "https:");
}

export function isLocalAddress(address: string): boolean {
  return /^(https?:\/\/)?(localhost|127\.\d+\.\d+\.\d+|\[::1\])(:|\/|$)/i.test(
    address.trim(),
  );
}
