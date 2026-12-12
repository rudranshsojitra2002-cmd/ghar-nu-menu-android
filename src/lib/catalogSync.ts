import type {CachedCatalog, CatalogManifest, SyncStatus} from '../types/catalog';
import {validateCompleteCatalog, validateManifest} from './catalogValidator';

const CACHE_STORAGE_KEY = 'ghar_ni_rasoi_cached_catalog_v1';
export const DEFAULT_CATALOG_BASE_URL = '/catalog';

export function loadCachedCatalog(): CachedCatalog | null {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCatalog;
    const validated = validateCompleteCatalog({
      manifest: parsed.manifest,
      categories: parsed.categories,
      ingredients: parsed.ingredients,
      recipes: parsed.recipes,
      menus: parsed.menus,
      sourceUrl: parsed.sourceUrl || DEFAULT_CATALOG_BASE_URL,
    });
    if (!validated.ok || !validated.data) {
      return null;
    }
    return {
      ...validated.data,
      cachedAt: parsed.cachedAt || validated.data.cachedAt,
      sourceUrl: parsed.sourceUrl || DEFAULT_CATALOG_BASE_URL,
    };
  } catch {
    return null;
  }
}

export function saveCachedCatalog(catalog: CachedCatalog): void {
  localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(catalog));
}

export function normalizeCatalogBaseUrl(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_CATALOG_BASE_URL;
  // Allow user to paste either the folder URL or the manifest.json URL
  if (trimmed.endsWith('/manifest.json')) {
    return trimmed.slice(0, -'/manifest.json'.length);
  }
  return trimmed;
}

export function validateRemoteBaseUrl(url: string): {ok: boolean; reasonGu?: string} {
  if (url === '/catalog' || url.startsWith('/')) {
    return {ok: true};
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') {
      return {ok: true};
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return {ok: true};
    }
    return {
      ok: false,
      reasonGu: 'ફક્ત સુરક્ષિત HTTPS URL (જેમ કે https://raw.githubusercontent.com/...) જ માન્ય છે.',
    };
  } catch {
    return {
      ok: false,
      reasonGu: 'URL બંધારણ યોગ્ય નથી. કૃપા કરીને માન્ય GitHub raw URL લખો.',
    };
  }
}

/**
 * Compares remote manifest against locally cached manifest.
 * Returns > 0 if remote is newer, 0 if identical, < 0 if remote is older.
 */
export function compareCatalogVersions(
  remote: CatalogManifest,
  local: CatalogManifest
): number {
  if (remote.versionCode !== local.versionCode) {
    return remote.versionCode - local.versionCode;
  }
  const rParts = remote.catalogueVersion.split('.').map((n) => parseInt(n, 10) || 0);
  const lParts = local.catalogueVersion.split('.').map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(rParts.length, lParts.length);
  for (let i = 0; i < maxLen; i++) {
    const rVal = rParts[i] ?? 0;
    const lVal = lParts[i] ?? 0;
    if (rVal !== lVal) return rVal - lVal;
  }
  return 0;
}

async function fetchJsonStrict(url: string, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403 || res.status === 404) {
        throw new Error(
          `HTTP ${res.status}: ફાઈલ મળી નથી અથવા ખાનગી (private) રિપોઝિટરી હોઈ શકે છે. APK/એપમાં GitHub token ક્યારેય ન રાખો.`
        );
      }
      throw new Error(`HTTP ${res.status} (${url})`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export interface SyncCatalogResult {
  catalog: CachedCatalog | null;
  status: SyncStatus;
  validationErrors?: string[];
}

export async function syncRemoteCatalog(options: {
  baseUrl: string;
  currentCached: CachedCatalog | null;
  forceApplySameVersion?: boolean;
}): Promise<SyncCatalogResult> {
  const normalizedBase = normalizeCatalogBaseUrl(options.baseUrl);
  const urlCheck = validateRemoteBaseUrl(normalizedBase);
  const nowIso = new Date().toISOString();

  if (!urlCheck.ok) {
    if (options.currentCached) {
      return {
        catalog: options.currentCached,
        status: {
          kind: 'fallback_cached',
          headlineGu: 'હાલમાં સાચવેલી યાદી વપરાય છે',
          detailGu: urlCheck.reasonGu || 'અમાન્ય URL.',
          checkedAt: nowIso,
          sourceUrl: normalizedBase,
        },
      };
    }
    return {
      catalog: null,
      status: {
        kind: 'error_no_cache',
        headlineGu: 'યાદી લોડ થઈ શકી નથી',
        detailGu: urlCheck.reasonGu || 'અમાન્ય URL.',
        checkedAt: nowIso,
        sourceUrl: normalizedBase,
      },
    };
  }

  try {
    const manifestRaw = await fetchJsonStrict(`${normalizedBase}/manifest.json`);
    const manifestCheck = validateManifest(manifestRaw);

    if (!manifestCheck.ok || !manifestCheck.data) {
      if (options.currentCached) {
        return {
          catalog: options.currentCached,
          validationErrors: manifestCheck.errors,
          status: {
            kind: 'fallback_cached',
            headlineGu: 'હાલમાં સાચવેલી યાદી વપરાય છે',
            detailGu: `manifest.json માન્ય નથી: ${manifestCheck.errors[0]}`,
            checkedAt: nowIso,
            sourceUrl: normalizedBase,
          },
        };
      }
      return {
        catalog: null,
        validationErrors: manifestCheck.errors,
        status: {
          kind: 'error_no_cache',
          headlineGu: 'કૅટેલોગ સ્કીમા માન્ય નથી',
          detailGu: manifestCheck.errors[0],
          checkedAt: nowIso,
          sourceUrl: normalizedBase,
        },
      };
    }

    const remoteManifest = manifestCheck.data;

    // Version comparison before downloading & replacing local cache
    if (
      options.currentCached &&
      !options.forceApplySameVersion &&
      options.currentCached.sourceUrl === normalizedBase
    ) {
      const cmp = compareCatalogVersions(remoteManifest, options.currentCached.manifest);
      if (cmp <= 0) {
        return {
          catalog: options.currentCached,
          status: {
            kind: 'up_to_date',
            headlineGu: `યાદી અપડેટ છે (v${options.currentCached.manifest.catalogueVersion})`,
            detailGu: 'નવું વર્ઝન ઉપલબ્ધ ન હોવાથી જૂની સાચવેલી યાદી જ ચાલુ રાખી છે.',
            checkedAt: nowIso,
            sourceUrl: normalizedBase,
          },
        };
      }
    }

    const [categoriesRaw, ingredientsRaw, recipesRaw, menusRaw] = await Promise.all([
      fetchJsonStrict(`${normalizedBase}/${remoteManifest.files.categories}`),
      fetchJsonStrict(`${normalizedBase}/${remoteManifest.files.ingredients}`),
      fetchJsonStrict(`${normalizedBase}/${remoteManifest.files.recipes}`),
      fetchJsonStrict(`${normalizedBase}/${remoteManifest.files.menus}`),
    ]);

    const validated = validateCompleteCatalog({
      manifest: remoteManifest,
      categories: categoriesRaw,
      ingredients: ingredientsRaw,
      recipes: recipesRaw,
      menus: menusRaw,
      sourceUrl: normalizedBase,
    });

    if (!validated.ok || !validated.data) {
      if (options.currentCached) {
        return {
          catalog: options.currentCached,
          validationErrors: validated.errors,
          status: {
            kind: 'fallback_cached',
            headlineGu: 'હાલમાં સાચવેલી યાદી વપરાય છે',
            detailGu: `નવું JSON સ્કીમા તપાસમાં નિષ્ફળ ગયું: ${validated.errors[0]}`,
            checkedAt: nowIso,
            sourceUrl: normalizedBase,
          },
        };
      }
      return {
        catalog: null,
        validationErrors: validated.errors,
        status: {
          kind: 'error_no_cache',
          headlineGu: 'કૅટેલોગ સ્કીમા તપાસમાં નિષ્ફળ ગયું',
          detailGu: validated.errors[0],
          checkedAt: nowIso,
          sourceUrl: normalizedBase,
        },
      };
    }

    saveCachedCatalog(validated.data);
    return {
      catalog: validated.data,
      status: {
        kind: 'updated',
        headlineGu: `નવી યાદી અપડેટ થઈ (v${validated.data.manifest.catalogueVersion})`,
        detailGu: `${validated.data.ingredients.ingredients.length} સામગ્રી અને ${validated.data.recipes.recipes.length} વાનગીઓ સફળતાપૂર્વક સાચવી છે.`,
        checkedAt: nowIso,
        sourceUrl: normalizedBase,
      },
    };
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'નેટવર્ક સમય મર્યાદા પૂરી થઈ.'
          : err.message
        : 'અજાણ્યું નેટવર્ક કારણ.';

    if (options.currentCached) {
      return {
        catalog: options.currentCached,
        status: {
          kind: 'fallback_cached',
          headlineGu: 'હાલમાં સાચવેલી યાદી વપરાય છે',
          detailGu: `રિમોટ અપડેટ મળી શક્યું નથી (${msg})`,
          checkedAt: nowIso,
          sourceUrl: normalizedBase,
        },
      };
    }

    return {
      catalog: null,
      status: {
        kind: 'error_no_cache',
        headlineGu: 'ઇન્ટરનેટ વિના પહેલી યાદી મળી નથી',
        detailGu: msg,
        checkedAt: nowIso,
        sourceUrl: normalizedBase,
      },
    };
  }
}
