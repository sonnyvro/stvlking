[![Discord Presence](https://api.lanyard.rest/v1/users/1483808488684781720)

## Music archive

The Archive page is code-managed. Add audio files under `public/`, then add an entry to `ARCHIVE_POSTS` in `index.html`:

```js
{ title: 'untitled sketch', type: 'snippet', year: '2026', audio: 'untitled-sketch.mp3' }
```

Use `type: 'beat'` or `type: 'snippet'`. The audio path is relative to the `public/` directory. The Archive page renders a playable preview for each entry with seeking and per-track volume/mute controls.
The player hides the browser's download control, but public audio files remain accessible by URL.

The Music page's recent YouTube cards are managed in the `YOUTUBE_VIDEOS` array in `index.html`. Add each video's YouTube ID and title there; thumbnails and the embedded player are generated automatically.
