import {Calendar, ChevronRight, History, Trash2} from 'lucide-react';
import {useMemo} from 'react';
import type {
  CachedCatalog,
  CookedHistoryItem,
  RecipeRecord,
  UserPreferences,
} from '../types/catalog';
import {getCatalogIndexes, resolveCookedHistoryItem} from '../lib/userState';

interface CookedHistoryViewProps {
  catalog: CachedCatalog;
  history: CookedHistoryItem[];
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onOpenRecipe: (recipe: RecipeRecord) => void;
  onRemoveHistoryItem: (id: string) => void;
}

export function CookedHistoryView({
  catalog,
  history,
  preferences,
  onUpdatePreferences,
  onOpenRecipe,
  onRemoveHistoryItem,
}: CookedHistoryViewProps) {
  const {recipesById} = useMemo(() => getCatalogIndexes(catalog), [catalog]);

  const resolvedHistory = useMemo(
    () => history.map((entry) => resolveCookedHistoryItem(entry, recipesById)),
    [history, recipesById]
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
          બનાવેલી વાનગીનો ઇતિહાસ અને પસંદગીઓ
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          તમારો રસોઈ ઇતિહાસ અને પસંદગીઓ સ્થાનિક રીતે સાચવેલી રહે છે અને કૅટેલોગ અપડેટ વખતે ભૂંસાતી નથી.
        </p>
      </div>

      {/* Preferences Card */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-zinc-950">રસોઈ પસંદગીઓ</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="pref-cuisine" className="block text-xs font-medium text-zinc-700">
              ડિફોલ્ટ પ્રાદેશિક શૈલી
            </label>
            <select
              id="pref-cuisine"
              value={preferences.preferredCuisineId}
              onChange={(e) => onUpdatePreferences({preferredCuisineId: e.target.value})}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-stone-200 bg-[#F9F9F8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value="all">બધી ગુજરાતી શૈલી</option>
              {catalog.categories.cuisines.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameGu}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pref-servings" className="block text-xs font-medium text-zinc-700">
              પરિવારના સભ્યો (ડિફોલ્ટ વ્યક્તિ)
            </label>
            <select
              id="pref-servings"
              value={preferences.defaultServings}
              onChange={(e) =>
                onUpdatePreferences({defaultServings: Number(e.target.value) || 3})
              }
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-stone-200 bg-[#F9F9F8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n} વ્યક્તિ
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* History List */}
      <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-zinc-950">
            તાજેતરમાં બનાવેલી વાનગીઓ
          </h2>
          <span className="font-mono-tabular text-xs text-zinc-500">
            કુલ {resolvedHistory.length} નોંધ
          </span>
        </div>

        {resolvedHistory.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <History className="w-8 h-8 text-zinc-400 mx-auto" aria-hidden="true" />
            <p className="text-base font-medium text-zinc-900">હજુ સુધી કોઈ વાનગી નોંધી નથી</p>
            <p className="text-sm text-zinc-500">
              કોઈપણ વાનગીની રીત ખોલીને “આજે બનાવી” બટન દબાવો.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-stone-100">
            {resolvedHistory.map((item) => {
              const dateLabel = new Date(item.entry.cookedAt).toLocaleDateString('gu-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });
              return (
                <li
                  key={item.entry.id}
                  className="px-5 py-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-base font-medium text-zinc-950">
                      {item.displayNameGu}
                    </div>
                    <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-2">
                      <span>{item.displayVariantGu}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        {dateLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{item.entry.servings} વ્યક્તિ</span>
                      {item.status === 'removed' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-800">
                            નવા કૅટેલોગમાંથી દૂર કરેલ (જૂનો ઇતિહાસ સુરક્ષિત)
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.currentRecipe && (
                      <button
                        type="button"
                        onClick={() => onOpenRecipe(item.currentRecipe!)}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-medium text-zinc-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>ફરી જુઓ</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveHistoryItem(item.entry.id)}
                      aria-label="નોંધ કાઢો"
                      className="min-h-[40px] min-w-[40px] rounded-lg text-zinc-400 hover:text-red-700 hover:bg-red-50 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
