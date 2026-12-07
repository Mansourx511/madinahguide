package com.taibahguide.app.ui.screens

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Color as AndroidColor
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.location.Location
import android.location.LocationManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.DirectionsCar
import androidx.compose.material.icons.rounded.DirectionsWalk
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.MyLocation
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.taibahguide.app.TaibahViewModel
import com.taibahguide.app.data.MapPreset
import com.taibahguide.app.data.MapTheme
import com.taibahguide.app.data.PinKind
import com.taibahguide.app.data.RouteMode
import com.taibahguide.app.ui.theme.EmeraldDeep
import com.taibahguide.app.ui.theme.EmeraldPrimary
import com.taibahguide.app.ui.theme.GoldPrimary
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.osmdroid.tileprovider.IRegisterReceiver
import org.osmdroid.tileprovider.MapTileProviderArray
import org.osmdroid.tileprovider.modules.IArchiveFile
import org.osmdroid.tileprovider.modules.MBTilesFileArchive
import org.osmdroid.tileprovider.modules.MapTileFileArchiveProvider
import org.osmdroid.tileprovider.modules.MapTileModuleProviderBase
import org.osmdroid.tileprovider.tilesource.XYTileSource
import org.osmdroid.tileprovider.util.SimpleRegisterReceiver
import org.osmdroid.util.BoundingBox
import org.osmdroid.util.GeoPoint
import org.osmdroid.views.CustomZoomButtonsController
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.Marker
import org.osmdroid.views.overlay.Polygon
import org.osmdroid.views.overlay.Polyline
import java.io.File
import java.io.FileOutputStream

private val HERITAGE_ZONES = listOf(
    "zone-haram" to listOf(GeoPoint(24.4728, 39.6050), GeoPoint(24.4728, 39.6175), GeoPoint(24.4622, 39.6175), GeoPoint(24.4622, 39.6050)),
    "zone-quba" to listOf(GeoPoint(24.4445, 39.6128), GeoPoint(24.4445, 39.6228), GeoPoint(24.4355, 39.6228), GeoPoint(24.4355, 39.6128)),
    "zone-uhud" to listOf(GeoPoint(24.5105, 39.6075), GeoPoint(24.5105, 39.6210), GeoPoint(24.4995, 39.6210), GeoPoint(24.4995, 39.6075)),
)

private val QUBA_WALKWAY_POINTS = listOf(
    GeoPoint(24.4637, 39.6111),
    GeoPoint(24.4565, 39.6134),
    GeoPoint(24.4492, 39.6156),
    GeoPoint(24.4402, 39.6174),
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TaibahMapScreen(vm: TaibahViewModel, onOpenPlace: (String) -> Unit) {
    val ctx = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current

    val preset by vm.mapPreset.collectAsState()
    val theme by vm.mapTheme.collectAsState()
    val focusedPin by vm.focusedPin.collectAsState()
    val activeRoute by vm.activeRoute.collectAsState()
    val routeDestination by vm.routeDestination.collectAsState()
    val companionActive by vm.companionActive.collectAsState()
    val companionNearest by vm.companionNearest.collectAsState()
    val companionDistM by vm.companionDistM.collectAsState()
    val places by vm.places.collectAsState()
    val subsites by vm.subsites.collectAsState()
    val health by vm.health.collectAsState()
    val transit by vm.transit.collectAsState()

    var searchQuery by remember { mutableStateOf("") }
    var mbtilesFile by remember { mutableStateOf<File?>(null) }
    var mapViewRef by remember { mutableStateOf<MapView?>(null) }

    val allPins = remember(preset, places, subsites, health, transit) { vm.buildAllMapPins(preset) }
    val visiblePins = remember(allPins, searchQuery) {
        val q = searchQuery.trim().lowercase()
        if (q.isBlank()) allPins else allPins.filter { it.titleAr.lowercase().contains(q) || it.titleEn.lowercase().contains(q) }
    }

    LaunchedEffect(Unit) { mbtilesFile = withContext(Dispatchers.IO) { ensureMbtilesCopied(ctx) } }

    LaunchedEffect(activeRoute, mapViewRef) {
        val route = activeRoute ?: return@LaunchedEffect
        val mv = mapViewRef ?: return@LaunchedEffect
        if (route.points.size >= 2) {
            mv.post {
                runCatching {
                    val bbox = BoundingBox.fromGeoPoints(route.points.map { GeoPoint(it.lat, it.lng) })
                    mv.zoomToBoundingBox(bbox, true, 120)
                }
            }
        }
    }

    val permLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        if (granted.values.any { it }) {
            getLastKnownLocationSafe(ctx)?.let { loc ->
                vm.updateCompanionGps(loc.latitude, loc.longitude)
                mapViewRef?.controller?.animateTo(GeoPoint(loc.latitude, loc.longitude))
            }
        }
    }

    DisposableEffect(lifecycleOwner, mapViewRef) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> mapViewRef?.onResume()
                Lifecycle.Event.ON_PAUSE -> mapViewRef?.onPause()
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        mbtilesFile?.let { readyMbtiles ->
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { context -> createOfflineMapView(context, readyMbtiles).also { mapViewRef = it } },
                update = { mv ->
                    applyThemeColorFilter(mv, theme)
                    mv.overlays.clear()

                    HERITAGE_ZONES.forEach { (_, pts) ->
                        mv.overlays.add(Polygon().apply {
                            points = pts
                            fillPaint.color = AndroidColor.argb(38, 15, 61, 46)
                            outlinePaint.color = AndroidColor.argb(145, 200, 162, 74)
                            outlinePaint.strokeWidth = 3f
                        })
                    }

                    mv.overlays.add(Polyline().apply {
                        setPoints(QUBA_WALKWAY_POINTS)
                        outlinePaint.color = AndroidColor.argb(210, 200, 162, 74)
                        outlinePaint.strokeWidth = 7f
                    })

                    activeRoute?.let { route ->
                        if (route.points.size >= 2) {
                            mv.overlays.add(Polyline().apply {
                                setPoints(route.points.map { GeoPoint(it.lat, it.lng) })
                                outlinePaint.color = when (route.mode) {
                                    RouteMode.WALK -> AndroidColor.parseColor("#16a34a")
                                    RouteMode.DRIVE -> AndroidColor.parseColor("#c8a24a")
                                    RouteMode.BUS -> AndroidColor.parseColor("#0284c7")
                                }
                                outlinePaint.strokeWidth = 10f
                            })
                        }
                    }

                    visiblePins.forEach { pin ->
                        mv.overlays.add(Marker(mv).apply {
                            position = GeoPoint(pin.lat, pin.lng)
                            title = vm.i18n.pickLocalized(pin.titleAr, pin.titleEn)
                            setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_BOTTOM)
                            setOnMarkerClickListener { _, _ ->
                                vm.selectPin(pin)
                                mv.controller.animateTo(GeoPoint(pin.lat, pin.lng))
                                true
                            }
                        })
                    }

                    mv.invalidate()
                }
            )
        }

        Column(modifier = Modifier.align(Alignment.TopCenter).fillMaxWidth().padding(top = 10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Surface(shape = RoundedCornerShape(16.dp), color = MaterialTheme.colorScheme.surface, shadowElevation = 4.dp, modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp)) {
                Row(modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = searchQuery, onValueChange = { searchQuery = it },
                        placeholder = { Text("${vm.i18n.formatDigits(visiblePins.size.toString())} · ${vm.i18n.stringFor("web_searchBtn")}", maxLines = 1, overflow = TextOverflow.Ellipsis) },
                        leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                        trailingIcon = { if (searchQuery.isNotEmpty()) IconButton(onClick = { searchQuery = "" }) { Icon(Icons.Rounded.Close, contentDescription = null) } },
                        singleLine = true, modifier = Modifier.weight(1f),
                    )
                    IconButton(onClick = {
                        vm.setMapTheme(when (theme) {
                            MapTheme.HERITAGE -> MapTheme.NIGHT
                            MapTheme.NIGHT -> MapTheme.FOCUS
                            MapTheme.FOCUS -> MapTheme.HERITAGE
                        })
                    }) { Icon(Icons.Rounded.Palette, contentDescription = null, tint = EmeraldPrimary) }
                }
            }

            LazyRow(contentPadding = PaddingValues(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                val itemsList = listOf(MapPreset.ALL to "preset_all", MapPreset.SEERAH to "preset_seerah", MapPreset.CENTRAL to "preset_central", MapPreset.HEALTH to "preset_health", MapPreset.TRANSIT to "preset_transit", MapPreset.DINING to "preset_dining")
                items(itemsList, key = { it.first.id }) { (p, key) ->
                    val isSelected = preset == p
                    FilterChip(
                        selected = isSelected,
                        onClick = { vm.setMapPreset(p) },
                        label = { Text(vm.i18n.stringFor(key), fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium) },
                        colors = FilterChipDefaults.filterChipColors(
                            containerColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.96f),
                            labelColor = MaterialTheme.colorScheme.onSurface,
                            selectedContainerColor = EmeraldPrimary,
                            selectedLabelColor = Color.White,
                        ),
                        border = FilterChipDefaults.filterChipBorder(
                            enabled = true,
                            selected = isSelected,
                            borderColor = MaterialTheme.colorScheme.outlineVariant,
                            selectedBorderColor = EmeraldPrimary,
                        ),
                        elevation = FilterChipDefaults.filterChipElevation(elevation = 3.dp, pressedElevation = 5.dp),
                    )
                }
            }
        }

        Column(modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.End) {
            FloatingActionButton(onClick = { vm.toggleDemoTour() }, containerColor = if (companionActive) Color(0xFFDC2626) else GoldPrimary, contentColor = if (companionActive) Color.White else EmeraldDeep) {
                Icon(if (companionActive) Icons.Rounded.Stop else Icons.Rounded.PlayArrow, contentDescription = vm.i18n.stringFor("companion_demo"))
            }
            FloatingActionButton(
                onClick = {
                    val fine = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION)
                    if (fine == PackageManager.PERMISSION_GRANTED) {
                        val loc = getLastKnownLocationSafe(ctx)
                        if (loc != null) {
                            vm.updateCompanionGps(loc.latitude, loc.longitude)
                            mapViewRef?.controller?.animateTo(GeoPoint(loc.latitude, loc.longitude))
                        } else {
                            mapViewRef?.controller?.animateTo(GeoPoint(24.4672, 39.6111))
                        }
                    } else {
                        permLauncher.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                    }
                },
                containerColor = EmeraldPrimary, contentColor = Color.White,
            ) { Icon(Icons.Rounded.MyLocation, contentDescription = null) }
        }

        val activeRouteVal = activeRoute
        val routeDestVal = routeDestination
        if (activeRouteVal != null && routeDestVal != null && focusedPin == null) {
            val modeIcon = when (activeRouteVal.mode) {
                RouteMode.WALK -> Icons.Rounded.DirectionsWalk
                RouteMode.DRIVE -> Icons.Rounded.DirectionsCar
                RouteMode.BUS -> Icons.Rounded.DirectionsBus
            }
            Card(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = 12.dp, bottom = 16.dp, end = 86.dp),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 6.dp),
            ) {
                Row(
                    modifier = Modifier
                        .clickable { vm.selectPin(routeDestVal) }
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Surface(color = EmeraldPrimary.copy(alpha = 0.12f), shape = RoundedCornerShape(10.dp)) {
                        Icon(modeIcon, contentDescription = null, tint = EmeraldPrimary, modifier = Modifier.padding(8.dp).size(20.dp))
                    }
                    Spacer(Modifier.width(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            vm.i18n.pickLocalized(routeDestVal.titleAr, routeDestVal.titleEn),
                            style = MaterialTheme.typography.titleMedium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        val distText = vm.i18n.formatDigits("${activeRouteVal.distanceKm}")
                        val durText = vm.i18n.formatDigits("${activeRouteVal.durationMinutes}")
                        Text(
                            "$distText ${vm.i18n.stringFor("km_unit")} · ~$durText ${vm.i18n.stringFor("min_unit")}",
                            style = MaterialTheme.typography.labelLarge,
                            color = EmeraldPrimary,
                            maxLines = 1,
                        )
                    }
                    IconButton(onClick = { vm.clearRoute() }) {
                        Icon(Icons.Rounded.Close, contentDescription = vm.i18n.stringFor("close_btn"), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        } else {
            companionNearest?.let { nearest ->
                Card(modifier = Modifier.align(Alignment.BottomStart).padding(start = 12.dp, bottom = 16.dp, end = 86.dp), shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = EmeraldDeep)) {
                    Row(
                        modifier = Modifier.clickable {
                            vm.selectPin(nearest)
                            mapViewRef?.controller?.animateTo(GeoPoint(nearest.lat, nearest.lng))
                        }.padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Rounded.Explore, contentDescription = null, tint = GoldPrimary, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(8.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${vm.i18n.stringFor("companion_nearest")} · ${vm.i18n.formatDigits(companionDistM.toString())} ${vm.i18n.stringFor("m_unit")}", color = GoldPrimary, style = MaterialTheme.typography.labelSmall)
                            Text(vm.i18n.pickLocalized(nearest.titleAr, nearest.titleEn), color = Color.White, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                    }
                }
            }
        }
    }

    focusedPin?.let { pin ->
        ModalBottomSheet(onDismissRequest = { vm.selectPin(null) }) {
            Column(modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        vm.i18n.pickLocalized(pin.titleAr, pin.titleEn),
                        style = MaterialTheme.typography.titleLarge,
                        modifier = Modifier.weight(1f),
                    )
                    IconButton(onClick = { vm.selectPin(null) }) {
                        Icon(Icons.Rounded.Close, contentDescription = vm.i18n.stringFor("close_btn"))
                    }
                }
                val sub = vm.i18n.pickLocalized(pin.subtitleAr, pin.subtitleEn)
                if (sub.isNotBlank()) Text(sub, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)

                activeRoute?.let { r ->
                    Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(12.dp)) {
                        Row(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    "${vm.i18n.formatDigits("${r.distanceKm}")} ${vm.i18n.stringFor("km_unit")} · ~${vm.i18n.formatDigits("${r.durationMinutes}")} ${vm.i18n.stringFor("min_unit")}",
                                    fontWeight = FontWeight.Bold,
                                    color = EmeraldDeep,
                                )
                                if (r.transitSummaryAr.isNotBlank()) {
                                    Spacer(Modifier.height(2.dp))
                                    Text(vm.i18n.pickLocalized(r.transitSummaryAr, r.transitSummaryEn), style = MaterialTheme.typography.bodyMedium)
                                }
                            }
                            IconButton(onClick = { vm.clearRoute() }) {
                                Icon(Icons.Rounded.Close, contentDescription = vm.i18n.stringFor("close_btn"), tint = EmeraldDeep)
                            }
                        }
                    }
                }

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { vm.routeToPin(pin, RouteMode.WALK) }, modifier = Modifier.weight(1f), colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)) {
                        Icon(Icons.Rounded.DirectionsWalk, contentDescription = null, modifier = Modifier.size(16.dp)); Spacer(Modifier.width(4.dp)); Text(vm.i18n.stringFor("route_walk"), maxLines = 1)
                    }
                    Button(onClick = { vm.routeToPin(pin, RouteMode.DRIVE) }, modifier = Modifier.weight(1f), colors = ButtonDefaults.buttonColors(containerColor = EmeraldDeep)) {
                        Icon(Icons.Rounded.DirectionsCar, contentDescription = null, modifier = Modifier.size(16.dp)); Spacer(Modifier.width(4.dp)); Text(vm.i18n.stringFor("route_drive"), maxLines = 1)
                    }
                    OutlinedButton(onClick = { vm.routeToPin(pin, RouteMode.BUS) }, modifier = Modifier.weight(1f)) {
                        Icon(Icons.Rounded.DirectionsBus, contentDescription = null, modifier = Modifier.size(16.dp)); Spacer(Modifier.width(4.dp)); Text(vm.i18n.stringFor("route_bus"), maxLines = 1)
                    }
                }

                if (pin.kind == PinKind.PLACE || pin.kind == PinKind.SUBSITE) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                        TextButton(onClick = { val s = pin.slug; vm.selectPin(null); onOpenPlace(s) }) { Text(vm.i18n.stringFor("web_detailsBtn")) }
                    }
                }
                Spacer(Modifier.height(14.dp))
            }
        }
    }
}

private fun ensureMbtilesCopied(context: Context): File? {
    val outFile = File(context.filesDir, "madinah_v30.mbtiles")
    if (outFile.exists() && outFile.length() > 1024L) return outFile
    return runCatching {
        context.assets.open("madinah.mbtiles").use { input -> FileOutputStream(outFile).use { output -> input.copyTo(output) } }
        outFile
    }.getOrNull()
}

private fun createOfflineMapView(context: Context, mbtiles: File): MapView {
    val mv = MapView(context)
    val tileSource = XYTileSource("TaibahOffline", 11, 18, 256, ".png", arrayOf("https://tile.openstreetmap.org/"))
    val receiver: IRegisterReceiver = SimpleRegisterReceiver(context)
    val archive: IArchiveFile = MBTilesFileArchive.getDatabaseFileArchive(mbtiles)
    val archiveProvider = MapTileFileArchiveProvider(receiver, tileSource, arrayOf(archive))
    mv.tileProvider = MapTileProviderArray(tileSource, receiver, arrayOf<MapTileModuleProviderBase>(archiveProvider))
    mv.setUseDataConnection(false)
    mv.setMultiTouchControls(true)
    mv.zoomController.setVisibility(CustomZoomButtonsController.Visibility.NEVER)
    mv.isHorizontalMapRepetitionEnabled = false
    mv.isVerticalMapRepetitionEnabled = false
    mv.setScrollableAreaLimitDouble(BoundingBox(24.75, 39.78, 24.33, 39.40))
    mv.minZoomLevel = 11.0
    mv.maxZoomLevel = 18.0
    mv.controller.setZoom(14.0)
    mv.controller.setCenter(GeoPoint(24.4672, 39.6111))
    return mv
}

private fun applyThemeColorFilter(mv: MapView, theme: MapTheme) {
    val filter = when (theme) {
        MapTheme.HERITAGE -> ColorMatrixColorFilter(ColorMatrix(floatArrayOf(1.02f,0f,0f,0f,4f, 0f,0.99f,0f,0f,2f, 0f,0f,0.92f,0f,0f, 0f,0f,0f,1f,0f)))
        MapTheme.NIGHT -> ColorMatrixColorFilter(ColorMatrix(floatArrayOf(-0.88f,0f,0f,0f,232f, 0f,-0.82f,0f,0f,240f, 0f,0f,-0.86f,0f,235f, 0f,0f,0f,1f,0f)))
        MapTheme.FOCUS -> ColorMatrixColorFilter(ColorMatrix().apply { setSaturation(0.35f) })
    }
    mv.overlayManager.tilesOverlay.setColorFilter(filter)
}

@SuppressLint("MissingPermission")
private fun getLastKnownLocationSafe(ctx: Context): Location? {
    val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null
    for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
        runCatching { lm.getLastKnownLocation(p) }.getOrNull()?.let { return it }
    }
    return null
}
