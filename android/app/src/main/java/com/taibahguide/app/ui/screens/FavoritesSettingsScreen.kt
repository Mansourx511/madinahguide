package com.taibahguide.app.ui.screens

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.Sync
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.taibahguide.app.AppThemePref
import com.taibahguide.app.TaibahViewModel
import com.taibahguide.app.ui.components.PlaceCard
import com.taibahguide.app.ui.theme.EmeraldPrimary
import com.taibahguide.app.ui.theme.GoldPrimary

@Composable
fun FavoritesSettingsScreen(vm: TaibahViewModel, onOpenPlace: (String) -> Unit) {
    val places by vm.places.collectAsState()
    val favorites by vm.favorites.collectAsState()
    val outbox by vm.outbox.collectAsState()
    val selectedLangPref by vm.i18n.selectedPref.collectAsState()
    val themePref by vm.themePref.collectAsState()

    val favPlaces = remember(places, favorites) { places.filter { it.slug in favorites } }

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { Text(vm.i18n.stringFor("tab_favorites"), style = MaterialTheme.typography.headlineMedium) }
        item {
            Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Row(modifier = Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(vm.i18n.stringFor("offline_ready"), style = MaterialTheme.typography.titleMedium)
                        Text("${vm.i18n.stringFor("outbox_pending")}: ${outbox.size}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Button(onClick = { vm.startBackgroundSync() }, colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)) {
                        Icon(Icons.Rounded.Sync, contentDescription = null)
                        Spacer(Modifier.padding(2.dp))
                        Text(vm.i18n.stringFor("sync_now"))
                    }
                }
            }
        }
        item {
            Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(vm.i18n.stringFor("theme_title"), style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(selected = themePref == AppThemePref.SYSTEM, onClick = { vm.setTheme(AppThemePref.SYSTEM) }, label = { Text(vm.i18n.stringFor("theme_system")) })
                        FilterChip(selected = themePref == AppThemePref.LIGHT, onClick = { vm.setTheme(AppThemePref.LIGHT) }, label = { Text(vm.i18n.stringFor("theme_light")) })
                        FilterChip(selected = themePref == AppThemePref.DARK, onClick = { vm.setTheme(AppThemePref.DARK) }, label = { Text(vm.i18n.stringFor("theme_dark")) })
                    }
                }
            }
        }
        if (favPlaces.isEmpty()) {
            item {
                Surface(shape = RoundedCornerShape(14.dp), color = MaterialTheme.colorScheme.surface, modifier = Modifier.fillMaxWidth()) {
                    Text(vm.i18n.stringFor("no_favorites"), modifier = Modifier.padding(16.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        } else {
            items(favPlaces, key = { "fav_${it.slug}" }) { place ->
                PlaceCard(place = place, i18n = vm.i18n, isFavorite = true, onToggleFavorite = { vm.toggleFavorite(place.slug) }, onClick = { onOpenPlace(place.slug) })
            }
        }
        item {
            Spacer(Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.Language, contentDescription = null, tint = EmeraldPrimary)
                Spacer(Modifier.padding(4.dp))
                Text(vm.i18n.stringFor("language_title"), style = MaterialTheme.typography.titleLarge)
            }
        }
        item {
            Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column {
                    val autoSelected = selectedLangPref == "auto"
                    Row(modifier = Modifier.fillMaxWidth().clickable { vm.i18n.setLanguage("auto") }.padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = autoSelected, onClick = { vm.i18n.setLanguage("auto") })
                        Text(vm.i18n.stringFor("web_autoLangLabel"), style = MaterialTheme.typography.bodyLarge)
                    }
                    vm.i18n.supportedLanguages.forEach { lang ->
                        val isSel = selectedLangPref == lang.code
                        Row(modifier = Modifier.fillMaxWidth().clickable { vm.i18n.setLanguage(lang.code) }.padding(horizontal = 14.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                RadioButton(selected = isSel, onClick = { vm.i18n.setLanguage(lang.code) })
                                Text(lang.label, style = MaterialTheme.typography.bodyLarge)
                            }
                            if (isSel) Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = GoldPrimary)
                        }
                    }
                }
            }
        }
    }
}
