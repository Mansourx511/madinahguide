package com.taibahguide.app.ui.screens

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.DirectionsCar
import androidx.compose.material.icons.rounded.DirectionsWalk
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.PlayCircle
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.taibahguide.app.TaibahViewModel
import com.taibahguide.app.data.RouteMode
import com.taibahguide.app.ui.components.OfflineImage
import com.taibahguide.app.ui.theme.EmeraldDeep
import com.taibahguide.app.ui.theme.EmeraldPrimary
import com.taibahguide.app.ui.theme.GoldPrimary

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PlaceDetailScreen(vm: TaibahViewModel, slug: String, onBack: () -> Unit, onRouteOnMap: (String, RouteMode) -> Unit) {
    val places by vm.places.collectAsState()
    val favorites by vm.favorites.collectAsState()
    val subsitesAll by vm.subsites.collectAsState()
    val ctx = LocalContext.current

    val place = remember(places, slug) { places.firstOrNull { it.slug == slug } }
    if (place == null) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Text(vm.i18n.stringFor("no_results")) }
        return
    }

    val subsites = remember(subsitesAll, slug) { subsitesAll.filter { it.parentSlug == slug } }
    val title = vm.i18n.pickLocalized(place.nameAr, place.nameEn)
    val desc = vm.i18n.pickLocalized(place.descriptionAr, place.descriptionEn)
    val area = vm.i18n.translateArea(place.area)
    val hours = vm.i18n.pickLocalized(place.workingHoursAr, place.workingHoursEn)
    val isFav = place.slug in favorites

    var showReviewDialog by remember { mutableStateOf(false) }

    val gallery = remember(place) {
        place.images.mapNotNull { it.localAsset.ifBlank { it.imageUrl }.takeIf { s -> s.isNotBlank() } }
            .ifEmpty { listOf(place.imageMain.ifBlank { "images/hero-madinah-sm.webp" }) }
    }
    val pagerState = rememberPagerState(pageCount = { gallery.size })

    Scaffold(
        topBar = {
            Row(
                modifier = Modifier.fillMaxWidth().background(EmeraldDeep).padding(horizontal = 8.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = null, tint = Color.White) }
                Text(title, color = Color.White, style = MaterialTheme.typography.titleMedium, maxLines = 1, modifier = Modifier.weight(1f).padding(horizontal = 8.dp))
                Row {
                    IconButton(onClick = { vm.toggleFavorite(place.slug) }) {
                        Icon(if (isFav) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder, contentDescription = null, tint = if (isFav) Color(0xFFEF4444) else GoldPrimary)
                    }
                    IconButton(onClick = {
                        val send = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(Intent.EXTRA_TEXT, "$title — https://madinah-guide-sa.web.app/#/place/${place.slug}")
                        }
                        ctx.startActivity(Intent.createChooser(send, vm.i18n.stringFor("share_place")))
                    }) { Icon(Icons.Rounded.Share, contentDescription = null, tint = Color.White) }
                }
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding).background(MaterialTheme.colorScheme.background),
            contentPadding = PaddingValues(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item {
                Box(modifier = Modifier.fillMaxWidth().height(230.dp)) {
                    HorizontalPager(state = pagerState, modifier = Modifier.fillMaxSize()) { idx ->
                        OfflineImage(assetPath = gallery[idx], contentDescription = title, modifier = Modifier.fillMaxSize(), targetWidthPx = 800)
                    }
                    if (gallery.size > 1) {
                        Surface(color = EmeraldDeep.copy(alpha = 0.78f), shape = RoundedCornerShape(12.dp), modifier = Modifier.align(Alignment.BottomEnd).padding(12.dp)) {
                            Text("${pagerState.currentPage + 1}/${gallery.size}", color = Color.White, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
                        }
                    }
                }
            }
            item {
                Column(modifier = Modifier.padding(horizontal = 16.dp)) {
                    Text(title, style = MaterialTheme.typography.headlineMedium)
                    Spacer(Modifier.height(4.dp))
                    Text("$area · ${vm.i18n.translateCategoryName(place.categorySlug, place.categoryNameAr, place.categoryNameEn)}", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
                    if (desc.isNotBlank()) { Spacer(Modifier.height(10.dp)); Text(desc, style = MaterialTheme.typography.bodyLarge) }
                }
            }
            if (place.latitude != null && place.longitude != null) {
                item {
                    Card(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text(vm.i18n.stringFor("directions_btn"), style = MaterialTheme.typography.titleMedium)
                            Spacer(Modifier.height(10.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { onRouteOnMap(place.slug, RouteMode.WALK) }, modifier = Modifier.weight(1f), colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)) {
                                    Icon(Icons.Rounded.DirectionsWalk, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text(vm.i18n.stringFor("route_walk"))
                                }
                                Button(onClick = { onRouteOnMap(place.slug, RouteMode.DRIVE) }, modifier = Modifier.weight(1f), colors = ButtonDefaults.buttonColors(containerColor = EmeraldDeep)) {
                                    Icon(Icons.Rounded.DirectionsCar, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text(vm.i18n.stringFor("route_drive"))
                                }
                                OutlinedButton(onClick = { onRouteOnMap(place.slug, RouteMode.BUS) }, modifier = Modifier.weight(1f)) {
                                    Icon(Icons.Rounded.DirectionsBus, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text(vm.i18n.stringFor("route_bus"))
                                }
                            }
                        }
                    }
                }
            }
            item {
                Card(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (hours.isNotBlank()) Text("${vm.i18n.stringFor("working_hours")}: $hours", style = MaterialTheme.typography.bodyMedium)
                        if (place.avgCostSar.isNotBlank()) Text("${vm.i18n.stringFor("cost_label")}: ${place.avgCostSar}", style = MaterialTheme.typography.bodyMedium)
                        if (place.features.isNotEmpty()) {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                place.features.forEach { feat ->
                                    Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(10.dp)) {
                                        Text(vm.i18n.pickLocalized(feat.featureAr, feat.featureEn), style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
                                    }
                                }
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (place.phone.isNotBlank()) {
                                OutlinedButton(onClick = { runCatching { ctx.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:${place.phone}"))) } }) {
                                    Icon(Icons.Rounded.Call, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp)); Text(vm.i18n.stringFor("call_btn"))
                                }
                            }
                            if (place.websiteUrl.isNotBlank()) {
                                OutlinedButton(onClick = { runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(place.websiteUrl))) } }) {
                                    Icon(Icons.Rounded.Language, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp)); Text(vm.i18n.stringFor("website_btn"))
                                }
                            }
                        }
                    }
                }
            }
            if (subsites.isNotEmpty()) {
                item { Text(vm.i18n.stringFor("walk_subsites_title"), style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(horizontal = 16.dp)) }
                items(subsites, key = { it.id }) { sub ->
                    Card(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), shape = RoundedCornerShape(14.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(vm.i18n.pickLocalized(sub.nameAr, sub.nameEn), style = MaterialTheme.typography.titleMedium)
                                Text("${sub.walkMins} ${vm.i18n.stringFor("min_unit")}", color = GoldPrimary, fontWeight = FontWeight.Bold)
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(vm.i18n.pickLocalized(sub.summaryAr, sub.summaryEn), style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
            }
            if (place.videos.isNotEmpty()) {
                item { Text(vm.i18n.stringFor("videos_title"), style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(horizontal = 16.dp)) }
                items(place.videos, key = { "${it.videoId}_${it.lang}" }) { vid ->
                    Card(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp).clickable {
                            val u = vid.youtubeUrl.ifBlank { "https://www.youtube.com/watch?v=${vid.videoId}" }
                            runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) }
                        },
                        shape = RoundedCornerShape(14.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    ) {
                        Row(modifier = Modifier.padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(modifier = Modifier.size(96.dp, 64.dp).clip(RoundedCornerShape(10.dp)).background(EmeraldDeep), contentAlignment = Alignment.Center) {
                                Icon(Icons.Rounded.PlayCircle, contentDescription = null, tint = GoldPrimary, modifier = Modifier.size(34.dp))
                            }
                            Spacer(Modifier.width(10.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(vid.title, style = MaterialTheme.typography.titleMedium, maxLines = 2)
                                if (vid.channel.isNotBlank()) Text("${vid.channel} · ${vid.duration}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
            item {
                Row(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(vm.i18n.stringFor("reviews_title"), style = MaterialTheme.typography.titleLarge)
                    OutlinedButton(onClick = { showReviewDialog = true }) { Text(vm.i18n.stringFor("add_review")) }
                }
            }
            items(place.reviews, key = { "${it.authorName}_${it.createdAt}" }) { rev ->
                Card(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), shape = RoundedCornerShape(14.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(rev.authorName, fontWeight = FontWeight.Bold)
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Rounded.Star, contentDescription = null, tint = GoldPrimary, modifier = Modifier.size(16.dp))
                                Text("${rev.rating}", fontWeight = FontWeight.Bold)
                            }
                        }
                        Spacer(Modifier.height(4.dp)); Text(rev.comment, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
    }

    if (showReviewDialog) {
        var author by remember { mutableStateOf("") }
        var comment by remember { mutableStateOf("") }
        var rating by remember { mutableIntStateOf(5) }
        AlertDialog(
            onDismissRequest = { showReviewDialog = false },
            title = { Text(vm.i18n.stringFor("add_review")) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = author, onValueChange = { author = it }, label = { Text("Name") }, singleLine = true)
                    OutlinedTextField(value = comment, onValueChange = { comment = it }, label = { Text(vm.i18n.stringFor("reviews_title")) })
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        (1..5).forEach { s ->
                            IconButton(onClick = { rating = s }) {
                                Icon(Icons.Rounded.Star, contentDescription = null, tint = if (s <= rating) GoldPrimary else Color.Gray)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    val safeName = author.ifBlank { "Visitor" }.replace("\"", "'")
                    val safeComment = comment.replace("\"", "'")
                    vm.submitOfflineItem("review", """{"place_slug":"${place.slug}","author":"$safeName","rating":$rating,"comment":"$safeComment"}""")
                    showReviewDialog = false
                    Toast.makeText(ctx, vm.i18n.stringFor("review_saved_offline"), Toast.LENGTH_LONG).show()
                }) { Text(vm.i18n.stringFor("submit_review")) }
            },
            dismissButton = { TextButton(onClick = { showReviewDialog = false }) { Text(vm.i18n.stringFor("close_btn")) } },
        )
    }
}
