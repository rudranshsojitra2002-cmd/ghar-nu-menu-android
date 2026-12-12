package com.gharnirasoi.catalog

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.util.concurrent.TimeUnit

/**
 * Reference Android repository demonstrating safe remote catalogue updates from a PUBLIC
 * GitHub raw-content HTTPS URL without embedding any GitHub Personal Access Token in the APK.
 *
 * If the catalogue repository is ever made private, do NOT ship a PAT in the APK.
 * Route requests through an authenticated backend service instead.
 */
@Serializable
data class CatalogManifest(
    val schemaVersion: Int,
    val catalogueVersion: String,
    val versionCode: Int,
    val lastUpdated: String,
    val titleGu: String,
    val changelog: List<String>,
    val files: Map<String, String>
)

sealed interface CatalogSyncOutcome {
    data class Updated(val version: String) : CatalogSyncOutcome
    data class UpToDate(val version: String) : CatalogSyncOutcome
    data class FallbackCached(val messageGu: String, val reason: String) : CatalogSyncOutcome
    data class ErrorNoCache(val reason: String) : CatalogSyncOutcome
}

class RemoteCatalogRepository(
    private val cacheDir: File,
    private val baseUrlProvider: () -> String,
    private val httpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(8, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .build(),
    private val json: Json = Json { ignoreUnknownKeys = true }
) {
    companion object {
        const val SUPPORTED_SCHEMA_VERSION = 1
        const val FALLBACK_MESSAGE_GU = "હાલમાં સાચવેલી યાદી વપરાય છે"
    }

    private val manifestCacheFile = File(cacheDir, "manifest.json")

    suspend fun syncOnStartOrManualRefresh(): CatalogSyncOutcome = withContext(Dispatchers.IO) {
        val baseUrl = baseUrlProvider().trim().trimEnd('/')
        if (!baseUrl.startsWith("https://")) {
            return@withContext fallbackOrError("HTTPS URL required: $baseUrl")
        }

        val currentManifest = readCachedManifestOrNull()

        try {
            val manifestRaw = fetchHttpsText("$baseUrl/manifest.json")
            val remoteManifest = json.decodeFromString<CatalogManifest>(manifestRaw)

            if (remoteManifest.schemaVersion != SUPPORTED_SCHEMA_VERSION) {
                return@withContext fallbackOrError(
                    "Unsupported schemaVersion ${remoteManifest.schemaVersion}"
                )
            }

            if (currentManifest != null && remoteManifest.versionCode <= currentManifest.versionCode) {
                return@withContext CatalogSyncOutcome.UpToDate(currentManifest.catalogueVersion)
            }

            val requiredFiles = listOf("categories", "ingredients", "recipes", "menus")
            val downloaded = mutableMapOf<String, String>()
            for (key in requiredFiles) {
                val fileName = remoteManifest.files[key]
                    ?: return@withContext fallbackOrError("Missing file entry for $key")
                val body = fetchHttpsText("$baseUrl/$fileName")
                if (body.isBlank() || !body.trimStart().startsWith("{")) {
                    return@withContext fallbackOrError("Invalid JSON in $fileName")
                }
                downloaded[fileName] = body
            }

            // Write atomically only after full download & validation succeeds.
            // User tables (selected_ingredients, shopping_list, cooked_history, preferences)
            // live in separate Room/DataStore tables and are NEVER cleared on catalogue update.
            cacheDir.mkdirs()
            downloaded.forEach { (fileName, content) ->
                val temp = File(cacheDir, "$fileName.tmp")
                temp.writeText(content)
                temp.renameTo(File(cacheDir, fileName))
            }
            val manifestTemp = File(cacheDir, "manifest.json.tmp")
            manifestTemp.writeText(manifestRaw)
            manifestTemp.renameTo(manifestCacheFile)

            CatalogSyncOutcome.Updated(remoteManifest.catalogueVersion)
        } catch (e: Exception) {
            fallbackOrError(e.message ?: "Network error")
        }
    }

    private fun readCachedManifestOrNull(): CatalogManifest? {
        return try {
            if (!manifestCacheFile.exists()) return null
            json.decodeFromString<CatalogManifest>(manifestCacheFile.readText())
        } catch (_: Exception) {
            null
        }
    }

    private fun fallbackOrError(reason: String): CatalogSyncOutcome {
        return if (readCachedManifestOrNull() != null) {
            CatalogSyncOutcome.FallbackCached(FALLBACK_MESSAGE_GU, reason)
        } else {
            CatalogSyncOutcome.ErrorNoCache(reason)
        }
    }

    private fun fetchHttpsText(url: String): String {
        val request = Request.Builder()
            .url(url)
            .header("Cache-Control", "no-cache")
            .build()
        httpClient.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                error("HTTP ${response.code} fetching $url")
            }
            return response.body?.string() ?: error("Empty body for $url")
        }
    }
}
