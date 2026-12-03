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
    "37i9dQZF1DWWhB4HOWKFQc", // Lagi Viral
    "73V05DXMvOSX9c5ZyW4dIS", // Lagu Instagram Reels
    "6t2oWKbBxpvgQPtn1crSwU", // FYP Lagu Viral
    "5nIgRjJEDmJ2fkGZp9wWpq", // Lagu Viral Trending
  ];
  const ROW_ID = "trending-home-row";
  const HOME = ".main-gridContainer-homepageContent, .main-home-content";
  const MAX_SONGS = 20;
  const PER_PLAYLIST = 50;
  const CACHE_MS = 60 * 60 * 1000;
  const RETRY_MS = 60 * 1000;

  const state = { songs: [], status: "loading", nextLoadAt: 0, busy: false };
  let row = null;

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

  function toSong(track) {
    if (!track?.uri?.startsWith("spotify:track:") || track.isPlayable === false || !track.name) return null;
    return {
      uri: track.uri,
      title: track.name,
      artist: (track.artists ?? []).map((a) => a.name).join(", "),
      albumUri: track.album?.uri ?? "",
      image: imageUrl(track),
    };
  }

  // Takes one song from each playlist in turn, skipping repeats.
  function mix(lists) {
    const seen = new Set();
    const songs = [];
    for (let i = 0; i < PER_PLAYLIST && songs.length < MAX_SONGS; i++) {
      for (const list of lists) {
        const song = list[i];
        if (!song || seen.has(song.uri) || songs.length >= MAX_SONGS) continue;
        seen.add(song.uri);
        songs.push(song);
      }
    }
    return songs;
  }

  async function load() {
    if (state.busy || Date.now() < state.nextLoadAt) return;
    state.busy = true;
    const results = await Promise.allSettled(
      SOURCES.map((id) => S.Platform.PlaylistAPI.getContents(`spotify:playlist:${id}`, { offset: 0, limit: PER_PLAYLIST }))
    );
    const lists = results.map((result, i) => {
      if (result.status === "rejected") {
        console.warn(`[Trending Home] Could not read playlist ${SOURCES[i]}`, result.reason);
        return [];
      }
      return (result.value?.items ?? []).map(toSong).filter(Boolean);
    });
    const songs = mix(lists);
    if (songs.length) {
      state.songs = songs;
      state.status = "ready";
    } else if (!state.songs.length) {
      state.status = "error";
    }
    state.nextLoadAt = Date.now() + (songs.length ? CACHE_MS : RETRY_MS);
    state.busy = false;
    render();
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
    const list = el("div", "th-list");
    if (state.status === "ready") {
      list.append(...state.songs.map(card));
    } else if (state.status === "error") {
      list.append(el("p", "th-message", "Lagu trending belum bisa dimuat."));
    } else {
      list.append(el("p", "th-message", "Memuat lagu..."));
    }
    row.replaceChildren(el("h2", "th-heading", "🔥 Lagi Trending"), list);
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
