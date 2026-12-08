# Trending Home

A Spicetify extension that adds two rows of songs to your Spotify home page: what is trending now, and what fits your taste.

![Trending Home preview](preview.png)

## Features

- **Trending Now:** popular songs from public Spotify playlists, with tabs for All, IG Reels, TikTok, and your country.
- **Preference:** songs picked from the artists and songs you play most.
- **Follows your country:** trending songs match the country of your Spotify account. You can pick another country in settings.
- **Preference Playing:** popular songs like the one you are playing now, mostly from related artists so the genre stays the same. The list changes when the song changes.
- **Play from home:** press play on any song. Trending Now continues with the rest of the row. Preference continues with surprise songs similar to the one you picked.
- **Your own playlists:** add or remove source playlists in settings, up to 15.
- **Two languages:** English (default) and Indonesian.

## Install

### From Marketplace

1. Open Marketplace in Spotify and go to **Extensions**.
2. Search for **Trending Home**. If it is not there, click **Load more** and search again.
3. Click **Install**.

### Manually

1. Download `trendingHome.js` and put it in your Spicetify `Extensions` folder.
2. Run:

```
spicetify config extensions trendingHome.js
spicetify apply
```

Use only one of these methods.

## Settings

Use the buttons at the top right:

- **Refresh:** gets the latest songs and new Preference picks.
- **Hide (eye icon):** each section has one. Hidden sections come back from **Settings**, under **Sections**.
- **Settings:** changes playlists, sections, country, and language.

Songs are saved for 6 hours, so your home page loads quickly.

## How songs are picked

**Trending Now** moves a song up when it:

- was added to a playlist recently
- is near the top of a playlist
- appears in several playlists

These are not official Instagram or TikTok rankings.

Indonesia uses its own viral playlists. 41 other countries use Spotify's Top 50 for that country, plus international IG Reels and TikTok playlists. Anywhere else uses global playlists.

**Preference** changes with every refresh. It picks songs in this order:

1. Trending songs by artists you play often
2. Songs similar to your favorites
3. Your favorites, if there is still room

If Spotify does not share your favorites, your Liked Songs are used instead.

## Privacy

Your taste data is saved on your computer. The extension only uses it to ask Spotify for songs and does not send it to any other server.

## Troubleshooting

- **The rows are missing:** restart Spotify, then run `spicetify apply`.
- **The rows disappeared after a Spotify update:** [open an issue](https://github.com/DarkIgnite/spicetify-trending-home/issues).
- **Preference is empty:** listen to more music, then press refresh.

## License

[MIT](LICENSE)
