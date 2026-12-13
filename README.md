# Israel Custom · Cinema Edition (v4)

## New in v4.6: Recent tab

A **Recent** tab (clock icon) in the command bar opens the right panel on Spotify's *Recently played* list. Click it again, or press **Alt+R**, to fold it away. That way it's always one click back, even after the panel's X closes it.

## New in v4.5: cinema mode switch

The Hub has two cinema modes (under the Cinema toggles):

- **Biggest only** (default): the cinema layer only on each song's top hits (see v4.4).
- **Graded**: the earlier v4.2 behaviour, improved. Every kick gets the vignette, lens flare and player bounce; heavy hits add the flash, shockwave and camera push, all sized by strength. Improvements:
  - the song's own biggest hits always land as *massive*, with a double shockwave;
  - ordinary hits never do, so the double shockwave stays rare;
  - kicks less than 180 ms after the last cinema hit are skipped, so fast rolls don't strobe.

The *Cinema hits* slider only applies to Biggest only.

## New in v4.4: cinema only on the biggest hits

The cinematic layer (lens flare, vignette, flash, Star of David shockwave, camera push, player bounce) now fires only on each song's biggest bass hits. Every other hit gets just the base pulse: the star breath, flag stripes and play button, still graded by strength.

- **Song-relative:** each song's own top 8% of hits plus its drops, so soft songs get their big moments too.
- **No runs:** within any 1 s only the strongest keeps the cinema layer, so each one lands as a moment.
- **Hub "Cinema hits" slider:** top 2%–30%. Top 3% ≈ 4 a minute (one every ~10 s), top 8% ≈ 8 a minute (every ~5 s), top 20% ≈ 16 a minute (every ~2 s).
- Among cinema hits, the stronger half hits as *massive* (double shockwave, bigger flash and zoom).



Every bass hit gets an energy score. 70% comes from its rank among the song's hits, 30% from how much it stands out from the hits around it. That gives four levels, and each effect scales smoothly within its level:

| Level | Share of hits | Reaction |
| --- | --- | --- |
| Light | ~37% | A small breath of the star and flag stripes, a play-button pulse |
| Kick | ~41% | Base pulse, stronger |
| Heavy | ~18% | Base pulse, stronger still (cinema layer only if among the song's top hits, see v4.4) |
| Massive | ~5% | Biggest base pulse (cinema layer only if among the song's top hits, see v4.4) |
| Drop | ~1 per song | Letterbox, light sweep, double ring. Only after a quiet stretch that is long for that song, at most every 12 s |

*Preview hits* in the Hub plays the ladder: light, kick, heavy, massive.

**Hit strength** (Hub slider, 25%–400%, or **Alt+Shift+↑/↓** in 25% steps with a test hit) multiplies every movement: star breath, stripes, flare size, shockwave reach, flash, player bounce and camera push. Each effect is capped where it would start to break the layout. The old 0–100% slider carries over: 100% there is 140% here. *Cinema intensity* (up to 200%) controls the brightness of the vignette, grain and flash.



The beat detector was rebuilt and tuned on 39 real songs (funk, phonk, rap, slowed, jersey club):

- Follows the bass outline over 60 ms, so sub-bass ripple no longer fires random hits.
- Scores every peak by how far it climbs from the dip before it, catching sharp kicks and slower 808 swells alike.
- The threshold adapts to the surrounding 8 seconds, so quiet sections still get their hits, with song-wide floors so near-silence never fires.
- Wobbles inside a held 808 note and slow swells are ignored.
- Hit spacing follows the song's own tempo, and no stretch exceeds about 4 hits a second.
- On the test set: songs where under 60% of beats were caught went from 12 to 5.
- The Hub's *Bass filter* slider still works: lower = more hits, higher = only the heaviest.



- **Command tabs** in the top bar: Home · Search · Library · Liked · Queue · Lyrics · Now Playing · Cinema. The ink slides to the page you are on, and panel tabs show a lit dot while their panel is open. The labels collapse to icons when space is tight.
- **Home** opens with a feature hero: a Hebrew + English greeting, the current track as a tilted poster, Play / Artist / Album / Cinema buttons, and the live bass-map stats.
- **Search** is a compact capsule on the right that widens when you use it. Browse tiles become dark posters with condensed titles and star badges.
- **Artist** pages use centred billing: a round portrait with a turning Star of David halo, a giant title and a listener pill.
- **Album / playlist** pages get a larger poster, a mono release date and a film-strip track-number column.
- **Tabs everywhere**: filter chips become an underline tab strip, and Encore tab lists (Queue | Recently played) become a lit segmented control.
- **Settings** turns into a console of cards with star headers, star toggles and lit dropdowns.
- Every page carries a giant outlined English + Hebrew watermark of its name.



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
