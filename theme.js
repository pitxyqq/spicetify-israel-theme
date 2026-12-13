/* Israel Custom · Cinema Edition (v3) — interface + effects layer
 *
 * Builds, inside Spotify:
 *   - the stage: ambient artwork backdrop, tint, grid and the turning Star of David
 *   - the cinematic FX layer: flares, shockwaves, exposure flashes, letterbox
 *     bars, light sweeps, film grain and a camera punch, all bass-synced
 *   - the Israel Hub (transport, visualizer, palettes, toggles, live sliders)
 *   - opening titles, toasts, shortcuts, a context-menu entry and a top-bar opener
 *
 * Bass hits come from Spotify's own waveform metadata, mapped ahead of time
 * per track, so effects land on the beat instead of reacting late. Nothing
 * here changes playlists, likes or account data except the explicit transport
 * buttons in the hub (play, skip, seek, shuffle, repeat, volume, like).
 */
(function israelTheme() {
  "use strict";

  // A previous copy (hot apply, CDN duplicate) gets a clean teardown first.
  if (window.israelGold && typeof window.israelGold.destroy === "function") {
    try { window.israelGold.destroy(); } catch (e) { /* old build */ }
  }

  var STORE = "israel-custom:settings:v1";
  var DEFAULTS = {
    intro: true,        // opening titles when Spotify starts
    star: true,         // big Star of David behind the panels
    spin: true,         // star rotates slowly
    bass: true,         // bass-synced effects
    hardHit: true,      // Cinematic Mode: flares, shockwaves, letterbox drops
    viz: true,          // waveform bars inside the hub
    ambient: true,      // blurred artwork backdrop
    grain: true,        // film grain while Cinematic Mode is on
    camera: true,       // camera punch on heavy hits
    pausedSpeed: 0.2,   // spin speed while paused (1 = full)
    scheme: "blue",     // blue | gold | ivory
    starOpacity: 0.5,   // 0..1
    starSize: 80,       // vmin
    spinTime: 54,       // seconds per turn
    strict: 0.5,        // 0.35 = more bass hits, 0.65 = only the heaviest
    punch: 1,           // overall hit strength: 1 = 100%, max 5 = 500%
    punchScale: 1,      // marks settings migrated from the old 0..0.5 range
    fxIntensity: 1,     // cinematic effect intensity
    offsetMs: 0         // raise if hits look early (Bluetooth), lower if late
  };

  var SCHEMES = [
    { id: "blue",  label: "Flag Blue",      accent: "#3d7bff" },
    { id: "gold",  label: "Jerusalem Gold", accent: "#e8b923" },
    { id: "ivory", label: "Desert Ivory",   accent: "#e6dcc4" }
  ];

  var STAR_PATHS = '<path d="M0-80 69.3 40H-69.3Z"/><path d="M0 80 69.3-40H-69.3Z"/>';
  var ICON = {
    star: '<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="12" stroke-linejoin="round">' + STAR_PATHS + '</g></svg>',
    starFilled: '<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round">' + STAR_PATHS + '</g></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 5 9 12l10 7Z" fill="currentColor" stroke="none"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5l10 7L5 19Z" fill="currentColor" stroke="none"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c5 0 6 12 12 12h3M18 4l3 3-3 3M3 18h3c2 0 3-2 4-4M14 9c1-2 2-3 4-3h3M18 16l3 2-3 2"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11V9a3 3 0 0 1 3-3h13l-3-3M20 13v2a3 3 0 0 1-3 3H4l3 3"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-4.8-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.2-8 10-8 10Z"/></svg>',
    volume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 1 0-5.7-5.7L11.5 6.8M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1.5-1.5"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7Z"/></svg>'
  };

  var sp = function () { return typeof window.Spicetify !== "undefined" ? window.Spicetify : null; };
  var player = function () { return sp()?.Player || null; };
  var isPlaying = function () {
    try { return !!player()?.isPlaying?.(); } catch (e) { return false; }
  };
  var mainView = function () { return document.querySelector(".Root__main-view"); };
  var safeProgress = function () {
    try {
      var p = player();
      if (p && typeof p.getProgress === "function") {
        var v = p.getProgress();
        return typeof v === "number" ? v : 0;
      }
    } catch (e) { /* player state not ready yet */ }
    return 0;
  };
  var safeCall = function (obj, method, fallback) {
    try {
      if (obj && typeof obj[method] === "function") {
        var v = obj[method]();
        return v == null ? fallback : v;
      }
    } catch (e) { /* player state not ready yet */ }
    return fallback;
  };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var reduceMotion = function () {
    try { return !!window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
  };

  /* ---------- Settings ---------- */

  function load() {
    try {
      var raw = sp()?.LocalStorage?.get(STORE) || window.localStorage.getItem(STORE);
      var saved = raw ? JSON.parse(raw) : null;
      var s = Object.assign({}, DEFAULTS, saved || {});
      // The old slider capped at 0.5 (100%). Rescale saved values so the old
      // default (0.3) lands on the new 100%, then mark the settings migrated.
      if (saved && saved.punchScale !== 1) {
        var oldPunch = Number(saved.punch);
        s.punch = clamp((isFinite(oldPunch) ? oldPunch : 0.3) / 0.3, 0, 5);
        s.punchScale = 1;
      }
      return s;
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }
  var settings = load();

  function save() {
    var raw = JSON.stringify(settings);
    try { sp()?.LocalStorage?.set(STORE, raw); } catch (e) { /* storage disabled */ }
    try { window.localStorage.setItem(STORE, raw); } catch (e) { /* private mode */ }
  }

  function node(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function toast(text) {
    var t = node("div", "il-toast");
    t.textContent = text;
    t.setAttribute("role", "status");
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("is-in"); });
    setTimeout(function () {
      t.classList.remove("is-in");
      setTimeout(function () { t.remove(); }, 380);
    }, 1900);
  }

  function currentScheme() {
    return SCHEMES.find(function (s) { return s.id === settings.scheme; }) || SCHEMES[0];
  }

  /* ---------- Stage: backdrop behind the whole client ---------- */

  var stage = node("div");
  stage.id = "il-stage";
  stage.setAttribute("aria-hidden", "true");
  stage.innerHTML =
    '<div class="il-amb"></div><div class="il-amb"></div>' +
    '<div class="il-stage-tint"></div><div class="il-stage-grid"></div>' +
    '<div class="il-bigstar"><svg viewBox="-100 -100 200 200">' +
      '<defs><linearGradient id="il-star-grad" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="var(--il-hi)"/><stop offset=".45" stop-color="var(--il-bright)"/><stop offset="1" stop-color="var(--il-accent)"/>' +
      '</linearGradient></defs>' +
      '<g class="il-star-glow" fill="none" stroke="var(--il-accent)" stroke-width="16" stroke-linejoin="round">' + STAR_PATHS + '</g>' +
      '<g fill="none" stroke="url(#il-star-grad)" stroke-width="6" stroke-linejoin="round">' + STAR_PATHS + '</g>' +
      '<circle r="93" fill="none" stroke="var(--il-bright)" stroke-opacity=".18" stroke-width="1.2"/>' +
      '<circle r="99" fill="none" stroke="var(--il-bright)" stroke-opacity=".1" stroke-width=".8" stroke-dasharray="2 6"/>' +
    '</svg></div>';
  var ambLayers = stage.querySelectorAll(".il-amb");
  var bigStar = stage.querySelector(".il-bigstar");
  var ambIndex = 0, ambUrl = "";

  function coverUrl(item) {
    if (!item) return "";
    var m = item.metadata || {};
    var raw = m.image_xlarge_url || m.image_large_url || m.image_url ||
      (item.album?.images || item.images || [])[0]?.url || "";
    if (raw.indexOf("spotify:image:") === 0) raw = "https://i.scdn.co/image/" + raw.slice(14);
    return raw;
  }

  function updateAmbient() {
    var url = coverUrl(player()?.data?.item);
    if (!url || url === ambUrl) return;
    ambUrl = url;
    var img = new Image();
    img.onload = function () {
      if (ambUrl !== url) return;
      var next = ambLayers[ambIndex ^ 1], prev = ambLayers[ambIndex];
      next.style.backgroundImage = 'url("' + url.replace(/"/g, "%22") + '")';
      next.classList.add("is-on");
      prev.classList.remove("is-on");
      ambIndex ^= 1;
    };
    img.src = url;
  }

  /* ---------- Cinematic FX layer ---------- */

  var fx = node("div");
  fx.id = "il-fx";
  fx.setAttribute("aria-hidden", "true");
  var ringSvg = '<svg viewBox="-100 -100 200 200"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round">' + STAR_PATHS + '</g></svg>';
  fx.innerHTML =
    '<div class="fx-grain"></div>' +
    '<div class="fx-vignette"></div>' +
    '<div class="fx-flash"></div>' +
    '<div class="fx-sweep"></div>' +
    '<div class="fx-ring">' + ringSvg + '</div>' +
    '<div class="fx-ring fx-ring-2">' + ringSvg + '</div>' +
    '<div class="fx-flare-core"></div>' +
    '<div class="fx-flare"></div>' +
    '<div class="fx-bar fx-bar-top"></div>' +
    '<div class="fx-bar fx-bar-bottom"></div>';
  var FX = {};
  ["vignette", "flash", "sweep", "flare-core", "flare", "bar-top", "bar-bottom"].forEach(function (k) {
    FX[k] = fx.querySelector(".fx-" + k);
  });
  var rings = fx.querySelectorAll(".fx-ring");

  /* ---------- Brand chip (fallback opener only) ---------- */

  var brand = node("button", "il-brand", ICON.star + "<span>ISRAEL</span>");
  brand.id = "il-brand";
  brand.type = "button";
  brand.tabIndex = -1;
  brand.setAttribute("aria-hidden", "true");
  brand.addEventListener("click", function () {
    if (brand.classList.contains("is-opener")) toggleHub();
  });

  /* ---------- Israel Hub ---------- */

  var hub = node("div", "il-overlay il-hub");
  hub.id = "il-hub";
  hub.hidden = true;

  var swatchHTML = SCHEMES.map(function (s) {
    return '<button class="il-swatch" data-palette="' + s.id + '" title="' + s.label +
      '" style="--swatch:' + s.accent + '" aria-label="' + s.label + ' palette"><span></span><em>' + s.label + "</em></button>";
  }).join("");

  var TOGGLES = [
    { key: "hardHit", label: "Cinematic Mode", detail: "FLARES · SHOCKWAVES · LETTERBOX DROPS", cls: "il-toggle-cinema" },
    { key: "bass", label: "Bass sync" },
    { key: "camera", label: "Camera punch" },
    { key: "grain", label: "Film grain" },
    { key: "ambient", label: "Artwork backdrop" },
    { key: "star", label: "Star of David" },
    { key: "spin", label: "Star spin" },
    { key: "viz", label: "Visualizer" }
  ];
  var toggleHTML = TOGGLES.map(function (t) {
    var label = t.detail
      ? '<span class="il-toggle-copy"><strong>' + t.label + "</strong><small>" + t.detail + "</small></span>"
      : "<span>" + t.label + "</span>";
    return '<button class="il-toggle' + (t.cls ? " " + t.cls : "") + '" data-toggle="' + t.key + '" aria-label="' + t.label + '" aria-pressed="false">' +
      label + "<i></i></button>";
  }).join("");

  var RANGES = [
    { key: "fxIntensity", label: "Cinema intensity", min: 0.2, max: 1.6, step: 0.05, fmt: function (v) { return Math.round(v * 100) + "%"; } },
    { key: "punch",       label: "Hit strength", min: 0, max: 5, step: 0.05, fmt: function (v) { return Math.round(v * 100) + "%"; } },
    { key: "strict",      label: "Bass filter",  min: 0.3, max: 0.7, step: 0.05, fmt: function (v) { return v.toFixed(2); } },
    { key: "offsetMs",    label: "Hit offset",   min: -300, max: 300, step: 20, fmt: function (v) { return v + "ms"; } },
    { key: "starOpacity", label: "Star opacity", min: 0, max: 1, step: 0.05, fmt: function (v) { return Math.round(v * 100) + "%"; } },
    { key: "starSize",    label: "Star size",    min: 30, max: 120, step: 1, fmt: function (v) { return v + "vmin"; } },
    { key: "spinTime",    label: "Spin time",    min: 8, max: 90, step: 1, fmt: function (v) { return v + "s"; } }
  ];
  var sliderHTML = RANGES.map(function (r) {
    return '<label class="il-slider"><span>' + r.label + ' <em data-val="' + r.key + '"></em></span>' +
      '<input type="range" data-setting="' + r.key + '" min="' + r.min + '" max="' + r.max + '" step="' + r.step + '" aria-label="' + r.label + '" /></label>';
  }).join("");

  var linksHTML =
    '<button class="il-link is-fx" data-hub="test-hit">' + ICON.bolt + " Preview hit</button>" +
    '<button class="il-link is-fx" data-hub="test-drop">' + ICON.star + " Preview drop</button>" +
    [{ path: "/", label: "Home" }, { path: "/search", label: "Search" }, { path: "/collection/tracks", label: "Liked Songs" }].map(function (l) {
      return '<button class="il-link" data-nav="' + l.path + '">' + l.label + "</button>";
    }).join("") +
    '<button class="il-link" data-hub="copy">' + ICON.link + " Copy track link</button>";

  hub.innerHTML =
    '<section class="il-hub-panel" role="dialog" aria-modal="true" aria-label="Israel Hub">' +
      '<header class="il-hub-head">' +
        '<span class="il-hub-mark">' + ICON.star + "</span>" +
        '<div><h2>Israel Hub<span lang="he" dir="rtl">ישראל</span></h2><p>Cinema Edition · listening command center</p></div>' +
        '<button class="il-hub-close" data-hub="close" aria-label="Close hub">' + ICON.close + "</button>" +
      "</header>" +
      '<div class="il-hub-body">' +
        '<div class="il-hub-stage">' +
          '<div class="il-hub-star"></div>' +
          '<canvas id="il-viz"></canvas>' +
          '<img id="il-cover" alt="Current artwork" />' +
          '<div class="il-hub-meta"><h3 id="il-title">Nothing playing</h3><p id="il-artist">Pick a track in Spotify</p></div>' +
          '<div class="il-hub-transport">' +
            '<button data-hub="shuffle" aria-label="Shuffle">' + ICON.shuffle + "</button>" +
            '<button data-hub="prev" aria-label="Previous track">' + ICON.prev + "</button>" +
            '<button data-hub="play" class="il-hub-play" aria-label="Play or pause">' + ICON.star + "</button>" +
            '<button data-hub="next" aria-label="Next track">' + ICON.next + "</button>" +
            '<button data-hub="repeat" aria-label="Repeat">' + ICON.repeat + "</button>" +
            '<button data-hub="heart" aria-label="Like this track">' + ICON.heart + "</button>" +
          "</div>" +
          '<div class="il-hub-times"><span id="il-elapsed">0:00</span><span id="il-total">0:00</span></div>' +
          '<input id="il-seek" class="il-range" type="range" min="0" max="1000" value="0" aria-label="Seek within track" />' +
          '<div class="il-hub-volume">' + ICON.volume +
            '<input id="il-volume" class="il-range" type="range" min="0" max="100" value="70" aria-label="Volume" />' +
            '<span id="il-volval">70%</span>' +
          "</div>" +
        "</div>" +
        '<div class="il-hub-side">' +
          "<h4>Cinema</h4>" +
          '<div class="il-hub-toggles">' + toggleHTML + "</div>" +
          "<h4>Dynamics</h4>" +
          '<div class="il-sliders">' + sliderHTML + "</div>" +
          "<h4>Palette</h4>" +
          '<div class="il-swatches">' + swatchHTML + "</div>" +
          "<h4>Quick actions</h4>" +
          '<div class="il-hub-links">' + linksHTML + "</div>" +
          '<p class="il-hub-note">Transport buttons control Spotify normally. Everything else is visual only.</p>' +
        "</div>" +
      "</div>" +
      '<footer class="il-hub-foot">Alt+Shift+B cinema · Alt+Shift+D preview drop · Alt+B bass · Alt+I star · Alt+P palette · Alt+S spin · Alt+H help · Ctrl+Alt+←/→ seek · Ctrl+Alt+↑/↓ volume</footer>' +
    "</section>";

  var hubVisible = function () { return !hub.hidden; };

  function toggleHub(force) {
    var open = typeof force === "boolean" ? force : hub.hidden;
    hub.hidden = !open;
    document.body.classList.toggle("il-hub-open", open);
    if (open) { updateHub(); startHubLoop(); }
    else stopHubLoop();
  }

  function updateHub() {
    var p = player(), item = p?.data?.item;
    var title = document.getElementById("il-title");
    var artist = document.getElementById("il-artist");
    var cover = document.getElementById("il-cover");
    var play = hub.querySelector('[data-hub="play"]');
    if (!title || !artist || !cover || !play) return;

    if (item) {
      title.textContent = item.name || item.metadata?.title || "Untitled";
      artist.textContent = (item.artists || []).map(function (a) { return a.name; }).join(", ") || item.metadata?.artist_name || "Unknown artist";
      var img = coverUrl(item);
      if (img) { cover.src = img; cover.style.opacity = "1"; }
      else { cover.removeAttribute("src"); cover.style.opacity = "0"; }
    } else {
      title.textContent = "Nothing playing";
      artist.textContent = "Pick a track in Spotify";
      cover.removeAttribute("src");
      cover.style.opacity = "0";
    }

    var playing = isPlaying();
    play.innerHTML = playing ? ICON.starFilled : ICON.star;
    play.dataset.icon = playing ? "filled-star" : "outline-star";
    play.dataset.playing = playing ? "true" : "false";
    play.setAttribute("aria-label", playing ? "Pause" : "Play");
    hub.querySelector('[data-hub="shuffle"]')?.setAttribute("aria-pressed", safeCall(p, "getShuffle", false) ? "true" : "false");
    hub.querySelector('[data-hub="repeat"]')?.setAttribute("aria-pressed", safeCall(p, "getRepeat", 0) ? "true" : "false");
    hub.querySelector('[data-hub="heart"]')?.setAttribute("aria-pressed", safeCall(p, "getHeart", false) ? "true" : "false");
    var vol = Math.round(safeCall(p, "getVolume", 0.7) * 100);
    var volEl = document.getElementById("il-volume");
    if (volEl) volEl.value = vol;
    var volVal = document.getElementById("il-volval");
    if (volVal) volVal.textContent = vol + "%";
  }

  hub.addEventListener("click", function (e) {
    if (e.target === hub) { toggleHub(false); return; }
    var t = e.target.closest("button");
    if (!t) return;

    var pal = t.dataset.palette;
    if (pal) {
      settings.scheme = pal;
      save(); applySettings();
      toast(currentScheme().label);
      return;
    }
    var tg = t.dataset.toggle;
    if (tg) { activate(tg); return; }

    var nav2 = t.dataset.nav;
    if (nav2) {
      try { sp()?.Platform?.History?.push(nav2); toggleHub(false); }
      catch (err) { toast("Navigation unavailable"); }
      return;
    }

    switch (t.dataset.hub) {
      case "close": toggleHub(false); break;
      case "test-hit": cinema({ power: 0.85, length: 300, tier: 2 }, true); break;
      case "test-drop": cinema({ power: 1, length: 420, tier: 3 }, true); break;
      case "copy": {
        var uri = player()?.data?.item?.uri || "";
        var id = uri.split(":").pop();
        var url = id ? "https://open.spotify.com/track/" + id : "";
        if (url && sp()?.Platform?.ClipboardAPI?.copy) {
          try {
            sp().Platform.ClipboardAPI.copy(url).then(
              function () { toast("Track link copied"); },
              function () { toast("Could not copy link"); }
            );
          } catch (err) { toast("Could not copy link"); }
        } else toast("No track to copy");
        break;
      }
      case "play": player()?.togglePlay?.(); setTimeout(updateHub, 60); break;
      case "prev": player()?.back?.(); break;
      case "next": player()?.next?.(); break;
      case "shuffle": player()?.toggleShuffle?.(); setTimeout(updateHub, 60); break;
      case "repeat": player()?.toggleRepeat?.(); setTimeout(updateHub, 60); break;
      case "heart": player()?.toggleHeart?.(); setTimeout(updateHub, 60); break;
    }
  });

  hub.addEventListener("input", function (e) {
    var input = e.target;
    if (input.id === "il-seek") {
      var dur = player()?.getDuration?.() || 0;
      if (dur) player()?.seek?.(Number(input.value) / 1000);
    } else if (input.id === "il-volume") {
      player()?.setVolume?.(Number(input.value) / 100);
      var label = document.getElementById("il-volval");
      if (label) label.textContent = input.value + "%";
    } else if (input.dataset.setting) {
      settings[input.dataset.setting] = Number(input.value);
      save(); applySettings();
      if (input.dataset.setting === "strict") { maps.clear(); loadSong(true); }
    }
  });

  function syncControlUI() {
    hub.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.setAttribute("aria-pressed", settings[b.dataset.toggle] ? "true" : "false");
    });
    hub.querySelectorAll("[data-palette]").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.palette === settings.scheme);
    });
    RANGES.forEach(function (r) {
      var input = hub.querySelector('[data-setting="' + r.key + '"]');
      var label = hub.querySelector('[data-val="' + r.key + '"]');
      if (input) input.value = settings[r.key];
      if (label) label.textContent = r.fmt(Number(settings[r.key]));
    });
  }

  /* ---------- Waveform data ---------- */

  var WAVEFORM = 237; // Spotify metadata extension id for the 3-band waveform
  var waves = new Map();     // uri -> Promise<wave|null>
  var waveCache = new Map(); // uri -> resolved wave
  var maps = new Map();      // uri -> Promise<{hits}>

  function metadata() {
    try { return sp()?.Platform?.Registry?.resolve(Symbol.for("MetadataExtensions")); }
    catch (e) { return null; }
  }

  function timeout(promise, ms) {
    return Promise.race([promise, new Promise(function (_, no) {
      setTimeout(function () { no(new Error("timed out")); }, ms);
    })]);
  }

  async function readWave(uri) {
    for (var attempt = 0; attempt < 8; attempt++) {
      if (attempt) await new Promise(function (ok) { setTimeout(ok, 1500); });
      var ext = metadata();
      if (!ext) continue;
      try {
        var wave = (await timeout(ext.fetch([uri, WAVEFORM]), 8000))?.[uri]?.[WAVEFORM];
        if (wave?.lows?.length && wave.sampleWindowSizeMs > 0) return wave;
      } catch (e) { /* try again */ }
    }
    return null;
  }

  function waveFor(uri) {
    if (!waves.has(uri)) {
      if (waves.size > 30) { var old = waves.keys().next().value; waves.delete(old); waveCache.delete(old); }
      var request = readWave(uri).then(function (w) {
        if (w) waveCache.set(uri, w);
        else waves.delete(uri); // never cache a transient failure
        return w;
      }, function () {
        waves.delete(uri);
        return null;
      });
      waves.set(uri, request);
    }
    return waves.get(uri);
  }

  /* ---------- Hub visualizer ---------- */

  var vizVals = new Array(56).fill(0);
  var vizAccent = "#a9ceff", vizAccentScheme = "";

  function drawViz() {
    var canvas = document.getElementById("il-viz");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var cssW = canvas.clientWidth, cssH = canvas.clientHeight;
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.clearRect(0, 0, cssW, cssH);
    var wave = waveCache.get(song.uri);
    if (!settings.viz || !wave || !isPlaying()) return;

    var idx = Math.max(0, Math.floor(safeProgress() / wave.sampleWindowSizeMs));
    var bands = [wave.lows, wave.mids, wave.highs];
    if (vizAccentScheme !== settings.scheme) {
      vizAccent = getComputedStyle(document.documentElement).getPropertyValue("--il-bright").trim() || "#a9ceff";
      vizAccentScheme = settings.scheme;
    }
    // Mirrored bars around the centre line: a cinematic "audio waveform" look.
    var n = vizVals.length, barW = cssW / n, mid = cssH / 2;
    ctx.fillStyle = vizAccent;
    vizVals.forEach(function (_, j) {
      var d = Math.abs(j - (n - 1) / 2) / (n / 2);           // 0 centre .. 1 edges
      var band = bands[Math.min(2, Math.floor(d * 3))] || wave.lows;
      var at = Math.min(band.length - 1, idx + ((j * 7) % 11));
      var target = clamp(band[at] || 0, 0, 1) * (1 - d * 0.45);
      vizVals[j] += (target - vizVals[j]) * 0.3;
      var h = Math.max(1.5, vizVals[j] * mid * 0.95);
      ctx.globalAlpha = 0.25 + 0.75 * vizVals[j];
      ctx.fillRect(j * barW + 1, mid - h, Math.max(1, barW - 2.5), h * 2);
    });
    ctx.globalAlpha = 1;
  }

  // Loops only run while the app is visible and their UI is needed.
  var appVisible = !document.hidden;
  if (!appVisible) document.documentElement.dataset.ilAppHidden = "true";
  var hubRaf = 0, lastHubTick = 0, lastHubDraw = 0;
  function hubFrame(ts) {
    hubRaf = 0;
    if (!appVisible || document.hidden || !hubVisible()) return;
    if (ts - lastHubDraw >= 1000 / 30) { drawViz(); lastHubDraw = ts; }
    if (ts - lastHubTick >= 120) {
      lastHubTick = ts;
      var p = player();
      if (p) {
        var dur = safeCall(p, "getDuration", 0), pos = safeProgress();
        var seek = document.getElementById("il-seek");
        var elapsed = document.getElementById("il-elapsed");
        var total = document.getElementById("il-total");
        var vol = document.getElementById("il-volume");
        if (seek && document.activeElement !== seek) seek.value = dur ? Math.round((pos / dur) * 1000) : 0;
        if (elapsed) elapsed.textContent = p.formatTime?.(pos) || "0:00";
        if (total) total.textContent = p.formatTime?.(dur) || "0:00";
        if (vol && document.activeElement !== vol) vol.value = Math.round(safeCall(p, "getVolume", 0.7) * 100);
        var playing = isPlaying();
        var play = hub.querySelector('[data-hub="play"]');
        var want = playing ? "filled-star" : "outline-star";
        if (play && play.dataset.icon !== want) {
          play.innerHTML = playing ? ICON.starFilled : ICON.star;
          play.dataset.icon = want;
          play.dataset.playing = playing ? "true" : "false";
          play.setAttribute("aria-label", playing ? "Pause" : "Play");
        }
      }
    }
    hubRaf = requestAnimationFrame(hubFrame);
  }
  function startHubLoop() {
    if (!hubRaf && appVisible && !document.hidden && hubVisible()) hubRaf = requestAnimationFrame(hubFrame);
  }
  function stopHubLoop() {
    if (hubRaf) cancelAnimationFrame(hubRaf);
    hubRaf = 0;
  }

  /* ---------- Interaction ---------- */

  var LABELS = {
    star: ["Star of David on", "Star of David off"],
    spin: ["Star spinning", "Star held still"],
    viz: ["Visualizer on", "Visualizer off"],
    ambient: ["Artwork backdrop on", "Artwork backdrop off"],
    grain: ["Film grain on", "Film grain off"],
    camera: ["Camera punch on", "Camera punch off"],
    hardHit: ["Cinematic Mode · on", "Cinematic Mode · off"]
  };

  function activate(key) {
    switch (key) {
      case "bass":
        settings.bass = !settings.bass;
        if (!settings.bass) {
          song = { uri: song.uri, hits: [] };
          index = -1;
          stopSongLoop();
          clearSongRetry();
        } else loadSong(true);
        toast(settings.bass ? "Bass sync on" : "Bass sync off");
        break;
      case "scheme": {
        var i = SCHEMES.findIndex(function (s) { return s.id === settings.scheme; });
        settings.scheme = SCHEMES[(i + 1) % SCHEMES.length].id;
        toast(currentScheme().label);
        break;
      }
      case "info": toggleHelp(); return;
      default:
        if (!LABELS[key]) return;
        settings[key] = !settings[key];
        toast(LABELS[key][settings[key] ? 0 : 1]);
        if (key === "hardHit" && settings.hardHit) setTimeout(function () { cinema({ power: 1, length: 420, tier: 3 }, true); }, 120);
    }
    save();
    applySettings();
  }

  function onKey(e) {
    if (e.ctrlKey && e.altKey && !e.metaKey && !e.shiftKey && player()) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        player()?.seek?.(Math.max(0, safeProgress() + (e.key === "ArrowRight" ? 10000 : -10000)));
        return;
      }
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        var level = safeCall(player(), "getVolume", 0.5);
        player()?.setVolume?.(clamp(level + (e.key === "ArrowUp" ? 0.1 : -0.1), 0, 1));
        return;
      }
    }
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey) {
      var k = e.key.toLowerCase();
      if (k === "b") { e.preventDefault(); activate("hardHit"); return; }
      if (k === "d") { e.preventDefault(); cinema({ power: 1, length: 420, tier: 3 }, true); return; }
    }
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var map = { i: "star", p: "scheme", b: "bass", s: "spin", h: "info" };
    var key = map[e.key.toLowerCase()];
    if (!key) return;
    e.preventDefault();
    activate(key);
  }

  /* ---------- Help panel ---------- */

  var help = node("div", "il-overlay");
  help.id = "il-help";
  help.hidden = true;
  help.innerHTML =
    '<section class="il-card" role="dialog" aria-modal="true" aria-label="Israel theme help">' +
      '<header class="il-card-head"><span class="il-card-star">' + ICON.star + "</span>" +
        "<div><h2>Israel · Cinema</h2><p>A full custom layer on top of Spotify.</p></div>" +
        '<button class="il-card-close" type="button" data-il-close aria-label="Close">' + ICON.close + "</button></header>" +
      '<div class="il-card-grid">' +
        "<div><kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd><span>Cinematic Mode</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>D</kbd><span>Preview a drop</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>B</kbd><span>Bass sync</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>I</kbd><span>Star of David</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>P</kbd><span>Palette</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>S</kbd><span>Star spin</span></div>" +
        "<div><kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>←→</kbd><span>Seek 10s</span></div>" +
        "<div><kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>↑↓</kbd><span>Volume</span></div>" +
      "</div>" +
      '<p class="il-card-note">The star in the top bar opens the Israel Hub. Cinematic Mode reads each track\'s bass ahead of time: ordinary kicks pulse the star and flag stripes, heavy hits fire an anamorphic flare and a Star of David shockwave, and drops close the letterbox, sweep light across the screen and punch the camera.</p>' +
      '<footer class="il-card-foot"><button type="button" data-il-reset>Reset theme settings</button>' +
        '<button type="button" class="il-primary" data-il-close>Done</button></footer>' +
    "</section>";

  function toggleHelp(force) {
    help.hidden = typeof force === "boolean" ? !force : !help.hidden;
    document.body.classList.toggle("il-help-open", !help.hidden);
  }

  help.addEventListener("click", function (e) {
    if (e.target === help || e.target.closest("[data-il-close]")) toggleHelp(false);
    if (e.target.closest("[data-il-reset]")) {
      settings = Object.assign({}, DEFAULTS);
      save(); applySettings(); updateHub();
      toast("Theme settings reset");
    }
  });

  function onKeyDown(e) {
    if (e.key !== "Escape") return;
    if (!help.hidden) { toggleHelp(false); e.preventDefault(); }
    else if (hubVisible()) { toggleHub(false); e.preventDefault(); }
  }

  /* ---------- Apply visual state ---------- */

  function syncSpeed() {
    var rate = isPlaying() ? 1 : Math.max(0.05, Number(settings.pausedSpeed) || 0.2);
    var duration = Math.max(1, Number(settings.spinTime) || 54) / rate;
    bigStar.style.setProperty("--il-spin-duration", duration + "s");
  }

  function applySettings() {
    var r = document.documentElement;
    r.dataset.ilScheme = settings.scheme;
    r.dataset.ilStar = settings.star ? "on" : "off";
    r.dataset.ilSpin = settings.spin ? "on" : "off";
    r.dataset.ilViz = settings.viz ? "on" : "off";
    r.dataset.ilHardHit = settings.hardHit ? "on" : "off";
    r.dataset.ilGrain = settings.grain ? "on" : "off";
    r.dataset.ilCamera = settings.camera ? "on" : "off";
    r.dataset.ilAmbient = settings.ambient ? "on" : "off";
    r.style.setProperty("--il-star-opacity", String(settings.starOpacity));
    r.style.setProperty("--il-star-size", settings.starSize + "vmin");
    r.style.setProperty("--il-spin-time", settings.spinTime + "s");
    r.style.setProperty("--il-fx", String(settings.fxIntensity));
    vizAccentScheme = "";
    syncControlUI();
    syncSpeed();
    if (window.israelGold) window.israelGold.settings = settings;
    if (!settings.bass) {
      song = { uri: song.uri, hits: [] };
      index = -1;
      stopSongLoop();
      clearSongRetry();
    }
  }

  /* ---------- Opening titles ---------- */

  function intro() {
    if (!settings.intro || document.getElementById("il-intro")) return;
    var overlay = node("div");
    overlay.id = "il-intro";
    overlay.innerHTML =
      '<div class="il-intro-inner">' +
        '<svg viewBox="-100 -100 200 200" fill="none"><path pathLength="1" d="M0-80 69.3 40H-69.3Z"/><path pathLength="1" d="M0 80 69.3-40H-69.3Z"/></svg>' +
        '<div class="il-intro-title">ISRAEL</div>' +
      "</div>";
    document.body.appendChild(overlay);
    setTimeout(function () { overlay.remove(); }, 3000);
  }

  /* ---------- Bass map (per track, ahead of time) ---------- */

  function bassMap(wave) {
    var w = wave.sampleWindowSizeMs, n = wave.lows.length;
    var span = Math.max(1, Math.round(60 / w));
    var near = Math.max(1, Math.round(70 / w));
    var hold = Math.max(0, Math.round(20 / w) - 1);

    var scaled = function (band) {
      var top = Array.from(band).sort(function (a, b) { return a - b; })[Math.floor(n * 0.995)] || 1;
      return Array.from(band, function (v, i) {
        for (var j = Math.max(0, i - hold); j < i; j++) v = Math.max(v, band[j]);
        return clamp(v / top, 0, 1);
      });
    };
    var rises = function (band) {
      return band.map(function (v, i) {
        var floor = v;
        for (var j = Math.max(0, i - span); j < i; j++) floor = Math.min(floor, band[j]);
        return v - floor;
      });
    };
    var peak = function (band, i) {
      var m = 0;
      for (var j = Math.max(0, i - near); j <= Math.min(n - 1, i + near); j++) m = Math.max(m, band[j]);
      return m;
    };

    var low = scaled(wave.lows), rise = rises(low);
    var same = function (band) { return band?.length === n; };
    var others = [wave.mids, wave.highs].filter(same).map(function (b) { return rises(scaled(b)); });

    var found = [];
    for (var i = 1; i < n; i++) {
      if (rise[i] < 0.06 || rise[i] < peak(rise, i) || rise[i - 1] === rise[i]) continue;
      var other = Math.max.apply(null, [0].concat(others.map(function (b) { return peak(b, i); })));
      var pure = rise[i] / (rise[i] + other);
      found.push({ i: i, rise: rise[i], level: peak(low, i), other: other, weight: Math.pow(rise[i] * pure, 3) });
    }
    if (found.length < 8) return [];

    var typical = function (key) {
      var list = found.slice().sort(function (a, b) { return a[key] - b[key]; });
      var total = list.reduce(function (sum, f) { return sum + f.weight; }, 0);
      var sum = 0;
      for (var k = 0; k < list.length; k++) if ((sum += list[k].weight) >= total / 2) return list[k][key];
    };
    var bass = { rise: typical("rise"), level: typical("level") };

    var hits = [];
    found.forEach(function (f) {
      if (f.rise < bass.rise * settings.strict || f.level < bass.level * 0.5) return;
      if (f.level < bass.level * 0.85 && f.rise < f.other) return;
      var start = f.i;
      var edge = low[f.i] - f.rise * 0.6;
      while (start > 0 && start > f.i - span && low[start - 1] > edge) start--;
      var t = (start + 0.5) * w;
      var weight = 0.6 * (f.rise / bass.rise) + 0.4 * (f.level / bass.level);
      var power = clamp(0.25 + 0.75 * (weight - 0.5) / 0.55, 0.25, 1);
      var end = f.i;
      while (end < n - 1 && (end - f.i) * w < 700 && low[end + 1] > f.level * 0.45) end++;
      var hit = { t: t, power: power, length: Math.min(700, Math.max(180, (end - start + 1) * w * 1.4)) };
      var last = hits[hits.length - 1];
      if (!last || t - last.t >= 90) hits.push(hit);
      else if (power > last.power) hits[hits.length - 1] = hit;
    });
    hits.forEach(function (h, k) {
      if (hits[k + 1]) h.length = Math.max(100, Math.min(h.length, hits[k + 1].t - h.t - 10));
    });
    return classify(hits);
  }

  // Tiers: 1 = kick, 2 = heavy hit, 3 = drop. A drop is a strong hit that
  // lands after a quiet stretch (the classic "silence, then the beat comes
  // back"), or the first strong hit of the track; drops are spaced out so
  // they stay special.
  function classify(hits) {
    if (!hits.length) return hits;
    var powers = hits.map(function (h) { return h.power; }).sort(function (a, b) { return a - b; });
    var q = function (p) { return powers[Math.min(powers.length - 1, Math.floor(powers.length * p))]; };
    var p50 = q(0.5), p78 = q(0.78);
    var lastDrop = -1e9;
    hits.forEach(function (h, k) {
      var gap = k ? h.t - hits[k - 1].t : 1e9;
      // Local density: how busy the 2 s before this hit were.
      var busy = 0;
      for (var j = k - 1; j >= 0 && h.t - hits[j].t < 2000; j--) busy++;
      h.tier = h.power >= p78 ? 2 : 1;
      var afterQuiet = gap >= 1400 || (busy <= 1 && gap >= 900);
      if (h.power >= p50 && afterQuiet && h.t - lastDrop >= 9000) {
        h.tier = 3;
        lastDrop = h.t;
      }
    });
    return hits;
  }

  function mapSong(uri) {
    if (!maps.has(uri)) {
      if (maps.size > 30) maps.delete(maps.keys().next().value);
      var mapped = waveFor(uri).then(function (wave) {
        if (!wave) { maps.delete(uri); return { hits: [], available: false }; }
        if (wave.sampleWindowSizeMs > 130) return { hits: [], available: true };
        return { hits: bassMap(wave), available: true };
      }, function () {
        maps.delete(uri);
        return { hits: [], available: false };
      });
      maps.set(uri, mapped);
    }
    return maps.get(uri);
  }

  var isTrack = function (uri) { return !!uri?.startsWith("spotify:track:"); };
  var song = { uri: null, hits: [] }, index = -1;

  var songRetryTimer = 0;
  function clearSongRetry() {
    if (songRetryTimer) clearTimeout(songRetryTimer);
    songRetryTimer = 0;
  }
  function scheduleSongRetry(uri, delay) {
    clearSongRetry();
    songRetryTimer = setTimeout(function () {
      songRetryTimer = 0;
      var current = player()?.data?.item?.uri;
      if (current !== uri || song.uri !== uri || !settings.bass || !isPlaying() || document.hidden || !appVisible) return;
      loadSong(true);
    }, delay || 3500);
  }

  async function loadSong(force) {
    var uri = player()?.data?.item?.uri;
    if (!uri) { stopSongLoop(); clearSongRetry(); return; }
    if (!force && uri === song.uri) {
      if (song.hits.length) startSongLoop();
      else if (settings.bass && isTrack(uri) && isPlaying()) scheduleSongRetry(uri, 3500);
      return;
    }
    clearSongRetry();
    stopSongLoop();
    song = { uri: uri, hits: [] };
    index = -1;
    if (!settings.bass || !isTrack(uri)) return;
    var found = await mapSong(uri);
    if (song.uri !== uri) return;
    song = { uri: uri, hits: found.hits || [] };
    var next = sp()?.Queue?.nextTracks?.[0]?.contextTrack?.uri;
    if (isTrack(next)) mapSong(next);
    if (hubVisible()) updateHub();
    if (!found.available && isPlaying()) scheduleSongRetry(uri, 3500);
    startSongLoop();
  }

  var lastHit = null, lastAt = 0, songRaf = 0;
  function stopSongLoop() {
    if (songRaf) cancelAnimationFrame(songRaf);
    songRaf = 0;
  }
  function startSongLoop() {
    if (songRaf || !ready || !appVisible || document.hidden || !settings.bass || !song.hits.length || !isPlaying()) return;
    songRaf = requestAnimationFrame(frame);
  }
  function frame() {
    songRaf = 0;
    var hits = song.hits;
    if (!ready || !appVisible || document.hidden || !settings.bass || !hits.length || !isPlaying()) return;
    songRaf = requestAnimationFrame(frame);
    var t = safeProgress() - settings.offsetMs + 10;
    var lo = 0, hi = hits.length;
    while (lo < hi) {
      var mid = (lo + hi) >> 1;
      if (hits[mid].t <= t) lo = mid + 1; else hi = mid;
    }
    if (lo - 1 === index) return;
    index = lo - 1;
    if (index < 0 || t - hits[index].t > 120) return;
    var now = performance.now();
    if (hits[index] === lastHit && now - lastAt < 400) return;
    lastHit = hits[index];
    lastAt = now;
    cinema(lastHit, false);
  }

  /* ---------- The cinematic director ---------- */

  // One running animation per channel: a new hit replaces the previous one on
  // the same element instead of piling up, while different channels overlap
  // freely (a drop's letterbox keeps holding through the next kicks).
  var channels = new Map();
  function play(key, el, frames, options) {
    if (!el || typeof el.animate !== "function") return null;
    var prev = channels.get(key);
    if (prev) { try { prev.cancel(); } catch (e) { /* finished */ } }
    try {
      var a = el.animate(frames, Object.assign({ fill: "none", composite: "replace" }, options || {}));
      channels.set(key, a);
      a.onfinish = a.oncancel = function () { if (channels.get(key) === a) channels.delete(key); };
      return a;
    } catch (e) { return null; }
  }
  function cancelAll() {
    channels.forEach(function (a) { try { a.cancel(); } catch (e) { /* finished */ } });
    channels.clear();
  }

  var lastRingAt = 0, ringFlip = 0, lastDropAt = 0;
  var EASE_OUT = "cubic-bezier(.16,.84,.24,1)";
  var EASE_HIT = "cubic-bezier(.12,.9,.2,1)";

  function cinema(hit, preview) {
    if (!appVisible || document.hidden) return;
    var now = performance.now();
    var cine = !!settings.hardHit || preview;
    var calm = reduceMotion();
    var punch = clamp(Number(settings.punch) || 0, 0, 5);
    // Hit strength now belongs mostly to the big Star of David. The other
    // cinematic channels move only slightly with it, so 500% means a huge
    // star pulse rather than a whole-interface earthquake.
    var strength = clamp(0.95 + punch * 0.03, 0.95, 1.1);
    var fxk = clamp(Number(settings.fxIntensity) || 1, 0.2, 1.6);
    var P = clamp((hit.power || 0.6) * strength, 0.2, 1.1);
    var starP = clamp((hit.power || 0.6) * (0.04 + 0.372 * punch), 0, 4);
    var tier = hit.tier || (hit.power >= 0.8 ? 2 : 1);
    if (tier === 3 && !preview && now - lastDropAt < 6000) tier = 2;
    var dur = clamp((hit.length || 240) * 1.15, 200, 460);

    // 1. The big Star of David is the main event: the hit-strength slider
    //    drives its scale directly (scale + opacity only; its rotation lives
    //    on the inner svg and is never interrupted).
    if (settings.star) {
      var rest = Number(settings.starOpacity);
      var peakOp = clamp(rest + (cine ? 0.5 : 0.3) * starP, 0, 1);
      var grow = (cine ? 1 : 0.55) * starP * (tier === 3 ? 1.7 : 1);
      var sc = 1 + Math.min(2.2, grow);
      var starDur = dur * (tier === 3 ? 2.2 : 1.4);
      play("star", bigStar, [
        { opacity: rest, transform: "scale(1)" },
        { opacity: peakOp, transform: "scale(" + sc.toFixed(3) + ")", offset: 0.14 },
        { opacity: rest + (peakOp - rest) * 0.2, transform: "scale(" + (1 + (sc - 1) * 0.18).toFixed(3) + ")", offset: 0.55 },
        { opacity: rest, transform: "scale(1)" }
      ], { duration: starDur, easing: EASE_OUT });
      // The outer glow flashes with the same hit, so the star reads even
      // where the panels cover its outline.
      play("starglow", bigStar.querySelector(".il-star-glow"), [
        { opacity: 0.35 },
        { opacity: clamp(0.35 + 0.55 * starP, 0, 1), offset: 0.14 },
        { opacity: 0.35 }
      ], { duration: starDur, easing: EASE_OUT });
    }

    // 2. Flag stripes flare.
    var stripe = [
      { opacity: 1, transform: "scaleY(" + (1 + Math.min(5, 2.4 * P)).toFixed(2) + ")" },
      { opacity: 0.85, transform: "scaleY(1)" }
    ];
    play("stripe-top", document.querySelector(".Root__globalNav"), stripe, { duration: dur, easing: EASE_OUT, pseudoElement: "::after" });
    play("stripe-bot", document.querySelector(".Root__now-playing-bar"), stripe, { duration: dur, easing: EASE_OUT, pseudoElement: "::before" });

    // 3. Player Star button pulse.
    play("playbtn", document.querySelector('.Root__now-playing-bar [data-testid="control-button-playpause"]'),
      [{ transform: "scale(" + (1 + Math.min(0.55, 0.22 * P)).toFixed(3) + ")" }, { transform: "scale(1)" }],
      { duration: Math.min(320, dur), easing: EASE_OUT });

    if (!cine) return;

    // ---- Cinematic Mode ----
    var vigBase = 0.35 * fxk;

    // 4. Exposure: edges crush, centre blooms.
    play("vignette", FX.vignette, [
      { opacity: vigBase },
      { opacity: clamp(vigBase + 0.45 * P * fxk, 0, 1), offset: 0.12 },
      { opacity: vigBase }
    ], { duration: dur * 1.3, easing: EASE_OUT });
    play("flash", FX.flash, [
      { opacity: 0 },
      { opacity: clamp((tier === 3 ? 0.55 + 0.18 * P : 0.18 + 0.22 * P) * fxk, 0, 1), offset: 0.08 },
      { opacity: 0 }
    ], { duration: dur * (tier === 3 ? 2 : 1.1), easing: EASE_OUT });

    // 5. Anamorphic lens flare on every hit, stronger with power.
    var flareW = 0.55 + 0.45 * Math.min(1, P);
    play("flare", FX.flare, [
      { opacity: 0, transform: "scaleX(" + (flareW * 0.35).toFixed(3) + ") scaleY(.6)" },
      { opacity: clamp((0.5 + 0.35 * P) * fxk, 0, 1), transform: "scaleX(" + flareW.toFixed(3) + ") scaleY(" + (1 + 1.1 * P).toFixed(2) + ")", offset: 0.1 },
      { opacity: 0, transform: "scaleX(" + (flareW * 1.15).toFixed(3) + ") scaleY(.4)" }
    ], { duration: dur * 1.6, easing: EASE_OUT });

    // 6. Heavy hits and drops: Star of David shockwave + flare core.
    if (tier >= 2 && (now - lastRingAt > 320 || tier === 3)) {
      lastRingAt = now;
      var ring = rings[ringFlip ^= 1];
      var spin = (ringFlip ? 1 : -1) * (tier === 3 ? 40 : 18);
      var ringScale = tier === 3 ? Math.min(4.5, 2.2 + 0.8 * P) : Math.min(3.4, 1.5 + 0.8 * P);
      play("ring" + ringFlip, ring, [
        { opacity: clamp((tier === 3 ? 0.95 : 0.8) * fxk, 0, 1), transform: "scale(.35) rotate(0deg)" },
        { opacity: 0, transform: "scale(" + ringScale.toFixed(2) + ") rotate(" + spin + "deg)" }
      ], { duration: tier === 3 ? 1100 : 720, easing: EASE_OUT });
      play("core", FX["flare-core"], [
        { opacity: 0, transform: "scale(.4)" },
        { opacity: clamp((0.55 + 0.3 * P) * fxk, 0, 1), transform: "scale(" + (0.8 + 0.18 * P).toFixed(2) + ")", offset: 0.1 },
        { opacity: 0, transform: "scale(" + (1.4 + 0.35 * P).toFixed(2) + ")" }
      ], { duration: 520, easing: EASE_OUT });
    }

    // 7. Camera punch (whole client, compositor-only, very short).
    if (settings.camera && !calm && (tier >= 2 || P > 1.05)) {
      var push = Math.min(0.09, (tier === 3 ? 0.055 : 0.028) * Math.min(2.2, P) * fxk);
      var root = document.querySelector(".Root__top-container");
      play("camera", root, [
        { transform: "scale(1)" },
        { transform: "scale(" + (1 + push).toFixed(4) + ")", offset: 0.12 },
        { transform: "scale(" + (1 - push * 0.12).toFixed(4) + ")", offset: 0.45 },
        { transform: "scale(1)" }
      ], { duration: tier === 3 ? 620 : 300, easing: EASE_HIT });
    }

    // 8. The drop: letterbox closes in, light sweeps across, the star rings twice.
    if (tier === 3) {
      lastDropAt = now;
      var hold = 900 * Math.min(1.2, fxk);
      var barFrames = [
        { transform: "scaleY(0)" },
        { transform: "scaleY(1)", offset: 0.12 },
        { transform: "scaleY(1)", offset: 0.7 },
        { transform: "scaleY(0)" }
      ];
      play("bar-top", FX["bar-top"], barFrames, { duration: hold + 600, easing: "cubic-bezier(.7,0,.2,1)" });
      play("bar-bot", FX["bar-bottom"], barFrames, { duration: hold + 600, easing: "cubic-bezier(.7,0,.2,1)" });
      play("sweep", FX.sweep, [
        { opacity: 0, transform: "translateX(-90vw) skewX(-18deg)" },
        { opacity: clamp(0.95 * fxk, 0, 1), transform: "translateX(-20vw) skewX(-18deg)", offset: 0.35 },
        { opacity: 0, transform: "translateX(90vw) skewX(-18deg)" }
      ], { duration: 900, easing: "cubic-bezier(.4,0,.2,1)" });
      setTimeout(function () {
        var r2 = rings[ringFlip ^= 1];
        play("ring" + ringFlip, r2, [
          { opacity: clamp((0.55 + 0.25 * P) * fxk, 0, 1), transform: "scale(.3) rotate(0deg)" },
          { opacity: 0, transform: "scale(" + Math.min(4.5, 2.1 + 0.6 * P).toFixed(2) + ") rotate(-30deg)" }
        ], { duration: 1000, easing: EASE_OUT });
      }, 140);
    }

    // 9. Player capsule kick (kept from the original Hard Hit Mode, a bit deeper).
    var capsule = document.querySelector(".main-nowPlayingBar-container");
    if (capsule && !calm) {
      var kick = Math.min(16, (1.6 + P * 3) * (tier === 3 ? 1.35 : 1));
      play("capsule", capsule, [
        { transform: "translate3d(0,0,0)" },
        { transform: "translate3d(0," + (-kick).toFixed(2) + "px,0)", offset: 0.16 },
        { transform: "translate3d(0," + (kick * 0.25).toFixed(2) + "px,0)", offset: 0.45 },
        { transform: "translate3d(0,0,0)" }
      ], { duration: 240, easing: EASE_HIT });
    }

    // 10. Hub stage reacts when open.
    if (hubVisible()) {
      play("hubstar", hub.querySelector(".il-hub-star"), [
        { opacity: 0.14, transform: "scale(1)" },
        { opacity: clamp(0.14 + 0.22 * P, 0, 0.8), transform: "scale(" + (1 + Math.min(0.7, 0.16 * P)).toFixed(3) + ")", offset: 0.14 },
        { opacity: 0.14, transform: "scale(1)" }
      ], { duration: dur * 1.3, easing: EASE_OUT });
      play("hubcover", document.getElementById("il-cover"), [
        { transform: "scale(1)" },
        { transform: "scale(" + (1 + Math.min(0.3, 0.07 * P)).toFixed(3) + ")", offset: 0.16 },
        { transform: "scale(1)" }
      ], { duration: dur, easing: EASE_OUT });
    }
  }

  /* ---------- Start / stop ---------- */

  var ready = false;
  var handlers = {
    song: function () { loadSong(); syncSpeed(); updateHub(); updateAmbient(); },
    playpause: function () {
      setTimeout(function () {
        syncSpeed();
        updateHub();
        if (isPlaying()) {
          if (!song.hits.length) loadSong(true);
          else startSongLoop();
        } else {
          stopSongLoop();
          clearSongRetry();
        }
      }, 60);
    }
  };

  function setAppVisible(visible) {
    visible = !!visible;
    if (visible === appVisible) return;
    appVisible = visible;
    var root = document.documentElement;
    if (!visible) {
      root.dataset.ilAppHidden = "true";
      stopHubLoop();
      stopSongLoop();
      cancelAll(); // never burst a half-finished flash on restore
      return;
    }
    delete root.dataset.ilAppHidden;
    syncSpeed();
    updateAmbient();
    if (hubVisible()) startHubLoop();
    if (isPlaying() && settings.bass && !song.hits.length) loadSong(true);
    else startSongLoop();
  }
  function onVisibilityChange() { setAppVisible(!document.hidden); }
  function onPageHide() { setAppVisible(false); }
  function onPageShow() { setAppVisible(!document.hidden); }
  function onFreeze() { setAppVisible(false); }
  function onResume() { setAppVisible(!document.hidden); }

  function start() {
    if (ready) return;
    ready = true;
    intro();
    var p = player();
    p.addEventListener("songchange", handlers.song);
    p.addEventListener("onplaypause", handlers.playpause);
    loadSong();
    updateHub();
    updateAmbient();
    syncSpeed();
    startSongLoop();
  }

  var waitTimer = 0;
  function waitForPlayer() {
    waitTimer = 0;
    if (!ready && player()?.addEventListener && mainView()) start();
    else if (!ready) waitTimer = setTimeout(waitForPlayer, 200);
  }

  /* ---------- Native extras ---------- */

  var menuItems = [], topItem = null, openerTimers = [];
  try {
    var Item = sp()?.ContextMenu?.Item;
    if (Item) {
      var starItem = new Item("Toggle Israel star", function () { activate("star"); }, function () { return true; });
      starItem.register();
      menuItems = [starItem];
    }
  } catch (e) { /* context menu API changed */ }

  try {
    var TopButton = sp()?.Topbar?.Button;
    if (TopButton) {
      topItem = new TopButton("Israel Hub", ICON.star, function () { toggleHub(); });
      if (topItem.register) topItem.register();
    }
  } catch (e) { /* topbar API changed */ }

  // If the top-bar star never appears, the brand chip becomes the opener.
  function ensureOpener() {
    var present = !!document.querySelector('button[aria-label="Israel Hub"]') || !!topItem?.element?.isConnected;
    brand.classList.toggle("is-opener", !present);
    brand.tabIndex = present ? -1 : 0;
    brand.setAttribute("aria-hidden", present ? "true" : "false");
    if (present) brand.removeAttribute("title"); else brand.title = "Open Israel Hub";
  }
  [3000, 9000, 20000].forEach(function (ms) { openerTimers.push(setTimeout(ensureOpener, ms)); });

  /* ---------- Mount ---------- */

  document.body.insertBefore(stage, document.body.firstChild);
  [fx, help, hub, brand].forEach(function (n) { document.body.appendChild(n); });
  window.addEventListener("keydown", onKey);
  window.addEventListener("keydown", onKeyDown);
  document.addEventListener("visibilitychange", onVisibilityChange);
  document.addEventListener("freeze", onFreeze);
  document.addEventListener("resume", onResume);
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("pageshow", onPageShow);
  applySettings();
  waitForPlayer();

  window.israelGold = {
    version: "3.0.0-cinema",
    settings: settings,
    SCHEMES: SCHEMES,
    bassMap: bassMap,
    toggle: activate,
    hub: function (open) { toggleHub(open); },
    status: function () {
      var tiers = [0, 0, 0, 0];
      song.hits.forEach(function (h) { tiers[h.tier || 1]++; });
      return Object.assign({}, settings, {
        version: "3.0.0-cinema",
        hits: song.hits.length,
        kicks: tiers[1], heavy: tiers[2], drops: tiers[3],
        hub: hubVisible(),
        track: song.uri,
        playing: isPlaying(),
        ready: ready,
        appVisible: appVisible && !document.hidden,
        metadataAvailable: !!metadata(),
        waveAvailable: waveCache.has(song.uri),
        ambientUrl: ambUrl,
        stageMounted: stage.isConnected,
        fxMounted: fx.isConnected,
        playerBarFound: !!document.querySelector(".Root__now-playing-bar")
      });
    },
    testImpact: function () { cinema({ power: 0.85, length: 300, tier: 2 }, true); },
    testDrop: function () { cinema({ power: 1, length: 420, tier: 3 }, true); },
    retryBass: function () { maps.clear(); loadSong(true); },
    destroy: function () {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("freeze", onFreeze);
      document.removeEventListener("resume", onResume);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      cancelAll();
      cancelAnimationFrame(songRaf);
      cancelAnimationFrame(hubRaf);
      clearTimeout(waitTimer);
      clearSongRetry();
      openerTimers.forEach(clearTimeout);
      [stage, fx, help, hub, brand, document.getElementById("il-intro")].forEach(function (n) { if (n) n.remove(); });
      document.body.classList.remove("il-help-open", "il-hub-open");
      try { menuItems.forEach(function (m) { m?.deregister?.(); }); } catch (e) { /* unavailable */ }
      try { topItem?.deregister?.(); } catch (e) { /* unavailable */ }
      try {
        if (ready) {
          player()?.removeEventListener?.("songchange", handlers.song);
          player()?.removeEventListener?.("onplaypause", handlers.playpause);
        }
      } catch (e) { /* unavailable */ }
      ready = false;
    }
  };
})();
