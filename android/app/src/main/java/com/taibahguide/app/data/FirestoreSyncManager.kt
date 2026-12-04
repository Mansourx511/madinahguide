package com.taibahguide.app.data

import android.util.Log
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

class FirestoreSyncManager(private val db: TaibahDatabase) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(3, TimeUnit.SECONDS)
        .readTimeout(4, TimeUnit.SECONDS)
        .build()

    private val liveDocUrl =
        "https://firestore.googleapis.com/v1/projects/madinah-guide-sa/databases/(default)/documents/mg_public/live"

    suspend fun checkOnlineAndFlushOutbox(): Int = withContext(Dispatchers.IO) {
        val pending = db.getPendingOutbox()
        var synced = 0
        runCatching {
            val req = Request.Builder().url(liveDocUrl).get().build()
            http.newCall(req).execute().use { resp ->
                if (resp.isSuccessful && pending.isNotEmpty()) {
                    for (item in pending) {
                        val url = "https://firestore.googleapis.com/v1/projects/madinah-guide-sa/databases/(default)/documents/mg_outbox"
                        val bodyJson = """{"fields":{"kind":{"stringValue":"${item.kind}"},"payload":{"stringValue":${quoteJson(item.payloadJson)}},"client":{"stringValue":"android-native-v30"}}}"""
                        val postReq = Request.Builder()
                            .url(url)
                            .post(bodyJson.toRequestBody("application/json; charset=utf-8".toMediaType()))
                            .build()
                        val ok = runCatching {
                            http.newCall(postReq).execute().use { it.isSuccessful }
                        }.getOrDefault(false)
                        if (ok) {
                            db.markOutboxDone(item.id)
                            synced++
                        }
                    }
                }
            }
        }.onFailure {
            Log.d("TaibahSync", "Offline / skip sync: ${it.message}")
        }
        synced
    }

    private fun quoteJson(s: String): String {
        val esc = s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n")
        return "\"$esc\""
    }
}
