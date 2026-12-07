package com.taibahguide.app

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.taibahguide.app.data.Category
import com.taibahguide.app.data.ComputedRoute
import com.taibahguide.app.data.Festival
import com.taibahguide.app.data.GeoPointD
import com.taibahguide.app.data.HealthFacility
import com.taibahguide.app.data.MadinahAppItem
import com.taibahguide.app.data.MapPin
import com.taibahguide.app.data.MapPreset
import com.taibahguide.app.data.MapTheme
import com.taibahguide.app.data.OutboxItem
import com.taibahguide.app.data.PinKind
import com.taibahguide.app.data.Place
import com.taibahguide.app.data.PrayerTimes
import com.taibahguide.app.data.PrayerTimesCalculator
import com.taibahguide.app.data.RouteMode
import com.taibahguide.app.data.RoutingEngine
import com.taibahguide.app.data.TransitRoute
import com.taibahguide.app.data.WalkableSubsite
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

enum class AppThemePref { SYSTEM, LIGHT, DARK }

class TaibahViewModel(app: Application) : AndroidViewModel(app) {
    val container = (app as TaibahApplication).container
    val db = container.db
    val i18n = container.i18n

    private val _categories = MutableStateFlow<List<Category>>(emptyList())
    val categories: StateFlow<List<Category>> = _categories.asStateFlow()

    private val _places = MutableStateFlow<List<Place>>(emptyList())
    val places: StateFlow<List<Place>> = _places.asStateFlow()

    private val _subsites = MutableStateFlow<List<WalkableSubsite>>(emptyList())
    val subsites: StateFlow<List<WalkableSubsite>> = _subsites.asStateFlow()

    private val _health = MutableStateFlow<List<HealthFacility>>(emptyList())
    val health: StateFlow<List<HealthFacility>> = _health.asStateFlow()

    private val _transit = MutableStateFlow<List<TransitRoute>>(emptyList())
    val transit: StateFlow<List<TransitRoute>> = _transit.asStateFlow()

    private val _festivals = MutableStateFlow<List<Festival>>(emptyList())
    val festivals: StateFlow<List<Festival>> = _festivals.asStateFlow()

    private val _madinahApps = MutableStateFlow<List<MadinahAppItem>>(emptyList())
    val madinahApps: StateFlow<List<MadinahAppItem>> = _madinahApps.asStateFlow()

    private val _favorites = MutableStateFlow<Set<String>>(emptySet())
    val favorites: StateFlow<Set<String>> = _favorites.asStateFlow()

    private val _outbox = MutableStateFlow<List<OutboxItem>>(emptyList())
    val outbox: StateFlow<List<OutboxItem>> = _outbox.asStateFlow()

    private val _prayerTimes = MutableStateFlow(PrayerTimesCalculator.computeForToday())
    val prayerTimes: StateFlow<PrayerTimes> = _prayerTimes.asStateFlow()

    private val _themePref = MutableStateFlow(AppThemePref.SYSTEM)
    val themePref: StateFlow<AppThemePref> = _themePref.asStateFlow()

    private val _activeRoute = MutableStateFlow<ComputedRoute?>(null)
    val activeRoute: StateFlow<ComputedRoute?> = _activeRoute.asStateFlow()

    private val _routeDestination = MutableStateFlow<MapPin?>(null)
    val routeDestination: StateFlow<MapPin?> = _routeDestination.asStateFlow()

    private val _focusedPin = MutableStateFlow<MapPin?>(null)
    val focusedPin: StateFlow<MapPin?> = _focusedPin.asStateFlow()

    private val _mapPreset = MutableStateFlow(MapPreset.ALL)
    val mapPreset: StateFlow<MapPreset> = _mapPreset.asStateFlow()

    private val _mapTheme = MutableStateFlow(MapTheme.HERITAGE)
    val mapTheme: StateFlow<MapTheme> = _mapTheme.asStateFlow()

    private val _companionActive = MutableStateFlow(false)
    val companionActive: StateFlow<Boolean> = _companionActive.asStateFlow()

    private val _companionNearest = MutableStateFlow<MapPin?>(null)
    val companionNearest: StateFlow<MapPin?> = _companionNearest.asStateFlow()

    private val _companionDistM = MutableStateFlow(0)
    val companionDistM: StateFlow<Int> = _companionDistM.asStateFlow()

    private var cachedOfflineRoutes: List<Pair<String, Triple<Double, Int, List<GeoPointD>>>> = emptyList()
    private var demoJob: kotlinx.coroutines.Job? = null

    init {
        loadInitialData()
        startBackgroundSync()
    }

    private fun loadInitialData() {
        viewModelScope.launch(Dispatchers.IO) {
            _categories.value = db.getCategories()
            _places.value = db.getAllPlaces()
            _subsites.value = db.getAllSubsites()
            _health.value = db.getHealthFacilities()
            _transit.value = db.getTransitRoutes()
            _festivals.value = db.getFestivals()
            _madinahApps.value = db.getMadinahApps()
            _favorites.value = db.getFavoriteSlugs()
            _outbox.value = db.getPendingOutbox()
            cachedOfflineRoutes = db.getAllOfflineRoutes()
        }
    }

    fun startBackgroundSync() {
        viewModelScope.launch {
            container.sync.checkOnlineAndFlushOutbox()
            _outbox.value = withContext(Dispatchers.IO) { db.getPendingOutbox() }
        }
    }

    suspend fun searchPlaces(query: String, categorySlug: String? = null, area: String? = null): List<Place> {
        return withContext(Dispatchers.IO) { db.searchPlaces(query, categorySlug, area) }
    }

    fun toggleFavorite(slug: String) {
        viewModelScope.launch(Dispatchers.IO) { _favorites.value = db.toggleFavorite(slug) }
    }

    fun setTheme(pref: AppThemePref) { _themePref.value = pref }
    fun setMapPreset(preset: MapPreset) { _mapPreset.value = preset }
    fun setMapTheme(theme: MapTheme) { _mapTheme.value = theme }

    fun selectPin(pin: MapPin?) {
        _focusedPin.value = pin
    }

    fun clearRoute() {
        _activeRoute.value = null
        _routeDestination.value = null
    }

    fun routeToPin(
        pin: MapPin,
        mode: RouteMode,
        userOrigin: GeoPointD? = null,
        dismissSheet: Boolean = true,
    ) {
        _routeDestination.value = pin
        _focusedPin.value = if (dismissSheet) null else pin
        val origin = userOrigin ?: RoutingEngine.HARAM_ORIGIN
        val dest = GeoPointD(pin.lat, pin.lng)
        viewModelScope.launch(Dispatchers.Default) {
            _activeRoute.value = RoutingEngine.computeRoute(
                from = origin, to = dest, mode = mode,
                cachedRoutes = cachedOfflineRoutes, transitRoutes = _transit.value,
            )
        }
    }

    fun routeToPlaceSlug(slug: String, mode: RouteMode) {
        val p = _places.value.firstOrNull { it.slug == slug } ?: return
        val lat = p.latitude ?: return
        val lng = p.longitude ?: return
        val pin = MapPin(
            id = "place:${p.slug}", titleAr = p.nameAr, titleEn = p.nameEn,
            subtitleAr = p.area, subtitleEn = p.area, kind = PinKind.PLACE,
            categorySlug = p.categorySlug, slug = p.slug, lat = lat, lng = lng,
            colorHex = "#0f3d2e", imageAsset = p.imageMain, rating = p.avgRating,
        )
        routeToPin(pin, mode)
    }

    fun buildAllMapPins(preset: MapPreset = _mapPreset.value): List<MapPin> {
        val pins = mutableListOf<MapPin>()
        for (p in _places.value) {
            val lat = p.latitude ?: continue
            val lng = p.longitude ?: continue
            val include = when (preset) {
                MapPreset.ALL -> true
                MapPreset.SEERAH -> p.categorySlug in setOf("seerah-mosques", "tourist-attractions")
                MapPreset.CENTRAL -> p.area.contains("المركزية") || p.categorySlug == "central-area"
                MapPreset.DINING -> p.categorySlug in setOf("restaurants", "cafes", "dates-gifts")
                MapPreset.HEALTH, MapPreset.TRANSIT -> false
            }
            if (include) {
                pins += MapPin(
                    id = "place:${p.slug}", titleAr = p.nameAr, titleEn = p.nameEn,
                    subtitleAr = p.categoryNameAr, subtitleEn = p.categoryNameEn,
                    kind = PinKind.PLACE, categorySlug = p.categorySlug, slug = p.slug,
                    lat = lat, lng = lng, colorHex = "#0f3d2e", imageAsset = p.imageMain, rating = p.avgRating,
                )
            }
        }
        if (preset == MapPreset.ALL || preset == MapPreset.SEERAH || preset == MapPreset.CENTRAL) {
            for (s in _subsites.value) {
                pins += MapPin(
                    id = "sub:${s.id}", titleAr = s.nameAr, titleEn = s.nameEn,
                    subtitleAr = s.tipAr, subtitleEn = s.tipEn, kind = PinKind.SUBSITE,
                    categorySlug = "subsite", slug = s.parentSlug, lat = s.latitude, lng = s.longitude, colorHex = "#b45309",
                )
            }
        }
        if (preset == MapPreset.ALL || preset == MapPreset.HEALTH) {
            for (h in _health.value) {
                val lat = h.latitude ?: continue
                val lng = h.longitude ?: continue
                pins += MapPin(
                    id = "health:${h.slug}", titleAr = h.nameAr, titleEn = h.nameEn,
                    subtitleAr = h.area, subtitleEn = h.area, kind = PinKind.HEALTH,
                    categorySlug = "health-medical", slug = h.slug, lat = lat, lng = lng, colorHex = "#dc2626", imageAsset = h.imageUrl,
                )
            }
        }
        if (preset == MapPreset.ALL || preset == MapPreset.TRANSIT) {
            val seen = mutableSetOf<String>()
            for (r in _transit.value) {
                for (st in r.stops) {
                    if (seen.add(st.id)) {
                        pins += MapPin(
                            id = "stop:${st.id}", titleAr = st.nameAr, titleEn = st.nameEn,
                            subtitleAr = r.nameAr, subtitleEn = r.nameEn, kind = PinKind.TRANSIT,
                            categorySlug = "transit", slug = r.id, lat = st.lat, lng = st.lng, colorHex = "#0369a1",
                        )
                    }
                }
            }
        }
        return pins
    }

    fun toggleDemoTour() {
        if (_companionActive.value) {
            demoJob?.cancel()
            demoJob = null
            _companionActive.value = false
            return
        }
        val demoPins = buildAllMapPins(MapPreset.SEERAH).take(6)
        if (demoPins.isEmpty()) return
        _companionActive.value = true
        demoJob = viewModelScope.launch {
            var idx = 0
            while (isActive && _companionActive.value) {
                val pin = demoPins[idx % demoPins.size]
                _companionNearest.value = pin
                _companionDistM.value = (idx * 25) % 120
                idx++
                delay(2800)
            }
        }
    }

    fun updateCompanionGps(lat: Double, lng: Double) {
        val origin = GeoPointD(lat, lng)
        val pins = buildAllMapPins(MapPreset.ALL)
        val nearest = pins.minByOrNull { RoutingEngine.haversineKm(origin, GeoPointD(it.lat, it.lng)) } ?: return
        _companionNearest.value = nearest
        _companionDistM.value = (RoutingEngine.haversineKm(origin, GeoPointD(nearest.lat, nearest.lng)) * 1000.0).toInt()
    }

    fun submitOfflineItem(kind: String, payloadJson: String) {
        viewModelScope.launch(Dispatchers.IO) {
            db.addOutboxItem(kind, payloadJson)
            _outbox.value = db.getPendingOutbox()
            container.sync.checkOnlineAndFlushOutbox()
            _outbox.value = db.getPendingOutbox()
        }
    }
}
