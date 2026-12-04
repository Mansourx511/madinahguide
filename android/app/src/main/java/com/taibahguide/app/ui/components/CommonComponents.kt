package com.taibahguide.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import com.taibahguide.app.data.LocalizationManager
import com.taibahguide.app.data.Place
import com.taibahguide.app.ui.theme.EmeraldDeep
import com.taibahguide.app.ui.theme.GoldPrimary

fun resolveAssetModel(assetRel: String): Any {
    val clean = assetRel.trim().removePrefix("/")
    return if (clean.startsWith("http://") || clean.startsWith("https://")) {
        clean
    } else if (clean.isNotBlank()) {
        "file:///android_asset/$clean"
    } else {
        "file:///android_asset/images/hero-madinah-sm.webp"
    }
}

@Composable
fun OfflineImage(
    assetPath: String,
    contentDescription: String,
    modifier: Modifier = Modifier,
    targetWidthPx: Int = 520,
) {
    val ctx = LocalContext.current
    val model = remember(assetPath) { resolveAssetModel(assetPath) }
    val req = remember(model, targetWidthPx) {
        ImageRequest.Builder(ctx).data(model).size(targetWidthPx).crossfade(false).build()
    }
    AsyncImage(
        model = req,
        contentDescription = contentDescription,
        contentScale = ContentScale.Crop,
        modifier = modifier.background(EmeraldDeep.copy(alpha = 0.08f)),
    )
}

@Composable
fun PlaceCard(
    place: Place,
    i18n: LocalizationManager,
    isFavorite: Boolean,
    onToggleFavorite: () -> Unit,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val title = i18n.pickLocalized(place.nameAr, place.nameEn)
    val area = i18n.translateArea(place.area)
    val cat = i18n.translateCategoryName(place.categorySlug, place.categoryNameAr, place.categoryNameEn)

    Card(
        modifier = modifier.fillMaxWidth().clickable(onClick = onClick),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
    ) {
        Column {
            Box(modifier = Modifier.fillMaxWidth().height(148.dp)) {
                OfflineImage(
                    assetPath = place.imageMain,
                    contentDescription = title,
                    modifier = Modifier.fillMaxWidth().height(148.dp).clip(RoundedCornerShape(topStart = 18.dp, topEnd = 18.dp)),
                )
                Surface(
                    color = EmeraldDeep.copy(alpha = 0.86f),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.align(Alignment.TopStart).padding(10.dp),
                ) {
                    Text(
                        text = cat,
                        color = GoldPrimary,
                        style = MaterialTheme.typography.labelSmall,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                IconButton(
                    onClick = onToggleFavorite,
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(6.dp)
                        .size(34.dp)
                        .background(EmeraldDeep.copy(alpha = 0.68f), RoundedCornerShape(50)),
                ) {
                    Icon(
                        imageVector = if (isFavorite) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder,
                        contentDescription = null,
                        tint = if (isFavorite) Color(0xFFEF4444) else GoldPrimary,
                        modifier = Modifier.size(18.dp),
                    )
                }
            }
            Column(modifier = Modifier.padding(12.dp)) {
                Text(text = title, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Spacer(Modifier.height(4.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = area,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f),
                    )
                    if (place.avgRating > 0) {
                        Spacer(Modifier.width(8.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Rounded.Star, contentDescription = null, tint = GoldPrimary, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(2.dp))
                            Text(String.format("%.1f", place.avgRating), style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}
