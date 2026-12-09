const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');

/**
 * Prepends NEXT_PUBLIC_BASE_PATH (e.g. '/3d-portfolio') to public static asset paths
 * fetched directly by Three.js / WebGL loaders on GitHub Pages project sub-repositories.
 */
export function withBasePath(path: string): string {
  if (!path.startsWith('/')) return path;
  if (!BASE_PATH) return path;
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) return path;
  return `${BASE_PATH}${path}`;
}
