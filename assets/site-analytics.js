(() => {
  'use strict';
  if (window.NekoAnalytics) return;
  const config = window.NEKO_SITE_CONFIG?.analytics || {};
  const id = String(config.measurementId || '').trim();
  const enabled = /^G-[A-Z0-9]{6,15}$/.test(id) && !/^G-(X+|0+)$/.test(id);
  const pages = {
    'index.html': ['home', '猫ソングスタジオ'],
    'cat-game/index.html': ['cat_game', 'ねこスナックラン'],
    'original-song-form.html': ['original_song_form', 'うちの子ソング受付'],
    'neko-uranai.html': ['neko_uranai', '今日の1曲ネコ占い']
  };
  const path = location.pathname;
  const key = path.endsWith('/cat-game/index.html') ? 'cat-game/index.html' : path.split('/').pop() || 'index.html';
  const [page, pageTitle] = pages[key] || ['other', '猫ソングスタジオ'];
  const enums = {
    mode: ['easy', 'normal', 'hard'],
    source_page: ['cat_game', 'home', 'original_song_form', 'neko_uranai', 'other'],
    position: ['game_result', 'header', 'hero', 'game_card', 'news', 'product_intro', 'product_examples', 'pricing', 'memory', 'form', 'footer', 'content'],
    destination: ['examples', 'product', 'pricing', 'application', 'game', 'home', 'video', 'channel'],
    result: ['time_up', 'game_over', 'success', 'error', 'full', 'unavailable', 'timeout', 'invalid_response'],
    status: ['preparing', 'ready', 'closed', 'unavailable'],
    cat: ['mike', 'snow', 'night', 'mint'],
    cat_type: ['のんびりネコタイプ', '食いしんぼネコタイプ', 'すばしっこいネコタイプ', '覚醒ネコタイプ'],
    mission: ['play', 'fish', 'score'],
    item: ['heart', 'clock', 'snack', 'evolve'],
    effect: ['heal', 'time', 'bonus', 'evolve'],
    plan: ['song', 'song_video', 'consult'],
    song_id: ['channel', ...Object.keys(window.NEKO_SITE_CONFIG?.songs || {})],
    recommended_song: ['channel', ...Object.values(window.NEKO_SITE_CONFIG?.songs || {}).filter(s => s.verified).map(s => s.title)]
  };
  const numeric = new Set(['score', 'best', 'level', 'target', 'lives', 'time_left', 'play_seconds', 'fish_collected', 'max_combo']);
  const schemas = {
    page_view: [],
    cat_game_start: ['mode'], cat_game_end: ['mode', 'score', 'best', 'level', 'result', 'play_seconds', 'fish_collected', 'max_combo'],
    cat_game_retry: ['mode'], cat_game_mode_select: ['mode'], cat_game_share_click: ['mode', 'score', 'best', 'position'],
    cat_game_youtube_click: ['score', 'cat_type', 'recommended_song', 'song_id', 'position', 'destination'],
    cat_game_subscribe_click: ['score', 'cat_type', 'position'], cat_game_back_home: ['position'],
    cat_game_product_click: ['score', 'cat_type', 'position', 'destination'],
    cat_game_item_collect: ['mode', 'item', 'effect', 'score', 'lives', 'time_left'],
    cat_game_goal_complete: ['mode', 'target', 'score'], cat_game_mission_complete: ['mode', 'mission', 'score'],
    cat_game_cat_unlock: ['mode', 'cat', 'score'], cat_game_cat_select: ['cat'],
    site_game_click: ['position'], original_song_link_click: ['position', 'destination'],
    original_song_view: ['position'], original_song_examples_view: ['position'], original_song_pricing_view: ['position'],
    original_song_example_click: ['position', 'song_id', 'destination'], original_song_application_click: ['position'],
    original_song_form_view: ['status'], original_song_form_start: [],
    original_song_submit_attempt: ['plan'], original_song_submit_result: ['plan', 'result']
  };
  // No free text, form values, raw URLs, request IDs, or arbitrary dataset values leave this boundary.
  function clean(name, params = {}) {
    if (!Object.hasOwn(schemas, name)) return null;
    const result = { source_page: page };
    for (const field of schemas[name]) {
      const value = params[field];
      if (numeric.has(field) && typeof value === 'number' && Number.isFinite(value) && value >= 0) result[field] = Math.min(Math.round(value), 1e9);
      else if (enums[field]?.includes(value)) result[field] = value;
    }
    return result;
  }
  const safeLocation = new URL(location.href);
  safeLocation.search = ''; safeLocation.hash = '';
  if (!pages[key]) safeLocation.pathname = '/';
  const campaignValues = {
    utm_source: ['x', 'youtube', 'tiktok', 'note', 'cat_game'],
    utm_medium: ['social', 'video', 'game_result'],
    utm_campaign: ['neko_snack_run', 'monitor_trial'],
    utm_content: ['score50', 'close_call', 'cat_unlock']
  };
  const incoming = new URLSearchParams(location.search);
  for (const [name, allowed] of Object.entries(campaignValues)) if (allowed.includes(incoming.get(name))) safeLocation.searchParams.set(name, incoming.get(name));
  let referrer = '';
  try { if (document.referrer) referrer = new URL(document.referrer).origin; } catch {}
  function track(name, params = {}) {
    const safe = clean(name, params);
    if (!enabled || !safe || typeof window.gtag !== 'function') return false;
    try {
      window.gtag('event', name, { ...safe, page_location: safeLocation.href, page_title: pageTitle, page_referrer: referrer, ...(config.debug === true ? { debug_mode: true } : {}) });
      return true;
    } catch { return false; }
  }
  window.NekoAnalytics = Object.freeze({ track, enabled });
  if (enabled) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    try {
      window.gtag('js', new Date());
      window.gtag('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: safeLocation.href, page_referrer: referrer, page_title: pageTitle });
      const script = document.createElement('script');
      script.async = true; script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
      document.head.append(script);
      track('page_view');
    } catch {}
  }
  function position(link) {
    if (link.dataset.trackPosition) return link.dataset.trackPosition;
    if (link.closest('header')) return 'header';
    if (link.closest('.hero')) return 'hero';
    if (link.closest('#original-song-price')) return 'pricing';
    if (link.closest('#song-examples')) return 'product_examples';
    if (link.closest('#original-song')) return 'product_intro';
    if (link.closest('[aria-labelledby="game-entry-title"]')) return 'game_card';
    if (link.closest('#news')) return 'news';
    return 'content';
  }
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link || link.getAttribute('aria-disabled') === 'true' || page === 'cat_game') return;
    const at = position(link);
    if (link.dataset.trackEvent) {
      track(link.dataset.trackEvent, { position: at, song_id: link.dataset.songId, destination: link.dataset.destination });
      return;
    }
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname.endsWith('/cat-game/index.html')) track('site_game_click', { position: at });
    else if (url.pathname.endsWith('/original-song-form.html')) track('original_song_application_click', { position: at });
    else if (['#original-song', '#song-examples', '#original-song-price'].includes(url.hash)) track('original_song_link_click', { position: at, destination: url.hash === '#song-examples' ? 'examples' : url.hash === '#original-song-price' ? 'pricing' : 'product' });
  });
  function observeSections() {
    if (typeof IntersectionObserver !== 'function') return;
    const seen = new WeakSet();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting && !seen.has(entry.target)) {
        seen.add(entry.target); track(entry.target.dataset.trackView, { position: entry.target.dataset.trackPosition }); observer.unobserve(entry.target);
      }
    }, { threshold: 0.5 });
    document.querySelectorAll('[data-track-view]').forEach(el => observer.observe(el));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observeSections, { once: true }); else observeSections();
})();
