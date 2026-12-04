package com.taibahguide.app.data

import android.content.Context
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

class AppContainer(context: Context) {
    val appScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    val db = TaibahDatabase(context.applicationContext)
    val i18n = LocalizationManager(context.applicationContext, db, appScope)
    val sync = FirestoreSyncManager(db)
}
