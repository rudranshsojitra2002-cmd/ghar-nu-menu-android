import type {
  CachedCatalog,
  CategoriesPayload,
  CategoryRecord,
  IngredientRecord,
  IngredientsPayload,
  MenuRecord,
  MenusPayload,
  RecipeRecord,
  RecipesPayload,
  CatalogManifest,
} from '../types/catalog';

export const SUPPORTED_SCHEMA_VERSION = 1;

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: string[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function validateManifest(raw: unknown): ValidationResult<CatalogManifest> {
  const errors: string[] = [];
  if (!isObject(raw)) {
    return {ok: false, errors: ['manifest.json must be a JSON object']};
  }
  if (raw.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion (${String(raw.schemaVersion)}); expected ${SUPPORTED_SCHEMA_VERSION}.`
    );
  }
  if (!isNonEmptyString(raw.catalogueVersion)) {
    errors.push('manifest.catalogueVersion must be a non-empty string.');
  }
  if (!isPositiveNumber(raw.versionCode)) {
    errors.push('manifest.versionCode must be a positive number.');
  }
  if (!isNonEmptyString(raw.lastUpdated)) {
    errors.push('manifest.lastUpdated must be a non-empty ISO timestamp.');
  }
  if (!isNonEmptyString(raw.titleGu)) {
    errors.push('manifest.titleGu must be a non-empty Gujarati string.');
  }
  if (!Array.isArray(raw.changelog)) {
    errors.push('manifest.changelog must be an array of strings.');
  }
  if (!isObject(raw.files)) {
    errors.push('manifest.files object is required.');
  } else {
    for (const key of ['categories', 'ingredients', 'recipes', 'menus'] as const) {
      if (!isNonEmptyString(raw.files[key])) {
        errors.push(`manifest.files.${key} is required.`);
      }
    }
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }
  return {ok: true, data: raw as unknown as CatalogManifest, errors: []};
}

function validateCategoryList(
  list: unknown,
  label: string,
  errors: string[]
): CategoryRecord[] {
  if (!Array.isArray(list) || list.length === 0) {
    errors.push(`${label} must be a non-empty array.`);
    return [];
  }
  const seen = new Set<string>();
  for (const item of list) {
    if (!isObject(item)) {
      errors.push(`${label} contains non-object entry.`);
      continue;
    }
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.nameGu)) {
      errors.push(`${label} entry missing required id or nameGu.`);
      continue;
    }
    if (seen.has(item.id)) {
      errors.push(`${label} contains duplicate id "${item.id}".`);
    }
    seen.add(item.id);
  }
  return list as CategoryRecord[];
}

export function validateCategories(raw: unknown): ValidationResult<CategoriesPayload> {
  const errors: string[] = [];
  if (!isObject(raw)) {
    return {ok: false, errors: ['categories.json must be a JSON object']};
  }
  if (raw.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    errors.push(`categories.schemaVersion must be ${SUPPORTED_SCHEMA_VERSION}.`);
  }
  validateCategoryList(raw.ingredientGroups, 'categories.ingredientGroups', errors);
  validateCategoryList(raw.dishTypes, 'categories.dishTypes', errors);
  validateCategoryList(raw.cuisines, 'categories.cuisines', errors);

  if (errors.length > 0) {
    return {ok: false, errors};
  }
  return {ok: true, data: raw as unknown as CategoriesPayload, errors: []};
}

export function validateIngredients(
  raw: unknown,
  categories?: CategoriesPayload
): ValidationResult<IngredientsPayload> {
  const errors: string[] = [];
  if (!isObject(raw)) {
    return {ok: false, errors: ['ingredients.json must be a JSON object']};
  }
  if (raw.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    errors.push(`ingredients.schemaVersion must be ${SUPPORTED_SCHEMA_VERSION}.`);
  }
  if (!Array.isArray(raw.ingredients) || raw.ingredients.length === 0) {
    errors.push('ingredients.ingredients must be a non-empty array.');
    return {ok: false, errors};
  }

  const validGroups = categories
    ? new Set(categories.ingredientGroups.map((g) => g.id))
    : null;
  const seenIds = new Set<string>();

  for (const item of raw.ingredients as unknown[]) {
    if (!isObject(item)) {
      errors.push('ingredients entry must be an object.');
      continue;
    }
    if (!isNonEmptyString(item.id)) {
      errors.push('Ingredient missing required id.');
      continue;
    }
    if (seenIds.has(item.id)) {
      errors.push(`Duplicate ingredient id "${item.id}".`);
    }
    seenIds.add(item.id);

    if (!isNonEmptyString(item.nameGu)) {
      errors.push(`Ingredient "${item.id}" missing Gujarati name (nameGu).`);
    }
    if (!isNonEmptyString(item.groupId)) {
      errors.push(`Ingredient "${item.id}" missing groupId.`);
    } else if (validGroups && !validGroups.has(item.groupId)) {
      errors.push(`Ingredient "${item.id}" references unknown groupId "${item.groupId}".`);
    }
    if (!isNonEmptyString(item.defaultUnit)) {
      errors.push(`Ingredient "${item.id}" missing defaultUnit.`);
    }
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }
  return {
    ok: true,
    data: {
      schemaVersion: raw.schemaVersion as number,
      ingredients: raw.ingredients as IngredientRecord[],
    },
    errors: [],
  };
}

export function validateRecipes(
  raw: unknown,
  categories?: CategoriesPayload,
  ingredients?: IngredientsPayload
): ValidationResult<RecipesPayload> {
  const errors: string[] = [];
  if (!isObject(raw)) {
    return {ok: false, errors: ['recipes.json must be a JSON object']};
  }
  if (raw.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    errors.push(`recipes.schemaVersion must be ${SUPPORTED_SCHEMA_VERSION}.`);
  }
  if (!Array.isArray(raw.recipes) || raw.recipes.length === 0) {
    errors.push('recipes.recipes must be a non-empty array.');
    return {ok: false, errors};
  }

  const validDishTypes = categories ? new Set(categories.dishTypes.map((d) => d.id)) : null;
  const validCuisines = categories ? new Set(categories.cuisines.map((c) => c.id)) : null;
  const validIngredients = ingredients
    ? new Set(ingredients.ingredients.map((i) => i.id))
    : null;
  const seenIds = new Set<string>();

  for (const item of raw.recipes as unknown[]) {
    if (!isObject(item)) {
      errors.push('Recipe entry must be an object.');
      continue;
    }
    if (!isNonEmptyString(item.id)) {
      errors.push('Recipe missing required id.');
      continue;
    }
    if (seenIds.has(item.id)) {
      errors.push(`Duplicate recipe id "${item.id}".`);
    }
    seenIds.add(item.id);

    if (!isNonEmptyString(item.nameGu)) {
      errors.push(`Recipe "${item.id}" missing Gujarati name (nameGu).`);
    }
    if (!isNonEmptyString(item.dishTypeId)) {
      errors.push(`Recipe "${item.id}" missing dishTypeId.`);
    } else if (validDishTypes && !validDishTypes.has(item.dishTypeId)) {
      errors.push(`Recipe "${item.id}" references unknown dishTypeId "${item.dishTypeId}".`);
    }
    if (!isNonEmptyString(item.cuisineId)) {
      errors.push(`Recipe "${item.id}" missing cuisineId.`);
    } else if (validCuisines && !validCuisines.has(item.cuisineId)) {
      errors.push(`Recipe "${item.id}" references unknown cuisineId "${item.cuisineId}".`);
    }
    if (!Array.isArray(item.ingredients) || item.ingredients.length === 0) {
      errors.push(`Recipe "${item.id}" must include at least 1 ingredient.`);
    } else if (validIngredients) {
      for (const ref of item.ingredients) {
        if (!isObject(ref) || !isNonEmptyString(ref.ingredientId)) {
          errors.push(`Recipe "${item.id}" contains invalid ingredient reference.`);
        } else if (!validIngredients.has(ref.ingredientId)) {
          errors.push(
            `Recipe "${item.id}" references missing ingredient "${ref.ingredientId}".`
          );
        }
      }
    }
    if (!Array.isArray(item.stepsGu) || item.stepsGu.length === 0) {
      errors.push(`Recipe "${item.id}" must include at least 1 cooking step.`);
    }
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }
  return {
    ok: true,
    data: {
      schemaVersion: raw.schemaVersion as number,
      recipes: raw.recipes as RecipeRecord[],
    },
    errors: [],
  };
}

export function validateMenus(
  raw: unknown,
  recipes?: RecipesPayload
): ValidationResult<MenusPayload> {
  const errors: string[] = [];
  if (!isObject(raw)) {
    return {ok: false, errors: ['menus.json must be a JSON object']};
  }
  if (raw.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    errors.push(`menus.schemaVersion must be ${SUPPORTED_SCHEMA_VERSION}.`);
  }
  if (!Array.isArray(raw.menus)) {
    errors.push('menus.menus must be an array.');
    return {ok: false, errors};
  }

  const validRecipes = recipes ? new Set(recipes.recipes.map((r) => r.id)) : null;
  for (const item of raw.menus as unknown[]) {
    if (!isObject(item)) {
      errors.push('Menu entry must be an object.');
      continue;
    }
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.titleGu)) {
      errors.push('Menu entry missing id or titleGu.');
      continue;
    }
    if (!Array.isArray(item.recipeIds) || item.recipeIds.length === 0) {
      errors.push(`Menu "${item.id}" must include recipeIds.`);
    } else if (validRecipes) {
      for (const rId of item.recipeIds) {
        if (typeof rId !== 'string' || !validRecipes.has(rId)) {
          errors.push(`Menu "${item.id}" references missing recipe "${String(rId)}".`);
        }
      }
    }
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }
  return {
    ok: true,
    data: {
      schemaVersion: raw.schemaVersion as number,
      menus: raw.menus as MenuRecord[],
    },
    errors: [],
  };
}

export function validateCompleteCatalog(bundle: {
  manifest: unknown;
  categories: unknown;
  ingredients: unknown;
  recipes: unknown;
  menus: unknown;
  sourceUrl: string;
}): ValidationResult<CachedCatalog> {
  const m = validateManifest(bundle.manifest);
  if (!m.ok || !m.data) {
    return {ok: false, errors: m.errors};
  }
  const c = validateCategories(bundle.categories);
  if (!c.ok || !c.data) {
    return {ok: false, errors: c.errors};
  }
  const i = validateIngredients(bundle.ingredients, c.data);
  if (!i.ok || !i.data) {
    return {ok: false, errors: i.errors};
  }
  const r = validateRecipes(bundle.recipes, c.data, i.data);
  if (!r.ok || !r.data) {
    return {ok: false, errors: r.errors};
  }
  const mn = validateMenus(bundle.menus, r.data);
  if (!mn.ok || !mn.data) {
    return {ok: false, errors: mn.errors};
  }

  return {
    ok: true,
    data: {
      manifest: m.data,
      categories: c.data,
      ingredients: i.data,
      recipes: r.data,
      menus: mn.data,
      cachedAt: new Date().toISOString(),
      sourceUrl: bundle.sourceUrl,
    },
    errors: [],
  };
}
