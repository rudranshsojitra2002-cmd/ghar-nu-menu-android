# ઘરની રસોઈ — Remote Gujarati Ingredient & Recipe Catalogue

This repository contains:

1. **Public Remote Catalogue (`catalog/*.json`)** — stored separately from Android app code so you can update ingredients, vegetables, pulses/kathol, dals, dishes, regional recipe variations, sides, cuisines, and menus directly via GitHub **without rebuilding or reinstalling the APK**.
2. **Android App (`android/`)** — full Jetpack Compose + Kotlin Gradle project that fetches the remote catalogue over HTTPS, validates schemas, caches data offline, and compiles to a downloadable `app-debug.apk` via GitHub Actions.
3. **Interactive Web Companion (`src/`)** — live browser app implementing the exact Gujarati UI, offline caching, schema validator, and remote GitHub raw-content sync behavior.

---

## 1. Repository Catalogue Layout

All public catalogue data lives under `catalog/`:

| File | Purpose |
| :--- | :--- |
| `catalog/manifest.json` | Catalogue version (`catalogueVersion`, `versionCode`), `schemaVersion`, `lastUpdated` ISO timestamp, `changelog`, and file map. |
| `catalog/categories.json` | Ingredient groups (`veg`, `kathol`, `dal`, `other`), dish types (`shaak`, `dal_kadhi`, `rice_khichdi`, `roti_bhakhri`, `farsan`, `side`), and regional cuisines (`gujarati`, `kathiyawadi`, `surti`, etc.). |
| `catalog/ingredients.json` | Master list of ingredients with stable `id`, Gujarati `nameGu`, English `nameEn`, `groupId`, and `defaultUnit`. |
| `catalog/recipes.json` | Dishes and separate regional/style variants (e.g. `sev-tameta-gujarati` vs `sev-tameta-kathiyawadi`, `undhiyu-surti` vs `undhiyu-kathiyawadi`). |
| `catalog/menus.json` | Curated daily and regional thali menus referencing `recipeIds`. |

---

## 2. Which JSON Files to Edit

### To add or update an ingredient
1. Edit **`catalog/ingredients.json`** and add/update an entry in the `"ingredients"` array (choose a `groupId` from `catalog/categories.json`: `"veg"`, `"kathol"`, `"dal"`, or `"other"`).
2. If you added a brand-new category or unit group, add it to **`catalog/categories.json`** first.
3. Edit **`catalog/manifest.json`**:
   - Increment `versionCode` (e.g. `100` -> `101`) and `catalogueVersion` (e.g. `"1.0.0"` -> `"1.0.1"`).
   - Update `lastUpdated` to the current UTC ISO-8601 timestamp.
   - Add a short note to `changelog` and update `counts.ingredients`.

### To add or update a recipe (or regional variant)
1. Ensure every `ingredientId` used by the recipe exists in **`catalog/ingredients.json`** (add any missing ingredients there first).
2. Ensure `dishTypeId` and `cuisineId` exist in **`catalog/categories.json`**.
3. Edit **`catalog/recipes.json`** and add your recipe object to `"recipes"`.
   - **Important:** Keep regional or style variants as **separate records** with distinct `id` values (for example: `sev-tameta-gujarati` and `sev-tameta-kathiyawadi`, or `undhiyu-surti` and `undhiyu-kathiyawadi`).
4. Optionally add the recipe ID to a meal set in **`catalog/menus.json`**.
5. Edit **`catalog/manifest.json`** to increment `versionCode`, bump `catalogueVersion`, update `lastUpdated`, and add a `changelog` note.

---

## 3. Valid Sample JSON Entries

### Sample Ingredient (`catalog/ingredients.json`)
```json
{
  "id": "ing_karela",
  "nameGu": "કારેલા",
  "nameEn": "Bitter Gourd",
  "groupId": "veg",
  "defaultUnit": "ગ્રામ",
  "isStaple": false
}
```

### Sample Recipe (`catalog/recipes.json`)
```json
{
  "id": "bharela-karela-kathiyawadi",
  "nameGu": "ભરેલા કારેલાનું શાક (કાઠિયાવાડી શૈલી)",
  "nameEn": "Kathiyawadi Stuffed Karela",
  "dishTypeId": "shaak",
  "cuisineId": "kathiyawadi",
  "variantGroupId": "bharela-karela",
  "variantLabelGu": "કાઠિયાવાડી · સીંગદાણા-બેસન મસાલો",
  "prepMinutes": 35,
  "servings": 3,
  "imageKey": "thali",
  "descriptionGu": "શેકેલા બેસન, સીંગદાણા, તલ, લસણ અને ગોળ-લીંબુના ચટાકેદાર મસાલાથી ભરેલા કારેલા.",
  "ingredients": [
    { "ingredientId": "ing_karela", "quantityGu": "૩૫૦ ગ્રામ નાના કારેલા" },
    { "ingredientId": "ing_besan", "quantityGu": "૧/૨ કપ શેકેલો ચણાનો લોટ" },
    { "ingredientId": "ing_singdana", "quantityGu": "૩ ચમચી સીંગદાણાનો ભુક્કો" },
    { "ingredientId": "ing_tal", "quantityGu": "૧ ચમચી સફેદ તલ" },
    { "ingredientId": "ing_gol", "quantityGu": "૧ ચમચી દેશી ગોળ" },
    { "ingredientId": "ing_singtel", "quantityGu": "૩ ચમચી સીંગતેલ" }
  ],
  "stepsGu": [
    "કારેલાની છાલ હળવી છોલી વચ્ચે કાપો મૂકી બીજ કાઢી મીઠાવાળા પાણીમાં ૨૦ મિનિટ રાખો.",
    "શેકેલો બેસન, સીંગદાણાનો ભુક્કો, તલ, ગોળ, ધાણાજીરું, હળદર, લાલ મરચું અને તેલ ભેળવી ભરવાનો મસાલો બનાવો.",
    "કારેલામાં મસાલો ભરી કઢાઈમાં સીંગતેલ ગરમ કરી ધીમા તાપે ઢાંકીને નરમ થાય ત્યાં સુધી પકાવો."
  ],
  "recommendedSideIds": ["bajra-rotlo-kathiyawadi", "masala-chaas-gujarati"]
}
```

---

## 4. How to Commit & Push a Catalogue-Only Update

```bash
# 1. Edit only the files under catalog/
git add catalog/manifest.json catalog/ingredients.json catalog/recipes.json

# 2. Commit with a clear message
git commit -m "catalog: bump to v1.0.1 with Bharela Karela recipe"

# 3. Push to your public GitHub repository
git push origin main
```

### How to verify the app fetched the new catalogue
1. Open the app (it automatically checks `manifest.json` on startup) **or** tap **“યાદી refresh કરો”** in the top bar.
2. Open the **“કૅટેલોગ અને GitHub”** tab.
3. Confirm that **catalogueVersion** (e.g. `v1.0.1`), **versionCode**, **lastUpdated**, and the **Changelog** list match your commit on GitHub.
4. Search for the newly added ingredient or recipe in **“રસોઈ અને સામગ્રી”**.

> **Note on refresh timing:** A public GitHub catalogue is checked when the app opens or when the user taps **“યાદી refresh કરો”**. It does not send instantaneous push updates while the app is closed.

---

## 5. APK Builds vs. Catalogue-Only Updates

- **Catalogue-only updates (`catalog/*.json`) do NOT require a new APK build.** Existing users receive the new ingredients and recipes over HTTPS on startup or manual refresh.
- **App code or UI changes (`android/`, `.github/workflows/android-apk.yml`) DO require a new APK build** through GitHub Actions.
- The workflow `.github/workflows/android-apk.yml` ignores `catalog/**` and `README.md` so catalogue commits never trigger unnecessary APK builds.
- After pushing `android/` and `.github/workflows/android-apk.yml` to `main`, open **Actions -> Build Android APK -> latest run -> Artifacts** and download **`ghar-ni-rasoi-debug-apk`** (which contains `app-debug.apk`). You can also trigger a build manually anytime via **Run workflow**.

---

## 6. Security & Private Repository Policy

- **Never embed a GitHub Personal Access Token (PAT), password, or secret** in the Android APK, `BuildConfig`, `catalog/*.json`, or client web bundle.
- Public GitHub raw-content URLs (`https://raw.githubusercontent.com/<owner>/<repo>/main/catalog/manifest.json`) work over HTTPS with zero credentials.
- **If you move the repository to private:** Do **not** ship a GitHub token inside the APK. Instead, place a lightweight authenticated backend service in front of the catalogue that verifies the user and serves the JSON files securely.

---

## 7. App Resilience Guarantees

- **Version comparison:** The app compares `versionCode` / `catalogueVersion` before replacing local data.
- **Schema validation:** Downloaded JSON is strictly validated (`schemaVersion`, required `id` and `nameGu` fields, non-empty lists, valid ingredient/category references) before overwriting the local cache.
- **Safe offline fallback:** If network fetch or schema validation fails, the app keeps the last valid cached catalogue and shows **“હાલમાં સાચવેલી યાદી વપરાય છે”**.
- **User data protection:** Selected pantry ingredients, shopping list items, cooked-dish history, and preferences are stored separately with snapshot names (`snapshotNameGu`) so catalogue updates—including renamed or removed items—never wipe or break user records.
