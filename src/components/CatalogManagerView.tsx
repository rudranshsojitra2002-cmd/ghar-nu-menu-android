import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {useState} from 'react';
import type {CachedCatalog, SyncStatus} from '../types/catalog';
import {DEFAULT_CATALOG_BASE_URL} from '../lib/catalogSync';

interface CatalogManagerViewProps {
  catalog: CachedCatalog;
  remoteBaseUrl: string;
  syncStatus: SyncStatus;
  isRefreshing: boolean;
  onUpdateRemoteUrlAndRefresh: (newUrl: string) => void;
  onSimulateNetworkFailure: () => void;
  onSimulateInvalidSchema: () => void;
  onSimulateRemoteV110Update: () => void;
  onResetToRepoCatalog: () => void;
}

export function CatalogManagerView({
  catalog,
  remoteBaseUrl,
  syncStatus,
  isRefreshing,
  onUpdateRemoteUrlAndRefresh,
  onSimulateNetworkFailure,
  onSimulateInvalidSchema,
  onSimulateRemoteV110Update,
  onResetToRepoCatalog,
}: CatalogManagerViewProps) {
  const [urlInput, setUrlInput] = useState(remoteBaseUrl);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onUpdateRemoteUrlAndRefresh(urlInput);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
          રિમોટ GitHub કૅટેલોગ અને સ્કીમા સ્થિતિ
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          APK ફરી બિલ્ડ કે ઇન્સ્ટોલ કર્યા વિના ફક્ત GitHub પર <code className="font-mono-tabular">catalog/*.json</code> બદલીને સામગ્રી અને વાનગીઓ અપડેટ કરી શકાય છે.
        </p>
      </div>

      {/* Active Cached Catalogue Card */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
          <div className="space-y-1">
            <div className="text-xs text-zinc-500">હાલમાં ફોન/બ્રાઉઝરમાં સાચવેલી યાદી</div>
            <h2 className="font-display text-xl font-semibold text-zinc-950">
              {catalog.manifest.titleGu}
            </h2>
          </div>
          <div className="font-mono-tabular text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
            v{catalog.manifest.catalogueVersion} (build {catalog.manifest.versionCode})
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-xl bg-[#F9F9F8] border border-stone-200">
            <div className="text-xs text-zinc-500">સ્કીમા વર્ઝન</div>
            <div className="font-mono-tabular text-lg font-bold text-zinc-950 mt-0.5">
              v{catalog.manifest.schemaVersion}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F9F9F8] border border-stone-200">
            <div className="text-xs text-zinc-500">સામગ્રી</div>
            <div className="font-mono-tabular text-lg font-bold text-zinc-950 mt-0.5">
              {catalog.ingredients.ingredients.length}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F9F9F8] border border-stone-200">
            <div className="text-xs text-zinc-500">વાનગીઓ</div>
            <div className="font-mono-tabular text-lg font-bold text-zinc-950 mt-0.5">
              {catalog.recipes.recipes.length}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F9F9F8] border border-stone-200">
            <div className="text-xs text-zinc-500">મેનુ</div>
            <div className="font-mono-tabular text-lg font-bold text-zinc-950 mt-0.5">
              {catalog.menus.menus.length}
            </div>
          </div>
        </div>

        <div className="space-y-2 text-xs text-zinc-600">
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <span>
              છેલ્લો ફેરફાર:{' '}
              <strong className="font-mono-tabular text-zinc-900">
                {new Date(catalog.manifest.lastUpdated).toLocaleString('gu-IN')}
              </strong>
            </span>
            <span>
              સાચવેલો સ્ત્રોત:{' '}
              <code className="font-mono-tabular text-zinc-900">{catalog.sourceUrl}</code>
            </span>
          </div>
          <div className="pt-2">
            <div className="font-medium text-zinc-800 mb-1">બદલાવની નોંધ (Changelog):</div>
            <ul className="list-disc list-inside space-y-1 text-zinc-600">
              {catalog.manifest.changelog.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Configurable GitHub Raw URL */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-emerald-800" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-zinc-950">
            પબ્લિક GitHub Raw URL સેટિંગ
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor="remote-url-input" className="block text-xs font-medium text-zinc-700">
            કૅટેલોગ ફોલ્ડર HTTPS URL (જેમ કે{' '}
            <code className="font-mono-tabular">
              https://raw.githubusercontent.com/&lt;owner&gt;/&lt;repo&gt;/main/catalog
            </code>{' '}
            અથવા સ્થાનિક <code className="font-mono-tabular">{DEFAULT_CATALOG_BASE_URL}</code>)
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="remote-url-input"
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://raw.githubusercontent.com/owner/repo/main/catalog"
              className="flex-1 min-h-[44px] px-3.5 py-2 font-mono-tabular text-xs sm:text-sm rounded-lg border border-stone-200 bg-[#F9F9F8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            <button
              type="submit"
              disabled={isRefreshing}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-70 transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>URL સાચવો અને યાદી refresh કરો</span>
            </button>
          </div>
        </form>

        <div className="pt-2 text-xs text-zinc-600 flex items-center gap-2">
          {syncStatus.kind === 'fallback_cached' ? (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          )}
          <span>
            છેલ્લી તપાસ સ્થિતિ: <strong>{syncStatus.headlineGu}</strong> — {syncStatus.detailGu}
          </span>
        </div>
      </section>

      {/* Resilience & Schema Verification Simulator */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-zinc-700" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-zinc-950">
            કૅટેલોગ સુરક્ષા અને ઓફલાઇન ચકાસણી
          </h2>
        </div>
        <p className="text-sm text-zinc-600">
          નીચેના બટનોથી ચકાસી શકાય છે કે નેટવર્ક નિષ્ફળ થાય, ખોટું JSON આવે, અથવા નવું વર્ઝન (v1.1.0) આવે ત્યારે એપ જૂનો ડેટા અને ખરીદીની યાદી કેવી રીતે સાચવે છે:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={onSimulateNetworkFailure}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-200 hover:border-amber-600 hover:bg-amber-50/60 text-left transition-colors"
          >
            <div className="text-xs font-semibold text-zinc-900">1. નેટવર્ક / 404 નિષ્ફળતા</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">
              “હાલમાં સાચવેલી યાદી વપરાય છે” બતાવે છે
            </div>
          </button>

          <button
            type="button"
            onClick={onSimulateInvalidSchema}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-200 hover:border-amber-600 hover:bg-amber-50/60 text-left transition-colors"
          >
            <div className="text-xs font-semibold text-zinc-900">2. અમાન્ય / ખાલી JSON</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">
              સ્કીમા વેલિડેટર ખોટો ડેટા નકારી કાઢે છે
            </div>
          </button>

          <button
            type="button"
            onClick={onSimulateRemoteV110Update}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-200 hover:border-emerald-700 hover:bg-emerald-50/60 text-left transition-colors"
          >
            <div className="text-xs font-semibold text-zinc-900">3. v1.1.0 રિમોટ અપડેટ</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">
              નવી વાનગી + નામ બદલીને યાદી સુરક્ષિત રાખે છે
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setUrlInput(DEFAULT_CATALOG_BASE_URL);
              onResetToRepoCatalog();
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-200 hover:bg-stone-100 text-left transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4 text-zinc-600 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-xs font-semibold text-zinc-900">મૂળ /catalog પર પાછા</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">v1.0.0 રિપોઝિટરી ડેટા</div>
            </div>
          </button>
        </div>
      </section>

      {/* Security & Architecture Notes */}
      <section className="bg-stone-100 border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-zinc-900">
          <ShieldAlert className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold">
            સુરક્ષા અને GitHub અપડેટ નિયમો
          </h2>
        </div>
        <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-700 list-disc list-inside leading-relaxed">
          <li>
            Android APK અથવા વેબ એપમાં ક્યારેય GitHub Personal Access Token (PAT), પાસવર્ડ કે ખાનગી કી રાખવી નહીં.
          </li>
          <li>
            જો રિપોઝિટરી ખાનગી (Private) હોય, તો APKમાં ટોકન મૂકવાને બદલે સુરક્ષિત authenticated backend API દ્વારા જ કૅટેલોગ આપવો જોઈએ.
          </li>
          <li>
            પબ્લિક GitHub કૅટેલોગ એપ શરૂ થાય ત્યારે અથવા વપરાશકર્તા “યાદી refresh કરો” દબાવે ત્યારે જ અપડેટ તપાસે છે (એપ બંધ હોય ત્યારે આપોઆપ push અપડેટ આવતું નથી).
          </li>
          <li>
            ફક્ત <code className="font-mono-tabular">catalog/*.json</code> માં ફેરફાર કરવાથી નવો APK બિલ્ડ બનાવવો પડતો નથી; કોડ કે UI બદલાય ત્યારે જ GitHub Actions થી નવો APK બને છે.
          </li>
        </ul>
      </section>
    </div>
  );
}
