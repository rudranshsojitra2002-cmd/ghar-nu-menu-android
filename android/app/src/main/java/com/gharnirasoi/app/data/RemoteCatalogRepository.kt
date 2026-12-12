package com.gharnirasoi.app.data

import android.content.Context
import com.gharnirasoi.app.BuildConfig
import com.gharnirasoi.app.model.CachedCatalog
import com.gharnirasoi.app.model.CatalogManifest
import com.gharnirasoi.app.model.CategoriesPayload
import com.gharnirasoi.app.model.IngredientsPayload
import com.gharnirasoi.app.model.MenusPayload
import com.gharnirasoi.app.model.RecipesPayload
import com.gharnirasoi.app.model.SyncStatus
import com.gharnirasoi.app.model.SyncStatusKind
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.util.concurrent.TimeUnit

/**
 * Fetches remote JSON catalogues from a configurable public HTTPS GitHub raw URL.
 * Never embeds GitHub Personal Access Tokens or secrets in the APK.
 */
class RemoteCatalogRepository(private val context: Context) {

    companion object {
        const val FALLBACK_STATUS_GU = "હાલમાં સાચવેલી યાદી વપરાય છે"
        private const val CACHE_DIR_NAME = "catalog_cache"
    }

    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = false
    }

    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(10, TimeUnit.SECONDS)
        .build()

    private val cacheDir = File(context.filesDir, CACHE_DIR_NAME)

    data class SyncResult(
        val catalog: CachedCatalog?,
        val status: SyncStatus
    )

    suspend fun loadInitialCachedOrSeed(): CachedCatalog? = withContext(Dispatchers.IO) {
        readCachedCatalogOrNull() ?: seedFromBundledAssetsOrNull()
    }

    suspend fun syncRemoteCatalog(
        rawBaseUrl: String,
        forceApplySameVersion: Boolean = false
    ): SyncResult = withContext(Dispatchers.IO) {
        val baseUrl = normalizeBaseUrl(rawBaseUrl)
        val existingCache = readCachedCatalogOrNull() ?: seedFromBundledAssetsOrNull()

        if (!baseUrl.startsWith("https://")) {
            return@withContext fallbackOrError(
                existingCache,
                "ફક્ત સુરક્ષિત HTTPS URL માન્ય છે."
            )
        }

        try {
            val manifestText = fetchHttps("$baseUrl/manifest.json")
            val remoteManifest = json.decodeFromString<CatalogManifest>(manifestText)

            when (val mRes = CatalogValidator.validateManifest(remoteManifest)) {
                is CatalogValidator.Result.Invalid -> {
                    return@withContext fallbackOrError(
                        existingCache,
                        "manifest.json અમાન્ય: ${mRes.errors.firstOrNull().orEmpty()}"
                    )
                }
                is CatalogValidator.Result.Valid -> Unit
            }

            if (existingCache != null &&
                !forceApplySameVersion &&
                existingCache.sourceUrl == baseUrl &&
                compareVersions(remoteManifest, existingCache.manifest) <= 0
            ) {
                return@withContext SyncResult(
                    catalog = existingCache,
                    status = SyncStatus(
                        kind = SyncStatusKind.UP_TO_DATE,
                        headlineGu = "યાદી અપડેટ છે (v${existingCache.manifest.catalogueVersion})",
                        detailGu = "નવું વર્ઝન ઉપલબ્ધ નથી."
                    )
                )
            }

            val categoriesFile = remoteManifest.files["categories"] ?: "categories.json"
            val ingredientsFile = remoteManifest.files["ingredients"] ?: "ingredients.json"
            val recipesFile = remoteManifest.files["recipes"] ?: "recipes.json"
            val menusFile = remoteManifest.files["menus"] ?: "menus.json"

            val categoriesText = fetchHttps("$baseUrl/$categoriesFile")
            val ingredientsText = fetchHttps("$baseUrl/$ingredientsFile")
            val recipesText = fetchHttps("$baseUrl/$recipesFile")
            val menusText = fetchHttps("$baseUrl/$menusFile")

            val categories = json.decodeFromString<CategoriesPayload>(categoriesText)
            val ingredients = json.decodeFromString<IngredientsPayload>(ingredientsText)
            val recipes = json.decodeFromString<RecipesPayload>(recipesText)
            val menus = json.decodeFromString<MenusPayload>(menusText)

            when (val bundleRes = CatalogValidator.validateBundle(
                manifest = remoteManifest,
                categories = categories,
                ingredients = ingredients,
                recipes = recipes,
                menus = menus,
                sourceUrl = baseUrl
            )) {
                is CatalogValidator.Result.Invalid -> {
                    return@withContext fallbackOrError(
                        existingCache,
                        "સ્કીમા ચકાસણી નિષ્ફળ: ${bundleRes.errors.firstOrNull().orEmpty()}"
                    )
                }
                is CatalogValidator.Result.Valid -> {
                    writeAtomicCache(
                        manifestText = manifestText,
                        categoriesText = categoriesText,
                        ingredientsText = ingredientsText,
                        recipesText = recipesText,
                        menusText = menusText,
                        sourceUrl = baseUrl
                    )
                    return@withContext SyncResult(
                        catalog = bundleRes.data,
                        status = SyncStatus(
                            kind = SyncStatusKind.UPDATED,
                            headlineGu = "નવી યાદી અપડેટ થઈ (v${remoteManifest.catalogueVersion})",
                            detailGu = "${ingredients.ingredients.size} સામગ્રી અને ${recipes.recipes.size} વાનગીઓ સાચવી છે."
                        )
                    )
                }
            }
        } catch (e: Exception) {
            return@withContext fallbackOrError(
                existingCache,
                e.message ?: "નેટવર્ક અથવા JSON ભૂલ"
            )
        }
    }

    fun normalizeBaseUrl(input: String): String {
        val clean = input.trim().trimEnd('/')
        if (clean.isEmpty()) return BuildConfig.DEFAULT_CATALOG_BASE_URL
        return if (clean.endsWith("/manifest.json")) {
            clean.removeSuffix("/manifest.json")
        } else {
            clean
        }
    }

    private fun compareVersions(remote: CatalogManifest, local: CatalogManifest): Int {
        if (remote.versionCode != local.versionCode) {
            return remote.versionCode.compareTo(local.versionCode)
        }
        val rParts = remote.catalogueVersion.split(".").map { it.toIntOrNull() ?: 0 }
        val lParts = local.catalogueVersion.split(".").map { it.toIntOrNull() ?: 0 }
        val maxLen = maxOf(rParts.size, lParts.size)
        for (i in 0 until maxLen) {
            val rv = rParts.getOrElse(i) { 0 }
            val lv = lParts.getOrElse(i) { 0 }
            if (rv != lv) return rv.compareTo(lv)
        }
        return 0
    }

    private fun fetchHttps(url: String): String {
        val req = Request.Builder()
            .url(url)
            .header("Cache-Control", "no-cache")
            .build()
        httpClient.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) {
                if (resp.code == 401 || resp.code == 403 || resp.code == 404) {
                    throw IllegalStateException(
                        "HTTP ${resp.code}: ફાઈલ મળી નથી અથવા ખાનગી (private) રિપોઝિટરી છે."
                    )
                }
                throw IllegalStateException("HTTP ${resp.code}")
            }
            return resp.body?.string() ?: throw IllegalStateException("Empty HTTP body")
        }
    }

    private fun writeAtomicCache(
        manifestText: String,
        categoriesText: String,
        ingredientsText: String,
        recipesText: String,
        menusText: String,
        sourceUrl: String
    ) {
        cacheDir.mkdirs()
        val files = mapOf(
            "manifest.json" to manifestText,
            "categories.json" to categoriesText,
            "ingredients.json" to ingredientsText,
            "recipes.json" to recipesText,
            "menus.json" to menusText,
            "source_url.txt" to sourceUrl
        )
        files.forEach { (name, content) ->
            val tmp = File(cacheDir, "$name.tmp")
            tmp.writeText(content)
            tmp.renameTo(File(cacheDir, name))
        }
    }

    private fun readCachedCatalogOrNull(): CachedCatalog? {
        return try {
            val mFile = File(cacheDir, "manifest.json")
            val cFile = File(cacheDir, "categories.json")
            val iFile = File(cacheDir, "ingredients.json")
            val rFile = File(cacheDir, "recipes.json")
            val mnFile = File(cacheDir, "menus.json")
            if (!mFile.exists() || !cFile.exists() || !iFile.exists() || !rFile.exists() || !mnFile.exists()) {
                return null
            }
            val sourceUrl = File(cacheDir, "source_url.txt").let {
                if (it.exists()) it.readText().trim() else BuildConfig.DEFAULT_CATALOG_BASE_URL
            }
            val res = CatalogValidator.validateBundle(
                manifest = json.decodeFromString(mFile.readText()),
                categories = json.decodeFromString(cFile.readText()),
                ingredients = json.decodeFromString(iFile.readText()),
                recipes = json.decodeFromString(rFile.readText()),
                menus = json.decodeFromString(mnFile.readText()),
                sourceUrl = sourceUrl
            )
            (res as? CatalogValidator.Result.Valid)?.data
        } catch (_: Exception) {
            null
        }
    }

    private fun seedFromBundledAssetsOrNull(): CachedCatalog? {
        return try {
            val manifestText = context.assets.open("manifest.json").bufferedReader().use { it.readText() }
            val categoriesText = context.assets.open("categories.json").bufferedReader().use { it.readText() }
            val ingredientsText = context.assets.open("ingredients.json").bufferedReader().use { it.readText() }
            val recipesText = context.assets.open("recipes.json").bufferedReader().use { it.readText() }
            val menusText = context.assets.open("menus.json").bufferedReader().use { it.readText() }

            val res = CatalogValidator.validateBundle(
                manifest = json.decodeFromString(manifestText),
                categories = json.decodeFromString(categoriesText),
                ingredients = json.decodeFromString(ingredientsText),
                recipes = json.decodeFromString(recipesText),
                menus = json.decodeFromString(menusText),
                sourceUrl = BuildConfig.DEFAULT_CATALOG_BASE_URL
            )
            if (res is CatalogValidator.Result.Valid) {
                writeAtomicCache(
                    manifestText,
                    categoriesText,
                    ingredientsText,
                    recipesText,
                    menusText,
                    BuildConfig.DEFAULT_CATALOG_BASE_URL
                )
                res.data
            } else {
                null
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun fallbackOrError(existingCache: CachedCatalog?, reason: String): SyncResult {
        return if (existingCache != null) {
            SyncResult(
                catalog = existingCache,
                status = SyncStatus(
                    kind = SyncStatusKind.FALLBACK_CACHED,
                    headlineGu = FALLBACK_STATUS_GU,
                    detailGu = reason
                )
            )
        } else {
            SyncResult(
                catalog = null,
                status = SyncStatus(
                    kind = SyncStatusKind.ERROR_NO_CACHE,
                    headlineGu = "કૅટેલોગ લોડ થઈ શક્યો નથી",
                    detailGu = reason
                )
            )
        }
    }
}
