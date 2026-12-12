package com.gharnirasoi.app.data

import android.content.Context
import com.gharnirasoi.app.BuildConfig
import com.gharnirasoi.app.model.IngredientRecord
import com.gharnirasoi.app.model.RecipeRecord
import com.gharnirasoi.app.model.ShoppingListItem
import com.gharnirasoi.app.model.UserKitchenState
import com.gharnirasoi.app.model.UserPreferences
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File

class UserKitchenStore(context: Context) {

    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    private val stateFile = File(context.filesDir, "user_kitchen_state.json")

    fun load(): UserKitchenState {
        return try {
            if (!stateFile.exists()) {
                defaultState()
            } else {
                json.decodeFromString<UserKitchenState>(stateFile.readText())
            }
        } catch (_: Exception) {
            defaultState()
        }
    }

    fun save(state: UserKitchenState) {
        val tmp = File(stateFile.parentFile, "user_kitchen_state.json.tmp")
        tmp.writeText(json.encodeToString(state))
        tmp.renameTo(stateFile)
    }

    private fun defaultState(): UserKitchenState = UserKitchenState(
        selectedIngredientIds = listOf("ing_tameta", "ing_besan_sev", "ing_gol", "ing_singtel"),
        preferences = UserPreferences(
            preferredCuisineId = "all",
            defaultServings = 3,
            remoteBaseUrl = BuildConfig.DEFAULT_CATALOG_BASE_URL
        )
    )

    data class ResolvedShoppingDisplay(
        val item: ShoppingListItem,
        val displayNameGu: String,
        val noteGu: String?
    )

    fun resolveShoppingItem(
        item: ShoppingListItem,
        ingredientsById: Map<String, IngredientRecord>
    ): ResolvedShoppingDisplay {
        val current = ingredientsById[item.ingredientId]
        return when {
            current == null -> ResolvedShoppingDisplay(
                item = item,
                displayNameGu = item.snapshotNameGu,
                noteGu = "નવા કૅટેલોગમાં નથી (જૂની સાચવેલી નોંધ)"
            )
            current.nameGu != item.snapshotNameGu -> ResolvedShoppingDisplay(
                item = item,
                displayNameGu = current.nameGu,
                noteGu = "નામ અપડેટ થયું (પહેલા: ${item.snapshotNameGu})"
            )
            else -> ResolvedShoppingDisplay(
                item = item,
                displayNameGu = current.nameGu,
                noteGu = null
            )
        }
    }

    fun resolveHistoryName(
        recipeId: String,
        snapshotNameGu: String,
        recipesById: Map<String, RecipeRecord>
    ): Pair<String, Boolean> {
        val current = recipesById[recipeId]
        return if (current != null) current.nameGu to false else snapshotNameGu to true
    }
}
