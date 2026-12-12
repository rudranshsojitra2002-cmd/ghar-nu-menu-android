import {Check, Clock, Plus, Users, Utensils, X} from 'lucide-react';
import {useEffect} from 'react';
import type {IngredientRecord, RecipeRecord} from '../types/catalog';

interface RecipeDetailModalProps {
  recipe: RecipeRecord | null;
  cuisineNameGu: string;
  dishTypeNameGu: string;
  ingredientsById: Map<string, IngredientRecord>;
  selectedIngredientIds: Set<string>;
  recommendedSides: RecipeRecord[];
  onClose: () => void;
  onAddMissingToShopping: (
    items: {ingredientId: string; nameGu: string; unit: string; quantity: string}[],
    recipeNameGu: string
  ) => void;
  onMarkCooked: (recipe: RecipeRecord) => void;
  onSelectSideRecipe: (recipe: RecipeRecord) => void;
}

const IMAGE_MAP: Record<string, string> = {
  'sev-tameta': '/src/assets/images/sev_tameta_kathiyawadi_1797059481020.jpg',
  undhiyu: '/src/assets/images/undhiyu_surti_claypot_1797059478554.jpg',
  thali: '/src/assets/images/gujarati_thali_hero_1797059478655.jpg',
};

export function RecipeDetailModal({
  recipe,
  cuisineNameGu,
  dishTypeNameGu,
  ingredientsById,
  selectedIngredientIds,
  recommendedSides,
  onClose,
  onAddMissingToShopping,
  onMarkCooked,
  onSelectSideRecipe,
}: RecipeDetailModalProps) {
  useEffect(() => {
    if (!recipe) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [recipe, onClose]);

  if (!recipe) return null;

  const missing = recipe.ingredients
    .filter((ref) => !selectedIngredientIds.has(ref.ingredientId))
    .map((ref) => {
      const ing = ingredientsById.get(ref.ingredientId);
      return {
        ingredientId: ref.ingredientId,
        nameGu: ing ? ing.nameGu : ref.ingredientId,
        unit: ing ? ing.defaultUnit : '',
        quantity: ref.quantityGu,
      };
    });

  const imgSrc = recipe.imageKey ? IMAGE_MAP[recipe.imageKey] : IMAGE_MAP.thali;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-52 sm:h-64 bg-stone-100 overflow-hidden">
          <img
            src={imgSrc}
            alt={recipe.nameGu}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="બંધ કરો"
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] rounded-full bg-white/95 text-zinc-900 flex items-center justify-center hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <div className="flex items-center gap-2 text-xs text-stone-200 mb-1">
              <span>{cuisineNameGu}</span>
              <span aria-hidden="true">·</span>
              <span>{dishTypeNameGu}</span>
              <span aria-hidden="true">·</span>
              <span>{recipe.variantLabelGu}</span>
            </div>
            <h2 id="recipe-modal-title" className="font-display text-2xl font-bold leading-snug">
              {recipe.nameGu}
            </h2>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
            <div className="flex items-center gap-5 text-sm text-zinc-600">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <Clock className="w-4 h-4 text-zinc-500" aria-hidden="true" />
                {recipe.prepMinutes} મિનિટ
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <Users className="w-4 h-4 text-zinc-500" aria-hidden="true" />
                {recipe.servings} વ્યક્તિ
              </span>
            </div>

            <button
              type="button"
              onClick={() => onMarkCooked(recipe)}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Utensils className="w-4 h-4" aria-hidden="true" />
              <span>આજે બનાવી (ઇતિહાસમાં ઉમેરો)</span>
            </button>
          </div>

          <p className="text-sm sm:text-base text-zinc-700 leading-relaxed">
            {recipe.descriptionGu}
          </p>

          {/* Ingredients */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-lg font-semibold text-zinc-900">જરૂરી સામગ્રી</h3>
              {missing.length > 0 && (
                <button
                  type="button"
                  onClick={() => onAddMissingToShopping(missing, recipe.nameGu)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-emerald-700 text-emerald-800 hover:bg-emerald-50 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ખૂટતી {missing.length} સામગ્રી ખરીદીમાં ઉમેરો</span>
                </button>
              )}
            </div>

            <ul className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
              {recipe.ingredients.map((ref) => {
                const ing = ingredientsById.get(ref.ingredientId);
                const haveIt = selectedIngredientIds.has(ref.ingredientId);
                return (
                  <li
                    key={ref.ingredientId}
                    className="px-4 py-3 flex items-center justify-between gap-4 bg-white"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          haveIt
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {haveIt ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-zinc-900 truncate">
                        {ing ? ing.nameGu : ref.ingredientId}
                      </span>
                    </div>
                    <span className="text-xs sm:text-sm text-zinc-600 shrink-0">
                      {ref.quantityGu}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Steps */}
          <section className="space-y-3">
            <h3 className="font-display text-lg font-semibold text-zinc-900">બનાવવાની રીત</h3>
            <ol className="space-y-3">
              {recipe.stepsGu.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3.5 text-sm text-zinc-700 leading-relaxed">
                  <span className="font-mono-tabular text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Recommended Sides */}
          {recommendedSides.length > 0 && (
            <section className="pt-4 border-t border-stone-200 space-y-2.5">
              <h3 className="text-sm font-semibold text-zinc-900">સાથે પીરસવા માટે</h3>
              <div className="flex flex-wrap gap-2">
                {recommendedSides.map((side) => (
                  <button
                    key={side.id}
                    type="button"
                    onClick={() => onSelectSideRecipe(side)}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-sm text-zinc-800 transition-colors"
                  >
                    {side.nameGu}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
