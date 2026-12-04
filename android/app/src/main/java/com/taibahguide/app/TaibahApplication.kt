package com.taibahguide.app

import android.app.Application
import com.taibahguide.app.data.AppContainer
import org.osmdroid.config.Configuration
import java.io.File

class TaibahApplication : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        val osmConf = Configuration.getInstance()
        osmConf.userAgentValue = "$packageName/${BuildConfig.VERSION_NAME}"
        val osmBase = File(filesDir, "osmdroid").apply { mkdirs() }
        osmConf.osmdroidBasePath = osmBase
        osmConf.osmdroidTileCache = File(cacheDir, "osmdroid_tiles").apply { mkdirs() }
        osmConf.tileFileSystemCacheMaxBytes = 40L * 1024L * 1024L
        osmConf.isDebugMode = false
        container = AppContainer(this)
    }
}
