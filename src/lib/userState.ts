import type {
  CachedCatalog,
  CookedHistoryItem,
  IngredientRecord,
  RecipeRecord,
  ShoppingListItem,
  UserKitchenState,
} from '../types/catalog';
import {DEFAULT_CATALOG_BASE_URL} from './catalogSync';

const USER_STATE_KEY = 'ghar_ni_rasoi_user_state_v1';

export const DEFAULT_USER_STATE: UserKitchenState = {
  selectedIngredientIds: ['ing_tameta', 'ing_besan_sev', 'ing_gol', 'ing_singtel', 'ing_kothmir'],
  shoppingList: [
    {
      id: 'shop_seed_1',
      ingredientId: 'ing_surti_papdi',
      snapshotNameGu: 'સુરતી પાપડી (વાલોળ)',
      snapshotUnit: 'ગ્રામ',
      quantity: '૩૫૦ ગ્રામ',
      checked: false,
      addedAt: '2026-12-11T10:00:00Z',
      fromRecipeNameGu: 'સુરતી ઊંધિયું',
    },
    {
      id: 'shop_seed_2',
      ingredientId: 'ing_ratalu',
      snapshotNameGu: 'રતાળુ',
      snapshotUnit: 'ગ્રામ',
      quantity: '૨૦૦ ગ્રામ',
      checked: false,
      addedAt: '2026-12-11T10:02:00Z',
      fromRecipeNameGu: 'સુરતી ઊંધિયું',
    },
  ],
  cookedHistory: [
    {
      id: 'hist_seed_1',
      recipeId: 'sev-tameta-kathiyawadi',
      snapshotNameGu: 'સેવ ટામેટાનું શાક (કાઠિયાવાડી શૈલી)',
      snapshotVariantGu: 'કાઠિયાવાડી · તીખો લસણિયો સ્વાદ',
      cookedAt: '2026-12-10T19:30:00Z',
      servings: 3,
    },
  ],
  preferences: {
    preferredCuisineId: 'all',
    defaultServings: 3,
    remoteBaseUrl: DEFAULT_CATALOG_BASE_URL,
  },
};

export function loadUserKitchenState(): UserKitchenState {
  try {
    const raw = localStorage.getItem(USER_STATE_KEY);
    if (!raw) return DEFAULT_USER_STATE;
    const parsed = JSON.parse(raw) as Partial<UserKitchenState>;
    return {
      selectedIngredientIds: Array.isArray(parsed.selectedIngredientIds)
        ? parsed.selectedIngredientIds
        : DEFAULT_USER_STATE.selectedIngredientIds,
      shoppingList: Array.isArray(parsed.shoppingList)
        ? parsed.shoppingList
        : DEFAULT_USER_STATE.shoppingList,
      cookedHistory: Array.isArray(parsed.cookedHistory)
        ? parsed.cookedHistory
        : DEFAULT_USER_STATE.cookedHistory,
      preferences: {
        preferredCuisineId: parsed.preferences?.preferredCuisineId || 'all',
        defaultServings: parsed.preferences?.defaultServings || 3,
        remoteBaseUrl: parsed.preferences?.remoteBaseUrl || DEFAULT_CATALOG_BASE_URL,
      },
    };
  } catch {
    return DEFAULT_USER_STATE;
  }
}

export function saveUserKitchenState(state: UserKitchenState): void {
  localStorage.setItem(USER_STATE_KEY, JSON.stringify(state));
}

export interface ResolvedShoppingItem {
  item: ShoppingListItem;
  displayNameGu: string;
  displayUnit: string;
  status: 'active' | 'renamed' | 'removed';
  previousSnapshotGu?: string;
}

/**
 * Resolves a shopping list item against the current catalogue without ever deleting
 * or corrupting user items if the catalogue renamed or removed an ingredient.
 */
export function resolveShoppingListItem(
  item: ShoppingListItem,
  ingredientsById: Map<string, IngredientRecord>
): ResolvedShoppingItem {
  const current = ingredientsById.get(item.ingredientId);
  if (!current) {
    return {
      item,
      displayNameGu: item.snapshotNameGu,
      displayUnit: item.snapshotUnit,
      status: 'removed',
    };
  }
  if (current.nameGu !== item.snapshotNameGu) {
    return {
      item,
      displayNameGu: current.nameGu,
      displayUnit: current.defaultUnit,
      status: 'renamed',
      previousSnapshotGu: item.snapshotNameGu,
    };
  }
  return {
    item,
    displayNameGu: current.nameGu,
    displayUnit: current.defaultUnit,
    status: 'active',
  };
}

export interface ResolvedHistoryItem {
  entry: CookedHistoryItem;
  displayNameGu: string;
  displayVariantGu: string;
  status: 'active' | 'renamed' | 'removed';
  currentRecipe?: RecipeRecord;
}

export function resolveCookedHistoryItem(
  entry: CookedHistoryItem,
  recipesById: Map<string, RecipeRecord>
): ResolvedHistoryItem {
  const current = recipesById.get(entry.recipeId);
  if (!current) {
    return {
      entry,
      displayNameGu: entry.snapshotNameGu,
      displayVariantGu: entry.snapshotVariantGu,
      status: 'removed',
    };
  }
  if (current.nameGu !== entry.snapshotNameGu) {
    return {
      entry,
      displayNameGu: current.nameGu,
      displayVariantGu: current.variantLabelGu,
      status: 'renamed',
      currentRecipe: current,
    };
  }
  return {
    entry,
    displayNameGu: current.nameGu,
    displayVariantGu: current.variantLabelGu,
    status: 'active',
    currentRecipe: current,
  };
}

export function getRecipeMatchScore(
  recipe: RecipeRecord,
  selectedIngredientIds: Set<string>,
  ingredientsById: Map<string, IngredientRecord>
): {
  matchedCount: number;
  totalCount: number;
  missingIngredients: {ingredientId: string; quantityGu: string; nameGu: string; unit: string}[];
} {
  let matchedCount = 0;
  const missingIngredients: {
    ingredientId: string;
    quantityGu: string;
    nameGu: string;
    unit: string;
  }[] = [];

  for (const ref of recipe.ingredients) {
    if (selectedIngredientIds.has(ref.ingredientId)) {
      matchedCount += 1;
    } else {
      const ing = ingredientsById.get(ref.ingredientId);
      missingIngredients.push({
        ingredientId: ref.ingredientId,
        quantityGu: ref.quantityGu,
        nameGu: ing ? ing.nameGu : ref.ingredientId,
        unit: ing ? ing.defaultUnit : '',
      });
    }
  }

  return {
    matchedCount,
    totalCount: recipe.ingredients.length,
    missingIngredients,
  };
}

export function getCatalogIndexes(catalog: CachedCatalog) {
  const ingredientsById = new Map<string, IngredientRecord>();
  for (const ing of catalog.ingredients.ingredients) {
    ingredientsById.set(ing.id, ing);
  }
  const recipesById = new Map<string, RecipeRecord>();
  for (const rec of catalog.recipes.recipes) {
    recipesById.set(rec.id, rec);
  }
  const cuisinesById = new Map(catalog.categories.cuisines.map((c) => [c.id, c]));
  const dishTypesById = new Map(catalog.categories.dishTypes.map((d) => [d.id, d]));
  const groupsById = new Map(catalog.categories.ingredientGroups.map((g) => [g.id, g]));

  return {ingredientsById, recipesById, cuisinesById, dishTypesById, groupsById};
}
