# Trending Home

A Spicetify extension that adds a row of trending songs to the Spotify home page.

![Trending Home preview](preview.png)

## Features

- Trending songs collected from public Spotify playlists
- Tabs for all songs, IG Reels, TikTok, and Indonesia
- Play songs straight from the home page
- Add or remove source playlists
- Songs are saved for 6 hours, with a button to refresh sooner

The extension's text is in Indonesian.

Songs rank higher when they were added recently, sit near the top of a playlist, or appear in several playlists. These are not official Instagram or TikTok rankings.

## Manual install

1. Copy `trendingHome.js` to your Spicetify `Extensions` folder.
2. Run:

```
spicetify config extensions trendingHome.js
spicetify apply
```

## Before publishing

- [x] Build and test the extension
- [x] Add `preview.png`
- [ ] Make the repo public and add the `spicetify-extensions` topic
