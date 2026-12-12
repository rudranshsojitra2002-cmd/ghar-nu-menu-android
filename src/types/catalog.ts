export interface CatalogManifestFiles {
  categories: string;
  ingredients: string;
  recipes: string;
  menus: string;
}

export interface CatalogManifest {
  schemaVersion: number;
  catalogueVersion: string;
  versionCode: number;
  lastUpdated: string;
  titleGu: string;
  changelog: string[];
  files: CatalogManifestFiles;
  counts?: {
    categories: number;
    ingredients: number;
    recipes: number;
    menus: number;
  };
}

export interface CategoryRecord {
  id: string;
  nameGu: string;
  nameEn: string;
  sortOrder: number;
}

export interface CategoriesPayload {
  schemaVersion: number;
  ingredientGroups: CategoryRecord[];
  dishTypes: CategoryRecord[];
  cuisines: CategoryRecord[];
}

export interface IngredientRecord {
  id: string;
  nameGu: string;
  nameEn: string;
  groupId: string;
  defaultUnit: string;
  isStaple?: boolean;
  previousNamesGu?: string[];
}

export interface IngredientsPayload {
  schemaVersion: number;
  ingredients: IngredientRecord[];
}

export interface RecipeIngredientRef {
  ingredientId: string;
  quantityGu: string;
}

export interface RecipeRecord {
  id: string;
  nameGu: string;
  nameEn: string;
  dishTypeId: string;
  cuisineId: string;
  variantGroupId?: string;
  variantLabelGu: string;
  prepMinutes: number;
  servings: number;
  imageKey?: string;
  descriptionGu: string;
  ingredients: RecipeIngredientRef[];
  stepsGu: string[];
  recommendedSideIds?: string[];
}

export interface RecipesPayload {
  schemaVersion: number;
  recipes: RecipeRecord[];
}

export interface MenuRecord {
  id: string;
  titleGu: string;
  titleEn: string;
  cuisineId: string;
  descriptionGu: string;
  recipeIds: string[];
}

export interface MenusPayload {
  schemaVersion: number;
  menus: MenuRecord[];
}

export interface CachedCatalog {
  manifest: CatalogManifest;
  categories: CategoriesPayload;
  ingredients: IngredientsPayload;
  recipes: RecipesPayload;
  menus: MenusPayload;
  cachedAt: string;
  sourceUrl: string;
}

export interface ShoppingListItem {
  id: string;
  ingredientId: string;
  snapshotNameGu: string;
  snapshotUnit: string;
  quantity: string;
  checked: boolean;
  addedAt: string;
  fromRecipeNameGu?: string;
}

export interface CookedHistoryItem {
  id: string;
  recipeId: string;
  snapshotNameGu: string;
  snapshotVariantGu: string;
  cookedAt: string;
  servings: number;
}

export interface UserPreferences {
  preferredCuisineId: string;
  defaultServings: number;
  remoteBaseUrl: string;
}

export interface UserKitchenState {
  selectedIngredientIds: string[];
  shoppingList: ShoppingListItem[];
  cookedHistory: CookedHistoryItem[];
  preferences: UserPreferences;
}

export type SyncStatusKind =
  | 'idle'
  | 'checking'
  | 'updated'
  | 'up_to_date'
  | 'fallback_cached'
  | 'error_no_cache';

export interface SyncStatus {
  kind: SyncStatusKind;
  headlineGu: string;
  detailGu: string;
  checkedAt?: string;
  sourceUrl?: string;
}
