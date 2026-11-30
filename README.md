# Israel Custom (`israel-custom`)

A full Spicetify interface redesign inspired by Israel: deep navy surfaces,
flag-blue and white lighting, restrained Jerusalem-gold detailing, a custom
Star of David playback identity, bass-reactive motion, and the Israel Hub
listening command center. The redesign restyles navigation, search, cards,
track lists, buttons, dialogs, player controls, and the Now Playing view.

## Install

Copy this folder into your Spicetify `Themes` directory as `israel-custom`, then:

```powershell
spicetify config current_theme israel-custom color_scheme base
spicetify config inject_css 1 inject_theme_js 1
spicetify apply
```

Both `user.css` and `theme.js` load locally. No CDN, no separate extension.
Built-in schemes: `base` (Flag Blue), `blue`, `gold`, `ivory`. The default look is
blue and white; Jerusalem Gold and Desert Ivory remain available from the Israel Hub. Native
Spotify surfaces and custom controls follow the active palette.

The player-bar and Israel Hub play controls use a custom state-aware Star of David: filled and softly pulsing while music plays, outlined while paused. Spotify’s oversized playlist/album page-header Play button is hidden so it cannot cover the Israel-themed control.

## Israel Hub

The **star button in Spotify's top bar** opens the hub.
(If that button can't be found, the "ISRAEL" chip in the top bar becomes a
fallback opener so the hub is never unreachable.)

The hub has working transport (play/pause, previous, next, shuffle, repeat,
like, seek, volume), the current track, a waveform visualizer, palette swatches,
scene toggles (star, bass hits, spin, visualizer, Hard Hit Mode), live sliders
for the star and the bass reaction, and quick links to Home, Search and Liked
Songs. Its own star spins and pulses with the bass too.

**Hard Hit Mode** is an optional, saved toggle and is off by default. When on,
each mapped bass hit drives a stronger flash across the main view, navigation,
player dock, track artwork and Star of David. The large Star of David brightens without interrupting its rotation, the Hub star
and album artwork receive a restrained scale pulse, and the player overlay gets
a short light flash. The entire bottom player dock also gets a brief, subtle
1–2.4 px double-kick on each hit, while the rest of the Spotify window stays
still so scrolling and pointer movement remain responsive. The waveform stays
bright and the idle playback star uses a lightweight opacity/scale pulse. It
requires the regular **Bass hits** toggle to be on
and changes visuals only, never audio volume or Spotify playback. The motion is
damped, limited to each beat, and respects reduced-motion settings. Toggle it in
the Israel Hub, or press `Alt` + `Shift` + `B`.

## Shortcuts

| Keys | Action |
| --- | --- |
| `Alt` + `I` | Toggle the Star of David |
| `Alt` + `P` | Cycle Flag Blue / Jerusalem Gold / Desert Ivory |
| `Alt` + `B` | Toggle bass hits |
| `Alt` + `Shift` + `B` | Toggle Hard Hit Mode |
| `Alt` + `S` | Pause or resume the star spin |
| `Alt` + `H` | Open the help panel |
| `Esc` | Close the topmost panel |
| `Ctrl` + `Alt` + `←` / `→` | Seek 10 seconds |
| `Ctrl` + `Alt` + `↑` / `↓` | Change volume |

Settings save themselves (key `israel-custom:settings:v1`); the help panel has a
one-click reset.

## Visual redesign

The interface uses a coordinated navy / flag-blue / white visual system with
soft glass panels, crisp flag-line details, more deliberate typography, custom
button states, active navigation rails, framed artwork, upgraded menus, and a
redesigned player dock. Jerusalem-gold and Ivory remain selectable palettes.
The theme changes the appearance of Spotify while leaving Spotify in charge of
playback, navigation, queues, playlists, and account data.

## Motion and performance

The main Star of David uses a compositor-friendly transform rotation designed
to follow the display refresh rate, with its filter glow removed to avoid large
repaint costs. Bass-hit detection runs only while music is playing and mapped
hits are available; the Hub visualizer draws at a capped 30 frames per second
with no per-bar blur. Hard Hit pulses animate opacity and small transforms only; they do not shake the
full Spotify window or animate filters and box-shadows. When Hard Hit Mode is on,
the bottom player dock gets a short, low-amplitude transform-only double-kick on
each mapped bass hit; no scrollable content is moved.
Backdrop blur is also reduced to keep pointer movement and scrolling responsive.
When Spotify is minimized or its document becomes hidden, theme animation loops
stop and custom star animations pause, then resume when the window becomes visible again. These effects are decorative; all
standard Spotify controls remain functional.

## Tweak it

`user.css` contains the complete skin and interface refresh, beginning with the visual tokens (`--il-star-opacity`, `--il-star-size`, `--il-spin-time`). `theme.js` starts with the behaviour defaults:

```js
strict: 0.5,       // bass filter: lower = more hits
punch: 0.22,       // hit strength
offsetMs: 0,       // shift hits earlier/later
pausedSpeed: 0.2   // spin speed while paused
```

## Files

| File | Purpose |
| --- | --- |
| `user.css` | Complete interface skin, controls, star, intro and hub styling |
| `theme.js` | Hub, top-bar star, visualizer, shortcuts, intro, bass engine |
| `color.ini` | Flag Blue, Jerusalem Gold and Desert Ivory schemes |
| `manifest.json` | Theme metadata |
| `preview.svg` | Preview artwork |

## Troubleshooting

- After a Spotify update breaks a class name, run
  `spicetify restore backup apply`, then re-apply the theme.
- Open the developer console (`spicetify enable-devtools`, then `Ctrl+Shift+I`)
  and run `israelGold.status()` to see the live settings and how many bass hits
  were mapped for the current track.


## Playback impact repair

The restored bass response flashes and scales the large Star of David using
opacity and the independent CSS `scale` property, leaving the continuous
`il-spin` transform animation untouched. Hard Hit Mode adds a short, low-
travel double-kick to the full bottom player dock and a synchronized overlay
flash. The dock kick remains subtle under OS reduced-motion settings and all
theme animations pause while Spotify is hidden.


### Playback recovery notes

This build retries transient Spotify waveform metadata failures instead of caching an empty result forever. The main Star of David rotation is controlled by CSS state and a duration variable, rather than JavaScript animation-object pause/play calls. For diagnosis in Spotify DevTools, run `window.israelGold.status()`; `window.israelGold.testImpact()` triggers a visual-only test effect and `window.israelGold.retryBass()` retries the current track mapping.
