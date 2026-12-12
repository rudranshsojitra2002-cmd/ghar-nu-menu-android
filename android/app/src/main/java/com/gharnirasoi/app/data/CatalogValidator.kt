package com.gharnirasoi.app.data

import com.gharnirasoi.app.model.CachedCatalog
import com.gharnirasoi.app.model.CatalogManifest
import com.gharnirasoi.app.model.CategoriesPayload
import com.gharnirasoi.app.model.IngredientsPayload
import com.gharnirasoi.app.model.MenusPayload
import com.gharnirasoi.app.model.RecipesPayload

object CatalogValidator {
    const val SUPPORTED_SCHEMA_VERSION = 1

    sealed interface Result<out T> {
        data class Valid<T>(val data: T) : Result<T>
        data class Invalid(val errors: List<String>) : Result<Nothing>
    }

    fun validateManifest(manifest: CatalogManifest): Result<CatalogManifest> {
        val errors = mutableListOf<String>()
        if (manifest.schemaVersion != SUPPORTED_SCHEMA_VERSION) {
            errors.add("Unsupported schemaVersion ${manifest.schemaVersion}")
        }
        if (manifest.catalogueVersion.isBlank()) {
            errors.add("catalogueVersion is blank")
        }
        if (manifest.versionCode <= 0) {
            errors.add("versionCode must be > 0")
        }
        if (manifest.titleGu.isBlank()) {
            errors.add("titleGu is blank")
        }
        val requiredKeys = listOf("categories", "ingredients", "recipes", "menus")
        for (key in requiredKeys) {
            if (manifest.files[key].isNullOrBlank()) {
                errors.add("manifest.files.$key missing")
            }
        }
        return if (errors.isEmpty()) Result.Valid(manifest) else Result.Invalid(errors)
    }

    fun validateBundle(
        manifest: CatalogManifest,
        categories: CategoriesPayload,
        ingredients: IngredientsPayload,
        recipes: RecipesPayload,
        menus: MenusPayload,
        sourceUrl: String
    ): Result<CachedCatalog> {
        val errors = mutableListOf<String>()

        when (val mRes = validateManifest(manifest)) {
            is Result.Invalid -> errors.addAll(mRes.errors)
            is Result.Valid -> Unit
        }

        if (categories.schemaVersion != SUPPORTED_SCHEMA_VERSION) {
            errors.add("categories.schemaVersion invalid")
        }
        if (categories.ingredientGroups.isEmpty() ||
            categories.dishTypes.isEmpty() ||
            categories.cuisines.isEmpty()
        ) {
            errors.add("categories lists must be non-empty")
        }

        if (ingredients.schemaVersion != SUPPORTED_SCHEMA_VERSION ||
            ingredients.ingredients.isEmpty()
        ) {
            errors.add("ingredients must be non-empty and schemaVersion=$SUPPORTED_SCHEMA_VERSION")
        }

        val groupIds = categories.ingredientGroups.map { it.id }.toSet()
        val seenIngIds = mutableSetOf<String>()
        for (ing in ingredients.ingredients) {
            if (ing.id.isBlank() || ing.nameGu.isBlank()) {
                errors.add("Ingredient missing id or nameGu")
            }
            if (!seenIngIds.add(ing.id)) {
                errors.add("Duplicate ingredient id ${ing.id}")
            }
            if (ing.groupId !in groupIds) {
                errors.add("Ingredient ${ing.id} unknown groupId ${ing.groupId}")
            }
        }

        if (recipes.schemaVersion != SUPPORTED_SCHEMA_VERSION || recipes.recipes.isEmpty()) {
            errors.add("recipes must be non-empty and schemaVersion=$SUPPORTED_SCHEMA_VERSION")
        }

        val dishTypeIds = categories.dishTypes.map { it.id }.toSet()
        val cuisineIds = categories.cuisines.map { it.id }.toSet()
        val seenRecipeIds = mutableSetOf<String>()
        for (rec in recipes.recipes) {
            if (rec.id.isBlank() || rec.nameGu.isBlank()) {
                errors.add("Recipe missing id or nameGu")
            }
            if (!seenRecipeIds.add(rec.id)) {
                errors.add("Duplicate recipe id ${rec.id}")
            }
            if (rec.dishTypeId !in dishTypeIds) {
                errors.add("Recipe ${rec.id} unknown dishTypeId ${rec.dishTypeId}")
            }
            if (rec.cuisineId !in cuisineIds) {
                errors.add("Recipe ${rec.id} unknown cuisineId ${rec.cuisineId}")
            }
            if (rec.ingredients.isEmpty() || rec.stepsGu.isEmpty()) {
                errors.add("Recipe ${rec.id} must have ingredients and steps")
            }
            for (ref in rec.ingredients) {
                if (ref.ingredientId !in seenIngIds) {
                    errors.add("Recipe ${rec.id} unknown ingredient ${ref.ingredientId}")
                }
            }
        }

        if (menus.schemaVersion != SUPPORTED_SCHEMA_VERSION) {
            errors.add("menus.schemaVersion invalid")
        }
        for (menu in menus.menus) {
            for (rid in menu.recipeIds) {
                if (rid !in seenRecipeIds) {
                    errors.add("Menu ${menu.id} unknown recipe $rid")
                }
            }
        }

        return if (errors.isEmpty()) {
            Result.Valid(
                CachedCatalog(
                    manifest = manifest,
                    categories = categories,
                    ingredients = ingredients,
                    recipes = recipes,
                    menus = menus,
                    sourceUrl = sourceUrl
                )
            )
        } else {
            Result.Invalid(errors)
        }
    }
}
