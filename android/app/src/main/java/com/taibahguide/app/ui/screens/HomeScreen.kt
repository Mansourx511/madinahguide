package com.taibahguide.app.ui.screens

import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.Map
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.taibahguide.app.TaibahViewModel
import com.taibahguide.app.data.Category
import com.taibahguide.app.data.PrayerTimes
import com.taibahguide.app.ui.components.OfflineImage
import com.taibahguide.app.ui.components.PlaceCard
import com.taibahguide.app.ui.theme.EmeraldDeep
import com.taibahguide.app.ui.theme.EmeraldPrimary
import com.taibahguide.app.ui.theme.GoldPrimary
import com.taibahguide.app.ui.theme.GoldSoft

@Composable
fun HomeScreen(
    vm: TaibahViewModel,
    onOpenPlace: (String) -> Unit,
    onOpenExplore: (categorySlug: String?) -> Unit,
    onOpenMap: () -> Unit,
    onOpenSubScreen: (String) -> Unit,
    onOpenLanguages: () -> Unit,
) {
    val categories by vm.categories.collectAsState()
    val places by vm.places.collectAsState()
    val favorites by vm.favorites.collectAsState()
    val prayers by vm.prayerTimes.collectAsState()
    val activeLang by vm.i18n.activeLang.collectAsState()

    val featured = places.filter { it.isFeatured }.take(8).ifEmpty { places.take(8) }
    val mostVisited = places.sortedByDescending { it.visitCount }.take(8)
    val editorial = places.filter { it.isEditorialPick || it.isRecommended }.take(6)

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            HeroBanner(
                vm = vm, activeLang = activeLang,
                onSearchClick = { onOpenExplore(null) },
                onMapClick = onOpenMap,
                onLanguageClick = onOpenLanguages,
            )
        }
        item { PrayerTimesCard(vm = vm, prayers = prayers) }
        item {
            SectionHeader(title = vm.i18n.stringFor("web_categoriesTitle"))
            Spacer(Modifier.height(8.dp))
            LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                items(categories, key = { it.slug }) { cat ->
                    CategoryPill(
                        category = cat,
                        label = vm.i18n.translateCategoryName(cat.slug, cat.nameAr, cat.nameEn),
                        onClick = { onOpenExplore(cat.slug) },
                    )
                }
            }
        }
        item { QuickHubGrid(vm = vm, onOpenSubScreen = onOpenSubScreen) }
        if (featured.isNotEmpty()) {
            item {
                SectionHeader(title = vm.i18n.stringFor("web_famousLandmarks"), actionText = vm.i18n.stringFor("web_showMore"), onAction = { onOpenExplore(null) })
                Spacer(Modifier.height(8.dp))
                LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(featured, key = { "feat_${it.slug}" }) { place ->
                        PlaceCard(
                            place = place, i18n = vm.i18n, isFavorite = place.slug in favorites,
                            onToggleFavorite = { vm.toggleFavorite(place.slug) },
                            onClick = { onOpenPlace(place.slug) }, modifier = Modifier.width(248.dp),
                        )
                    }
                }
            }
        }
        item { SectionHeader(title = vm.i18n.stringFor("web_mostVisited"), actionText = vm.i18n.stringFor("web_showMore"), onAction = { onOpenExplore(null) }) }
        items(mostVisited, key = { "mv_${it.slug}" }) { place ->
            Box(modifier = Modifier.padding(horizontal = 16.dp)) {
                PlaceCard(place = place, i18n = vm.i18n, isFavorite = place.slug in favorites, onToggleFavorite = { vm.toggleFavorite(place.slug) }, onClick = { onOpenPlace(place.slug) })
            }
        }
        if (editorial.isNotEmpty()) {
            item {
                SectionHeader(title = vm.i18n.stringFor("web_editorialPicks"))
                Spacer(Modifier.height(8.dp))
                LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(editorial, key = { "ed_${it.slug}" }) { place ->
                        PlaceCard(place = place, i18n = vm.i18n, isFavorite = place.slug in favorites, onToggleFavorite = { vm.toggleFavorite(place.slug) }, onClick = { onOpenPlace(place.slug) }, modifier = Modifier.width(248.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun HeroBanner(vm: TaibahViewModel, activeLang: String, onSearchClick: () -> Unit, onMapClick: () -> Unit, onLanguageClick: () -> Unit) {
    Box(
        modifier = Modifier.fillMaxWidth().height(250.dp).clip(RoundedCornerShape(bottomStart = 26.dp, bottomEnd = 26.dp)).background(EmeraldDeep),
    ) {
        OfflineImage(assetPath = "images/hero-madinah-sm.webp", contentDescription = vm.i18n.stringFor("app_name"), modifier = Modifier.fillMaxSize(), targetWidthPx = 760)
        Box(modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(EmeraldDeep.copy(alpha = 0.78f), EmeraldDeep.copy(alpha = 0.62f), EmeraldDeep.copy(alpha = 0.94f)))))
        Column(modifier = Modifier.fillMaxSize().padding(horizontal = 18.dp, vertical = 16.dp), verticalArrangement = Arrangement.SpaceBetween) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Surface(color = GoldPrimary.copy(alpha = 0.2f), shape = RoundedCornerShape(20.dp)) {
                    Text("✓ ${vm.i18n.stringFor("offline_ready")}", color = GoldPrimary, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp))
                }
                Surface(color = Color.White.copy(alpha = 0.14f), shape = RoundedCornerShape(20.dp), modifier = Modifier.clickable(onClick = onLanguageClick)) {
                    Row(modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.Language, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(activeLang.uppercase(), color = Color.White, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                    }
                }
            }
            Column {
                Text(vm.i18n.stringFor("web_heroTitle"), color = Color.White, style = MaterialTheme.typography.headlineMedium)
                Spacer(Modifier.height(4.dp))
                Text(vm.i18n.stringFor("tagline"), color = Color(0xFFD6E5DE), style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Surface(color = Color.White, shape = RoundedCornerShape(14.dp), modifier = Modifier.weight(1f).height(44.dp).clickable(onClick = onSearchClick)) {
                    Row(modifier = Modifier.padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.Search, contentDescription = null, tint = EmeraldPrimary, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(vm.i18n.stringFor("web_searchPlaceholder"), color = Color(0xFF5A6B64), style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }
                Surface(color = GoldPrimary, shape = RoundedCornerShape(14.dp), modifier = Modifier.height(44.dp).clickable(onClick = onMapClick)) {
                    Row(modifier = Modifier.padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.Map, contentDescription = null, tint = EmeraldDeep, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(vm.i18n.stringFor("tab_map"), color = EmeraldDeep, style = MaterialTheme.typography.labelLarge)
                    }
                }
            }
        }
    }
}

@Composable
private fun PrayerTimesCard(vm: TaibahViewModel, prayers: PrayerTimes) {
    Card(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text(vm.i18n.stringFor("prayer_times_title"), style = MaterialTheme.typography.titleMedium)
                Surface(color = GoldSoft, shape = RoundedCornerShape(10.dp)) {
                    val remText = vm.i18n.formatDigits("${prayers.minutesUntilNext}")
                    val nextTimeText = vm.i18n.formatDigits(prayers.nextTime)
                    Text(
                        "${vm.i18n.stringFor(prayers.nextNameKey)} · $nextTimeText · $remText ${vm.i18n.stringFor("min_unit")}",
                        color = EmeraldDeep,
                        style = MaterialTheme.typography.labelSmall,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                }
            }
            Spacer(Modifier.height(10.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                val items = listOf("prayer_fajr" to prayers.fajr, "prayer_sunrise" to prayers.sunrise, "prayer_dhuhr" to prayers.dhuhr, "prayer_asr" to prayers.asr, "prayer_maghrib" to prayers.maghrib, "prayer_isha" to prayers.isha)
                items.forEach { (key, time) ->
                    val isNext = key == prayers.nextNameKey
                    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(if (isNext) EmeraldPrimary else Color.Transparent).padding(horizontal = 6.dp, vertical = 5.dp)) {
                        Text(vm.i18n.stringFor(key), style = MaterialTheme.typography.labelSmall, color = if (isNext) GoldPrimary else MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 10.5.sp)
                        Text(vm.i18n.formatDigits(time), style = MaterialTheme.typography.labelLarge, color = if (isNext) Color.White else MaterialTheme.colorScheme.onSurface)
                    }
                }
            }
        }
    }
}

@Composable
private fun CategoryPill(category: Category, label: String, onClick: () -> Unit) {
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surface,
        tonalElevation = 2.dp,
        shadowElevation = 1.dp,
        modifier = Modifier.width(126.dp).height(104.dp).clickable(onClick = onClick),
    ) {
        Column(
            modifier = Modifier.fillMaxSize().padding(10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Text(category.icon, fontSize = 22.sp)
            Spacer(Modifier.height(4.dp))
            Text(label, style = MaterialTheme.typography.labelLarge, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
private fun QuickHubGrid(vm: TaibahViewModel, onOpenSubScreen: (String) -> Unit) {
    val entries = listOf(
        Triple("health", vm.i18n.stringFor("health_title"), Icons.Rounded.LocalHospital),
        Triple("transit", vm.i18n.stringFor("transit_title"), Icons.Rounded.DirectionsBus),
        Triple("festivals", vm.i18n.stringFor("festivals_title"), Icons.Rounded.Event),
        Triple("apps", vm.i18n.stringFor("apps_title"), Icons.Rounded.PhoneAndroid),
    )
    Row(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        entries.forEach { (route, label, icon) -> QuickHubTile(icon, label, { onOpenSubScreen(route) }, Modifier.weight(1f)) }
    }
}

@Composable
private fun QuickHubTile(icon: ImageVector, label: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Surface(shape = RoundedCornerShape(14.dp), color = MaterialTheme.colorScheme.surface, tonalElevation = 2.dp, modifier = modifier.height(74.dp).clickable(onClick = onClick)) {
        Column(modifier = Modifier.fillMaxSize().padding(6.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            Icon(icon, contentDescription = null, tint = EmeraldPrimary, modifier = Modifier.size(22.dp))
            Spacer(Modifier.height(4.dp))
            Text(label, style = MaterialTheme.typography.labelSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
private fun SectionHeader(title: String, actionText: String? = null, onAction: (() -> Unit)? = null) {
    Row(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        Text(title, style = MaterialTheme.typography.titleLarge)
        if (actionText != null && onAction != null) {
            Text(actionText, style = MaterialTheme.typography.labelLarge, color = EmeraldPrimary, modifier = Modifier.clickable(onClick = onAction))
        }
    }
}
