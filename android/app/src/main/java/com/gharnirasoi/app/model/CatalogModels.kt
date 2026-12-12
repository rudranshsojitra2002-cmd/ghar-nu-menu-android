package com.gharnirasoi.app.model

import kotlinx.serialization.Serializable

@Serializable
data class CatalogManifest(
    val schemaVersion: Int,
    val catalogueVersion: String,
    val versionCode: Int,
    val lastUpdated: String,
    val titleGu: String,
    val changelog: List<String> = emptyList(),
    val files: Map<String, String> = emptyMap(),
    val counts: Map<String, Int>? = null
)

@Serializable
data class CategoryRecord(
    val id: String,
    val nameGu: String,
    val nameEn: String = "",
    val sortOrder: Int = 0
)

@Serializable
data class CategoriesPayload(
    val schemaVersion: Int,
    val ingredientGroups: List<CategoryRecord> = emptyList(),
    val dishTypes: List<CategoryRecord> = emptyList(),
    val cuisines: List<CategoryRecord> = emptyList()
)

@Serializable
data class IngredientRecord(
    val id: String,
    val nameGu: String,
    val nameEn: String = "",
    val groupId: String,
    val defaultUnit: String,
    val isStaple: Boolean = false,
    val previousNamesGu: List<String> = emptyList()
)

@Serializable
data class IngredientsPayload(
    val schemaVersion: Int,
    val ingredients: List<IngredientRecord> = emptyList()
)

@Serializable
data class RecipeIngredientRef(
    val ingredientId: String,
    val quantityGu: String
)

@Serializable
data class RecipeRecord(
    val id: String,
    val nameGu: String,
    val nameEn: String = "",
    val dishTypeId: String,
    val cuisineId: String,
    val variantGroupId: String? = null,
    val variantLabelGu: String = "",
    val prepMinutes: Int = 20,
    val servings: Int = 3,
    val imageKey: String? = null,
    val descriptionGu: String = "",
    val ingredients: List<RecipeIngredientRef> = emptyList(),
    val stepsGu: List<String> = emptyList(),
    val recommendedSideIds: List<String> = emptyList()
)

@Serializable
data class RecipesPayload(
    val schemaVersion: Int,
    val recipes: List<RecipeRecord> = emptyList()
)

@Serializable
data class MenuRecord(
    val id: String,
    val titleGu: String,
    val titleEn: String = "",
    val cuisineId: String,
    val descriptionGu: String = "",
    val recipeIds: List<String> = emptyList()
)

@Serializable
data class MenusPayload(
    val schemaVersion: Int,
    val menus: List<MenuRecord> = emptyList()
)

data class CachedCatalog(
    val manifest: CatalogManifest,
    val categories: CategoriesPayload,
    val ingredients: IngredientsPayload,
    val recipes: RecipesPayload,
    val menus: MenusPayload,
    val sourceUrl: String
)

@Serializable
data class ShoppingListItem(
    val id: String,
    val ingredientId: String,
    val snapshotNameGu: String,
    val snapshotUnit: String,
    val quantity: String,
    val checked: Boolean = false,
    val addedAt: String,
    val fromRecipeNameGu: String? = null
)

@Serializable
data class CookedHistoryItem(
    val id: String,
    val recipeId: String,
    val snapshotNameGu: String,
    val snapshotVariantGu: String = "",
    val cookedAt: String,
    val servings: Int = 3
)

@Serializable
data class UserPreferences(
    val preferredCuisineId: String = "all",
    val defaultServings: Int = 3,
    val remoteBaseUrl: String
)

@Serializable
data class UserKitchenState(
    val selectedIngredientIds: List<String> = emptyList(),
    val shoppingList: List<ShoppingListItem> = emptyList(),
    val cookedHistory: List<CookedHistoryItem> = emptyList(),
    val preferences: UserPreferences
)

enum class SyncStatusKind {
    IDLE,
    CHECKING,
    UPDATED,
    UP_TO_DATE,
    FALLBACK_CACHED,
    ERROR_NO_CACHE
}

data class SyncStatus(
    val kind: SyncStatusKind = SyncStatusKind.IDLE,
    val headlineGu: String = "",
    val detailGu: String = ""
)
