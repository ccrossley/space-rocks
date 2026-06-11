/** @typedef {{ id: string, type: string, path: string, format: string, tags?: string[] }} AssetEntry */

/**
 * @param {object} [options]
 * @param {string} [options.assetsBaseUrl='/assets/'] — URL prefix for manifest paths in browser
 * @param {string} [options.manifestUrl] — override manifest fetch/read location
 * @returns {{ loadManifest(): Promise<void>, loadById(id: string): string, getEntry(id: string): AssetEntry | null }}
 */
export function createAssetRegistry(options = {}) {
  const assetsBaseUrl = options.assetsBaseUrl ?? '/assets/';
  const manifestUrl = options.manifestUrl;

  /** @type {Map<string, AssetEntry>} */
  const entries = new Map();

  /**
   * @param {{ version: number, assets: AssetEntry[] }} manifest
   */
  function indexManifest(manifest) {
    entries.clear();
    for (const entry of manifest.assets) {
      entries.set(entry.id, entry);
    }
  }

  return {
    async loadManifest() {
      if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
        const url = manifestUrl ?? `${assetsBaseUrl}manifest.json`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Failed to load asset manifest: ${url} (${response.status})`);
        }
        indexManifest(await response.json());
        return;
      }

      const { readFileSync } = await import('node:fs');
      const { dirname, join } = await import('node:path');
      const { fileURLToPath } = await import('node:url');
      const defaultPath = join(dirname(fileURLToPath(import.meta.url)), '../../assets/manifest.json');
      const path = manifestUrl ?? defaultPath;
      indexManifest(JSON.parse(readFileSync(path, 'utf8')));
    },

    /**
     * @param {string} id
     * @returns {string}
     */
    loadById(id) {
      const entry = entries.get(id);
      if (!entry) {
        throw new Error(`Unknown asset id: ${id}`);
      }
      const base = assetsBaseUrl.endsWith('/') ? assetsBaseUrl : `${assetsBaseUrl}/`;
      return `${base}${entry.path}`;
    },

    /**
     * @param {string} id
     * @returns {AssetEntry | null}
     */
    getEntry(id) {
      return entries.get(id) ?? null;
    },
  };
}
