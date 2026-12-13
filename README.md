# Israel Custom · Cinema Edition (v3)

A full reshape of the Spotify client, not just new colours. Spotify still runs
playback, navigation, queues, playlists and account data. The theme changes
how all of it looks and moves.

## What changed from v2

| Area | v2 | v3 Cinema |
| --- | --- | --- |
| Backdrop | Flat navy, star inside the main view | Blurred current artwork as the backdrop, tinted into the palette, with the Star of David turning behind every panel |
| Panels | Spotify boxes, recoloured | Floating glass slabs with rim lights, and a floating icon dock on the left |
| Command bar | Spotify bar + an "ISRAEL" chip that covered the search box | Transparent bar, lit search capsule, glowing Hub emblem. The chip now appears only as a fallback opener |
| Player | Recoloured bottom bar | Detached capsule. Progress becomes a full-width light rail across its top edge. Larger Star of David play control with an orbit ring |
| Cards | Spotify cards | Posters: full-bleed art with the title on a cinematic fade, a star play button in the corner, and a light sweep on hover |
| Track lists | Recoloured rows | Console rows: mono numbers, a light rail on hover, a lit playing row |
| Page headers | Spotify header | Condensed uppercase titles, a tilted lit poster, a star badge and a flag stripe |
| Type | Inter | Bahnschrift (condensed, tracked) for display, Segoe UI Variable for text, Cascadia/Consolas for numbers |
| Hard Hit Mode | Flash + 1–3 px dock kick | **Cinematic Mode** (see below) |

## Cinematic Mode

Bass hits are mapped from Spotify's own waveform data **ahead of time**, so
effects land on the beat instead of reacting late. Each hit is then graded:

- **Kick**: the big star breathes, the flag stripes flare, a thin anamorphic
  lens flare crosses the screen and the vignette tightens.
- **Heavy hit** (top ~22% of the track's hits): adds a Star of David
  shockwave, a flare core and a short camera punch.
- **Drop** (a strong hit after a quiet stretch, at most one every ~9 s):
  letterbox bars close in, a light sweep crosses the screen, an exposure
  flash fires, two counter-rotating shockwaves play and the camera punch is
  deeper.

Film grain and a soft permanent vignette stay on while Cinematic Mode is on.
Every effect animates only `transform` and `opacity` on its own compositor
layer, and nothing animates while Spotify is hidden or minimized.

Toggle it with `Alt` + `Shift` + `B`. Preview a drop at any time with
`Alt` + `Shift` + `D`, or use **Preview hit** / **Preview drop** in the Hub.

## Israel Hub

Click the glowing star in the top bar. The Hub has:

- **Transport**: play/pause, previous, next, shuffle, repeat, like, seek, volume
- **A mirrored waveform visualizer**
- **Toggles**: Cinematic Mode, bass sync, camera punch, film grain, artwork backdrop, star, spin, visualizer
- **Sliders**: cinema intensity, hit strength, bass filter, hit offset, star opacity, size and spin time
- **Palettes**: Flag Blue (default), Jerusalem Gold, Desert Ivory
- **Quick actions**: preview hit, preview drop, Home, Search, Liked Songs, copy track link

## Shortcuts

| Keys | Action |
| --- | --- |
| `Alt` + `Shift` + `B` | Cinematic Mode |
| `Alt` + `Shift` + `D` | Preview a drop |
| `Alt` + `B` | Bass sync |
| `Alt` + `I` | Star of David |
| `Alt` + `P` | Cycle palette |
| `Alt` + `S` | Star spin |
| `Alt` + `H` | Help |
| `Esc` | Close the top panel |
| `Ctrl` + `Alt` + `←` / `→` | Seek 10 s |
| `Ctrl` + `Alt` + `↑` / `↓` | Volume |

Settings save themselves under the key `israel-custom:settings:v1` (the same
key as v2, so your previous choices carry over). The help panel has a reset
button.

## Install / apply

```powershell
spicetify config current_theme Israel-custom color_scheme base inject_css 1 inject_theme_js 1
spicetify apply
```

## Diagnostics

Enable DevTools (`spicetify enable-devtools`, then `Ctrl+Shift+I`) and run:

- `israelGold.status()`: settings, mapped hits per tier (kicks / heavy / drops), wave availability
- `israelGold.testImpact()` / `israelGold.testDrop()`: fire an effect without music
- `israelGold.retryBass()`: re-map the current track

If a Spotify update renames a class and something looks off, run
`spicetify restore backup apply`, then apply the theme again.

## Files

| File | Purpose |
| --- | --- |
| `user.css` | The full reshape: tokens, stage, panels, every view, Hub, FX layer |
| `theme.js` | Stage, ambient artwork, FX director, bass mapping, Hub, shortcuts, intro |
| `color.ini` | Start-up palettes (Flag Blue, Jerusalem Gold, Desert Ivory) |
| `manifest.json` | Theme metadata |
