package com.taibahguide.app.data

import android.content.Context
import android.content.res.Configuration
import android.util.Log
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URLEncoder
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit

class LocalizationManager(
    private val context: Context,
    private val db: TaibahDatabase,
    private val scope: CoroutineScope,
) {
    private val prefs = context.getSharedPreferences("taibah_prefs", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true }
    private val http = OkHttpClient.Builder()
        .connectTimeout(3, TimeUnit.SECONDS)
        .readTimeout(4, TimeUnit.SECONDS)
        .build()

    val supportedLanguages: List<LanguageOption> = runCatching {
        val raw = context.assets.open("languages.json").bufferedReader().use { it.readText() }
        json.decodeFromString<List<LanguageOption>>(raw)
    }.getOrElse {
        listOf(
            LanguageOption("ar", "ar", true, "🇸🇦 العربية"),
            LanguageOption("en", "en", false, "🇬🇧 English"),
        )
    }

    private val areaEnMap: Map<String, String> = runCatching {
        val raw = context.assets.open("area_en.json").bufferedReader().use { it.readText() }
        json.decodeFromString<Map<String, String>>(raw)
    }.getOrDefault(emptyMap())

    private val memoryTrCache = ConcurrentHashMap<String, String>()
    private val inflightTr = ConcurrentHashMap<String, Boolean>()

    private val _selectedPref = MutableStateFlow(prefs.getString("lang_pref", "auto") ?: "auto")
    val selectedPref: StateFlow<String> = _selectedPref.asStateFlow()

    private val _activeLang = MutableStateFlow(resolveEffectiveCode(_selectedPref.value))
    val activeLang: StateFlow<String> = _activeLang.asStateFlow()

    private val _trVersion = MutableStateFlow(0)
    val trVersion: StateFlow<Int> = _trVersion.asStateFlow()

    fun setLanguage(prefCode: String) {
        prefs.edit().putString("lang_pref", prefCode).apply()
        _selectedPref.value = prefCode
        val effective = resolveEffectiveCode(prefCode)
        _activeLang.value = effective
        val tag = if (prefCode == "auto") {
            Locale.getDefault().language
        } else {
            supportedLanguages.firstOrNull { it.code == prefCode }?.bcp47 ?: prefCode
        }
        val locales = if (prefCode == "auto") {
            LocaleListCompat.getEmptyLocaleList()
        } else {
            LocaleListCompat.forLanguageTags(tag)
        }
        AppCompatDelegate.setApplicationLocales(locales)
    }

    fun resolveEffectiveCode(pref: String): String {
        if (pref != "auto") return normalizeLangCode(pref)
        return normalizeLangCode(Locale.getDefault().toLanguageTag())
    }

    fun normalizeLangCode(raw: String): String {
        val s = raw.trim().lowercase(Locale.ROOT)
        if (s.startsWith("zh")) return "zh"
        val base = s.split('-', '_').firstOrNull().orEmpty()
        val mapped = when (base) {
            "in" -> "id"
            "iw" -> "he"
            "ji" -> "yi"
            else -> base
        }
        return if (supportedLanguages.any { it.code == mapped }) mapped else "en"
    }

    fun isRtlLang(code: String): Boolean {
        return code in setOf("ar", "ur", "fa", "ps", "sd", "ug", "dv", "he", "yi", "ckb", "ku")
    }

    /** Formats ASCII digits according to the active app language (Arabic-Indic for ar/fa, Latin otherwise). */
    fun formatDigits(input: String): String {
        val lang = _activeLang.value
        val zeroChar = when (lang) {
            "ar" -> '\u0660'
            "fa" -> '\u06F0'
            else -> return input
        }
        val sb = StringBuilder(input.length)
        for (ch in input) {
            if (ch in '0'..'9') {
                sb.append((zeroChar.code + (ch - '0')).toChar())
            } else {
                sb.append(ch)
            }
        }
        return sb.toString()
    }

    fun stringFor(key: String): String {
        val resId = context.resources.getIdentifier(key, "string", context.packageName)
        if (resId == 0) return key
        return localizedContext().getString(resId)
    }

    private fun localizedContext(): Context {
        val code = _activeLang.value
        val locale = if (code == "zh") Locale.SIMPLIFIED_CHINESE else Locale(code)
        val cfg = Configuration(context.resources.configuration)
        cfg.setLocale(locale)
        return context.createConfigurationContext(cfg)
    }

    fun pickLocalized(ar: String, en: String): String {
        val lang = _activeLang.value
        if (lang == "ar") return ar.ifBlank { en }
        val base = en.ifBlank { ar }
        if (lang == "en" || base.isBlank()) return base
        return translateCachedOrEnqueue(base, lang)
    }

    fun translateArea(area: String): String {
        val lang = _activeLang.value
        if (area.isBlank() || lang == "ar") return area
        val enArea = areaEnMap[area] ?: area
        if (lang == "en") return enArea
        return translateCachedOrEnqueue(enArea, lang)
    }

    fun translateCategoryName(slug: String, fallbackAr: String, fallbackEn: String): String {
        val key = "cat_${slug.replace('-', '_')}"
        val resId = context.resources.getIdentifier(key, "string", context.packageName)
        if (resId != 0) return localizedContext().getString(resId)
        return pickLocalized(fallbackAr, fallbackEn)
    }

    private fun translateCachedOrEnqueue(sourceText: String, targetLang: String): String {
        val trimmed = sourceText.trim()
        if (trimmed.length < 2) return sourceText
        val cacheKey = "$targetLang::$trimmed"
        memoryTrCache[cacheKey]?.let { return it }

        val fromDb = db.getCachedTranslation(cacheKey)
        if (fromDb != null) {
            memoryTrCache[cacheKey] = fromDb
            return fromDb
        }

        if (inflightTr.putIfAbsent(cacheKey, true) == null) {
            scope.launch(Dispatchers.IO) {
                try {
                    val tr = fetchRemoteTranslation(trimmed, targetLang)
                    if (!tr.isNullOrBlank() && tr != trimmed) {
                        memoryTrCache[cacheKey] = tr
                        db.saveTranslation(cacheKey, targetLang, tr)
                        _trVersion.value += 1
                    }
                } catch (e: Exception) {
                    Log.d("TaibahI18n", "Tr skip: ${e.message}")
                } finally {
                    inflightTr.remove(cacheKey)
                }
            }
        }
        return sourceText
    }

    private fun fetchRemoteTranslation(text: String, targetLang: String): String? {
        val tl = if (targetLang == "zh") "zh-CN" else targetLang
        val q = URLEncoder.encode(text, "UTF-8")
        val url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=$tl&dt=t&q=$q"
        val req = Request.Builder().url(url).get().build()
        http.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) return null
            val body = resp.body?.string() ?: return null
            val arr = json.parseToJsonElement(body).jsonArray
            val segs = arr.firstOrNull()?.jsonArray ?: return null
            val sb = StringBuilder()
            for (seg in segs) {
                val part = (seg as? JsonArray)?.firstOrNull()?.jsonPrimitive?.content.orEmpty()
                sb.append(part)
            }
            return sb.toString().takeIf { it.isNotBlank() }
        }
    }
}
