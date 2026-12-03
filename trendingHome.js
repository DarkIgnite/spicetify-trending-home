// NAME: Trending Home
// AUTHOR: DarkIgnite
// DESCRIPTION: Shows trending songs on your Spotify home page.

(function trendingHome() {
  const S = window.Spicetify;
  if (!S?.Platform?.PlaylistAPI?.getContents || !S.Platform.PlayerAPI || !S.Platform.History || !document.body) {
    setTimeout(trendingHome, 300);
    return;
  }
  if (window.__trendingHomeLoaded) return;
  window.__trendingHomeLoaded = true;

  const SOURCES = [
    { id: "37i9dQZF1DWWhB4HOWKFQc", tab: "indonesia" }, // Lagi Viral
    { id: "73V05DXMvOSX9c5ZyW4dIS", tab: "ig" }, // Lagu Instagram Reels
    { id: "6t2oWKbBxpvgQPtn1crSwU", tab: "tiktok" }, // FYP Lagu Viral
    { id: "5nIgRjJEDmJ2fkGZp9wWpq", tab: "indonesia" }, // Lagu Viral Trending
  ];
  const TABS = [
    { id: "all", label: "Semua" },
    { id: "ig", label: "IG Reels" },
    { id: "tiktok", label: "TikTok" },
    { id: "indonesia", label: "Indonesia" },
  ];
  const ROW_ID = "trending-home-row";
  const HOME = ".main-gridContainer-homepageContent, .main-home-content";
  const MAX_SONGS = 20;
  const PER_PLAYLIST = 300;
  const KEEP_PER_PLAYLIST = 80;
  const CACHE_MS = 6 * 60 * 60 * 1000;
  const RETRY_MS = 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const CACHE_KEY = "trending-home:cache:v1";
  const TAB_KEY = "trending-home:tab";

  const state = { cache: readCache(), tab: readTab(), songs: [], nextTryAt: 0, busy: false, failed: false };
  let row = null;

  // Cache shape: { [playlistId]: { at: number, songs: Song[] } }
  function readCache() {
    const cache = {};
    try {
      const saved = JSON.parse(localStorage.getItem(CACHE_KEY)) ?? {};
      for (const { id } of SOURCES) {
        const entry = saved[id];
        if (!Number.isFinite(entry?.at) || entry.at > Date.now() || !Array.isArray(entry.songs)) continue;
        const songs = entry.songs.filter((s) => s?.uri && s.title && s.key);
        if (songs.length) cache[id] = { at: entry.at, songs };
      }
    } catch {
      // A broken cache is ignored and replaced on the next load.
    }
    return cache;
  }

  function readTab() {
    try {
      const saved = localStorage.getItem(TAB_KEY);
      if (TABS.some((t) => t.id === saved)) return saved;
    } catch {}
    return "all";
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn("[Trending Home] Could not save", error);
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function imageUrl(track) {
    const images = track.album?.images ?? [];
    const image = images.find((i) => i.label === "standard") ?? images[0];
    const url = image?.url ?? "";
    return url.startsWith("spotify:image:") ? `https://i.scdn.co/image/${url.slice(14)}` : url;
  }

  // Same song released under different links gets the same key.
  function songKey(title, artist) {
    const name = title.toLowerCase().replace(/\s*[([](feat\.?|ft\.?|with|from)\s[^)\]]*[)\]]/g, "").trim();
    return `${name}|${artist.toLowerCase()}`;
  }

  function toSong(track, index, all) {
    if (!track?.uri?.startsWith("spotify:track:") || track.isPlayable === false || !track.name) return null;
    const artists = (track.artists ?? []).map((a) => a.name);
    return {
      uri: track.uri,
      key: songKey(track.name, artists[0] ?? ""),
      title: track.name,
      artist: artists.join(", "),
      albumUri: track.album?.uri ?? "",
      image: imageUrl(track),
      addedAt: new Date(track.addedAt ?? 0).getTime() || 0,
      position: 1 - index / all.length,
    };
  }

  // Newly added songs count most, then songs near the top of the playlist.
  function score(song, now) {
    const days = Math.max(0, now - song.addedAt) / DAY_MS;
    return Math.exp(-days / 14) + 0.5 * song.position;
  }

  // A song in several playlists collects the score of each one.
  function rank(tab) {
    const now = Date.now();
    const merged = new Map();
    for (const source of SOURCES) {
      if (tab !== "all" && source.tab !== tab) continue;
      const counted = new Set();
      for (const song of state.cache[source.id]?.songs ?? []) {
        if (counted.has(song.key)) continue;
        counted.add(song.key);
        const entry = merged.get(song.key) ?? { song, total: 0 };
        entry.total += score(song, now);
        merged.set(song.key, entry);
      }
    }
    return [...merged.values()].sort((a, b) => b.total - a.total).slice(0, MAX_SONGS).map((e) => e.song);
  }

  function isFresh(id) {
    return Date.now() - (state.cache[id]?.at ?? 0) < CACHE_MS;
  }

  async function load() {
    if (state.busy || Date.now() < state.nextTryAt) return;
    const stale = SOURCES.filter((s) => !isFresh(s.id));
    if (!stale.length) return;
    state.busy = true;
    const results = await Promise.allSettled(
      stale.map((s) => S.Platform.PlaylistAPI.getContents(`spotify:playlist:${s.id}`, { offset: 0, limit: PER_PLAYLIST }))
    );
    const now = Date.now();
    let failed = false;
    results.forEach((result, i) => {
      const { id } = stale[i];
      const songs = (result.value?.items ?? []).map(toSong).filter(Boolean);
      if (!songs.length) {
        // Keep the old songs for this playlist and try again later.
        failed = true;
        console.warn(`[Trending Home] Could not read playlist ${id}`, result.reason);
        return;
      }
      songs.sort((a, b) => score(b, now) - score(a, now));
      state.cache[id] = { at: now, songs: songs.slice(0, KEEP_PER_PLAYLIST) };
    });
    save(CACHE_KEY, JSON.stringify(state.cache));
    state.failed = failed;
    state.nextTryAt = failed ? now + RETRY_MS : 0;
    state.busy = false;
    render();
  }

  function selectTab(id) {
    state.tab = id;
    save(TAB_KEY, id);
    render();
    row.querySelector(".th-tab[aria-pressed=true]")?.focus();
  }

  function tabBar() {
    const bar = el("div", "th-tabs");
    for (const tab of TABS) {
      const button = el("button", "th-tab", tab.label);
      button.type = "button";
      button.setAttribute("aria-pressed", String(tab.id === state.tab));
      button.addEventListener("click", () => selectTab(tab.id));
      bar.append(button);
    }
    return bar;
  }

  async function play(index) {
    const items = state.songs.map((s) => ({ type: "track", uri: s.uri, uid: null, provider: null }));
    try {
      await S.Platform.PlayerAPI.play(
        { uri: "spotify:internal:trending-home", pages: [{ items }] },
        { featureIdentifier: "home" },
        { skipTo: { index } }
      );
    } catch (error) {
      console.warn("[Trending Home] Could not play the song", error);
      S.showNotification?.("Lagu tidak bisa diputar", true);
    }
  }

  function openAlbum(song) {
    const id = song.albumUri.split(":")[2];
    if (id) S.Platform.History.push(`/album/${id}`);
  }

  function card(song, index) {
    const node = el("div", "th-card");
    node.tabIndex = 0;
    node.setAttribute("role", "link");
    node.setAttribute("aria-label", `${song.title}, ${song.artist}`);

    const cover = el("div", "th-cover");
    if (song.image) {
      const img = el("img");
      img.src = song.image;
      img.alt = "";
      img.loading = "lazy";
      cover.append(img);
    }
    const button = el("button", "th-play", "▶");
    button.type = "button";
    button.setAttribute("aria-label", `Putar ${song.title}`);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      play(index);
    });
    cover.append(button);

    node.append(cover, el("div", "th-title", song.title), el("div", "th-artist", song.artist));
    node.addEventListener("click", () => openAlbum(song));
    node.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target === node) openAlbum(song);
    });
    return node;
  }

  function render() {
    if (!row) {
      // A div, because Spicetify's home_config counts <section> elements.
      row = el("div");
      row.id = ROW_ID;
    }
    state.songs = rank(state.tab);
    const list = el("div", "th-list");
    if (state.songs.length) {
      list.append(...state.songs.map(card));
    } else {
      list.append(el("p", "th-message", state.failed ? "Lagu trending belum bisa dimuat." : "Memuat lagu..."));
    }
    row.replaceChildren(el("h2", "th-heading", "🔥 Lagi Trending"), tabBar(), list);
  }

  function mount() {
    if (S.Platform.History.location?.pathname !== "/") {
      row?.remove();
      return;
    }
    const home = document.querySelector(HOME);
    if (!home) return;
    if (!row) render();
    // Added last so React's own elements stay in place; CSS moves it to the top.
    if (row.parentElement !== home) home.append(row);
    load();
  }

  const style = el("style");
  style.textContent = `
#${ROW_ID} { order: -1; grid-column: 1 / -1; min-width: 0; }
#${ROW_ID} .th-heading { font-size: 1.5rem; font-weight: 700; margin-bottom: 8px; color: var(--spice-text); }
#${ROW_ID} .th-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
#${ROW_ID} .th-tab { padding: 6px 12px; border: 0; border-radius: 16px; background: rgba(var(--spice-rgb-selected-row), 0.15); color: var(--spice-text); font-size: 0.875rem; cursor: pointer; }
#${ROW_ID} .th-tab[aria-pressed="true"] { background: var(--spice-text); color: var(--spice-main); }
#${ROW_ID} .th-list { display: flex; align-items: flex-start; overflow-x: auto; scrollbar-width: thin; }
#${ROW_ID} .th-card { box-sizing: border-box; flex: 0 0 176px; min-width: 0; padding: 12px; border-radius: 6px; cursor: pointer; }
#${ROW_ID} .th-card:hover, #${ROW_ID} .th-card:focus-visible { background: rgba(var(--spice-rgb-selected-row), 0.1); }
#${ROW_ID} .th-cover { position: relative; aspect-ratio: 1; margin-bottom: 8px; border-radius: 6px; overflow: hidden; background: var(--spice-card); }
#${ROW_ID} .th-cover img { width: 100%; height: 100%; object-fit: cover; }
#${ROW_ID} .th-play { position: absolute; right: 8px; bottom: 8px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--spice-button); color: var(--spice-main); font-size: 16px; opacity: 0; cursor: pointer; }
#${ROW_ID} .th-card:hover .th-play, #${ROW_ID} .th-play:focus-visible, #${ROW_ID} .th-card:focus-visible .th-play { opacity: 1; }
#${ROW_ID} .th-title, #${ROW_ID} .th-artist { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#${ROW_ID} .th-title { color: var(--spice-text); }
#${ROW_ID} .th-artist, #${ROW_ID} .th-message { color: var(--spice-subtext); font-size: 0.875rem; }
`;
  document.head.append(style);

  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    setTimeout(() => {
      queued = false;
      mount();
    }, 200);
  }).observe(document.body, { childList: true, subtree: true });
  S.Platform.History.listen?.(() => setTimeout(mount, 0));
  mount();
})();
