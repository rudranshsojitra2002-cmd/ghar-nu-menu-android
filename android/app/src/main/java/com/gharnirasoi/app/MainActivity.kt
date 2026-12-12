package com.gharnirasoi.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.RestaurantMenu
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.gharnirasoi.app.data.RemoteCatalogRepository
import com.gharnirasoi.app.data.UserKitchenStore
import com.gharnirasoi.app.model.CachedCatalog
import com.gharnirasoi.app.model.CookedHistoryItem
import com.gharnirasoi.app.model.RecipeRecord
import com.gharnirasoi.app.model.ShoppingListItem
import com.gharnirasoi.app.model.SyncStatus
import com.gharnirasoi.app.model.SyncStatusKind
import com.gharnirasoi.app.model.UserKitchenState
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

private val AppColorScheme = lightColorScheme(
    primary = Color(0xFF166534),
    onPrimary = Color.White,
    background = Color(0xFFF9F9F8),
    surface = Color.White,
    onBackground = Color(0xFF18181B),
    onSurface = Color(0xFF18181B)
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val repository = RemoteCatalogRepository(applicationContext)
        val userStore = UserKitchenStore(applicationContext)

        setContent {
            MaterialTheme(colorScheme = AppColorScheme) {
                GharNiRasoiApp(repository = repository, userStore = userStore)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GharNiRasoiApp(
    repository: RemoteCatalogRepository,
    userStore: UserKitchenStore
) {
    val scope = rememberCoroutineScope()
    var userState by remember { mutableStateOf(userStore.load()) }
    var catalog by remember { mutableStateOf<CachedCatalog?>(null) }
    var syncStatus by remember { mutableStateOf(SyncStatus()) }
    var isRefreshing by remember { mutableStateOf(false) }
    var activeTab by remember { mutableIntStateOf(0) }
    var activeRecipe by remember { mutableStateOf<RecipeRecord?>(null) }

    fun updateUserState(transform: (UserKitchenState) -> UserKitchenState) {
        val next = transform(userState)
        userState = next
        userStore.save(next)
    }

    fun refreshCatalog(forceSameVersion: Boolean = false, urlOverride: String? = null) {
        if (isRefreshing) return
        scope.launch {
            isRefreshing = true
            syncStatus = SyncStatus(
                kind = SyncStatusKind.CHECKING,
                headlineGu = "નવી યાદી તપાસે છે...",
                detailGu = ""
            )
            val targetUrl = urlOverride ?: userState.preferences.remoteBaseUrl
            val result = repository.syncRemoteCatalog(
                rawBaseUrl = targetUrl,
                forceApplySameVersion = forceSameVersion
            )
            if (result.catalog != null) {
                catalog = result.catalog
            }
            syncStatus = result.status
            isRefreshing = false
        }
    }

    LaunchedEffect(Unit) {
        catalog = repository.loadInitialCachedOrSeed()
        refreshCatalog(forceSameVersion = false)
    }

    val openShoppingCount = userState.shoppingList.count { !it.checked }

    Scaffold(
        containerColor = Color(0xFFF9F9F8),
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White),
                title = {
                    Text(
                        text = "ઘરની રસોઈ",
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                },
                actions = {
                    TextButton(
                        onClick = { refreshCatalog(forceSameVersion = true) },
                        enabled = !isRefreshing
                    ) {
                        if (isRefreshing) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                strokeWidth = 2.dp
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Default.Refresh,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("યાદી refresh કરો", maxLines = 1)
                    }
                }
            )
        },
        bottomBar = {
            NavigationBar(containerColor = Color.White) {
                NavigationBarItem(
                    selected = activeTab == 0,
                    onClick = { activeTab = 0 },
                    icon = { Icon(Icons.Default.RestaurantMenu, contentDescription = null) },
                    label = { Text("રસોઈ") }
                )
                NavigationBarItem(
                    selected = activeTab == 1,
                    onClick = { activeTab = 1 },
                    icon = { Icon(Icons.Default.ShoppingCart, contentDescription = null) },
                    label = { Text("ખરીદી ($openShoppingCount)") }
                )
                NavigationBarItem(
                    selected = activeTab == 2,
                    onClick = { activeTab = 2 },
                    icon = { Icon(Icons.Default.History, contentDescription = null) },
                    label = { Text("ઇતિહાસ") }
                )
                NavigationBarItem(
                    selected = activeTab == 3,
                    onClick = { activeTab = 3 },
                    icon = { Icon(Icons.Default.Settings, contentDescription = null) },
                    label = { Text("કૅટેલોગ") }
                )
            }
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            if (syncStatus.kind != SyncStatusKind.IDLE) {
                StatusBanner(status = syncStatus, version = catalog?.manifest?.catalogueVersion)
            }

            val currentCatalog = catalog
            if (currentCatalog == null) {
                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(syncStatus.headlineGu.ifBlank { "કૅટેલોગ લોડ થઈ રહ્યો છે..." })
                        Spacer(modifier = Modifier.height(12.dp))
                        Button(onClick = { refreshCatalog(forceSameVersion = true) }) {
                            Text("યાદી refresh કરો")
                        }
                    }
                }
            } else {
                when (activeTab) {
                    0 -> RecipesAndPantryScreen(
                        catalog = currentCatalog,
                        selectedIngredientIds = userState.selectedIngredientIds.toSet(),
                        onToggleIngredient = { ingId ->
                            updateUserState { state ->
                                val nextIds = if (ingId in state.selectedIngredientIds) {
                                    state.selectedIngredientIds - ingId
                                } else {
                                    state.selectedIngredientIds + ingId
                                }
                                state.copy(selectedIngredientIds = nextIds)
                            }
                        },
                        onOpenRecipe = { activeRecipe = it }
                    )

                    1 -> ShoppingListScreen(
                        catalog = currentCatalog,
                        userStore = userStore,
                        shoppingList = userState.shoppingList,
                        onToggleChecked = { itemId ->
                            updateUserState { state ->
                                state.copy(
                                    shoppingList = state.shoppingList.map {
                                        if (it.id == itemId) it.copy(checked = !it.checked) else it
                                    }
                                )
                            }
                        },
                        onRemoveItem = { itemId ->
                            updateUserState { state ->
                                state.copy(shoppingList = state.shoppingList.filterNot { it.id == itemId })
                            }
                        },
                        onAddIngredient = { ingId, nameGu, unit ->
                            updateUserState { state ->
                                if (state.shoppingList.any { it.ingredientId == ingId }) {
                                    state
                                } else {
                                    val newItem = ShoppingListItem(
                                        id = UUID.randomUUID().toString(),
                                        ingredientId = ingId,
                                        snapshotNameGu = nameGu,
                                        snapshotUnit = unit,
                                        quantity = "૧ $unit",
                                        checked = false,
                                        addedAt = nowIso()
                                    )
                                    state.copy(shoppingList = listOf(newItem) + state.shoppingList)
                                }
                            }
                        }
                    )

                    2 -> HistoryScreen(
                        catalog = currentCatalog,
                        userStore = userStore,
                        history = userState.cookedHistory,
                        onOpenRecipe = { activeRecipe = it }
                    )

                    3 -> CatalogSettingsScreen(
                        catalog = currentCatalog,
                        remoteBaseUrl = userState.preferences.remoteBaseUrl,
                        syncStatus = syncStatus,
                        onSaveAndRefresh = { newUrl ->
                            val clean = repository.normalizeBaseUrl(newUrl)
                            updateUserState { state ->
                                state.copy(preferences = state.preferences.copy(remoteBaseUrl = clean))
                            }
                            refreshCatalog(forceSameVersion = true, urlOverride = clean)
                        }
                    )
                }
            }
        }
    }

    val openRecipe = activeRecipe
    val activeCat = catalog
    if (openRecipe != null && activeCat != null) {
        RecipeDetailDialog(
            recipe = openRecipe,
            catalog = activeCat,
            selectedIngredientIds = userState.selectedIngredientIds.toSet(),
            onDismiss = { activeRecipe = null },
            onAddMissingToShopping = { missing ->
                updateUserState { state ->
                    val existing = state.shoppingList.map { it.ingredientId }.toSet()
                    val additions = missing
                        .filterNot { it.first in existing }
                        .map { (ingId, nameGu, unit, qty) ->
                            ShoppingListItem(
                                id = UUID.randomUUID().toString(),
                                ingredientId = ingId,
                                snapshotNameGu = nameGu,
                                snapshotUnit = unit,
                                quantity = qty,
                                checked = false,
                                addedAt = nowIso(),
                                fromRecipeNameGu = openRecipe.nameGu
                            )
                        }
                    state.copy(shoppingList = additions + state.shoppingList)
                }
                activeRecipe = null
                activeTab = 1
            },
            onMarkCooked = { recipe ->
                updateUserState { state ->
                    val entry = CookedHistoryItem(
                        id = UUID.randomUUID().toString(),
                        recipeId = recipe.id,
                        snapshotNameGu = recipe.nameGu,
                        snapshotVariantGu = recipe.variantLabelGu,
                        cookedAt = nowIso(),
                        servings = state.preferences.defaultServings
                    )
                    state.copy(cookedHistory = listOf(entry) + state.cookedHistory)
                }
                activeRecipe = null
                activeTab = 2
            }
        )
    }
}

@Composable
private fun StatusBanner(status: SyncStatus, version: String?) {
    val isFallback = status.kind == SyncStatusKind.FALLBACK_CACHED
    val isError = status.kind == SyncStatusKind.ERROR_NO_CACHE
    val bgColor = when {
        isFallback -> Color(0xFFFEF3C7)
        isError -> Color(0xFFFEE2E2)
        status.kind == SyncStatusKind.UPDATED -> Color(0xFFDCFCE7)
        else -> Color(0xFFF4F4F5)
    }
    val textColor = when {
        isFallback -> Color(0xFF78350F)
        isError -> Color(0xFF7F1D1D)
        status.kind == SyncStatusKind.UPDATED -> Color(0xFF14532D)
        else -> Color(0xFF27272A)
    }

    Surface(color = bgColor, modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (isFallback || isError) {
                Icon(
                    imageVector = Icons.Default.Warning,
                    contentDescription = null,
                    tint = textColor,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = status.headlineGu,
                    color = textColor,
                    style = MaterialTheme.typography.bodySmall,
                    fontWeight = FontWeight.SemiBold
                )
                if (status.detailGu.isNotBlank()) {
                    Text(
                        text = status.detailGu,
                        color = textColor.copy(alpha = 0.85f),
                        style = MaterialTheme.typography.labelSmall,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            if (!version.isNullOrBlank()) {
                Text(
                    text = "v$version",
                    color = textColor,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Medium
                )
            }
        }
    }
}

@Composable
private fun RecipesAndPantryScreen(
    catalog: CachedCatalog,
    selectedIngredientIds: Set<String>,
    onToggleIngredient: (String) -> Unit,
    onOpenRecipe: (RecipeRecord) -> Unit
) {
    var query by remember { mutableStateOf("") }
    var selectedCuisine by remember { mutableStateOf("all") }
    var showIngredientsPane by remember { mutableStateOf(false) }

    val ingredientsById = remember(catalog) {
        catalog.ingredients.ingredients.associateBy { it.id }
    }
    val cuisinesById = remember(catalog) {
        catalog.categories.cuisines.associateBy { it.id }
    }

    val filteredRecipes = remember(catalog, query, selectedCuisine, selectedIngredientIds) {
        val q = query.trim().lowercase()
        catalog.recipes.recipes
            .filter { r ->
                (selectedCuisine == "all" || r.cuisineId == selectedCuisine) &&
                    (q.isEmpty() ||
                        r.nameGu.lowercase().contains(q) ||
                        r.nameEn.lowercase().contains(q) ||
                        r.descriptionGu.lowercase().contains(q))
            }
            .sortedByDescending { r ->
                val total = r.ingredients.size.coerceAtLeast(1)
                val have = r.ingredients.count { it.ingredientId in selectedIngredientIds }
                have.toFloat() / total.toFloat()
            }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { Spacer(modifier = Modifier.height(4.dp)) }

        item {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("વાનગી અથવા સામગ્રી શોધો...") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                FilterChip(
                    selected = showIngredientsPane,
                    onClick = { showIngredientsPane = !showIngredientsPane },
                    label = { Text("ઘરની સામગ્રી (${selectedIngredientIds.size})") }
                )
                FilterChip(
                    selected = selectedCuisine == "all",
                    onClick = { selectedCuisine = "all" },
                    label = { Text("બધી શૈલી") }
                )
                catalog.categories.cuisines.take(4).forEach { cuisine ->
                    FilterChip(
                        selected = selectedCuisine == cuisine.id,
                        onClick = { selectedCuisine = cuisine.id },
                        label = { Text(cuisine.nameGu) }
                    )
                }
            }
        }

        if (showIngredientsPane) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(
                            text = "ઘરમાં ઉપલબ્ધ સામગ્રી પસંદ કરો",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        catalog.ingredients.ingredients.forEach { ing ->
                            val checked = ing.id in selectedIngredientIds
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onToggleIngredient(ing.id) }
                                    .padding(vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Checkbox(
                                    checked = checked,
                                    onCheckedChange = { onToggleIngredient(ing.id) }
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = "${ing.nameGu} (${ing.defaultUnit})",
                                    style = MaterialTheme.typography.bodyMedium
                                )
                            }
                        }
                    }
                }
            }
        }

        items(filteredRecipes, key = { it.id }) { recipe ->
            val haveCount = recipe.ingredients.count { it.ingredientId in selectedIngredientIds }
            val totalCount = recipe.ingredients.size
            val cuisineName = cuisinesById[recipe.cuisineId]?.nameGu ?: recipe.cuisineId

            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpenRecipe(recipe) }
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "$cuisineName · ${recipe.prepMinutes} મિનિટ · ${recipe.servings} વ્યક્તિ",
                        style = MaterialTheme.typography.labelSmall,
                        color = Color(0xFF52525B)
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = recipe.nameGu,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = recipe.descriptionGu,
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFF52525B),
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    val missingNames = recipe.ingredients
                        .filterNot { it.ingredientId in selectedIngredientIds }
                        .take(2)
                        .map { ingredientsById[it.ingredientId]?.nameGu ?: it.ingredientId }
                    Text(
                        text = if (haveCount == totalCount) {
                            "બધી $totalCount સામગ્રી ઘરે છે"
                        } else {
                            "$haveCount/$totalCount સામગ્રી છે · ખૂટે: ${missingNames.joinToString(", ")}"
                        },
                        style = MaterialTheme.typography.labelMedium,
                        color = if (haveCount == totalCount) Color(0xFF166534) else Color(0xFF3F3F46),
                        fontWeight = FontWeight.Medium
                    )
                }
            }
        }

        item { Spacer(modifier = Modifier.height(16.dp)) }
    }
}

@Composable
private fun ShoppingListScreen(
    catalog: CachedCatalog,
    userStore: UserKitchenStore,
    shoppingList: List<ShoppingListItem>,
    onToggleChecked: (String) -> Unit,
    onRemoveItem: (String) -> Unit,
    onAddIngredient: (String, String, String) -> Unit
) {
    val ingredientsById = remember(catalog) {
        catalog.ingredients.ingredients.associateBy { it.id }
    }
    var showPicker by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "ખરીદીની યાદી",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
                OutlinedButton(onClick = { showPicker = !showPicker }) {
                    Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("સામગ્રી ઉમેરો")
                }
            }
        }

        if (showPicker) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        catalog.ingredients.ingredients.take(12).forEach { ing ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        onAddIngredient(ing.id, ing.nameGu, ing.defaultUnit)
                                        showPicker = false
                                    }
                                    .padding(vertical = 8.dp),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(ing.nameGu, style = MaterialTheme.typography.bodyMedium)
                                Text(ing.defaultUnit, style = MaterialTheme.typography.labelSmall)
                            }
                            HorizontalDivider(color = Color(0xFFF4F4F5))
                        }
                    }
                }
            }
        }

        if (shoppingList.isEmpty()) {
            item {
                Card(colors = CardDefaults.cardColors(containerColor = Color.White)) {
                    Text(
                        text = "ખરીદીની યાદી ખાલી છે. વાનગીમાંથી ખૂટતી સામગ્રી ઉમેરી શકો છો.",
                        modifier = Modifier.padding(20.dp),
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            }
        } else {
            items(shoppingList, key = { it.id }) { item ->
                val resolved = userStore.resolveShoppingItem(item, ingredientsById)
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onToggleChecked(item.id) }
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Checkbox(
                            checked = item.checked,
                            onCheckedChange = { onToggleChecked(item.id) }
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = resolved.displayNameGu,
                                style = MaterialTheme.typography.bodyLarge,
                                textDecoration = if (item.checked) TextDecoration.LineThrough else null
                            )
                            val sub = listOfNotNull(item.quantity, resolved.noteGu).joinToString(" · ")
                            Text(
                                text = sub,
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFF52525B)
                            )
                        }
                        IconButton(onClick = { onRemoveItem(item.id) }) {
                            Icon(Icons.Default.Delete, contentDescription = "દૂર કરો")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun HistoryScreen(
    catalog: CachedCatalog,
    userStore: UserKitchenStore,
    history: List<CookedHistoryItem>,
    onOpenRecipe: (RecipeRecord) -> Unit
) {
    val recipesById = remember(catalog) { catalog.recipes.recipes.associateBy { it.id } }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Text(
                text = "બનાવેલી વાનગીનો ઇતિહાસ",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold
            )
        }

        if (history.isEmpty()) {
            item {
                Card(colors = CardDefaults.cardColors(containerColor = Color.White)) {
                    Text(
                        text = "કોઈ વાનગીની રીત ખોલીને “આજે બનાવી” દબાવો.",
                        modifier = Modifier.padding(20.dp)
                    )
                }
            }
        } else {
            items(history, key = { it.id }) { entry ->
                val (displayName, isRemoved) = userStore.resolveHistoryName(
                    entry.recipeId,
                    entry.snapshotNameGu,
                    recipesById
                )
                val recipeObj = recipesById[entry.recipeId]
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(enabled = recipeObj != null) {
                            if (recipeObj != null) onOpenRecipe(recipeObj)
                        }
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(
                            text = displayName,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                        val note = if (isRemoved) " · જૂનો ઇતિહાસ સુરક્ષિત" else ""
                        Text(
                            text = "${entry.snapshotVariantGu} · ${entry.servings} વ્યક્તિ$note",
                            style = MaterialTheme.typography.labelSmall,
                            color = Color(0xFF52525B)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun CatalogSettingsScreen(
    catalog: CachedCatalog,
    remoteBaseUrl: String,
    syncStatus: SyncStatus,
    onSaveAndRefresh: (String) -> Unit
) {
    var urlInput by remember(remoteBaseUrl) { mutableStateOf(remoteBaseUrl) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = "રિમોટ GitHub કૅટેલોગ",
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold
        )

        Card(colors = CardDefaults.cardColors(containerColor = Color.White)) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = catalog.manifest.titleGu,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = "વર્ઝન: v${catalog.manifest.catalogueVersion} (build ${catalog.manifest.versionCode}) · સ્કીમા v${catalog.manifest.schemaVersion}",
                    style = MaterialTheme.typography.bodySmall
                )
                Text(
                    text = "સામગ્રી: ${catalog.ingredients.ingredients.size} · વાનગીઓ: ${catalog.recipes.recipes.size} · મેનુ: ${catalog.menus.menus.size}",
                    style = MaterialTheme.typography.bodySmall
                )
                if (catalog.manifest.changelog.isNotEmpty()) {
                    HorizontalDivider(modifier = Modifier.padding(vertical = 6.dp))
                    catalog.manifest.changelog.forEach { note ->
                        Text("• $note", style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = Color.White)) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = "પબ્લિક GitHub Raw URL (HTTPS)",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                OutlinedTextField(
                    value = urlInput,
                    onValueChange = { urlInput = it },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true
                )
                Button(
                    onClick = { onSaveAndRefresh(urlInput) },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF166534)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("URL સાચવો અને યાદી refresh કરો")
                }
                if (syncStatus.headlineGu.isNotBlank()) {
                    Text(
                        text = "${syncStatus.headlineGu} — ${syncStatus.detailGu}",
                        style = MaterialTheme.typography.labelSmall,
                        color = Color(0xFF52525B)
                    )
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFF4F4F5))) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = "સુરક્ષા અને અપડેટ માહિતી",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = "• આ APKમાં કોઈ GitHub Personal Access Token કે પાસવર્ડ રાખેલો નથી.\n• ફક્ત catalog/*.json બદલવાથી APK ફરી બિલ્ડ કરવો પડતો નથી.\n• એપ શરૂ થાય અથવા “યાદી refresh કરો” દબાવો ત્યારે જ નવી યાદી તપાસાય છે.",
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }
    }
}

@Composable
private fun RecipeDetailDialog(
    recipe: RecipeRecord,
    catalog: CachedCatalog,
    selectedIngredientIds: Set<String>,
    onDismiss: () -> Unit,
    onAddMissingToShopping: (List<Quadruple>) -> Unit,
    onMarkCooked: (RecipeRecord) -> Unit
) {
    val ingredientsById = remember(catalog) { catalog.ingredients.ingredients.associateBy { it.id } }
    val missing = recipe.ingredients
        .filterNot { it.ingredientId in selectedIngredientIds }
        .map { ref ->
            val ing = ingredientsById[ref.ingredientId]
            Quadruple(
                ref.ingredientId,
                ing?.nameGu ?: ref.ingredientId,
                ing?.defaultUnit ?: "",
                ref.quantityGu
            )
        }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = Color.White,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = recipe.nameGu,
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "${recipe.variantLabelGu} · ${recipe.prepMinutes} મિનિટ · ${recipe.servings} વ્યક્તિ",
                    style = MaterialTheme.typography.labelSmall,
                    color = Color(0xFF52525B)
                )
                Text(text = recipe.descriptionGu, style = MaterialTheme.typography.bodyMedium)

                HorizontalDivider()
                Text("જરૂરી સામગ્રી", fontWeight = FontWeight.SemiBold)
                recipe.ingredients.forEach { ref ->
                    val ing = ingredientsById[ref.ingredientId]
                    val haveIt = ref.ingredientId in selectedIngredientIds
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = if (haveIt) Icons.Default.Check else Icons.Default.Add,
                                contentDescription = null,
                                tint = if (haveIt) Color(0xFF166534) else Color(0xFFB45309),
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(ing?.nameGu ?: ref.ingredientId, style = MaterialTheme.typography.bodySmall)
                        }
                        Text(
                            text = ref.quantityGu,
                            style = MaterialTheme.typography.labelSmall,
                            color = Color(0xFF52525B)
                        )
                    }
                }

                if (missing.isNotEmpty()) {
                    OutlinedButton(
                        onClick = { onAddMissingToShopping(missing) },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("ખૂટતી ${missing.size} સામગ્રી ખરીદીમાં ઉમેરો")
                    }
                }

                HorizontalDivider()
                Text("બનાવવાની રીત", fontWeight = FontWeight.SemiBold)
                recipe.stepsGu.forEachIndexed { idx, step ->
                    Text(
                        text = "${idx + 1}. $step",
                        style = MaterialTheme.typography.bodySmall
                    )
                }

                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(onClick = onDismiss, modifier = Modifier.weight(1f)) {
                        Text("બંધ કરો")
                    }
                    Button(
                        onClick = { onMarkCooked(recipe) },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF166534)),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("આજે બનાવી")
                    }
                }
            }
        }
    }
}

private data class Quadruple(
    val first: String,
    val second: String,
    val third: String,
    val fourth: String
)

private fun nowIso(): String =
    SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).format(Date())
