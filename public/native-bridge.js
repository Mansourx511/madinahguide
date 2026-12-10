'use strict';
/* Native iOS / Capacitor Bridge for دليل طيبة (Taibah Guide)
 * Gracefully enhances the app with native GPS, Haptics, Share Sheet, StatusBar, and SplashScreen
 * when running inside the iOS App Store build, while remaining a clean no-op on web browsers.
 */
(function (global) {
  function getCap() {
    return global.Capacitor || null;
  }

  function isNativeApp() {
    const cap = getCap();
    return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  }

  function getNativePlatform() {
    const cap = getCap();
    if (cap && typeof cap.getPlatform === 'function') {
      return String(cap.getPlatform() || 'web').toLowerCase();
    }
    if (/android/i.test(navigator.userAgent || '')) return 'android';
    if (/iphone|ipad|ipod/i.test(navigator.userAgent || '')) return 'ios';
    return 'web';
  }

  function getPlugin(name) {
    const cap = getCap();
    return cap && cap.Plugins ? cap.Plugins[name] || null : null;
  }

  async function initNativeUi() {
    if (!isNativeApp()) return;
    const plat = getNativePlatform();
    document.documentElement.classList.add('is-native-app');
    if (plat === 'android') {
      document.documentElement.classList.add('is-native-android');
    } else if (plat === 'ios') {
      document.documentElement.classList.add('is-native-ios');
    }
    try {
      const StatusBar = getPlugin('StatusBar');
      if (StatusBar) {
        await StatusBar.setStyle({ style: 'DARK' }).catch(() => {});
        if (StatusBar.setBackgroundColor) {
          await StatusBar.setBackgroundColor({ color: '#09271d' }).catch(() => {});
        }
      }
    } catch (_) {}
    try {
      const SplashScreen = getPlugin('SplashScreen');
      if (SplashScreen && SplashScreen.hide) {
        setTimeout(() => { SplashScreen.hide().catch(() => {}); }, 250);
      }
    } catch (_) {}
  }

  async function hapticTap(style = 'LIGHT') {
    if (!isNativeApp()) return;
    try {
      const Haptics = getPlugin('Haptics');
      if (Haptics && Haptics.impact) {
        await Haptics.impact({ style });
      }
    } catch (_) {}
  }

  async function getCurrentPositionNative(opts = {}) {
    const Geo = isNativeApp() ? getPlugin('Geolocation') : null;
    if (Geo && Geo.getCurrentPosition) {
      try {
        if (Geo.requestPermissions) {
          await Geo.requestPermissions().catch(() => {});
        }
        const pos = await Geo.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: opts.timeout || 8000,
          maximumAge: opts.maximumAge || 120000,
        });
        if (pos && pos.coords) return pos;
      } catch (_) {
        throw new Error('native_geo_failed');
      }
    }
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('geo_unsupported'));
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: opts.timeout || 8000,
        maximumAge: opts.maximumAge || 120000,
      });
    });
  }

  async function sharePlace(place) {
    if (!place) return;
    const isAr = (global.currentLang || 'ar') === 'ar';
    const title = isAr ? (place.name_ar || place.name_en) : (place.name_en || place.name_ar);
    const area = place.area ? ` (${place.area})` : '';
    const shareUrl = `https://madinah-guide-sa.web.app/#/place/${encodeURIComponent(place.slug || '')}`;
    const text = isAr
      ? `استكشف ${title}${area} عبر تطبيق دليل طيبة للمدينة المنورة:`
      : `Explore ${title}${area} on Taibah Guide (Al-Madinah):`;

    hapticTap('MEDIUM');

    const Share = isNativeApp() ? getPlugin('Share') : null;
    if (Share && Share.share) {
      try {
        await Share.share({
          title: `${title} — ${isAr ? 'دليل طيبة' : 'Taibah Guide'}`,
          text,
          url: shareUrl,
          dialogTitle: isAr ? 'مشاركة المكان' : 'Share Place',
        });
        return;
      } catch (_) {}
    }

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch (_) {}
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${text} ${shareUrl}`);
        alert(isAr ? 'تم نسخ رابط المكان للمشاركة!' : 'Place link copied to clipboard!');
        return;
      }
    } catch (_) {}
    prompt(isAr ? 'انسخ رابط المكان للمشاركة:' : 'Copy place link:', shareUrl);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNativeUi);
  } else {
    initNativeUi();
  }

  global.MG_NATIVE = {
    isNativeApp,
    getNativePlatform,
    hapticTap,
    getCurrentPositionNative,
    sharePlace,
  };
})(window);
