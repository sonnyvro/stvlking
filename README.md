[![Discord Presence](https://api.lanyard.rest/v1/users/1483808488684781720)

## Music archive

The Archive library is code-managed. Add audio files under `public/`, then add an entry with a unique, URL-safe `id` to `ARCHIVE_POSTS` in `index.html`:

```js
{ id: 'untitled-sketch', title: 'untitled sketch', type: 'snippet', year: '2026', audio: 'untitled-sketch.mp3' }
```

Use `type: 'beat'` or `type: 'snippet'`. The audio path is relative to the `public/` directory. The Archive page uses one shared player and automatically renders each library entry; optional `artwork` metadata can provide a custom cover URL. Audio files remain accessible by URL.

The player supports search, filtering, sorting, favorites, listening history, a reorderable queue, waveform seeking with a standard range-seek fallback, visualizer modes, a sleep timer, playback speed, and shareable `#/archive/<id>` links. Playback preferences are saved in the browser. Keyboard shortcuts while outside form controls: `Space` play/pause, `←`/`→` seek, `M` mute, `N`/`P` next/previous, `S` shuffle, `R` repeat, `Q` queue, and `F` immersive mode.

The Music page's recent YouTube cards are managed in the `YOUTUBE_VIDEOS` array in `index.html`. Add each video's YouTube ID and title there; thumbnails and the embedded player are generated automatically.

## Experience controls

Open the appearance controls from the floating sliders button to adjust ambient lighting, ambient intensity, music-reactive lighting, cursor effects, and reduced motion. Preferences are saved in the browser. Press `1`, `2`, or `3` to switch pages, `Home` to return to the top, and `Escape` to close an open settings panel or player.
