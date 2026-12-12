import {Check, ChevronRight, Plus, Search, SlidersHorizontal, UtensilsCrossed} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {CachedCatalog, IngredientRecord, RecipeRecord} from '../types/catalog';
import {getCatalogIndexes, getRecipeMatchScore} from '../lib/userState';

interface KitchenExplorerProps {
  catalog: CachedCatalog;
  selectedIngredientIds: string[];
  preferredCuisineId: string;
  onToggleIngredient: (id: string) => void;
  onClearSelectedIngredients: () => void;
  onOpenRecipe: (recipe: RecipeRecord) => void;
  onAddMissingToShopping: (
    items: {ingredientId: string; nameGu: string; unit: string; quantity: string}[],
    recipeNameGu: string
  ) => void;
}

const IMAGE_MAP: Record<string, string> = {
  'sev-tameta': '/src/assets/images/sev_tameta_kathiyawadi_1797059481020.jpg',
  undhiyu: '/src/assets/images/undhiyu_surti_claypot_1797059478554.jpg',
  thali: '/src/assets/images/gujarati_thali_hero_1797059478655.jpg',
};

export function KitchenExplorer({
  catalog,
  selectedIngredientIds,
  preferredCuisineId,
  onToggleIngredient,
  onClearSelectedIngredients,
  onOpenRecipe,
  onAddMissingToShopping,
}: KitchenExplorerProps) {
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [activeGroupId, setActiveGroupId] = useState<string>('all');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [activeCuisineId, setActiveCuisineId] = useState<string>(preferredCuisineId || 'all');
  const [activeDishTypeId, setActiveDishTypeId] = useState<string>('all');

  const selectedSet = useMemo(() => new Set(selectedIngredientIds), [selectedIngredientIds]);
  const {ingredientsById, recipesById, cuisinesById, dishTypesById} = useMemo(
    () => getCatalogIndexes(catalog),
    [catalog]
  );

  const filteredIngredients = useMemo(() => {
    const q = ingredientSearch.trim().toLowerCase();
    return catalog.ingredients.ingredients.filter((ing) => {
      if (activeGroupId !== 'all' && ing.groupId !== activeGroupId) return false;
      if (!q) return true;
      const prevMatch = ing.previousNamesGu?.some((p) => p.toLowerCase().includes(q));
      return (
        ing.nameGu.toLowerCase().includes(q) ||
        ing.nameEn.toLowerCase().includes(q) ||
        Boolean(prevMatch)
      );
    });
  }, [catalog.ingredients.ingredients, activeGroupId, ingredientSearch]);

  const rankedRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return catalog.recipes.recipes
      .filter((r) => {
        if (activeCuisineId !== 'all' && r.cuisineId !== activeCuisineId) return false;
        if (activeDishTypeId !== 'all' && r.dishTypeId !== activeDishTypeId) return false;
        if (!q) return true;
        return (
          r.nameGu.toLowerCase().includes(q) ||
          r.nameEn.toLowerCase().includes(q) ||
          r.descriptionGu.toLowerCase().includes(q) ||
          r.variantLabelGu.toLowerCase().includes(q)
        );
      })
      .map((recipe) => ({
        recipe,
        match: getRecipeMatchScore(recipe, selectedSet, ingredientsById),
      }))
      .sort((a, b) => {
        const aRatio = a.match.totalCount > 0 ? a.match.matchedCount / a.match.totalCount : 0;
        const bRatio = b.match.totalCount > 0 ? b.match.matchedCount / b.match.totalCount : 0;
        if (bRatio !== aRatio) return bRatio - aRatio;
        return a.recipe.prepMinutes - b.recipe.prepMinutes;
      });
  }, [
    catalog.recipes.recipes,
    activeCuisineId,
    activeDishTypeId,
    recipeSearch,
    selectedSet,
    ingredientsById,
  ]);

  const readyCount = useMemo(
    () => rankedRecipes.filter((item) => item.match.missingIngredients.length === 0).length,
    [rankedRecipes]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-emerald-800">
              ઓફલાઇન સપોર્ટ · રિમોટ GitHub કૅટેલોગ v{catalog.manifest.catalogueVersion}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-zinc-950 leading-tight text-balance">
              ઘરમાં રહેલી સામગ્રી પસંદ કરો અને આજની ગુજરાતી વાનગી શોધો
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 max-w-2xl leading-relaxed">
              ગુજરાતી અને કાઠિયાવાડી સેવ-ટામેટા, સુરતી અને કાઠિયાવાડી ઊંધિયું સહિતની વાનગીઓ અને સામગ્રી
              ફોનમાં સાચવેલી રહે છે અને GitHub પરથી નવી યાદી અપડેટ થાય છે.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-stone-200">
            <div>
              <div className="font-mono-tabular text-2xl font-bold text-zinc-950">
                {selectedIngredientIds.length}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">પસંદ કરેલી સામગ્રી</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-bold text-emerald-800">
                {readyCount}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">તૈયાર બની શકે તેવી વાનગી</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-bold text-zinc-950">
                {catalog.recipes.recipes.length}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">કુલ વાનગીઓ</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-stone-200 min-h-[220px]">
          <img
            src="/src/assets/images/gujarati_thali_hero_1797059478655.jpg"
            alt="પરંપરાગત ગુજરાતી થાળી"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <p className="text-xs text-stone-200">પ્રાદેશિક વિવિધતા</p>
            <p className="font-display text-lg font-semibold">
              ગુજરાતી · કાઠિયાવાડી · સુરતી
            </p>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace: Pantry + Recipes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Ingredients Selector */}
        <aside className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-zinc-950">
              ઘરમાં રહેલી સામગ્રી
            </h2>
            {selectedIngredientIds.length > 0 && (
              <button
                type="button"
                onClick={onClearSelectedIngredients}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900 underline-offset-4 hover:underline"
              >
                બધું ખાલી કરો
              </button>
            )}
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={ingredientSearch}
              onChange={(e) => setIngredientSearch(e.target.value)}
              placeholder="સામગ્રી શોધો (દા.ત. ટામેટા, દાળ, સેવ)..."
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-lg border border-stone-200 bg-[#F9F9F8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          {/* Group Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1 bg-stone-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveGroupId('all')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeGroupId === 'all'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              બધું
            </button>
            {catalog.categories.ingredientGroups.map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => setActiveGroupId(grp.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeGroupId === grp.id
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {grp.nameGu}
              </button>
            ))}
          </div>

          <div className="max-h-[460px] overflow-y-auto divide-y divide-stone-100 pr-1">
            {filteredIngredients.length === 0 ? (
              <p className="py-8 text-center text-sm text-zinc-500">
                કોઈ સામગ્રી મળી નથી.
              </p>
            ) : (
              filteredIngredients.map((ing: IngredientRecord) => {
                const isSelected = selectedSet.has(ing.id);
                return (
                  <button
                    key={ing.id}
                    type="button"
                    onClick={() => onToggleIngredient(ing.id)}
                    className="w-full min-h-[48px] py-2.5 px-2 flex items-center justify-between gap-3 text-left hover:bg-stone-50 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-900 truncate">
                        {ing.nameGu}
                      </div>
                      <div className="text-xs text-zinc-500 truncate">
                        {ing.nameEn} · {ing.defaultUnit}
                      </div>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-emerald-800 border-emerald-800 text-white'
                          : 'border-stone-300 bg-white text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Column: Recipe Discovery */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-zinc-950">
                વાનગીઓ અને પ્રાદેશિક શૈલીઓ
              </h2>
              <div className="relative sm:w-72">
                <Search
                  className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
                  placeholder="વાનગી શોધો (દા.ત. ઊંધિયું, સેવ)..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-lg border border-stone-200 bg-[#F9F9F8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            </div>

            {/* Cuisine & DishType Filters */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>શૈલી:</span>
              </div>
              <div className="flex flex-wrap gap-1 p-1 bg-stone-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveCuisineId('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeCuisineId === 'all'
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  બધી શૈલી
                </button>
                {catalog.categories.cuisines.slice(0, 4).map((cuisine) => (
                  <button
                    key={cuisine.id}
                    type="button"
                    onClick={() => setActiveCuisineId(cuisine.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      activeCuisineId === cuisine.id
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {cuisine.nameGu}
                  </button>
                ))}
              </div>

              <select
                aria-label="વાનગી પ્રકાર"
                value={activeDishTypeId}
                onChange={(e) => setActiveDishTypeId(e.target.value)}
                className="min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 bg-white text-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="all">બધા પ્રકાર</option>
                {catalog.categories.dishTypes.map((dt) => (
                  <option key={dt.id} value={dt.id}>
                    {dt.nameGu}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {rankedRecipes.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-2">
              <UtensilsCrossed className="w-8 h-8 text-zinc-400 mx-auto" aria-hidden="true" />
              <p className="text-base font-medium text-zinc-900">કોઈ વાનગી મળી નથી</p>
              <p className="text-sm text-zinc-500">
                ફિલ્ટર બદલીને અથવા શોધ ખાલી કરીને ફરી પ્રયાસ કરો.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {rankedRecipes.map(({recipe, match}) => {
                const cuisineName = cuisinesById.get(recipe.cuisineId)?.nameGu || recipe.cuisineId;
                const dishTypeName = dishTypesById.get(recipe.dishTypeId)?.nameGu || recipe.dishTypeId;
                const hasCustomPhoto =
                  recipe.imageKey === 'sev-tameta' || recipe.imageKey === 'undhiyu';
                const imgSrc = recipe.imageKey ? IMAGE_MAP[recipe.imageKey] : undefined;

                return (
                  <article
                    key={recipe.id}
                    className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-stone-300 transition-colors"
                  >
                    <div>
                      {hasCustomPhoto && imgSrc && (
                        <div className="h-44 bg-stone-100 overflow-hidden">
                          <img
                            src={imgSrc}
                            alt={recipe.nameGu}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-5 space-y-3">
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <span className="font-medium text-zinc-700">{cuisineName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{dishTypeName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{recipe.prepMinutes} મિનિટ</span>
                        </div>

                        <h3 className="font-display text-lg font-semibold text-zinc-950 leading-snug">
                          {recipe.nameGu}
                        </h3>

                        <p className="text-sm text-zinc-600 line-clamp-2 leading-relaxed">
                          {recipe.descriptionGu}
                        </p>

                        <div className="pt-1 text-xs font-medium">
                          {match.missingIngredients.length === 0 ? (
                            <span className="text-emerald-800">
                              બધી {match.totalCount} સામગ્રી ઘરે ઉપલબ્ધ છે
                            </span>
                          ) : (
                            <span className="text-zinc-600">
                              <span className="font-mono-tabular text-zinc-900">
                                {match.matchedCount}/{match.totalCount}
                              </span>{' '}
                              સામગ્રી છે · ખૂટે છે:{' '}
                              {match.missingIngredients
                                .slice(0, 2)
                                .map((m) => m.nameGu)
                                .join(', ')}
                              {match.missingIngredients.length > 2
                                ? ` +${match.missingIngredients.length - 2}`
                                : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 border-t border-stone-100 flex items-center justify-between gap-3">
                      {match.missingIngredients.length > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            onAddMissingToShopping(
                              match.missingIngredients.map((m) => ({
                                ingredientId: m.ingredientId,
                                nameGu: m.nameGu,
                                unit: m.unit,
                                quantity: m.quantityGu,
                              })),
                              recipe.nameGu
                            )
                          }
                          className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>ખૂટતી સામગ્રી ઉમેરો</span>
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-800 font-medium">બનાવવા તૈયાર</span>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenRecipe(recipe)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-zinc-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>રીત જુઓ</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Curated Menus from menus.json */}
          <div className="pt-4 space-y-4">
            <h2 className="font-display text-xl font-semibold text-zinc-950">
              સૂચવેલ ગુજરાતી મેનુ અને થાળી
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {catalog.menus.menus.map((menu) => (
                <div
                  key={menu.id}
                  className="bg-white border border-stone-200 rounded-xl p-5 space-y-3"
                >
                  <div className="text-xs text-zinc-500">
                    {cuisinesById.get(menu.cuisineId)?.nameGu || menu.cuisineId} ·{' '}
                    <span className="font-mono-tabular">{menu.recipeIds.length} વાનગી</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-zinc-950">
                    {menu.titleGu}
                  </h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">{menu.descriptionGu}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {menu.recipeIds.map((rId) => {
                      const rec = recipesById.get(rId);
                      if (!rec) return null;
                      return (
                        <button
                          key={rId}
                          type="button"
                          onClick={() => onOpenRecipe(rec)}
                          className="min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-md border border-stone-200 hover:border-emerald-700 hover:text-emerald-800 transition-colors"
                        >
                          {rec.nameGu}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
