package com.taibahguide.app.ui.screens

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AddLocationAlt
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.PlayCircle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.taibahguide.app.TaibahViewModel
import com.taibahguide.app.data.MapPin
import com.taibahguide.app.data.PinKind
import com.taibahguide.app.ui.components.PlaceCard
import com.taibahguide.app.ui.theme.EmeraldDeep
import com.taibahguide.app.ui.theme.EmeraldPrimary
import com.taibahguide.app.ui.theme.EmergencyRed
import com.taibahguide.app.ui.theme.GoldPrimary

@Composable
fun PlannerHubScreen(vm: TaibahViewModel, onOpenPlace: (String) -> Unit, onOpenSubScreen: (String) -> Unit) {
    val places by vm.places.collectAsState()
    val favorites by vm.favorites.collectAsState()
    var days by remember { mutableIntStateOf(3) }

    val itinerary = remember(places, days) {
        val seerah = places.filter { it.categorySlug == "seerah-mosques" }.take(days * 2)
        val central = places.filter { it.categorySlug in setOf("central-area", "tourist-attractions") }.take(days)
        val food = places.filter { it.categorySlug in setOf("restaurants", "dates-gifts", "cafes") }.take(days)
        (1..days).map { day ->
            val dayPlaces = buildList {
                seerah.getOrNull((day - 1) * 2)?.let { add(it) }
                seerah.getOrNull((day - 1) * 2 + 1)?.let { add(it) }
                central.getOrNull(day - 1)?.let { add(it) }
                food.getOrNull(day - 1)?.let { add(it) }
            }
            day to dayPlaces
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { Text(vm.i18n.stringFor("tab_planner"), style = MaterialTheme.typography.headlineMedium) }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                HubActionRow(Icons.Rounded.DirectionsBus, vm.i18n.stringFor("transit_title")) { onOpenSubScreen("transit") }
                HubActionRow(Icons.Rounded.LocalHospital, vm.i18n.stringFor("health_title")) { onOpenSubScreen("health") }
                HubActionRow(Icons.Rounded.Event, vm.i18n.stringFor("festivals_title")) { onOpenSubScreen("festivals") }
                HubActionRow(Icons.Rounded.PhoneAndroid, vm.i18n.stringFor("apps_title")) { onOpenSubScreen("apps") }
                HubActionRow(Icons.Rounded.AddLocationAlt, vm.i18n.stringFor("suggest_place")) { onOpenSubScreen("suggest") }
                HubActionRow(Icons.Rounded.Info, vm.i18n.stringFor("about_title")) { onOpenSubScreen("about") }
            }
        }
        item {
            Spacer(Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.AutoAwesome, contentDescription = null, tint = GoldPrimary)
                Spacer(Modifier.width(6.dp))
                Text(vm.i18n.stringFor("planner_title"), style = MaterialTheme.typography.titleLarge)
            }
            Spacer(Modifier.height(8.dp))
            Text(vm.i18n.stringFor("planner_days"), style = MaterialTheme.typography.bodyMedium)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                (1..5).forEach { d -> FilterChip(selected = days == d, onClick = { days = d }, label = { Text("$d") }) }
            }
        }
        itinerary.forEach { (day, dayPlaces) ->
            item { Text("Day $day", style = MaterialTheme.typography.titleMedium, color = EmeraldPrimary) }
            items(dayPlaces, key = { "plan_${day}_${it.slug}" }) { place ->
                PlaceCard(place = place, i18n = vm.i18n, isFavorite = place.slug in favorites, onToggleFavorite = { vm.toggleFavorite(place.slug) }, onClick = { onOpenPlace(place.slug) })
            }
        }
    }
}

@Composable
private fun HubActionRow(icon: ImageVector, title: String, onClick: () -> Unit) {
    Surface(shape = RoundedCornerShape(14.dp), color = MaterialTheme.colorScheme.surface, tonalElevation = 1.dp, modifier = Modifier.fillMaxWidth().clickable(onClick = onClick)) {
        Row(modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, contentDescription = null, tint = EmeraldPrimary, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(12.dp))
            Text(title, style = MaterialTheme.typography.titleMedium)
        }
    }
}

@Composable
fun SubScreenContainer(title: String, onBack: () -> Unit, content: @Composable (PaddingValues) -> Unit) {
    Scaffold(
        topBar = {
            Row(modifier = Modifier.fillMaxWidth().background(EmeraldDeep).padding(horizontal = 8.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = null, tint = Color.White) }
                Text(title, color = Color.White, style = MaterialTheme.typography.titleLarge)
            }
        },
        content = content,
    )
}

@Composable
fun TransitScreen(vm: TaibahViewModel, onBack: () -> Unit) {
    val routes by vm.transit.collectAsState()
    SubScreenContainer(title = vm.i18n.stringFor("transit_title"), onBack = onBack) { pad ->
        LazyColumn(modifier = Modifier.fillMaxSize().padding(pad).background(MaterialTheme.colorScheme.background), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(routes, key = { it.id }) { route ->
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(vm.i18n.pickLocalized(route.nameAr, route.nameEn), style = MaterialTheme.typography.titleMedium, color = EmeraldPrimary)
                        Text(vm.i18n.pickLocalized(route.hoursAr, route.hoursEn), style = MaterialTheme.typography.bodyMedium)
                        Text(vm.i18n.pickLocalized(route.fareAr, route.fareEn), style = MaterialTheme.typography.labelSmall, color = GoldPrimary)
                        val notes = vm.i18n.pickLocalized(route.notesAr, route.notesEn)
                        if (notes.isNotBlank()) Text(notes, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
    }
}

@Composable
fun HealthScreen(vm: TaibahViewModel, onBack: () -> Unit, onShowOnMap: (MapPin) -> Unit) {
    val facilities by vm.health.collectAsState()
    val ctx = LocalContext.current
    var onlyEmergency by remember { mutableStateOf(false) }
    val filtered = remember(facilities, onlyEmergency) { if (onlyEmergency) facilities.filter { it.hasEmergency } else facilities }

    SubScreenContainer(title = vm.i18n.stringFor("health_title"), onBack = onBack) { pad ->
        LazyColumn(modifier = Modifier.fillMaxSize().padding(pad).background(MaterialTheme.colorScheme.background), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item { FilterChip(selected = onlyEmergency, onClick = { onlyEmergency = !onlyEmergency }, label = { Text(vm.i18n.stringFor("emergency_unit")) }) }
            items(filtered, key = { it.slug }) { f ->
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(vm.i18n.pickLocalized(f.nameAr, f.nameEn), style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                            if (f.hasEmergency) {
                                Surface(color = EmergencyRed.copy(alpha = 0.14f), shape = RoundedCornerShape(8.dp)) {
                                    Text(vm.i18n.stringFor("emergency_unit"), color = EmergencyRed, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
                                }
                            }
                        }
                        Text("${vm.i18n.translateArea(f.area)} · ${if (f.is24Hours) vm.i18n.stringFor("open_24h") else vm.i18n.pickLocalized(f.workingHoursAr, f.workingHoursEn)}", style = MaterialTheme.typography.bodyMedium)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (f.phone.isNotBlank()) {
                                OutlinedButton(onClick = { runCatching { ctx.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:${f.phone}"))) } }) {
                                    Icon(Icons.Rounded.Call, contentDescription = null, modifier = Modifier.size(16.dp)); Spacer(Modifier.width(4.dp)); Text(f.phone)
                                }
                            }
                            if (f.latitude != null && f.longitude != null) {
                                Button(
                                    onClick = {
                                        onShowOnMap(MapPin(id = "health:${f.slug}", titleAr = f.nameAr, titleEn = f.nameEn, subtitleAr = f.area, subtitleEn = f.area, kind = PinKind.HEALTH, categorySlug = "health-medical", slug = f.slug, lat = f.latitude, lng = f.longitude, colorHex = "#dc2626"))
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                                ) { Text(vm.i18n.stringFor("tab_map")) }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun FestivalsScreen(vm: TaibahViewModel, onBack: () -> Unit) {
    val list by vm.festivals.collectAsState()
    SubScreenContainer(title = vm.i18n.stringFor("festivals_title"), onBack = onBack) { pad ->
        LazyColumn(modifier = Modifier.fillMaxSize().padding(pad).background(MaterialTheme.colorScheme.background), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(list, key = { it.id }) { f ->
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(vm.i18n.pickLocalized(f.title, f.title), style = MaterialTheme.typography.titleMedium)
                        Text(vm.i18n.pickLocalized(f.description, f.description), style = MaterialTheme.typography.bodyMedium)
                        if (f.locationName.isNotBlank()) Text(vm.i18n.pickLocalized(f.locationName, f.locationName), style = MaterialTheme.typography.labelSmall, color = GoldPrimary)
                    }
                }
            }
        }
    }
}

@Composable
fun AppsScreen(vm: TaibahViewModel, onBack: () -> Unit) {
    val apps by vm.madinahApps.collectAsState()
    val lang by vm.i18n.activeLang.collectAsState()
    val ctx = LocalContext.current
    SubScreenContainer(title = vm.i18n.stringFor("apps_title"), onBack = onBack) { pad ->
        LazyColumn(modifier = Modifier.fillMaxSize().padding(pad).background(MaterialTheme.colorScheme.background), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(apps, key = { it.slug }) { app ->
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(vm.i18n.pickLocalized(app.nameAr, app.nameEn), style = MaterialTheme.typography.titleMedium)
                        val vids = if (lang == "ar") app.videosAr else app.videosEn.ifEmpty { app.videosAr }
                        vids.take(2).forEach { v ->
                            Row(
                                modifier = Modifier.fillMaxWidth().clickable {
                                    val u = v.youtubeUrl.ifBlank { "https://www.youtube.com/watch?v=${v.videoId}" }
                                    runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) }
                                }.padding(vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Rounded.PlayCircle, contentDescription = null, tint = GoldPrimary)
                                Spacer(Modifier.width(8.dp))
                                Text(v.title, style = MaterialTheme.typography.bodyMedium, maxLines = 2)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun SuggestPlaceScreen(vm: TaibahViewModel, onBack: () -> Unit) {
    val ctx = LocalContext.current
    var name by remember { mutableStateOf("") }
    var area by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }
    SubScreenContainer(title = vm.i18n.stringFor("suggest_place"), onBack = onBack) { pad ->
        Column(modifier = Modifier.fillMaxSize().padding(pad).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Name") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = area, onValueChange = { area = it }, label = { Text(vm.i18n.stringFor("area_label")) }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text(vm.i18n.stringFor("reviews_title")) }, modifier = Modifier.fillMaxWidth(), minLines = 3)
            Button(
                onClick = {
                    vm.submitOfflineItem("suggest_place", """{"name":"${name.replace("\"", "'")}","area":"${area.replace("\"", "'")}","notes":"${notes.replace("\"", "'")}"}""")
                    Toast.makeText(ctx, vm.i18n.stringFor("suggest_sent"), Toast.LENGTH_LONG).show()
                    onBack()
                },
                enabled = name.isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                modifier = Modifier.fillMaxWidth(),
            ) { Text(vm.i18n.stringFor("submit_review")) }
        }
    }
}

@Composable
fun AboutScreen(vm: TaibahViewModel, onBack: () -> Unit) {
    SubScreenContainer(title = vm.i18n.stringFor("about_title"), onBack = onBack) { pad ->
        LazyColumn(modifier = Modifier.fillMaxSize().padding(pad).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Text(vm.i18n.stringFor("app_name"), style = MaterialTheme.typography.headlineMedium, color = EmeraldPrimary)
                Spacer(Modifier.height(6.dp))
                Text(vm.i18n.stringFor("tagline"), style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(10.dp))
                Text(vm.i18n.stringFor("web_footerAbout"), style = MaterialTheme.typography.bodyLarge)
                Spacer(Modifier.height(10.dp))
                Text(vm.i18n.stringFor("web_footerMeta"), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}
