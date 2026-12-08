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

  const GLOBAL = "GLOBAL";
  // Spotify "Top 50" playlist for each country.
  const TOP_50 = {
    AE: "37i9dQZEVXbM4UZuIrvHvA",
    AR: "37i9dQZEVXbMMy2roB9myp",
    AT: "37i9dQZEVXbKNHh6NIXu36",
    AU: "37i9dQZEVXbJPcfkRz0wJ0",
    BE: "37i9dQZEVXbJNSeeHswcKB",
    BR: "37i9dQZEVXbMXbN3EUUhlg",
    CA: "37i9dQZEVXbKj23U1GF4IR",
    CH: "37i9dQZEVXbJiyhoAPEfMK",
    CL: "37i9dQZEVXbL0GavIqMTeb",
    CO: "37i9dQZEVXbOa2lmxNORXQ",
    DE: "37i9dQZEVXbJiZcmkrIHGU",
    DK: "37i9dQZEVXbL3J0k32lWnN",
    EG: "37i9dQZEVXbLn7RQmT5Xv2",
    ES: "37i9dQZEVXbNFJfN1Vw8d9",
    FI: "37i9dQZEVXbMxcczTSoGwZ",
    FR: "37i9dQZEVXbIPWwFssbupI",
    GB: "37i9dQZEVXbLnolsZ8PSNw",
    HK: "37i9dQZEVXbLwpL8TjsxOG",
    IE: "37i9dQZEVXbKM896FDX8L1",
    IN: "37i9dQZEVXbLZ52XmnySJg",
    IT: "37i9dQZEVXbIQnj7RRhdSX",
    JP: "37i9dQZEVXbKXQ4mDTEBXq",
    KR: "37i9dQZEVXbNxXF4SkHj9F",
    MX: "37i9dQZEVXbO3qyFxbkOE1",
    MY: "37i9dQZEVXbJlfUljuZExa",
    NG: "37i9dQZEVXbKY7jLzlJ11V",
    NL: "37i9dQZEVXbKCF6dqVpDkS",
    NO: "37i9dQZEVXbJvfa0Yxg7E7",
    NZ: "37i9dQZEVXbM8SIrkERIYl",
    PE: "37i9dQZEVXbJfdy5b0KP7W",
    PH: "37i9dQZEVXbNBz9cRCSFkY",
    PL: "37i9dQZEVXbN6itCcaL3Tt",
    PT: "37i9dQZEVXbKyJS56d1pgi",
    SA: "37i9dQZEVXbLrQBcXqUtaC",
    SG: "37i9dQZEVXbK4gjvS1FjPY",
    TH: "37i9dQZEVXbMnz8KIWsvf9",
    TR: "37i9dQZEVXbIVYVBNw9D5K",
    TW: "37i9dQZEVXbMnZEatlMSiu",
    US: "37i9dQZEVXbLRQDuF5jeBp",
    VN: "37i9dQZEVXbLdGSmz6xilI",
    ZA: "37i9dQZEVXbMH2jvi6jvjk",
  };
  const INTERNATIONAL_SOURCES = [
    { id: "6zj0xcWpfE8WNwxcFWJ2QT", tab: "ig", name: "Instagram Reels Songs 2026" },
    { id: "0SRdjSDz4RsuozwHv1zhvr", tab: "tiktok", name: "Best TikTok Viral Songs 2026" },
  ];
  const GLOBAL_SOURCES = [
    { id: "37i9dQZEVXbMDoHDwVN2tF", tab: "local", name: "Top 50 - Global" },
    { id: "37i9dQZF1DX2L0iB23Enbq", tab: "local", name: "Viral Hits" },
    ...INTERNATIONAL_SOURCES,
  ];
  const INDONESIA_SOURCES = [
    { id: "37i9dQZF1DWWhB4HOWKFQc", tab: "local", name: "Lagi Viral" },
    { id: "73V05DXMvOSX9c5ZyW4dIS", tab: "ig", name: "Lagu Instagram Reels 2026" },
    { id: "6t2oWKbBxpvgQPtn1crSwU", tab: "tiktok", name: "FYP Lagu Viral" },
    { id: "5nIgRjJEDmJ2fkGZp9wWpq", tab: "local", name: "Lagu Viral Trending" },
  ];
  const TABS = [
    { id: "all", label: null },
    { id: "ig", label: "IG Reels" },
    { id: "tiktok", label: "TikTok" },
    { id: "local", label: null },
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
  const OLD_HIDDEN_KEY = "trending-home:hide-trending";
  const HIDDEN_KEY = "trending-home:hidden-sections";
  const SECTIONS = ["trending", "preference", "playing"];
  const COUNTRY_KEY = "trending-home:country";
  const LAST_COUNTRY_KEY = "trending-home:last-country";
  const EDITS_KEY = "trending-home:edits";
  const SOURCES_KEY = "trending-home:sources";
  const LANG_KEY = "trending-home:language";
  const TEXT = {
    id: {
      heading: "Lagi Trending",
      preference: "Preference",
      playing: "Preference Playing",
      basedOn: "Mirip dengan",
      playSomething: "Putar lagu untuk melihat lagu populer yang mirip.",
      noSimilar: "Belum ada lagu mirip untuk lagu ini.",
      hide: "Sembunyikan",
      sections: "Section",
      allHidden: "Semua section disembunyikan.",
      showAll: "Tampilkan semua",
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
      country: "Negara",
      autoCountry: "Otomatis",
      language: "Bahasa",
      auto: "Ikuti Spotify",
      play: "Putar",
      failed: "playlist gagal dimuat",
      max: "Maksimal playlist:",
    },
    en: {
      heading: "Trending Now",
      preference: "Preference",
      playing: "Preference Playing",
      basedOn: "Similar to",
      playSomething: "Play a song to see popular songs like it.",
      noSimilar: "No similar songs for this one yet.",
      hide: "Hide",
      sections: "Sections",
      allHidden: "All sections are hidden.",
      showAll: "Show all",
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
      country: "Country",
      autoCountry: "Automatic",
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

  function isIndonesian() {
    const locale = language === "auto" ? (S.Locale?.getLocale?.() ?? "en") : language;
    return /^id(-|_|$)/i.test(locale);
  }

  function t(key) {
    return TEXT[isIndonesian() ? "id" : "en"][key];
  }

  const PLAY_ICON = '<path d="M6 4.2v15.6c0 .6.6.9 1.1.6l13.4-7.8c.5-.3.5-.9 0-1.2L7.1 3.6c-.5-.3-1.1 0-1.1.6z"/>';
  const EYE_ICON = '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';

  const REFRESH_ICON = '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>';
  const SETTINGS_ICON = '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>';
  const MAX_SOURCES = 15;
  const PLAYLIST_ID = /^[A-Za-z0-9]{22}$/;

  const state = {
    ready: false,
    detected: GLOBAL,
    countryChoice: readCountryChoice(),
    edits: readEdits(),
    sources: [],
    cache: {},
    tab: readTab(),
    taste: readTaste(),
    tasteBusy: false,
    hidden: readHidden(),
    playRequest: 0,
    nowPlaying: null,
    playingSongs: [],
    playingBusy: false,
    playingRequest: 0,
    similarCache: new Map(),
    artistCache: new Map(),
    luck: new Map(),
    lastShown: new Set(),
    shown: [],
    nextTasteTryAt: 0,
    nextTryAt: 0,
    busy: false,
    failed: false,
  };
  let row = null;

  function hasCountry(code) {
    return code === GLOBAL || code === "ID" || Object.hasOwn(TOP_50, code);
  }

  function readCountryChoice() {
    try {
      const saved = localStorage.getItem(COUNTRY_KEY);
      if (hasCountry(saved)) return saved;
    } catch {}
    return "auto";
  }

  // The country of the Spotify account, or the last known one.
  async function detectCountry() {
    let code = "";
    try {
      code = (await withTimeout(S.Platform.ProductStateAPI.getValues(), 5000))?.country;
      if (code) save(LAST_COUNTRY_KEY, code);
    } catch (error) {
      console.warn("[Trending Home] Could not read the country", error);
    }
    try {
      code ||= localStorage.getItem(LAST_COUNTRY_KEY);
    } catch {}
    return hasCountry(code) ? code : GLOBAL;
  }

  function country() {
    return state.countryChoice === "auto" ? state.detected : state.countryChoice;
  }

  function countryName(code) {
    if (code === GLOBAL) return "Global";
    try {
      return new Intl.DisplayNames([isIndonesian() ? "id" : "en"], { type: "region" }).of(code);
    } catch {
      return code;
    }
  }

  function tabLabel(tab) {
    if (tab.id === "local") return countryName(country());
    return tab.label ?? t(tab.id);
  }

  function defaultSources(code) {
    if (code === "ID") return INDONESIA_SOURCES;
    if (!Object.hasOwn(TOP_50, code)) return GLOBAL_SOURCES;
    const top = { id: TOP_50[code], tab: "local", name: `Top 50 - ${countryName(code)}` };
    return [top, ...INTERNATIONAL_SOURCES];
  }

  function cleanSources(list) {
    const seen = new Set();
    const result = [];
    for (const item of Array.isArray(list) ? list : []) {
      const tab = item?.tab === "indonesia" ? "local" : item?.tab;
      if (!PLAYLIST_ID.test(item?.id) || tab === "all" || !TABS.some((x) => x.id === tab) || seen.has(item.id)) continue;
      seen.add(item.id);
      result.push({ id: item.id, tab, name: String(item.name || item.id) });
    }
    return result.slice(0, MAX_SOURCES);
  }

  // Only changes to the default list are saved, so they survive a country change.
  function readEdits() {
    try {
      const saved = JSON.parse(localStorage.getItem(EDITS_KEY));
      if (saved) {
        const removed = Array.isArray(saved.removed) ? saved.removed.filter((id) => PLAYLIST_ID.test(id)) : [];
        return { added: cleanSources(saved.added), removed };
      }
      // Older versions saved the full list.
      const old = JSON.parse(localStorage.getItem(SOURCES_KEY));
      if (Array.isArray(old)) {
        const list = cleanSources(old);
        return {
          added: list.filter((s) => !INDONESIA_SOURCES.some((d) => d.id === s.id)),
          removed: INDONESIA_SOURCES.filter((d) => !list.some((s) => s.id === d.id)).map((d) => d.id),
        };
      }
    } catch {
      // Broken settings fall back to the defaults.
    }
    return { added: [], removed: [] };
  }

  function buildSources() {
    const defaults = defaultSources(country()).filter((s) => !state.edits.removed.includes(s.id));
    const added = state.edits.added.filter((s) => !defaults.some((d) => d.id === s.id));
    return [...defaults, ...added].slice(0, MAX_SOURCES);
  }

  function start(code) {
    state.detected = code;
    state.sources = buildSources();
    state.cache = readCache(state.sources);
    state.ready = true;
  }

  function setCountry(choice) {
    state.countryChoice = choice;
    save(COUNTRY_KEY, choice);
    state.sources = buildSources();
    state.nextTryAt = 0;
    saveCache();
    render();
    load();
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

  // Names of the hidden sections.
  function readHidden() {
    try {
      const saved = JSON.parse(localStorage.getItem(HIDDEN_KEY));
      if (Array.isArray(saved)) return new Set(saved.filter((id) => SECTIONS.includes(id)));
      // Older versions could hide only Trending Now.
      if (localStorage.getItem(OLD_HIDDEN_KEY) === "1") return new Set(["trending"]);
    } catch {}
    return new Set();
  }

  function setHidden(id, hide) {
    if (hide) state.hidden.add(id);
    else state.hidden.delete(id);
    save(HIDDEN_KEY, JSON.stringify([...state.hidden]));
    render();
  }

  function sectionTitle(id) {
    return t({ trending: "heading", preference: "preference", playing: "playing" }[id]);
  }

  function readTab() {
    try {
      let saved = localStorage.getItem(TAB_KEY);
      if (saved === "indonesia") saved = "local";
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
  function withTimeout(promise, ms = TIMEOUT_MS) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("Timed out")), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }

  // Spotify loads some queries only on certain pages, so the hash is a backup.
  const QUERY_HASHES = {
    userTopContent: "61b7353d3625780022dbc63d459eb64cd609e7e5e2a820f9160d65030efe2e15",
    internalLinkRecommenderTrack: "642923b2e705fceb9984697c1620fecd42615fd8b116b8a9faf2786b389d3e4a",
    queryArtistOverview: "1ac33ddab5d39a3a9c27802774e6d78b9405cc188c6f75aed007df2a32737c72",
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
      plays: Number(track.playcount) || 0,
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

  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Each song keeps its luck until the next refresh, so redraws do not reorder the row.
  function luck(key) {
    if (!state.luck.has(key)) state.luck.set(key, 0.2 + Math.random());
    return state.luck.get(key);
  }

  function newPreference() {
    state.lastShown = new Set(state.shown.map((s) => s.key));
    state.luck.clear();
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
        shuffle(tracks).slice(0, 6).map((s) => query("internalLinkRecommenderTrack", { uri: s.uri, limit: 10 }))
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
    if (force) newPreference();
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

    const sorted = (map) => [...map.values()].sort((a, b) => b.total * luck(b.song.key) - a.total * luck(a.song.key)).map((e) => e.song);
    const songs = [];
    const used = new Set();
    const perArtist = new Map();
    const isNew = (song) => !state.lastShown.has(song.key);
    const favorites = [...tracks].sort((a, b) => luck(b.key) - luck(a.key));
    const pool = [
      ...sorted(trending).filter(isNew).slice(0, 12),
      ...sorted(related).filter(isNew),
      ...favorites.filter(isNew),
      // Songs from before the refresh only fill empty places.
      ...[...sorted(trending), ...sorted(related), ...favorites].filter((song) => !isNew(song)),
    ];
    for (const song of pool) {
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
    save(EDITS_KEY, JSON.stringify(state.edits));
    state.sources = buildSources();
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
    state.edits.removed = state.edits.removed.filter((x) => x !== id);
    if (!defaultSources(country()).some((s) => s.id === id)) state.edits.added.push({ id, tab, name });
    saveSources();
    return null;
  }

  function removeSource(id) {
    state.edits.added = state.edits.added.filter((s) => s.id !== id);
    if (defaultSources(country()).some((s) => s.id === id)) state.edits.removed.push(id);
    saveSources();
  }

  function resetSources() {
    state.edits = { added: [], removed: [] };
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
          const label = tabLabel(TABS.find((tab) => tab.id === source.tab));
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
      const option = el("option", "", tabLabel(tab));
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
    const sectionsRow = el("fieldset", "th-sections");
    sectionsRow.append(el("legend", "", t("sections")));
    for (const id of SECTIONS) {
      const label = el("label", "th-language");
      const box = el("input");
      box.type = "checkbox";
      box.checked = !state.hidden.has(id);
      box.addEventListener("change", () => setHidden(id, !box.checked));
      label.append(box, document.createTextNode(sectionTitle(id)));
      sectionsRow.append(label);
    }

    const countryRow = el("label", "th-language", t("country"));
    const countrySelect = el("select");
    const codes = ["ID", ...Object.keys(TOP_50)].sort((a, b) => countryName(a).localeCompare(countryName(b)));
    const autoLabel = `${t("autoCountry")} (${countryName(state.detected)})`;
    for (const [value, label] of [["auto", autoLabel], [GLOBAL, "Global"], ...codes.map((c) => [c, countryName(c)])]) {
      const option = el("option", "", label);
      option.value = value;
      countrySelect.append(option);
    }
    countrySelect.value = state.countryChoice;
    countrySelect.addEventListener("change", () => {
      setCountry(countrySelect.value);
      S.PopupModal.hide();
      openSettings();
    });
    countryRow.append(countrySelect);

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
    root.append(list, form, message, reset, sectionsRow, countryRow, langRow);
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

  // A section title with its hide button. The first visible section also gets
  // the refresh and settings buttons.
  function sectionHeader(id, first) {
    const node = el("div", first ? "th-header" : "th-header th-second");
    node.append(el("h2", "th-heading", sectionTitle(id)));
    if (first) {
      const refresh = iconButton("refresh", REFRESH_ICON, t("refresh"), () => {
        load(true);
        loadTaste(true);
      });
      refresh.setAttribute("aria-busy", String(state.busy || state.tasteBusy));
      node.append(refresh);
    }
    node.append(iconButton(`hide-${id}`, EYE_ICON, `${t("hide")} ${sectionTitle(id)}`, () => setHidden(id, true)));
    if (first) node.append(iconButton("settings", SETTINGS_ICON, t("settings"), openSettings));
    return node;
  }

  function hiddenBar() {
    const node = el("div", "th-header");
    const showAll = el("button", "th-tab", t("showAll"));
    showAll.type = "button";
    showAll.dataset.focus = "show-all";
    showAll.addEventListener("click", () => {
      state.hidden.clear();
      save(HIDDEN_KEY, "[]");
      render();
    });
    node.append(el("p", "th-message th-hidden-note", t("allHidden")), showAll, iconButton("settings", SETTINGS_ICON, t("settings"), openSettings));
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
      const button = el("button", "th-tab", tabLabel(tab));
      button.type = "button";
      button.dataset.focus = `tab-${tab.id}`;
      button.setAttribute("aria-pressed", String(tab.id === state.tab));
      button.addEventListener("click", () => selectTab(tab.id));
      bar.append(button);
    }
    return bar;
  }

  async function play(songs, index) {
    state.playRequest++;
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

  async function fetchSimilar(uri, limit) {
    if (state.similarCache.has(uri)) return state.similarCache.get(uri);
    const result = await query("internalLinkRecommenderTrack", { uri, limit });
    const songs = (result?.data?.seoRecommendedTrack?.items ?? []).map(fromQuery).filter(Boolean);
    state.similarCache.set(uri, songs);
    // Keep the cache small.
    if (state.similarCache.size > 30) state.similarCache.delete(state.similarCache.keys().next().value);
    return songs;
  }

  async function fetchArtist(uri) {
    if (state.artistCache.has(uri)) return state.artistCache.get(uri);
    const result = await query("queryArtistOverview", { uri, locale: "", includePrerelease: false });
    const artist = result?.data?.artistUnion;
    const value = {
      related: (artist?.relatedContent?.relatedArtists?.items ?? []).map((a) => a?.uri).filter(Boolean),
      top: (artist?.discography?.topTracks?.items ?? []).map((i) => fromQuery(i?.track)).filter(Boolean),
    };
    state.artistCache.set(uri, value);
    if (state.artistCache.size > 60) state.artistCache.delete(state.artistCache.keys().next().value);
    return value;
  }

  // Songs like the one playing now: popular songs by related artists, which keeps
  // the genre, mixed with Spotify's similar songs. Play counts break ties.
  async function findPlayingSongs(uri, artistUri) {
    const pool = new Map();
    const add = (song, points) => {
      const entry = pool.get(song.key) ?? { song, points: 0 };
      entry.points += points;
      pool.set(song.key, entry);
    };
    const [similar, main] = await Promise.all([
      fetchSimilar(uri, 30).catch(() => []),
      artistUri ? fetchArtist(artistUri).catch(() => null) : null,
    ]);
    similar.forEach((song, i) => add(song, 0.8 * (1 - i / similar.length)));
    const related = main?.related.slice(0, 8) ?? [];
    const artists = await Promise.all(related.map((a) => fetchArtist(a).catch(() => null)));
    artists.forEach((artist, j) => {
      artist?.top.slice(0, 3).forEach((song, i) => add(song, 1 - j / related.length - 0.1 * i));
    });
    main?.top.slice(0, 4).forEach((song, i) => add(song, 0.6 - 0.1 * i));

    const trending = new Set();
    for (const source of state.sources) for (const song of state.cache[source.id]?.songs ?? []) trending.add(song.key);
    const entries = [...pool.values()];
    const maxPlays = Math.log10(Math.max(10, ...entries.map((e) => e.song.plays ?? 0)));
    const score = (e) => e.points + 0.6 * (Math.log10((e.song.plays ?? 0) + 10) / maxPlays) + (trending.has(e.song.key) ? 0.3 : 0);
    return entries.sort((a, b) => score(b) - score(a)).map((e) => e.song);
  }

  async function updatePlaying() {
    const item = S.Player?.data?.item;
    const uri = item?.uri;
    if (!uri?.startsWith("spotify:track:")) return;
    if (uri === state.nowPlaying?.uri) return;
    const request = ++state.playingRequest;
    const artists = item.artists ?? [];
    state.nowPlaying = {
      uri,
      title: item.name ?? item.metadata?.title ?? "",
      artist: artists.map((a) => a.name).join(", ") || item.metadata?.artist_name || "",
    };
    const artistUri = artists[0]?.uri ?? item.metadata?.artist_uri ?? "";
    state.playingBusy = true;
    render();
    let songs = [];
    try {
      songs = await findPlayingSongs(uri, artistUri);
    } catch (error) {
      console.warn("[Trending Home] Could not find songs like the one playing", error);
    }
    if (request !== state.playingRequest) return;
    const playingKey = songKey(state.nowPlaying.title, state.nowPlaying.artist.split(", ")[0] ?? "");
    const perArtist = new Map();
    state.playingSongs = songs
      .filter((song) => song.uri !== uri && song.key !== playingKey)
      .filter((song) => {
        const count = perArtist.get(song.artistUris[0]) ?? 0;
        perArtist.set(song.artistUris[0], count + 1);
        return count < 3;
      })
      .slice(0, MAX_SONGS);
    state.playingBusy = false;
    render();
  }

  // Plays the chosen song, then similar songs in a random order.
  async function playSurprise(songs, index) {
    const song = songs[index];
    const request = ++state.playRequest;
    let next = [];
    try {
      const result = await withTimeout(query("internalLinkRecommenderTrack", { uri: song.uri, limit: 10 }), 3000);
      const similar = (result?.data?.seoRecommendedTrack?.items ?? []).map(fromQuery).filter(Boolean);
      next = shuffle(similar).filter((s) => s.key !== song.key);
    } catch (error) {
      console.warn("[Trending Home] Could not find similar songs", error);
    }
    // A newer click wins.
    if (request !== state.playRequest) return;
    if (!next.length) next = shuffle((state.taste?.similar ?? []).filter((s) => s.key !== song.key)).slice(0, 10);
    return play([song, ...next], 0);
  }

  function openAlbum(song) {
    const id = song.albumUri.split(":")[2];
    if (id) S.Platform.History.push(`/album/${id}`);
  }

  function card(song, index, songs, onPlay) {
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
      onPlay(songs, index);
    });
    cover.append(button);

    node.append(cover, el("div", "th-title", song.title), el("div", "th-artist", song.artist));
    node.addEventListener("click", () => openAlbum(song));
    node.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target === node) openAlbum(song);
    });
    return node;
  }

  function songList(name, songs, message, onPlay) {
    const list = el("div", "th-list");
    list.dataset.list = name;
    if (songs.length) list.append(...songs.map((song, i) => card(song, i, songs, onPlay)));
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
    const scroll = Object.fromEntries([...row.querySelectorAll(".th-list")].map((node) => [node.dataset.list, node.scrollLeft]));
    const focus = row.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    state.shown = rankPreference();
    const preferenceMessage = state.tasteBusy || state.busy ? t("loading") : t("noTaste");
    const parts = [];
    const visible = SECTIONS.filter((id) => !state.hidden.has(id));
    for (const id of visible) {
      parts.push(sectionHeader(id, id === visible[0]));
      if (id === "trending") {
        parts.push(tabBar(), songList("trending", rank(state.tab), emptyMessage(), play));
      } else if (id === "preference") {
        parts.push(songList("preference", state.shown, preferenceMessage, playSurprise));
      } else {
        if (state.nowPlaying) {
          const artist = state.nowPlaying.artist ? ` - ${state.nowPlaying.artist}` : "";
          parts.push(el("p", "th-subtitle", `${t("basedOn")} ${state.nowPlaying.title}${artist}`));
        }
        const playingMessage = !state.nowPlaying ? t("playSomething") : state.playingBusy ? t("loading") : t("noSimilar");
        parts.push(songList(`playing:${state.nowPlaying?.uri ?? ""}`, state.playingBusy ? [] : state.playingSongs, playingMessage, play));
      }
    }
    if (!visible.length) parts.push(hiddenBar());
    row.replaceChildren(...parts);
    row.querySelectorAll(".th-list").forEach((node) => {
      node.scrollLeft = scroll[node.dataset.list] ?? 0;
    });
    // A hidden section takes its button with it, so focus moves to settings.
    if (focus) (row.querySelector(`[data-focus="${focus}"]`) ?? row.querySelector('[data-focus="settings"]'))?.focus();
  }

  function mount() {
    if (!state.ready) return;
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
    updatePlaying();
  }

  const style = el("style");
  style.textContent = `
#${ROW_ID} { order: -1; grid-column: 1 / -1; min-width: 0; }
#${ROW_ID} .th-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
#${ROW_ID} .th-heading { font-size: 1.5rem; font-weight: 700; margin: 0 auto 0 0; color: var(--spice-text); }
#${ROW_ID} .th-second { margin: 24px 0 8px; }
#${ROW_ID} .th-header.th-second { margin-top: 24px; }
#${ROW_ID} .th-subtitle { margin: -4px 0 8px; color: var(--spice-subtext); font-size: 0.875rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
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
.th-settings .th-sections { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; padding: 0; border: 0; }
.th-settings .th-sections legend { width: 100%; margin-bottom: 4px; padding: 0; }
.th-settings input[type="checkbox"] { flex: none; margin: 0; accent-color: var(--spice-button); }
#${ROW_ID} .th-hidden-note { margin: 0 auto 0 0; }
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
  detectCountry().then((code) => {
    start(code);
    mount();
    updatePlaying();
  });
  S.Player?.addEventListener?.("songchange", () => {
    if (state.ready) setTimeout(updatePlaying, 500);
  });
})();
