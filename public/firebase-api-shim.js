'use strict';
(function () {
  const realFetch = window.fetch.bind(window);
  let bundlePromise = null;
  const roadCache = new Map();
  const weatherCache = new Map();

  function loadBundle() {
    if (!bundlePromise) {
      bundlePromise = realFetch('/static-api/bundle.json?v=17')
        .then(r => r.json())
        .catch(() => ({}));
    }
    return bundlePromise;
  }

  function jsonResponse(obj, status = 200) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = d => (Number(d) * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function normLang(raw) {
    return String(raw || 'ar').trim().toLowerCase().split('-')[0] || 'ar';
  }

  function buildYoutubeEmbed(videoId, lang) {
    const l = normLang(lang);
    return 'https://www.youtube.com/embed/' + encodeURIComponent(videoId) + '?rel=0&cc_load_policy=1&cc_lang_pref=' + encodeURIComponent(l) + '&hl=' + encodeURIComponent(l);
  }

  async function translateViaGoogle(texts, targetLang) {
    const out = new Array(texts.length);
    const l = normLang(targetLang);
    for (let i = 0; i < texts.length; i++) {
      const txt = String(texts[i] || '');
      if (!txt.trim()) { out[i] = txt; continue; }
      try {
        const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(l) + '&dt=t&q=' + encodeURIComponent(txt);
        const r = await realFetch(u);
        if (r.ok) {
          const d = await r.json();
          const tr = Array.isArray(d && d[0]) ? d[0].map(seg => (seg && seg[0]) || '').join('') : txt;
          out[i] = tr || txt;
        } else {
          out[i] = txt;
        }
      } catch (_) {
        out[i] = txt;
      }
    }
    return out;
  }

  function describeWmo(code, isDay) {
    const c = Number(code);
    if (c === 0) return { icon: isDay ? '☀️' : '🌙', ar: isDay ? 'سماء صافية' : 'ليلة صافية', en: isDay ? 'Clear sky' : 'Clear night' };
    if (c === 1 || c === 2) return { icon: isDay ? '🌤️' : '🌙', ar: 'غائم جزئياً', en: 'Partly cloudy' };
    if (c === 3) return { icon: '☁️', ar: 'غائم', en: 'Overcast' };
    if (c === 45 || c === 48) return { icon: '🌫️', ar: 'ضباب أو غبار خفيف', en: 'Fog / haze' };
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return { icon: '🌧️', ar: 'زخات مطر', en: 'Rain showers' };
    if (c >= 95) return { icon: '⛈️', ar: 'عاصفة رعدية', en: 'Thunderstorm' };
    return { icon: isDay ? '🌤️' : '🌙', ar: 'أجواء معتدلة', en: 'Fair weather' };
  }

  function evalWalking(h) {
    const temp = Number(h.temp);
    const wind = Number(h.wind || 0);
    const uv = Number(h.uv || 0);
    const code = Number(h.code || 0);
    const isDay = Number(h.isDay ?? 1) === 1;
    let score = 100;
    if (temp >= 43) score -= 75;
    else if (temp >= 39) score -= 55;
    else if (temp >= 35) score -= 35;
    else if (temp >= 31) score -= 18;
    else if (temp <= 10) score -= 22;
    else if (temp <= 14) score -= 10;
    if (wind >= 40) score -= 30;
    else if (wind >= 28) score -= 15;
    if (isDay && uv >= 9) score -= 18;
    else if (isDay && uv >= 7) score -= 10;
    if (code >= 95) score -= 60;
    else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) score -= 25;
    score = Math.max(0, Math.min(100, Math.round(score)));
    if (score >= 75) {
      return {
        score, status: 'ideal', suitable: true,
        verdict_ar: 'الطقس مثالي للمشي الآن',
        verdict_en: 'Ideal weather for walking now',
        advice_ar: 'أجواء رائعة ومريحة للمشي في ساحات المسجد النبوي وجادة قباء والمعالم المفتوحة.',
        advice_en: 'Comfortable weather for walking around Al-Masjid an-Nabawi, Quba Walkway, and outdoor sites.',
      };
    }
    if (score >= 50) {
      return {
        score, status: 'caution', suitable: true,
        verdict_ar: 'مناسب للمشي مع الاحتياط',
        verdict_en: 'Suitable for walking with caution',
        advice_ar: 'يُنصح بشرب الماء والمشي في الممرات المظللة وتجنب الشمس المباشرة قدر الإمكان.',
        advice_en: 'Stay hydrated, use shaded corridors, and minimize direct sun exposure.',
      };
    }
    return {
      score, status: 'unsafe', suitable: false,
      verdict_ar: 'غير مناسب للمشي حالياً',
      verdict_en: 'Not recommended for walking now',
      advice_ar: 'درجات الحرارة أو الرياح مرتفعة الآن؛ يُفضّل استخدام الحافلات المكيفة وتأجيل المشي للصباح الباكر أو بعد العصر.',
      advice_en: 'Heat or wind is currently intense; use air-conditioned transit and postpone walking to early morning or late afternoon.',
    };
  }

  async function handleWeather(urlObj) {
    const lang = normLang(urlObj.searchParams.get('lang') || 'ar');
    const lat = Number(urlObj.searchParams.get('lat') || 24.4672);
    const lon = Number(urlObj.searchParams.get('lon') || 39.6112);
    const key = lat.toFixed(2) + ',' + lon.toFixed(2);
    let raw = weatherCache.get(key);
    if (!raw || raw.exp < Date.now()) {
      const omUrl = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(3) + '&longitude=' + lon.toFixed(3) +
        '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day' +
        '&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day,uv_index&timezone=Asia%2FRiyadh&forecast_days=2';
      const r = await realFetch(omUrl);
      if (!r.ok) return jsonResponse({ error: 'weather_unavailable' }, 503);
      raw = { data: await r.json(), exp: Date.now() + 10 * 60 * 1000 };
      weatherCache.set(key, raw);
    }
    const d = raw.data;
    const cur = d.current || {};
    const isDay = Number(cur.is_day ?? 1);
    const cond = describeWmo(cur.weather_code, isDay);
    const ev = evalWalking({ temp: cur.temperature_2m, wind: cur.wind_speed_10m, code: cur.weather_code, isDay });

    const hourly = d.hourly || {};
    const times = Array.isArray(hourly.time) ? hourly.time : [];
    const curPrefix = String(cur.time || '').slice(0, 13);
    let startIdx = times.findIndex(t => String(t).slice(0, 13) >= curPrefix);
    if (startIdx < 0) startIdx = 0;
    const slots = [];
    for (let i = startIdx; i < Math.min(times.length, startIdx + 24); i++) {
      const se = evalWalking({
        temp: hourly.temperature_2m && hourly.temperature_2m[i],
        wind: hourly.wind_speed_10m && hourly.wind_speed_10m[i],
        uv: hourly.uv_index && hourly.uv_index[i],
        code: hourly.weather_code && hourly.weather_code[i],
        isDay: hourly.is_day && hourly.is_day[i],
      });
      slots.push({
        time: times[i],
        hour: String(times[i]).slice(11, 16),
        temp: Math.round(Number((hourly.temperature_2m && hourly.temperature_2m[i]) || 0)),
        score: se.score,
        status: se.status,
      });
    }
    let best = null;
    for (let i = 0; i < slots.length; i++) {
      if (!best || slots[i].score > best.score) best = slots[i];
    }
    const bestWin = best ? {
      start_hour: best.hour,
      end_hour: String((Number(best.hour.slice(0, 2)) + 2) % 24).padStart(2, '0') + ':00',
      avg_temp: best.temp,
      avg_score: best.score,
      label: lang === 'ar' ? ('من ' + best.hour + ' لمدة ساعتين (~' + best.temp + '°م)') : ('From ' + best.hour + ' for 2h (~' + best.temp + '°C)'),
    } : null;

    return jsonResponse({
      ok: true,
      lang,
      city_ar: 'المدينة المنورة',
      city_en: 'Al-Madinah Al-Munawwarah',
      observed_at: cur.time || new Date().toISOString(),
      current: {
        temperature_c: Number(Number(cur.temperature_2m || 25).toFixed(1)),
        apparent_c: Number(Number(cur.apparent_temperature ?? cur.temperature_2m ?? 25).toFixed(1)),
        humidity: Number(cur.relative_humidity_2m ?? 20),
        wind_kmh: Number(cur.wind_speed_10m ?? 10),
        weather_code: Number(cur.weather_code ?? 0),
        is_day: isDay === 1,
        icon: cond.icon,
        condition: lang === 'ar' ? cond.ar : cond.en,
      },
      walking: {
        score: ev.score,
        status: ev.status,
        suitable: ev.suitable,
        verdict: lang === 'ar' ? ev.verdict_ar : ev.verdict_en,
        advice: lang === 'ar' ? ev.advice_ar : ev.advice_en,
        best_window: bestWin,
        upcoming_slots: slots.slice(0, 8),
      },
    });
  }

  async function handleRouteGeometry(urlObj) {
    const profile = String(urlObj.searchParams.get('profile') || 'driving').toLowerCase() === 'foot' ? 'foot' : 'driving';
    const coords = String(urlObj.searchParams.get('coords') || '').trim();
    if (!coords) return jsonResponse({ error: 'invalid_coords' }, 400);
    const cacheKey = profile + ':' + coords;
    if (roadCache.has(cacheKey)) return jsonResponse(roadCache.get(cacheKey));
    const primary = profile === 'foot'
      ? 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/' + coords + '?overview=full&geometries=geojson'
      : 'https://routing.openstreetmap.de/routed-car/route/v1/driving/' + coords + '?overview=full&geometries=geojson';
    try {
      const r = await realFetch(primary);
      if (r.ok) {
        const d = await r.json();
        const r0 = d && d.routes && d.routes[0];
        const pts = r0 && r0.geometry && r0.geometry.coordinates;
        if (Array.isArray(pts) && pts.length >= 2) {
          const payload = {
            ok: true,
            profile,
            distance_m: Math.round(Number(r0.distance || 0)),
            duration_s: Math.round(Number(r0.duration || 0)),
            points: pts.map(c => [Number(Number(c[1]).toFixed(6)), Number(Number(c[0]).toFixed(6))]),
          };
          roadCache.set(cacheKey, payload);
          return jsonResponse(payload);
        }
      }
    } catch (_) {}
    return jsonResponse({ error: 'route_unavailable' }, 503);
  }

  window.fetch = async function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    let urlObj;
    try {
      urlObj = new URL(urlStr, window.location.origin);
    } catch (_) {
      return realFetch(input, init);
    }
    if (urlObj.origin !== window.location.origin || !urlObj.pathname.startsWith('/api/')) {
      return realFetch(input, init);
    }

    const p = urlObj.pathname;
    const method = String((init && init.method) || 'GET').toUpperCase();

    if (p === '/api/weather') return handleWeather(urlObj);
    if (p === '/api/route-geometry') return handleRouteGeometry(urlObj);
    if (p === '/api/translate' && method === 'POST') {
      const body = JSON.parse((init && init.body) || '{}');
      const texts = Array.isArray(body.texts) ? body.texts : [];
      const translations = await translateViaGoogle(texts, body.targetLang || 'en');
      return jsonResponse({ ok: true, targetLang: body.targetLang || 'en', translations });
    }
    if (p === '/api/videos/translate' && method === 'POST') {
      const body = JSON.parse((init && init.body) || '{}');
      const rawUrl = String(body.url || body.videoId || '').trim();
      if (/tiktok\.com/i.test(rawUrl)) return jsonResponse({ error: 'unsupported_video_platform' }, 400);
      const m = rawUrl.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/) || rawUrl.match(/^([A-Za-z0-9_-]{11})$/);
      const vid = m ? m[1] : '';
      if (!vid) return jsonResponse({ error: 'video_id_or_title_required' }, 400);
      const l = normLang(body.targetLang || 'ar');
      const title = String(body.title || ('YouTube Video (' + vid + ')'));
      const [trTitle] = await translateViaGoogle([title], l);
      return jsonResponse({
        ok: true, videoId: vid, platform: 'youtube', isShort: false, targetLang: l,
        originalTitle: title, title: trTitle || title, description: '',
        embedUrl: buildYoutubeEmbed(vid, l),
        youtubeUrl: 'https://www.youtube.com/watch?v=' + vid,
        captionLang: l,
      });
    }
    if (p === '/api/visits/ping') return jsonResponse({ ok: true });
    if (p === '/api/announcements/pending') return jsonResponse({ ok: true, announcements: [] });
    if (p.startsWith('/api/announcements/') && p.endsWith('/acknowledge')) return jsonResponse({ ok: true });
    if (p === '/api/auth/me') return jsonResponse({ error: 'unauthorized' }, 401);
    if (method === 'POST' && (p.endsWith('/reviews') || p.endsWith('/report') || p === '/api/visitor-submissions' || p.endsWith('/suggest-category'))) {
      return jsonResponse({ ok: true, demo: true, message: 'تم استلام مشاركتك في نسخة المعاينة بنجاح.' }, 201);
    }

    const bundle = await loadBundle();

    if (p === '/api/home') return jsonResponse(bundle.home || { ok: true, categories: [], places: [], counts: {} });
    if (p === '/api/categories') return jsonResponse(bundle.categories || { ok: true, categories: [] });
    if (p === '/api/map-markers') return jsonResponse(bundle.mapMarkers || { ok: true, mapMarkers: [] });
    if (p === '/api/festivals') return jsonResponse(bundle.festivals || { ok: true, festivals: [] });
    if (p.startsWith('/api/festivals/')) {
      const id = Number(p.split('/').pop());
      const f = ((bundle.festivals && bundle.festivals.festivals) || []).find(x => Number(x.id) === id);
      return f ? jsonResponse({ ok: true, festival: f }) : jsonResponse({ error: 'not_found' }, 404);
    }
    if (p === '/api/visitor-places') return jsonResponse(bundle.visitorPlaces || { ok: true, places: [] });
    if (p === '/api/about') return jsonResponse(bundle.about || { ok: true, about: {} });

    if (p === '/api/madinah-apps') {
      const lang = normLang(urlObj.searchParams.get('lang') || 'ar');
      const base = (bundle.madinahApps && (bundle.madinahApps[lang] || bundle.madinahApps.en || bundle.madinahApps.ar)) || { ok: true, apps: [] };
      const cloned = JSON.parse(JSON.stringify(base));
      for (const a of (cloned.apps || [])) {
        for (const v of (a.videos || [])) {
          v.embed_url = buildYoutubeEmbed(v.video_id, lang);
          v.caption_lang = lang;
          v.is_native_lang = normLang(v.lang) === lang;
        }
        (a.videos || []).sort((x, y) => (y.is_native_lang ? 1 : 0) - (x.is_native_lang ? 1 : 0));
      }
      return jsonResponse(cloned);
    }

    if (p === '/api/places') {
      let list = ((bundle.placesList && bundle.placesList.places) || []).slice();
      const q = String(urlObj.searchParams.get('q') || '').trim().toLowerCase();
      const cat = String(urlObj.searchParams.get('category') || '').trim();
      const sub = String(urlObj.searchParams.get('subcategory') || '').trim();
      const area = String(urlObj.searchParams.get('area') || '').trim();
      const price = String(urlObj.searchParams.get('price_level') || '').trim();
      const family = urlObj.searchParams.get('family');
      const sort = String(urlObj.searchParams.get('sort') || '').trim();
      const lat = urlObj.searchParams.get('lat');
      const lng = urlObj.searchParams.get('lng');

      if (q) {
        list = list.filter(x => [x.name_ar, x.name_en, x.description_ar, x.description_en, x.area, x.address_ar, x.category_name_ar].some(f => String(f || '').toLowerCase().includes(q)));
      }
      if (cat) list = list.filter(x => x.category_slug === cat);
      if (sub) list = list.filter(x => x.subcategory_slug === sub || x.secondary_subcategory_slug === sub);
      if (area) list = list.filter(x => x.area === area);
      if (price) list = list.filter(x => x.price_level === price);
      if (family === 'true') list = list.filter(x => Boolean(x.is_family_friendly));
      if (lat != null && lng != null && lat !== '' && lng !== '') {
        list = list.map(x => {
          if (x.latitude != null && x.longitude != null) {
            return { ...x, distance_km: Number(haversineKm(Number(lat), Number(lng), Number(x.latitude), Number(x.longitude)).toFixed(2)) };
          }
          return x;
        });
      }
      if (sort === 'nearest') list.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
      else if (sort === 'rating') list.sort((a, b) => Number(b.avg_rating || 0) - Number(a.avg_rating || 0));
      else if (sort === 'popular') list.sort((a, b) => Number(b.visit_count || 0) - Number(a.visit_count || 0));

      return jsonResponse({ ok: true, places: list, total: list.length });
    }

    const vidMatch = p.match(new RegExp('^/api/places/([^/]+)/videos$'));
    if (vidMatch) {
      const key = decodeURIComponent(vidMatch[1]);
      const lang = normLang(urlObj.searchParams.get('lang') || 'ar');
      let rec = (bundle.videosByPlace && (bundle.videosByPlace[key] || bundle.videosByPlace[String(key)])) || null;
      if (!rec && bundle.videosByPlace && /^\d+$/.test(key)) {
        const numId = Number(key);
        rec = Object.values(bundle.videosByPlace).find(v => v && Number(v.place_id) === numId) || null;
      }
      if (!rec) return jsonResponse({ ok: true, lang, videos: [], youtube_search_url: 'https://www.youtube.com/results?search_query=Madinah' });
      const vids = (rec.videos || []).map(v => {
        const isNat = normLang(v.lang) === lang;
        return {
          ...v,
          is_native_lang: isNat,
          is_translated: !isNat,
          caption_lang: lang,
          embed_url: buildYoutubeEmbed(v.video_id, lang),
          translated_title: v.title,
          translated_description: v.description || '',
        };
      });
      vids.sort((a, b) => {
        const an = a.is_native_lang ? 1 : 0;
        const bn = b.is_native_lang ? 1 : 0;
        if (an !== bn) return bn - an;
        const ae = normLang(a.lang) === 'en' ? 1 : 0;
        const be = normLang(b.lang) === 'en' ? 1 : 0;
        return be - ae;
      });
      return jsonResponse({ ok: true, lang, place_id: rec.place_id, slug: rec.slug, youtube_search_url: rec.youtube_search_url, videos: vids });
    }

    const placeMatch = p.match(new RegExp('^/api/places/([^/]+)$'));
    if (placeMatch) {
      const slug = decodeURIComponent(placeMatch[1]);
      const detail = bundle.placesBySlug && bundle.placesBySlug[slug];
      return detail ? jsonResponse(detail) : jsonResponse({ error: 'place_not_found' }, 404);
    }

    if (p === '/api/health-facilities') {
      const base = bundle.healthFacilities || { ok: true, facilities: [], counts: {}, areas: [] };
      let list = (base.facilities || []).slice();
      const subType = String(urlObj.searchParams.get('sub_type') || '').trim();
      const ownership = String(urlObj.searchParams.get('ownership') || '').trim();
      const area = String(urlObj.searchParams.get('area') || '').trim();
      const q = String(urlObj.searchParams.get('q') || '').trim().toLowerCase();
      const is24 = urlObj.searchParams.get('is_24_hours');
      const emerg = urlObj.searchParams.get('has_emergency');
      if (subType) list = list.filter(f => f.sub_type === subType);
      if (ownership) list = list.filter(f => f.ownership === ownership);
      if (area) list = list.filter(f => f.area === area);
      if (is24 === 'true') list = list.filter(f => Boolean(f.is_24_hours));
      if (emerg === 'true') list = list.filter(f => Boolean(f.has_emergency));
      if (q) list = list.filter(f => [f.name_ar, f.name_en, f.specialties_ar, f.specialties_en, f.area].some(s => String(s || '').toLowerCase().includes(q)));
      return jsonResponse({ ...base, facilities: list, total: list.length });
    }

    const healthMatch = p.match(new RegExp('^/api/health-facilities/([^/]+)$'));
    if (healthMatch) {
      const slug = decodeURIComponent(healthMatch[1]);
      let item = bundle.healthBySlug && bundle.healthBySlug[slug];
      if (!item && bundle.healthFacilities && Array.isArray(bundle.healthFacilities.facilities)) {
        const fac = bundle.healthFacilities.facilities.find(f => f && f.slug === slug);
        if (fac) item = { ok: true, facility: fac };
      }
      return item ? jsonResponse(item) : jsonResponse({ error: 'not_found' }, 404);
    }

    return jsonResponse({ ok: false, error: 'not_available_in_static_preview' }, 404);
  };
})();
