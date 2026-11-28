/**
 * Resolves a public static asset path against Vite's `BASE_URL`
 * (e.g. `/gomiy-agent-2027/` on GitHub Pages) without double-prefixing
 * URLs that already include the base prefix or an explicit scheme.
 */
export function withBaseUrl(assetPath: string): string {
  if (!assetPath || /^(?:https?:|data:|blob:)/i.test(assetPath)) {
    return assetPath;
  }

  const rawBase = import.meta.env.BASE_URL || '/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  if (normalizedBase !== '/' && assetPath.startsWith(normalizedBase)) {
    return assetPath;
  }

  const trimmedPath = assetPath.replace(/^\/+/, '');
  return `${normalizedBase}${trimmedPath}`;
}
