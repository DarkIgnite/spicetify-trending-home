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

  const DEFAULT_SOURCES = [
    { id: "37i9dQZF1DWWhB4HOWKFQc", tab: "indonesia", name: "Lagi Viral" },
    { id: "73V05DXMvOSX9c5ZyW4dIS", tab: "ig", name: "Lagu Instagram Reels 2026" },
    { id: "6t2oWKbBxpvgQPtn1crSwU", tab: "tiktok", name: "FYP Lagu Viral" },
    { id: "5nIgRjJEDmJ2fkGZp9wWpq", tab: "indonesia", name: "Lagu Viral Trending" },
  ];
  const TABS = [
    { id: "all", label: null },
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
  const RETRY_MS = 5 * 60 * 1000;
  const TIMEOUT_MS = 15 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const CACHE_KEY = "trending-home:cache:v2";
  const TASTE_KEY = "trending-home:taste:v1";
  const TAB_KEY = "trending-home:tab";
  const SOURCES_KEY = "trending-home:sources";
  const LANG_KEY = "trending-home:language";
  const TEXT = {
    id: {
      heading: "🔥 Lagi Trending",
      preference: "💚 Preference",
      noTaste: "Belum ada lagu yang cocok. Dengarkan lebih banyak lagu dulu.",
      all: "Semua",
      playError: "Lagu tidak bisa diputar",
      updated: "Lagu trending sudah diperbarui",
      badLink: "Link playlist tidak valid.",
      exists: "Playlist ini sudah ada.",
      unreadable: "Playlist tidak bisa dibaca atau kosong.",
      add: "Tambah",
      reset: "Kembalikan ke awal",
      remove: "Hapus",
      noPlaylists: "Belum ada playlist.",
      pasteLink: "Tempel link playlist Spotify",
      linkLabel: "Link playlist Spotify",
      checking: "Mengecek playlist...",
      added: "Playlist ditambahkan.",
      resetDone: "Playlist dikembalikan ke awal.",
      sources: "Playlist sumber",
      refresh: "Muat ulang lagu",
      settings: "Atur playlist",
      loading: "Memuat lagu...",
      emptyTab: "Belum ada playlist untuk tab ini. Tambahkan lewat tombol pengaturan.",
      loadError: "Lagu trending belum bisa dimuat.",
      language: "Bahasa",
      auto: "Ikuti Spotify",
      play: "Putar",
      failed: "playlist gagal dimuat",
      max: "Maksimal playlist:",
    },
    en: {
      heading: "🔥 Trending Now",
      preference: "💚 Preference",
      noTaste: "No matching songs yet. Listen to more music first.",
      all: "All",
      playError: "Could not play this song",
      updated: "Trending songs updated",
      badLink: "Invalid playlist link.",
      exists: "This playlist is already in the list.",
      unreadable: "The playlist is empty or could not be read.",
      add: "Add",
      reset: "Restore defaults",
      remove: "Remove",
      noPlaylists: "No playlists yet.",
      pasteLink: "Paste a Spotify playlist link",
      linkLabel: "Spotify playlist link",
      checking: "Checking playlist...",
      added: "Playlist added.",
      resetDone: "Default playlists restored.",
      sources: "Source playlists",
      refresh: "Refresh songs",
      settings: "Settings",
      loading: "Loading songs...",
      emptyTab: "No playlists for this tab yet. Add one in settings.",
      loadError: "Could not load trending songs.",
      language: "Language",
      auto: "Follow Spotify",
      play: "Play",
      failed: "playlist(s) failed to load",
      max: "Maximum playlists:",
    },
  };
  let language = readLanguage();

  // English is the default. "auto" follows Spotify: Indonesian when Spotify is in Indonesian, otherwise English.
  function readLanguage() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (["en", "id", "auto"].includes(saved)) return saved;
    } catch {}
    return "en";
  }

  function t(key) {
    const locale = language === "auto" ? (S.Locale?.getLocale?.() ?? "en") : language;
    return TEXT[/^id(-|_|$)/i.test(locale) ? "id" : "en"][key];
  }

  const PLAY_ICON = '<path d="M6 4.2v15.6c0 .6.6.9 1.1.6l13.4-7.8c.5-.3.5-.9 0-1.2L7.1 3.6c-.5-.3-1.1 0-1.1.6z"/>';
  const REFRESH_ICON = '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>';
  const SETTINGS_ICON = '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>';
  const MAX_SOURCES = 15;
  const PLAYLIST_ID = /^[A-Za-z0-9]{22}$/;

  const sources = readSources();
  const state = { sources, cache: readCache(sources), tab: readTab(), taste: readTaste(), tasteBusy: false, nextTasteTryAt: 0, nextTryAt: 0, busy: false, failed: false };
  let row = null;

  function readSources() {
    try {
      const saved = JSON.parse(localStorage.getItem(SOURCES_KEY));
      if (Array.isArray(saved)) {
        const seen = new Set();
        return saved
          .filter((s) => {
            const ok = PLAYLIST_ID.test(s?.id) && s.tab !== "all" && TABS.some((tab) => tab.id === s.tab) && !seen.has(s.id);
            if (ok) seen.add(s.id);
            return ok;
          })
          .slice(0, MAX_SOURCES)
          .map((s) => ({ id: s.id, tab: s.tab, name: String(s.name || s.id) }));
      }
    } catch {
      // Broken settings fall back to the defaults.
    }
    return DEFAULT_SOURCES.map((s) => ({ ...s }));
  }

  // Cache shape: { [playlistId]: { at: number, songs: Song[] } }
  function readCache(sources) {
    const cache = {};
    try {
      const saved = JSON.parse(localStorage.getItem(CACHE_KEY)) ?? {};
      for (const { id } of sources) {
        const entry = saved[id];
        if (!Number.isFinite(entry?.at) || entry.at > Date.now() || !Array.isArray(entry.songs)) continue;
        const songs = entry.songs.filter((s) => s?.uri && s.title && s.key && Array.isArray(s.artistUris));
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
      if (TABS.some((tab) => tab.id === saved)) return saved;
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
      artistUris: (track.artists ?? []).map((a) => a.uri),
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
    for (const source of state.sources) {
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

  // Spotify can leave a request hanging when the connection drops.
  function withTimeout(promise) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("Timed out")), TIMEOUT_MS);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }

  // Spotify loads some queries only on certain pages, so the hash is a backup.
  const QUERY_HASHES = {
    userTopContent: "61b7353d3625780022dbc63d459eb64cd609e7e5e2a820f9160d65030efe2e15",
    internalLinkRecommenderTrack: "642923b2e705fceb9984697c1620fecd42615fd8b116b8a9faf2786b389d3e4a",
  };

  function query(name, variables) {
    const definition = S.GraphQL.Definitions?.[name] ?? { name, operation: "query", sha256Hash: QUERY_HASHES[name], value: null };
    return withTimeout(S.GraphQL.Request(definition, variables));
  }

  function userName() {
    return S.Platform.username ?? S.Platform.initialUser?.username ?? "";
  }

  function readTaste() {
    try {
      const saved = JSON.parse(localStorage.getItem(TASTE_KEY));
      const songsOk = (list) => Array.isArray(list) && list.every((s) => s?.uri && s.title && s.key && Array.isArray(s.artistUris));
      const ok = Number.isFinite(saved?.at) && saved.at <= Date.now() && Array.isArray(saved.artists);
      if (ok && saved.user === userName() && songsOk(saved.tracks) && songsOk(saved.similar)) return saved;
    } catch {}
    return null;
  }

  // Converts a song from a Spotify query into the same shape as playlist songs.
  function fromQuery(item) {
    const track = item?.data ?? item;
    if (!track?.uri?.startsWith("spotify:track:") || !track.name || track.playability?.playable === false) return null;
    const artists = track.artists?.items ?? [];
    const covers = track.albumOfTrack?.coverArt?.sources ?? [];
    return {
      uri: track.uri,
      key: songKey(track.name, artists[0]?.profile?.name ?? ""),
      title: track.name,
      artist: artists.map((a) => a.profile?.name).filter(Boolean).join(", "),
      artistUris: artists.map((a) => a.uri),
      albumUri: track.albumOfTrack?.uri ?? "",
      image: (covers.find((c) => c.height === 300) ?? covers[0])?.url ?? "",
    };
  }

  async function fetchFavorites() {
    try {
      const input = { offset: 0, limit: 30, sortBy: "AFFINITY", timeRange: "SHORT_TERM" };
      const result = await query("userTopContent", {
        includeTopArtists: true,
        topArtistsInput: input,
        includeTopTracks: true,
        topTracksInput: input,
      });
      const profile = result?.data?.me?.profile;
      const artists = (profile?.topArtists?.items ?? []).map((i) => i?.data?.uri).filter(Boolean);
      const tracks = (profile?.topTracks?.items ?? []).map(fromQuery).filter(Boolean);
      if (artists.length || tracks.length) return { artists, tracks };
    } catch (error) {
      console.warn("[Trending Home] Could not read top songs", error);
    }
    // Backup: newest liked songs.
    const liked = await withTimeout(S.Platform.LibraryAPI.getTracks({ offset: 0, limit: 100 }));
    const tracks = (liked?.items ?? []).map(toSong).filter(Boolean);
    return { artists: [], tracks };
  }

  async function loadTaste(force = false) {
    if (state.tasteBusy || (!force && Date.now() < state.nextTasteTryAt)) return;
    if (!force && Date.now() - (state.taste?.at ?? 0) < CACHE_MS) return;
    state.tasteBusy = true;
    render();
    try {
      const { artists, tracks } = await fetchFavorites();
      const artistUris = [...new Set([...artists, ...tracks.flatMap((s) => s.artistUris.slice(0, 1))])];
      const results = await Promise.allSettled(
        tracks.slice(0, 6).map((s) => query("internalLinkRecommenderTrack", { uri: s.uri, limit: 10 }))
      );
      const similar = results.flatMap((x) => (x.value?.data?.seoRecommendedTrack?.items ?? []).map(fromQuery).filter(Boolean));
      state.taste = { at: Date.now(), user: userName(), artists: artistUris, tracks, similar };
      save(TASTE_KEY, JSON.stringify(state.taste));
      state.nextTasteTryAt = 0;
    } catch (error) {
      console.warn("[Trending Home] Could not read your taste", error);
      state.nextTasteTryAt = Date.now() + RETRY_MS;
    }
    state.tasteBusy = false;
    render();
  }

  // Trending songs by favorite artists, then similar songs, then favorites.
  function rankPreference() {
    if (!state.taste) return [];
    const { artists, tracks, similar } = state.taste;
    const weight = new Map(artists.map((uri, i) => [uri, 1 - i / artists.length]));
    const now = Date.now();

    const trending = new Map();
    for (const source of state.sources) {
      for (const song of state.cache[source.id]?.songs ?? []) {
        const match = Math.max(0, ...song.artistUris.map((uri) => weight.get(uri) ?? 0));
        if (!match) continue;
        const entry = trending.get(song.key) ?? { song, total: 0 };
        entry.total += match + score(song, now);
        trending.set(song.key, entry);
      }
    }
    const related = new Map();
    for (const song of similar) {
      const entry = related.get(song.key) ?? { song, total: 0 };
      entry.total++;
      related.set(song.key, entry);
    }

    const sorted = (map) => [...map.values()].sort((a, b) => b.total - a.total).map((e) => e.song);
    const songs = [];
    const used = new Set();
    const perArtist = new Map();
    for (const song of [...sorted(trending).slice(0, 12), ...sorted(related), ...tracks]) {
      const artist = song.artistUris[0];
      const count = perArtist.get(artist) ?? 0;
      if (used.has(song.key) || count >= 3) continue;
      used.add(song.key);
      perArtist.set(artist, count + 1);
      songs.push(song);
      if (songs.length === MAX_SONGS) break;
    }
    return songs;
  }

  async function fetchSongs(id) {
    const result = await withTimeout(
      S.Platform.PlaylistAPI.getContents(`spotify:playlist:${id}`, { offset: 0, limit: PER_PLAYLIST })
    );
    const songs = (result?.items ?? []).map(toSong).filter(Boolean);
    if (!songs.length) throw new Error("No playable songs");
    const now = Date.now();
    songs.sort((a, b) => score(b, now) - score(a, now));
    return { at: now, songs: songs.slice(0, KEEP_PER_PLAYLIST) };
  }

  function saveCache() {
    for (const id of Object.keys(state.cache)) {
      if (!state.sources.some((s) => s.id === id)) delete state.cache[id];
    }
    save(CACHE_KEY, JSON.stringify(state.cache));
  }

  async function load(force = false) {
    if (state.busy || (!force && Date.now() < state.nextTryAt)) return;
    const wanted = state.sources.filter((s) => force || !isFresh(s.id));
    if (!wanted.length) return;
    state.busy = true;
    render();
    const results = await Promise.allSettled(wanted.map((s) => fetchSongs(s.id)));
    let failures = 0;
    results.forEach((result, i) => {
      if (result.status === "fulfilled") {
        state.cache[wanted[i].id] = result.value;
      } else {
        // Keep the old songs for this playlist and try again later.
        failures++;
        console.warn(`[Trending Home] Could not read playlist ${wanted[i].id}`, result.reason);
      }
    });
    saveCache();
    state.failed = failures > 0;
    state.nextTryAt = failures ? Date.now() + RETRY_MS : 0;
    state.busy = false;
    render();
    if (force) {
      notify(failures ? `${failures} ${t("failed")}` : t("updated"), failures > 0);
    }
  }

  function notify(message, isError = false) {
    S.showNotification?.(message, isError);
  }

  function saveSources() {
    save(SOURCES_KEY, JSON.stringify(state.sources));
    saveCache();
    render();
  }

  // Accepts a playlist link, URI, or plain ID.
  function parsePlaylistId(text) {
    const value = text.trim();
    const match = value.match(/(?:open\.spotify\.com\/(?:[\w-]+\/)*playlist\/|^spotify:playlist:)([A-Za-z0-9]{22})(?![A-Za-z0-9])/);
    if (match) return match[1];
    return PLAYLIST_ID.test(value) ? value : null;
  }

  // Returns an error message, or null when the playlist was added.
  async function addSource(text, tab) {
    const id = parsePlaylistId(text);
    if (!id) return t("badLink");
    if (state.sources.some((s) => s.id === id)) return t("exists");
    if (state.sources.length >= MAX_SOURCES) return `${t("max")} ${MAX_SOURCES}.`;
    let entry;
    let name = id;
    try {
      entry = await fetchSongs(id);
    } catch (error) {
      console.warn(`[Trending Home] Could not add playlist ${id}`, error);
      return t("unreadable");
    }
    try {
      name = (await withTimeout(S.Platform.PlaylistAPI.getMetadata(`spotify:playlist:${id}`)))?.name || id;
    } catch {
      // The ID is shown when the name is unavailable.
    }
    if (state.sources.some((s) => s.id === id)) return t("exists");
    state.cache[id] = entry;
    state.sources.push({ id, tab, name });
    saveSources();
    return null;
  }

  function removeSource(id) {
    state.sources = state.sources.filter((s) => s.id !== id);
    saveSources();
  }

  function resetSources() {
    state.sources = DEFAULT_SOURCES.map((s) => ({ ...s }));
    saveSources();
    state.nextTryAt = 0;
    load();
  }

  function settingsContent() {
    const root = el("div", "th-settings");
    const list = el("ul", "th-sources");
    const form = el("form", "th-form");
    const input = el("input");
    const select = el("select");
    const submit = el("button", "th-tab", t("add"));
    const message = el("p", "th-message");
    const reset = el("button", "th-tab", t("reset"));

    function drawList() {
      list.replaceChildren(
        ...state.sources.map((source) => {
          const item = el("li");
          const remove = el("button", "th-tab", t("remove"));
          remove.type = "button";
          remove.setAttribute("aria-label", `${t("remove")} ${source.name}`);
          remove.addEventListener("click", () => {
            removeSource(source.id);
            drawList();
          });
          const label = TABS.find((tab) => tab.id === source.tab).label;
          item.append(el("span", "th-source-name", source.name), el("span", "th-source-tab", label), remove);
          return item;
        })
      );
      if (!state.sources.length) list.append(el("li", "", t("noPlaylists")));
    }

    input.type = "text";
    input.placeholder = t("pasteLink");
    input.setAttribute("aria-label", t("linkLabel"));
    select.setAttribute("aria-label", "Tab");
    for (const tab of TABS.filter((tab) => tab.id !== "all")) {
      const option = el("option", "", tab.label);
      option.value = tab.id;
      select.append(option);
    }
    message.setAttribute("role", "status");
    submit.type = "submit";
    reset.type = "button";
    form.append(input, select, submit);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      message.textContent = t("checking");
      const error = await addSource(input.value, select.value);
      submit.disabled = false;
      message.textContent = error ?? t("added");
      if (!error) input.value = "";
      drawList();
    });
    reset.addEventListener("click", () => {
      resetSources();
      message.textContent = t("resetDone");
      drawList();
    });

    // Spicetify closes the popup when a clicked button is no longer on the page.
    root.addEventListener("click", (event) => event.stopPropagation());
    const langRow = el("label", "th-language", t("language"));
    const lang = el("select");
    for (const [value, label] of [["en", "English"], ["id", "Indonesia"], ["auto", t("auto")]]) {
      const option = el("option", "", label);
      option.value = value;
      lang.append(option);
    }
    lang.value = language;
    lang.addEventListener("change", () => {
      language = lang.value;
      save(LANG_KEY, language);
      render();
      S.PopupModal.hide();
      openSettings();
    });
    langRow.append(lang);

    drawList();
    root.append(list, form, message, reset, langRow);
    return root;
  }

  function openSettings() {
    S.PopupModal.display({ title: t("sources"), content: settingsContent(), isLarge: false });
  }

  function iconButton(name, icon, label, onClick) {
    const button = el("button", "th-icon");
    button.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${icon}</svg>`;
    button.type = "button";
    button.title = label;
    button.dataset.focus = name;
    button.setAttribute("aria-label", label);
    button.addEventListener("click", onClick);
    return button;
  }

  function header() {
    const node = el("div", "th-header");
    const refresh = iconButton("refresh", REFRESH_ICON, t("refresh"), () => {
      load(true);
      loadTaste(true);
    });
    refresh.setAttribute("aria-busy", String(state.busy));
    node.append(el("h2", "th-heading", t("heading")), refresh, iconButton("settings", SETTINGS_ICON, t("settings"), openSettings));
    return node;
  }

  function selectTab(id) {
    state.tab = id;
    save(TAB_KEY, id);
    render();
    row.querySelector(".th-list").scrollLeft = 0;
  }

  function tabBar() {
    const bar = el("div", "th-tabs");
    for (const tab of TABS) {
      const button = el("button", "th-tab", tab.label ?? t("all"));
      button.type = "button";
      button.dataset.focus = `tab-${tab.id}`;
      button.setAttribute("aria-pressed", String(tab.id === state.tab));
      button.addEventListener("click", () => selectTab(tab.id));
      bar.append(button);
    }
    return bar;
  }

  async function play(songs, index) {
    const items = songs.map((s) => ({ type: "track", uri: s.uri, uid: null, provider: null }));
    try {
      await S.Platform.PlayerAPI.play(
        { uri: "spotify:internal:trending-home", pages: [{ items }] },
        { featureIdentifier: "home" },
        { skipTo: { index } }
      );
    } catch (error) {
      console.warn("[Trending Home] Could not play the song", error);
      S.showNotification?.(t("playError"), true);
    }
  }

  function openAlbum(song) {
    const id = song.albumUri.split(":")[2];
    if (id) S.Platform.History.push(`/album/${id}`);
  }

  function card(song, index, songs) {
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
    const button = el("button", "th-play");
    button.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">${PLAY_ICON}</svg>`;
    button.type = "button";
    button.setAttribute("aria-label", `${t("play")} ${song.title}`);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      play(songs, index);
    });
    cover.append(button);

    node.append(cover, el("div", "th-title", song.title), el("div", "th-artist", song.artist));
    node.addEventListener("click", () => openAlbum(song));
    node.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target === node) openAlbum(song);
    });
    return node;
  }

  function songList(songs, message) {
    const list = el("div", "th-list");
    if (songs.length) list.append(...songs.map(card));
    else list.append(el("p", "th-message", message));
    return list;
  }

  function emptyMessage() {
    if (state.busy) return t("loading");
    const inTab = state.sources.some((s) => state.tab === "all" || s.tab === state.tab);
    if (!inTab) return t("emptyTab");
    return state.failed ? t("loadError") : t("loading");
  }

  function render() {
    if (!row) {
      // A div, because Spicetify's home_config counts <section> elements.
      row = el("div");
      row.id = ROW_ID;
    }
    // Keep the scroll position and keyboard focus when the row is redrawn.
    const scroll = [...row.querySelectorAll(".th-list")].map((node) => node.scrollLeft);
    const focus = row.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    const preferred = rankPreference();
    const preferenceMessage = state.tasteBusy || state.busy ? t("loading") : t("noTaste");
    row.replaceChildren(
      header(),
      tabBar(),
      songList(rank(state.tab), emptyMessage()),
      el("h2", "th-heading th-second", t("preference")),
      songList(preferred, preferenceMessage)
    );
    row.querySelectorAll(".th-list").forEach((node, i) => {
      node.scrollLeft = scroll[i] ?? 0;
    });
    if (focus) row.querySelector(`[data-focus="${focus}"]`)?.focus();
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
    loadTaste();
  }

  const style = el("style");
  style.textContent = `
#${ROW_ID} { order: -1; grid-column: 1 / -1; min-width: 0; }
#${ROW_ID} .th-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
#${ROW_ID} .th-heading { font-size: 1.5rem; font-weight: 700; margin: 0 auto 0 0; color: var(--spice-text); }
#${ROW_ID} .th-second { margin: 24px 0 8px; }
#${ROW_ID} .th-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
#${ROW_ID} .th-icon { display: flex; align-items: center; justify-content: center; padding: 0; width: 32px; height: 32px; border: 0; border-radius: 50%; background: transparent; color: var(--spice-subtext); font-size: 18px; cursor: pointer; }
#${ROW_ID} .th-icon:hover, #${ROW_ID} .th-icon:focus-visible { background: rgba(var(--spice-rgb-selected-row), 0.15); color: var(--spice-text); }
#${ROW_ID} .th-icon[aria-busy="true"] { opacity: 0.4; }
.th-settings { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
.th-settings .th-sources { list-style: none; margin: 0; padding: 0; width: 100%; }
.th-settings li { display: flex; align-items: center; gap: 12px; padding: 6px 0; }
.th-settings .th-source-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.th-settings .th-source-tab, .th-settings .th-message { color: var(--spice-subtext); font-size: 0.875rem; }
.th-settings .th-message { margin: 0; min-height: 1.25em; }
.th-settings .th-language { display: flex; align-items: center; gap: 12px; }
.th-settings .th-form { display: flex; gap: 8px; width: 100%; }
.th-settings input, .th-settings select { padding: 8px; border: 0; border-radius: 4px; background: var(--spice-main); color: var(--spice-text); }
.th-settings input { flex: 1; min-width: 0; }
#${ROW_ID} .th-tab, .th-settings .th-tab { padding: 6px 12px; border: 0; border-radius: 16px; background: rgba(var(--spice-rgb-selected-row), 0.15); color: var(--spice-text); font-size: 0.875rem; cursor: pointer; }
#${ROW_ID} .th-tab[aria-pressed="true"] { background: var(--spice-text); color: var(--spice-main); }
#${ROW_ID} .th-list { display: flex; align-items: flex-start; overflow-x: auto; scrollbar-width: thin; }
#${ROW_ID} .th-card { box-sizing: border-box; flex: 0 0 176px; min-width: 0; padding: 12px; border-radius: 6px; cursor: pointer; }
#${ROW_ID} .th-card:hover, #${ROW_ID} .th-card:focus-visible { background: rgba(var(--spice-rgb-selected-row), 0.1); }
#${ROW_ID} .th-cover { position: relative; aspect-ratio: 1; margin-bottom: 8px; border-radius: 6px; overflow: hidden; background: var(--spice-card); }
#${ROW_ID} .th-cover img { width: 100%; height: 100%; object-fit: cover; }
#${ROW_ID} .th-play { position: absolute; right: 8px; bottom: 8px; display: flex; align-items: center; justify-content: center; padding: 0; width: 48px; height: 48px; border: 0; border-radius: 50%; background: var(--spice-button); color: #000; opacity: 0; cursor: pointer; }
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
