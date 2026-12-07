package com.taibahguide.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.taibahguide.app.TaibahViewModel
import com.taibahguide.app.data.Place
import com.taibahguide.app.ui.components.PlaceCard

@Composable
fun ExploreScreen(vm: TaibahViewModel, initialCategory: String?, onOpenPlace: (String) -> Unit) {
    val categories by vm.categories.collectAsState()
    val favorites by vm.favorites.collectAsState()
    val allPlaces by vm.places.collectAsState()

    var query by remember { mutableStateOf("") }
    var selectedCategory by remember(initialCategory) { mutableStateOf(initialCategory) }
    var selectedArea by remember { mutableStateOf<String?>(null) }
    var onlyFeatured by remember { mutableStateOf(false) }
    var onlyFamily by remember { mutableStateOf(false) }
    var rawResults by remember { mutableStateOf<List<Place>>(emptyList()) }

    val areas = remember(allPlaces) { allPlaces.map { it.area }.filter { it.isNotBlank() }.distinct().sorted() }

    LaunchedEffect(query, selectedCategory, selectedArea, allPlaces) {
        rawResults = vm.searchPlaces(query, selectedCategory, selectedArea)
    }

    val results = remember(rawResults, onlyFeatured, onlyFamily) {
        rawResults.filter { p ->
            (!onlyFeatured || p.isFeatured) && (!onlyFamily || p.isFamilyFriendly)
        }
    }

    Column(modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        OutlinedTextField(
            value = query, onValueChange = { query = it },
            placeholder = { Text(vm.i18n.stringFor("web_searchPlaceholder")) },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
            trailingIcon = { if (query.isNotEmpty()) IconButton(onClick = { query = "" }) { Icon(Icons.Rounded.Close, contentDescription = null) } },
            singleLine = true, shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
        )
        LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            item { FilterChip(selected = selectedCategory == null, onClick = { selectedCategory = null }, label = { Text(vm.i18n.stringFor("web_allCategories")) }) }
            items(categories, key = { it.slug }) { cat ->
                FilterChip(
                    selected = selectedCategory == cat.slug,
                    onClick = { selectedCategory = if (selectedCategory == cat.slug) null else cat.slug },
                    label = { Text("${cat.icon} ${vm.i18n.translateCategoryName(cat.slug, cat.nameAr, cat.nameEn)}") },
                )
            }
        }
        if (areas.isNotEmpty()) {
            LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    FilterChip(
                        selected = onlyFeatured,
                        onClick = { onlyFeatured = !onlyFeatured },
                        label = { Text("⭐ ${vm.i18n.stringFor("filter_featured")}") },
                    )
                }
                item {
                    FilterChip(
                        selected = onlyFamily,
                        onClick = { onlyFamily = !onlyFamily },
                        label = { Text("👨\u200D👩\u200D👧\u200D👦 ${vm.i18n.stringFor("filter_family")}") },
                    )
                }
                item { FilterChip(selected = selectedArea == null, onClick = { selectedArea = null }, label = { Text(vm.i18n.stringFor("web_allAreas")) }) }
                items(areas, key = { it }) { area ->
                    FilterChip(
                        selected = selectedArea == area,
                        onClick = { selectedArea = if (selectedArea == area) null else area },
                        label = { Text(vm.i18n.translateArea(area)) },
                    )
                }
            }
        }
        if (results.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(vm.i18n.stringFor("no_results"), color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        } else {
            BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
                val cols = if (maxWidth >= 680.dp) 2 else 1
                LazyVerticalGrid(
                    columns = GridCells.Fixed(cols),
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    items(results, key = { it.slug }) { place ->
                        PlaceCard(place = place, i18n = vm.i18n, isFavorite = place.slug in favorites, onToggleFavorite = { vm.toggleFavorite(place.slug) }, onClick = { onOpenPlace(place.slug) })
                    }
                    item(span = { GridItemSpan(cols) }) { Spacer(Modifier.height(12.dp)) }
                }
            }
        }
    }
}
