# Israel Custom (`israel-custom`)

A local Spicetify theme: gold stripes, a slowly spinning Star of David behind
the main view, a drawn-star intro at startup, bass-reactive pulses, and the
Israel Hub dashboard.

## Install

Copy this folder into your Spicetify `Themes` directory as `israel-custom`, then:

```powershell
spicetify config current_theme israel-custom color_scheme base
spicetify config inject_css 1 inject_theme_js 1
spicetify apply
```

Both `user.css` and `theme.js` load locally. No CDN, no separate extension.
Built-in schemes: `base` (Gold), `blue`, `ivory`. Every colour, including Spotify's own native ones, follows the active palette.

The player-bar and Israel Hub play controls use a custom state-aware Star of David: filled and softly pulsing while music plays, outlined while paused. Spotify’s oversized playlist/album page-header Play button is hidden so it cannot cover the Israel-themed control.

## Israel Hub

The **star button in Spotify's top bar** is the only thing that opens the hub.
(If that button can't be found, the "ISRAEL" chip in the top bar becomes a
fallback opener so the hub is never unreachable.)

The hub has working transport (play/pause, previous, next, shuffle, repeat,
like, seek, volume), the current track, a waveform visualizer, palette swatches,
scene toggles (star, bass hits, spin, visualizer), live sliders for the star and
the bass reaction, and quick links to Home, Search and Liked Songs. Its own star
spins and pulses with the bass too.

## Shortcuts

| Keys | Action |
| --- | --- |
| `Alt` + `I` | Toggle the Star of David |
| `Alt` + `P` | Cycle Gold / Blue / Ivory |
| `Alt` + `B` | Toggle bass hits |
| `Alt` + `S` | Pause or resume the star spin |
| `Alt` + `H` | Open the help panel |
| `Esc` | Close the topmost panel |
| `Ctrl` + `Alt` + `←` / `→` | Seek 10 seconds |
| `Ctrl` + `Alt` + `↑` / `↓` | Change volume |

Settings save themselves (key `israel-custom:settings:v1`); the help panel has a
one-click reset.

## Motion

The star spin and the intro **always play**, even if Windows has animation
effects turned off. The earlier version obeyed the system "reduce motion"
setting, which froze the spin and skipped the intro.

## Tweak it

`user.css` starts with the visual tokens (`--il-star-opacity`, `--il-star-size`,
`--il-spin-time`). `theme.js` starts with the behaviour defaults:

```js
strict: 0.5,       // bass filter: lower = more hits
punch: 0.22,       // hit strength
offsetMs: 0,       // shift hits earlier/later
pausedSpeed: 0.2   // spin speed while paused
```

## Files

| File | Purpose |
| --- | --- |
| `user.css` | Skin, star, intro and hub styling |
| `theme.js` | Hub, top-bar star, visualizer, shortcuts, intro, bass engine |
| `color.ini` | Three colour schemes |
| `manifest.json` | Theme metadata |
| `preview.svg` | Preview artwork |

## Troubleshooting

- After a Spotify update breaks a class name, run
  `spicetify restore backup apply`, then re-apply the theme.
- Open the developer console (`spicetify enable-devtools`, then `Ctrl+Shift+I`)
  and run `israelGold.status()` to see the live settings and how many bass hits
  were mapped for the current track.
