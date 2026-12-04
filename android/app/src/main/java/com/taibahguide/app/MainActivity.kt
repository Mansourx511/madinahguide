package com.taibahguide.app

import android.os.Bundle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.appcompat.app.AppCompatActivity
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Map
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.taibahguide.app.data.MapPreset
import com.taibahguide.app.ui.screens.AboutScreen
import com.taibahguide.app.ui.screens.AppsScreen
import com.taibahguide.app.ui.screens.ExploreScreen
import com.taibahguide.app.ui.screens.FavoritesSettingsScreen
import com.taibahguide.app.ui.screens.FestivalsScreen
import com.taibahguide.app.ui.screens.HealthScreen
import com.taibahguide.app.ui.screens.HomeScreen
import com.taibahguide.app.ui.screens.PlaceDetailScreen
import com.taibahguide.app.ui.screens.PlannerHubScreen
import com.taibahguide.app.ui.screens.SuggestPlaceScreen
import com.taibahguide.app.ui.screens.TaibahMapScreen
import com.taibahguide.app.ui.screens.TransitScreen
import com.taibahguide.app.ui.theme.TaibahTheme

sealed class ScreenRoute {
    data class Tab(val index: Int, val exploreCat: String? = null) : ScreenRoute()
    data class PlaceDetail(val slug: String) : ScreenRoute()
    data class Sub(val name: String) : ScreenRoute()
}

class MainActivity : AppCompatActivity() {
    private val vm: TaibahViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { TaibahRootApp(vm) }
    }
}

@Composable
fun TaibahRootApp(vm: TaibahViewModel) {
    val themePref by vm.themePref.collectAsState()
    val activeLang by vm.i18n.activeLang.collectAsState()
    val trVersion by vm.i18n.trVersion.collectAsState()
    val selectedLangPref by vm.i18n.selectedPref.collectAsState()

    val layoutDir = if (vm.i18n.isRtlLang(activeLang)) LayoutDirection.Rtl else LayoutDirection.Ltr
    val backStack = remember { mutableStateListOf<ScreenRoute>(ScreenRoute.Tab(0)) }
    val current = backStack.lastOrNull() ?: ScreenRoute.Tab(0)
    var showLangDialog by remember { mutableStateOf(false) }

    BackHandler(enabled = backStack.size > 1 || (current is ScreenRoute.Tab && current.index != 0)) {
        if (backStack.size > 1) backStack.removeAt(backStack.lastIndex) else backStack[0] = ScreenRoute.Tab(0)
    }

    fun selectTab(idx: Int, exploreCat: String? = null) {
        backStack.clear()
        backStack.add(ScreenRoute.Tab(idx, exploreCat))
    }

    val _tr = trVersion

    CompositionLocalProvider(LocalLayoutDirection provides layoutDir) {
        TaibahTheme(themePref = themePref) {
            Scaffold(
                bottomBar = {
                    if (current is ScreenRoute.Tab) {
                        NavigationBar {
                            val tabs = listOf(
                                Triple(0, "tab_home", Icons.Rounded.Home),
                                Triple(1, "tab_map", Icons.Rounded.Map),
                                Triple(2, "tab_explore", Icons.Rounded.Explore),
                                Triple(3, "tab_planner", Icons.Rounded.GridView),
                                Triple(4, "tab_favorites", Icons.Rounded.Favorite),
                            )
                            tabs.forEach { (idx, labelKey, icon) ->
                                NavigationBarItem(
                                    selected = current.index == idx,
                                    onClick = { selectTab(idx) },
                                    icon = { Icon(icon, contentDescription = null) },
                                    label = { Text(vm.i18n.stringFor(labelKey), maxLines = 1) },
                                )
                            }
                        }
                    }
                }
            ) { innerPadding ->
                Box(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
                    when (current) {
                        is ScreenRoute.Tab -> when (current.index) {
                            0 -> HomeScreen(
                                vm = vm,
                                onOpenPlace = { backStack.add(ScreenRoute.PlaceDetail(it)) },
                                onOpenExplore = { selectTab(2, it) },
                                onOpenMap = { selectTab(1) },
                                onOpenSubScreen = { backStack.add(ScreenRoute.Sub(it)) },
                                onOpenLanguages = { showLangDialog = true },
                            )
                            1 -> TaibahMapScreen(vm = vm, onOpenPlace = { backStack.add(ScreenRoute.PlaceDetail(it)) })
                            2 -> ExploreScreen(vm = vm, initialCategory = current.exploreCat, onOpenPlace = { backStack.add(ScreenRoute.PlaceDetail(it)) })
                            3 -> PlannerHubScreen(vm = vm, onOpenPlace = { backStack.add(ScreenRoute.PlaceDetail(it)) }, onOpenSubScreen = { backStack.add(ScreenRoute.Sub(it)) })
                            else -> FavoritesSettingsScreen(vm = vm, onOpenPlace = { backStack.add(ScreenRoute.PlaceDetail(it)) })
                        }
                        is ScreenRoute.PlaceDetail -> PlaceDetailScreen(
                            vm = vm, slug = current.slug,
                            onBack = { if (backStack.size > 1) backStack.removeAt(backStack.lastIndex) else selectTab(0) },
                            onRouteOnMap = { slug, mode -> vm.routeToPlaceSlug(slug, mode); selectTab(1) },
                        )
                        is ScreenRoute.Sub -> when (current.name) {
                            "transit" -> TransitScreen(vm) { backStack.removeAt(backStack.lastIndex) }
                            "health" -> HealthScreen(vm, { backStack.removeAt(backStack.lastIndex) }) { pin -> vm.setMapPreset(MapPreset.HEALTH); vm.selectPin(pin); selectTab(1) }
                            "festivals" -> FestivalsScreen(vm) { backStack.removeAt(backStack.lastIndex) }
                            "apps" -> AppsScreen(vm) { backStack.removeAt(backStack.lastIndex) }
                            "suggest" -> SuggestPlaceScreen(vm) { backStack.removeAt(backStack.lastIndex) }
                            else -> AboutScreen(vm) { backStack.removeAt(backStack.lastIndex) }
                        }
                    }
                }
            }

            if (showLangDialog) {
                AlertDialog(
                    onDismissRequest = { showLangDialog = false },
                    title = { Text(vm.i18n.stringFor("language_title")) },
                    text = {
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            item {
                                Row(modifier = Modifier.fillMaxWidth().clickable { vm.i18n.setLanguage("auto"); showLangDialog = false }.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    RadioButton(selected = selectedLangPref == "auto", onClick = { vm.i18n.setLanguage("auto"); showLangDialog = false })
                                    Text(vm.i18n.stringFor("web_autoLangLabel"))
                                }
                            }
                            items(vm.i18n.supportedLanguages, key = { it.code }) { lang ->
                                Row(modifier = Modifier.fillMaxWidth().clickable { vm.i18n.setLanguage(lang.code); showLangDialog = false }.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                                    RadioButton(selected = selectedLangPref == lang.code, onClick = { vm.i18n.setLanguage(lang.code); showLangDialog = false })
                                    Text(lang.label)
                                }
                            }
                        }
                    },
                    confirmButton = { TextButton(onClick = { showLangDialog = false }) { Text(vm.i18n.stringFor("close_btn")) } },
                )
            }
        }
    }
}
