import {useCallback, useEffect, useMemo, useState} from 'react';
import {CatalogManagerView} from './components/CatalogManagerView';
import {CookedHistoryView} from './components/CookedHistoryView';
import {KitchenExplorer} from './components/KitchenExplorer';
import {RecipeDetailModal} from './components/RecipeDetailModal';
import {ShoppingListView} from './components/ShoppingListView';
import {StatusStrip} from './components/StatusStrip';
import {TopBar, type AppTab} from './components/TopBar';
import {
  DEFAULT_CATALOG_BASE_URL,
  loadCachedCatalog,
  normalizeCatalogBaseUrl,
  saveCachedCatalog,
  syncRemoteCatalog,
} from './lib/catalogSync';
import {validateCompleteCatalog} from './lib/catalogValidator';
import {
  getCatalogIndexes,
  loadUserKitchenState,
  saveUserKitchenState,
} from './lib/userState';
import type {
  CachedCatalog,
  RecipeRecord,
  SyncStatus,
  UserKitchenState,
  UserPreferences,
} from './types/catalog';

export default function App() {
  const [userState, setUserState] = useState<UserKitchenState>(() => loadUserKitchenState());
  const [catalog, setCatalog] = useState<CachedCatalog | null>(() => loadCachedCatalog());
  const [activeTab, setActiveTab] = useState<AppTab>('kitchen');
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeRecord | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    kind: 'idle',
    headlineGu: '',
    detailGu: '',
  });

  // Persist user state changes immediately
  useEffect(() => {
    saveUserKitchenState(userState);
  }, [userState]);

  const runCatalogSync = useCallback(
    async (baseUrl: string, forceApplySameVersion = false) => {
      setIsRefreshing(true);
      setSyncStatus({
        kind: 'checking',
        headlineGu: 'નવી યાદી તપાસી રહ્યા છીએ...',
        detailGu: baseUrl,
      });

      const currentCached = loadCachedCatalog();
      const result = await syncRemoteCatalog({
        baseUrl,
        currentCached,
        forceApplySameVersion,
      });

      if (result.catalog) {
        setCatalog(result.catalog);
      }
      setSyncStatus(result.status);
      setIsRefreshing(false);
    },
    []
  );

  // Check for updates automatically when app starts
  useEffect(() => {
    void runCatalogSync(userState.preferences.remoteBaseUrl || DEFAULT_CATALOG_BASE_URL);
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const indexes = useMemo(
    () => (catalog ? getCatalogIndexes(catalog) : null),
    [catalog]
  );

  function handleToggleIngredient(id: string) {
    setUserState((prev) => {
      const exists = prev.selectedIngredientIds.includes(id);
      return {
        ...prev,
        selectedIngredientIds: exists
          ? prev.selectedIngredientIds.filter((item) => item !== id)
          : [...prev.selectedIngredientIds, id],
      };
    });
  }

  function handleClearSelectedIngredients() {
    setUserState((prev) => ({...prev, selectedIngredientIds: []}));
  }

  function handleAddMissingToShopping(
    items: {ingredientId: string; nameGu: string; unit: string; quantity: string}[],
    recipeNameGu?: string
  ) {
    setUserState((prev) => {
      const existingIds = new Set(prev.shoppingList.map((s) => s.ingredientId));
      const newItems = items
        .filter((item) => !existingIds.has(item.ingredientId))
        .map((item) => ({
          id: `shop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          ingredientId: item.ingredientId,
          snapshotNameGu: item.nameGu,
          snapshotUnit: item.unit,
          quantity: item.quantity,
          checked: false,
          addedAt: new Date().toISOString(),
          fromRecipeNameGu: recipeNameGu,
        }));

      if (newItems.length === 0) return prev;
      return {
        ...prev,
        shoppingList: [...newItems, ...prev.shoppingList],
      };
    });
  }

  function handleToggleShoppingItem(id: string) {
    setUserState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.map((item) =>
        item.id === id ? {...item, checked: !item.checked} : item
      ),
    }));
  }

  function handleRemoveShoppingItem(id: string) {
    setUserState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((item) => item.id !== id),
    }));
  }

  function handleClearCheckedShopping() {
    setUserState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((item) => !item.checked),
    }));
  }

  function handleMarkCooked(recipe: RecipeRecord) {
    setUserState((prev) => ({
      ...prev,
      cookedHistory: [
        {
          id: `hist_${Date.now()}`,
          recipeId: recipe.id,
          snapshotNameGu: recipe.nameGu,
          snapshotVariantGu: recipe.variantLabelGu,
          cookedAt: new Date().toISOString(),
          servings: prev.preferences.defaultServings || recipe.servings,
        },
        ...prev.cookedHistory,
      ],
    }));
    setSelectedRecipe(null);
    setActiveTab('history');
  }

  function handleRemoveHistoryItem(id: string) {
    setUserState((prev) => ({
      ...prev,
      cookedHistory: prev.cookedHistory.filter((h) => h.id !== id),
    }));
  }

  function handleUpdatePreferences(patch: Partial<UserPreferences>) {
    setUserState((prev) => ({
      ...prev,
      preferences: {...prev.preferences, ...patch},
    }));
  }

  function handleUpdateRemoteUrlAndRefresh(newUrl: string) {
    const clean = normalizeCatalogBaseUrl(newUrl);
    handleUpdatePreferences({remoteBaseUrl: clean});
    void runCatalogSync(clean, true);
  }

  // Resilience Simulator Handlers
  function handleSimulateNetworkFailure() {
    if (!catalog) return;
    setSyncStatus({
      kind: 'fallback_cached',
      headlineGu: 'હાલમાં સાચવેલી યાદી વપરાય છે',
      detailGu: 'સિમ્યુલેટેડ નેટવર્ક નિષ્ફળતા (HTTP 404): સ્થાનિક કૅશ અકબંધ રહ્યો.',
      checkedAt: new Date().toISOString(),
      sourceUrl: userState.preferences.remoteBaseUrl,
    });
  }

  function handleSimulateInvalidSchema() {
    if (!catalog) return;
    const brokenResult = validateCompleteCatalog({
      manifest: {schemaVersion: 99, catalogueVersion: '', versionCode: -1},
      categories: {},
      ingredients: {schemaVersion: 1, ingredients: []},
      recipes: {schemaVersion: 1, recipes: []},
      menus: {schemaVersion: 1, menus: []},
      sourceUrl: 'https://raw.githubusercontent.com/demo/invalid-json',
    });

    if (!brokenResult.ok) {
      setSyncStatus({
        kind: 'fallback_cached',
        headlineGu: 'હાલમાં સાચવેલી યાદી વપરાય છે',
        detailGu: `અમાન્ય JSON નકાર્યું: ${brokenResult.errors[0]}`,
        checkedAt: new Date().toISOString(),
      });
    }
  }

  function handleSimulateRemoteV110Update() {
    if (!catalog) return;
    const cloned: CachedCatalog = JSON.parse(JSON.stringify(catalog)) as CachedCatalog;
    cloned.manifest.catalogueVersion = '1.1.0';
    cloned.manifest.versionCode = 110;
    cloned.manifest.lastUpdated = new Date().toISOString();
    cloned.manifest.changelog = [
      'સુરતી પાપડીનું નામ સુધારીને “સુરતી પાપડી (તાજી વાલોળ)” કર્યું.',
      'જૂની સામગ્રી “રતાળુ” કૅટેલોગમાંથી દૂર કરી (જૂની ખરીદી યાદી સુરક્ષિત છે).',
      'નવી વાનગી “ગુજરાતી ખમણ ઢોકળા” ઉમેરી.',
    ];

    // Rename ing_surti_papdi and remove ing_ratalu to demonstrate safe migration
    cloned.ingredients.ingredients = cloned.ingredients.ingredients
      .filter((ing) => ing.id !== 'ing_ratalu')
      .map((ing) =>
        ing.id === 'ing_surti_papdi'
          ? {
              ...ing,
              previousNamesGu: ['સુરતી પાપડી (વાલોળ)'],
              nameGu: 'સુરતી પાપડી (તાજી વાલોળ)',
            }
          : ing
      );

    // Ensure undhiyu recipes still pass referential validation after removing ing_ratalu
    cloned.recipes.recipes = cloned.recipes.recipes.map((rec) => ({
      ...rec,
      ingredients: rec.ingredients.filter((ref) => ref.ingredientId !== 'ing_ratalu'),
    }));

    // Add a new recipe
    if (!cloned.recipes.recipes.some((r) => r.id === 'khaman-dhokla-gujarati')) {
      cloned.recipes.recipes.unshift({
        id: 'khaman-dhokla-gujarati',
        nameGu: 'ગુજરાતી ખમણ ઢોકળા (નવી વાનગી)',
        nameEn: 'Gujarati Khaman Dhokla',
        dishTypeId: 'farsan',
        cuisineId: 'gujarati',
        variantLabelGu: 'ગુજરાતી · વરાળથી બનેલું ફરસાણ',
        prepMinutes: 25,
        servings: 4,
        imageKey: 'thali',
        descriptionGu: 'બેસન, આદુ-મરચા અને રાઈ-મીઠા લીમડાના વઘાર સાથેના પોચા ગુજરાતી ખમણ.',
        ingredients: [
          {ingredientId: 'ing_besan', quantityGu: '૧.૫ કપ ચણાનો લોટ'},
          {ingredientId: 'ing_adu', quantityGu: '૧ ચમચી આદુ-મરચા પેસ્ટ'},
          {ingredientId: 'ing_singtel', quantityGu: '૨ ચમચી સીંગતેલ'},
          {ingredientId: 'ing_kothmir', quantityGu: '૨ ચમચી કોથમીર'},
        ],
        stepsGu: [
          'બેસનમાં પાણી, હળદર, મીઠું, લીંબુ અને આદુ-મરચા ઉમેરી સ્મૂધ ખીરું તૈયાર કરો.',
          'થાળીમાં ૧૫ મિનિટ વરાળથી બાફી લો અને રાઈ-તલ-મીઠા લીમડાનો વઘાર રેડો.',
        ],
        recommendedSideIds: ['masala-chaas-gujarati'],
      });
    }

    const validated = validateCompleteCatalog({
      manifest: cloned.manifest,
      categories: cloned.categories,
      ingredients: cloned.ingredients,
      recipes: cloned.recipes,
      menus: cloned.menus,
      sourceUrl: cloned.sourceUrl,
    });

    if (validated.ok && validated.data) {
      saveCachedCatalog(validated.data);
      setCatalog(validated.data);
      setSyncStatus({
        kind: 'updated',
        headlineGu: 'નવી યાદી અપડેટ થઈ (v1.1.0)',
        detailGu: 'ખરીદીની યાદી, પસંદ કરેલી સામગ્રી અને ઇતિહાસ અકબંધ રાખીને કૅટેલોગ અપડેટ કર્યો.',
        checkedAt: new Date().toISOString(),
        sourceUrl: validated.data.sourceUrl,
      });
    }
  }

  function handleResetToRepoCatalog() {
    handleUpdatePreferences({remoteBaseUrl: DEFAULT_CATALOG_BASE_URL});
    void runCatalogSync(DEFAULT_CATALOG_BASE_URL, true);
  }

  const openShoppingCount = userState.shoppingList.filter((i) => !i.checked).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F9F8] text-zinc-900 pb-20 md:pb-8">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onRefreshCatalog={() =>
          void runCatalogSync(userState.preferences.remoteBaseUrl || DEFAULT_CATALOG_BASE_URL, true)
        }
        isRefreshing={isRefreshing}
        shoppingCount={openShoppingCount}
      />

      <StatusStrip
        status={syncStatus}
        catalogueVersion={catalog?.manifest.catalogueVersion}
      />

      <main className="flex-1">
        {!catalog ? (
          <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-zinc-950">
              {isRefreshing ? 'કૅટેલોગ લોડ થઈ રહ્યો છે...' : 'કૅટેલોગ ઉપલબ્ધ નથી'}
            </h1>
            <p className="text-sm text-zinc-600">
              {syncStatus.detailGu || 'પહેલી વખત યાદી ડાઉનલોડ કરવા માટે ઇન્ટરનેટ ચકાસો.'}
            </p>
            <button
              type="button"
              onClick={() =>
                void runCatalogSync(
                  userState.preferences.remoteBaseUrl || DEFAULT_CATALOG_BASE_URL,
                  true
                )
              }
              className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900"
            >
              યાદી refresh કરો
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'kitchen' && (
              <KitchenExplorer
                catalog={catalog}
                selectedIngredientIds={userState.selectedIngredientIds}
                preferredCuisineId={userState.preferences.preferredCuisineId}
                onToggleIngredient={handleToggleIngredient}
                onClearSelectedIngredients={handleClearSelectedIngredients}
                onOpenRecipe={setSelectedRecipe}
                onAddMissingToShopping={(items, recipeName) => {
                  handleAddMissingToShopping(items, recipeName);
                  setActiveTab('shopping');
                }}
              />
            )}

            {activeTab === 'shopping' && (
              <ShoppingListView
                catalog={catalog}
                shoppingList={userState.shoppingList}
                onToggleItem={handleToggleShoppingItem}
                onRemoveItem={handleRemoveShoppingItem}
                onClearChecked={handleClearCheckedShopping}
                onAddCustomOrCatalogItem={(item) => handleAddMissingToShopping([item])}
              />
            )}

            {activeTab === 'history' && (
              <CookedHistoryView
                catalog={catalog}
                history={userState.cookedHistory}
                preferences={userState.preferences}
                onUpdatePreferences={handleUpdatePreferences}
                onOpenRecipe={setSelectedRecipe}
                onRemoveHistoryItem={handleRemoveHistoryItem}
              />
            )}

            {activeTab === 'catalog' && (
              <CatalogManagerView
                catalog={catalog}
                remoteBaseUrl={userState.preferences.remoteBaseUrl}
                syncStatus={syncStatus}
                isRefreshing={isRefreshing}
                onUpdateRemoteUrlAndRefresh={handleUpdateRemoteUrlAndRefresh}
                onSimulateNetworkFailure={handleSimulateNetworkFailure}
                onSimulateInvalidSchema={handleSimulateInvalidSchema}
                onSimulateRemoteV110Update={handleSimulateRemoteV110Update}
                onResetToRepoCatalog={handleResetToRepoCatalog}
              />
            )}
          </>
        )}
      </main>

      {selectedRecipe && indexes && (
        <RecipeDetailModal
          recipe={selectedRecipe}
          cuisineNameGu={
            indexes.cuisinesById.get(selectedRecipe.cuisineId)?.nameGu ||
            selectedRecipe.cuisineId
          }
          dishTypeNameGu={
            indexes.dishTypesById.get(selectedRecipe.dishTypeId)?.nameGu ||
            selectedRecipe.dishTypeId
          }
          ingredientsById={indexes.ingredientsById}
          selectedIngredientIds={new Set(userState.selectedIngredientIds)}
          recommendedSides={(selectedRecipe.recommendedSideIds || [])
            .map((id) => indexes.recipesById.get(id))
            .filter((r): r is RecipeRecord => Boolean(r))}
          onClose={() => setSelectedRecipe(null)}
          onAddMissingToShopping={(items, name) => {
            handleAddMissingToShopping(items, name);
            setSelectedRecipe(null);
            setActiveTab('shopping');
          }}
          onMarkCooked={handleMarkCooked}
          onSelectSideRecipe={(side) => setSelectedRecipe(side)}
        />
      )}
    </div>
  );
}
