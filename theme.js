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
    cinemaTop: 0.08,    // share of each song's hits that get the cinematic layer
    cineMode: "biggest", // biggest = cinema only on the song's top hits | graded = every kick and up, by strength
    punch: 0.3,         // legacy hit strength (v3-v4.2), migrated to hitGain
    hitGain: 1,         // hit strength multiplier, 0.25-4 (1 = 100 %)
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
      var saved = raw ? JSON.parse(raw) : {};
      // Carry the old 0-0.5 "punch" slider over to the new multiplier.
      if (saved.hitGain == null && saved.punch != null) {
        saved.hitGain = Math.round(Math.min(4, Math.max(0.25, (0.45 + Number(saved.punch) * 2.2) / 1.11)) * 20) / 20;
      }
      return Object.assign({}, DEFAULTS, saved);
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

  var MODES = [
    { id: "biggest", label: "Biggest only", detail: "CINEMA ON EACH SONG'S TOP HITS" },
    { id: "graded",  label: "Graded",       detail: "EVERY KICK · BIGGER ON BIGGER HITS" }
  ];
  var modeHTML = MODES.map(function (m) {
    return '<button class="il-mode" role="radio" data-cinemode="' + m.id + '" aria-checked="false">' +
      "<strong>" + m.label + "</strong><small>" + m.detail + "</small></button>";
  }).join("");
  function setCineMode(id, quiet) {
    settings.cineMode = id === "graded" ? "graded" : "biggest";
    save(); syncControlUI();
    if (!quiet) {
      toast(settings.cineMode === "graded" ? "Cinema · graded" : "Cinema · biggest hits only");
      previewLadder();
    }
  }

  var RANGES = [
    { key: "hitGain",     label: "Hit strength", min: 0.25, max: 4, step: 0.05, fmt: function (v) { return Math.round(v * 100) + "%"; } },
    { key: "fxIntensity", label: "Cinema intensity", min: 0.2, max: 2, step: 0.05, fmt: function (v) { return Math.round(v * 100) + "%"; } },
    { key: "cinemaTop",   label: "Cinema hits",  min: 0.02, max: 0.3, step: 0.01, fmt: function (v) { return "top " + Math.round(v * 100) + "%"; } },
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
    '<button class="il-link is-fx" data-hub="test-hit">' + ICON.bolt + " Preview hits</button>" +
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
          '<div class="il-modes" role="radiogroup" aria-label="Cinema mode">' + modeHTML + "</div>" +
          "<h4>Dynamics</h4>" +
          '<div class="il-sliders">' + sliderHTML + "</div>" +
          "<h4>Palette</h4>" +
          '<div class="il-swatches">' + swatchHTML + "</div>" +
          "<h4>Quick actions</h4>" +
          '<div class="il-hub-links">' + linksHTML + "</div>" +
          '<p class="il-hub-note">Transport buttons control Spotify normally. Everything else is visual only.</p>' +
        "</div>" +
      "</div>" +
      '<footer class="il-hub-foot">Alt+Shift+B cinema · Alt+Shift+D preview drop · Alt+Shift+↑/↓ hit strength · Alt+R recently played · Alt+B bass · Alt+I star · Alt+P palette · Alt+S spin · Alt+H help · Ctrl+Alt+←/→ seek · Ctrl+Alt+↑/↓ volume</footer>' +
    "</section>";

  var hubVisible = function () { return !hub.hidden; };

  function toggleHub(force) {
    var open = typeof force === "boolean" ? force : hub.hidden;
    hub.hidden = !open;
    document.body.classList.toggle("il-hub-open", open);
    if (open) { updateHub(); startHubLoop(); }
    else stopHubLoop();
    if (typeof syncTabs === "function" && tabs) syncTabs();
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

    if (t.dataset.cinemode) { setCineMode(t.dataset.cinemode); return; }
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
      case "test-hit": previewLadder(); break;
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
      if (input.dataset.setting === "cinemaTop") { song.cut = cinemaCut(song.hits); updateHub(); updateHero(); }
    }
  });

  function syncControlUI() {
    hub.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.setAttribute("aria-pressed", settings[b.dataset.toggle] ? "true" : "false");
    });
    hub.querySelectorAll("[data-palette]").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.palette === settings.scheme);
    });
    hub.querySelectorAll("[data-cinemode]").forEach(function (b) {
      b.setAttribute("aria-checked", b.dataset.cinemode === (settings.cineMode || "biggest") ? "true" : "false");
    });
    var topRow = hub.querySelector('[data-setting="cinemaTop"]');
    if (topRow && topRow.closest(".il-slider")) topRow.closest(".il-slider").classList.toggle("is-dim", settings.cineMode === "graded");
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
          song = { uri: song.uri, hits: [], cut: 2 };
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
      // Alt+Shift+Up / Down: hit strength in 25 % steps, with a test hit.
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        var step = e.key === "ArrowUp" ? 0.25 : -0.25;
        settings.hitGain = Math.round(clamp((Number(settings.hitGain) || 1) + step, 0.25, 4) * 100) / 100;
        save();
        syncControlUI();
        toast("Hit strength " + Math.round(settings.hitGain * 100) + "%");
        cinema({ energy: 0.85, power: 0.85, length: 300, cinema: true }, true);
        return;
      }
    }
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key.toLowerCase() === "r" && typeof toggleRecent === "function") {
      e.preventDefault();
      toggleRecent();
      setTimeout(syncTabs, 120);
      return;
    }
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
      '<p class="il-card-note">The star in the top bar opens the Israel Hub. Cinematic Mode reads each track\'s bass ahead of time: every hit pulses the star and flag stripes, only each song\'s biggest hits (Hub: Cinema hits) fire the anamorphic flare, flash and Star of David shockwave, and drops close the letterbox, sweep light across the screen and punch the camera.</p>' +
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
      song = { uri: song.uri, hits: [], cut: 2 };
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

  /* ---------- Bass map v5 (per track, ahead of time) ----------
     Works on Spotify's 3-band waveform (one value per 20 ms window).
     1. Bass outline: 60 ms average (kills sub ripple, keeps the dips between
        hits), square-rooted so quiet and loud songs read alike.
     2. Every local peak is scored by how far it climbs from the dip before it,
        so sharp kicks and slower 808 swells are both found.
     3. The bar a peak must clear adapts to the strong hits in the surrounding
        8 s (quiet sections still get their hits), above song-wide floors
        (near-silence and crumbs never fire).
     4. Wobbles on top of a held note and slow swells are rejected.
     5. Minimum spacing comes from the song's own tempo, and no 2 s stretch
        gets more than ~4 hits a second (or 2 per beat), so nothing floods. */

  var BASS = { k: 0.35, refP: 0.7, capPerSec: 4.2, bigP: 0.9, floorP: 0.2, steep: 0.6, held: 0.35, wobble: 0.12, slow: 0.25 };

  function pctOf(list, p) {
    if (!list.length) return 0;
    var s = Array.from(list).sort(function (a, b) { return a - b; });
    return s[Math.min(s.length - 1, Math.floor(s.length * p))];
  }

  function bassTempo(c, w) {
    var n = c.length, o = new Float64Array(n), mean = 0;
    for (var i = 1; i < n; i++) { o[i] = Math.max(0, c[i] - c[i - 1]); }
    for (i = 0; i < n; i++) mean += o[i];
    mean /= n;
    for (i = 0; i < n; i++) o[i] -= mean;
    var best = -Infinity, bp = 500;
    for (var L = Math.round(300 / w); L <= Math.round(1100 / w) && L < n; L++) {
      var s = 0;
      for (i = 0; i + L < n; i++) s += o[i] * o[i + L];
      var p = L * w;
      var prior = Math.exp(-0.5 * Math.pow(Math.log2(p / 520) / 0.9, 2));
      if (s * prior > best) { best = s * prior; bp = p; }
    }
    return bp;
  }

  function bassMap(wave) {
    var w = wave.sampleWindowSizeMs, n = wave.lows.length;
    if (n < 50) return [];
    var hasMids = wave.mids?.length === n;
    var r = Math.max(1, Math.round(20 / w)), kw = 2 * r + 1;
    var smooth = function (band) {
      var out = new Float64Array(n);
      for (var i = 0; i < n; i++) {
        var s = 0;
        for (var j = i - r; j <= i + r; j++) if (j >= 0 && j < n) s += band[j] / 255;
        out[i] = Math.sqrt(s / kw);
      }
      return out;
    };
    var c = smooth(wave.lows);
    var cm = hasMids ? smooth(wave.mids) : new Float64Array(n);

    var period = bassTempo(c, w);
    var gap = Math.min(220, Math.max(95, period / 4 * 0.8));
    var back = Math.max(2, Math.round(260 / w));
    var steepN = Math.max(2, Math.round(120 / w));

    var cand = [];
    for (var i = 1; i < n - 1; i++) {
      if (!(c[i] >= c[i - 1] && c[i] > c[i + 1])) continue;
      var a = Math.max(0, i - back), v = c[i], vi = i;
      for (var k = i - 1; k >= a && c[k] <= c[i]; k--) if (c[k] < v) { v = c[k]; vi = k; }
      var prom = c[i] - v;
      var j = vi;
      while (j < i && c[j] < v + prom * 0.6) j++;
      var mtop = cm[vi];
      for (k = vi; k <= i; k++) mtop = Math.max(mtop, cm[k]);
      var lowest = c[i];
      for (k = Math.max(0, i - steepN); k <= i; k++) lowest = Math.min(lowest, c[k]);
      cand.push({ i: i, at: j, prom: prom, lvl: c[i], mrise: i > vi ? mtop - cm[vi] : 0, fast: c[i] - lowest });
    }
    if (cand.length < 8) return [];

    var proms = cand.map(function (x) { return x.prom; });
    var big = pctOf(proms, BASS.bigP), top = pctOf(proms, 0.98), loud = pctOf(c, 0.95);
    var floorP = Math.max(0.04, big * BASS.floorP), floorL = loud * 0.38;
    var K = BASS.k * (settings.strict / 0.5);
    var half = Math.round(4000 / w), localMin = Math.max(floorP, big * 0.3);

    var lo = 0, hi = 0, hits = [];
    cand.forEach(function (f) {
      if (f.prom < floorP || f.lvl < floorL) return;
      while (cand[lo].i < f.i - half) lo++;
      while (hi < cand.length && cand[hi].i < f.i + half) hi++;
      var local = [];
      for (var q = lo; q < hi; q++) if (cand[q].prom >= localMin) local.push(cand[q].prom);
      var ref = local.length >= 4 ? pctOf(local, BASS.refP) : big;
      if (f.prom < K * ref) return;
      var rel = f.prom / Math.max(1e-6, f.lvl);
      if (rel < BASS.wobble && f.prom < top * 0.5) return;           // wobble on a held note
      if (f.fast < (rel < BASS.held ? BASS.steep : BASS.slow) * f.prom) return; // slow swell
      if (f.mrise > f.prom * 1.6 && f.prom < ref * 0.8) return;       // snare/vocal, not bass
      var h = { t: (f.at + 0.5) * w, prom: f.prom, lvl: f.lvl };
      var last = hits[hits.length - 1];
      if (last && h.t - last.t < gap) { if (h.prom > last.prom) hits[hits.length - 1] = h; return; }
      hits.push(h);
    });

    // Density cap: drop the weakest hits wherever a 2 s stretch overflows.
    var win = 2000, cap = Math.max(Math.floor(BASS.capPerSec * 2), Math.round(2 * win / period));
    for (var changed = true; changed;) {
      changed = false;
      for (var s = 0, e = 0; s < hits.length; s++) {
        if (e < s) e = s;
        while (e < hits.length && hits[e].t < hits[s].t + win) e++;
        if (e - s > cap) {
          var weakest = s;
          for (var x = s + 1; x < e; x++) if (hits[x].prom < hits[weakest].prom) weakest = x;
          hits.splice(weakest, 1);
          changed = true;
          break;
        }
      }
    }
    if (!hits.length) return [];

    var pref = pctOf(hits.map(function (h) { return h.prom; }), 0.5) || 1;
    var lref = pctOf(hits.map(function (h) { return h.lvl; }), 0.5) || 1;
    hits.forEach(function (h, k) {
      var weight = 0.6 * h.prom / pref + 0.4 * h.lvl / lref;
      h.weight = weight;
      h.power = clamp(0.25 + 0.75 * (weight - 0.5) / 0.9, 0.25, 1);
      var next = hits[k + 1] ? hits[k + 1].t : h.t + 700;
      h.length = Math.max(100, Math.min(600, next - h.t - 10));
    });
    return classify(hits);
  }

  // Every hit gets an energy 0..1: 70 % its rank among this song's hits,
  // 30 % how it stands out from the hits around it (3 s either side). That
  // gives four levels the director reacts to:
  //   0 light   (bottom ~35 %)  small breath, stripes, play button
  //   1 kick                    + vignette, lens flare, capsule kick
  //   2 heavy   (top ~30 %)     + flash, star shockwave, camera push
  //   3 massive (top ~10 %)     everything, bigger, double shockwave
  // Tiers stay for stats and drops: 1 = kick, 2 = heavy/massive, 3 = drop
  // (a strong hit after a quiet stretch that is long for this song,
  // at most every 12 s).
  var LEVELS = ["light", "kick", "heavy", "massive"];
  function classify(hits) {
    if (!hits.length) return hits;
    var n = hits.length;
    var wt = function (h) { return h.weight != null ? h.weight : h.power; };
    var order = hits.map(function (h, k) { return k; }).sort(function (a, b) { return wt(hits[a]) - wt(hits[b]); });
    var rank = new Array(n);
    order.forEach(function (k, r) { rank[k] = n > 1 ? r / (n - 1) : 1; });
    var lo = 0, hi = 0, lastDrop = -1e9;
    // What counts as "quiet" depends on the song: several typical gaps long.
    var gaps = [];
    for (var g = 1; g < n; g++) gaps.push(hits[g].t - hits[g - 1].t);
    gaps.sort(function (a, b) { return a - b; });
    var quietGap = Math.max(1500, 4 * (gaps[Math.floor(gaps.length / 2)] || 400));
    hits.forEach(function (h, k) {
      while (hits[lo].t < h.t - 3000) lo++;
      while (hi < n && hits[hi].t <= h.t + 3000) hi++;
      var around = [];
      for (var q = lo; q < hi; q++) if (q !== k) around.push(wt(hits[q]));
      var stand = 0.5;
      if (around.length >= 3) {
        around.sort(function (a, b) { return a - b; });
        var med = around[Math.floor(around.length / 2)] || 1e-6;
        stand = clamp((wt(h) / med - 0.7) / 0.8, 0, 1);
      }
      h.energy = clamp(0.7 * rank[k] + 0.3 * stand, 0, 1);
      h.level = h.energy >= 0.9 ? 3 : h.energy >= 0.7 ? 2 : h.energy >= 0.35 ? 1 : 0;
      h.tier = h.level >= 2 ? 2 : 1;
      var gap = k ? h.t - hits[k - 1].t : 1e9;
      var busy = 0;
      for (var j = k - 1; j >= 0 && h.t - hits[j].t < 2000; j--) busy++;
      var afterQuiet = gap >= quietGap || (busy <= 1 && gap >= quietGap * 0.75);
      if (h.energy >= 0.6 && afterQuiet && h.t - lastDrop >= 12000) {
        h.tier = 3;
        h.level = 3;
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
  var song = { uri: null, hits: [], cut: 2 }, index = -1;

  // Picks the hits that get the cinematic layer: the song's own top N %
  // (Hub "Cinema hits") plus drops, so every song gets its biggest moments.
  // Big hits often come in runs; within any 1 s only the strongest keeps it,
  // so each one lands as a moment instead of a blur. Returns the cutoff.
  var CINE_SPACING = 1000;
  function cinemaCut(hits) {
    if (!hits || !hits.length) return 2;
    var en = function (h) { return h.energy != null ? h.energy : h.power; };
    var e = hits.map(en).sort(function (a, b) { return a - b; });
    var top = clamp(Number(settings.cinemaTop) || 0.08, 0.01, 0.5);
    var cut = e[Math.min(e.length - 1, Math.max(0, Math.ceil(e.length * (1 - top)) - 1))];
    hits.forEach(function (h) { h.cine = false; });
    var picks = hits.filter(function (h) { return h.tier === 3 || en(h) >= cut; })
      .sort(function (a, b) { return (b.tier === 3) - (a.tier === 3) || en(b) - en(a); });
    var taken = [];
    picks.forEach(function (h) {
      for (var k = 0; k < taken.length; k++) if (Math.abs(taken[k] - h.t) < CINE_SPACING) return;
      h.cine = true;
      taken.push(h.t);
    });
    return cut;
  }
  function isCinemaHit(h) { return !!h.cine; }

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
    song = { uri: uri, hits: [], cut: 2 };
    index = -1;
    if (!settings.bass || !isTrack(uri)) return;
    var found = await mapSong(uri);
    if (song.uri !== uri) return;
    song = { uri: uri, hits: found.hits || [] };
    song.cut = cinemaCut(song.hits);
    var next = sp()?.Queue?.nextTracks?.[0]?.contextTrack?.uri;
    if (isTrack(next)) mapSong(next);
    if (hubVisible()) updateHub();
    updateHero();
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

  var lastRingAt = 0, ringFlip = 0, lastDropAt = 0, lastCineAt = 0;
  var EASE_OUT = "cubic-bezier(.16,.84,.24,1)";
  var EASE_HIT = "cubic-bezier(.12,.9,.2,1)";

  function cinema(hit, preview) {
    if (!appVisible || document.hidden) return;
    var now = performance.now();
    var cine = !!settings.hardHit || preview;
    var calm = reduceMotion();
    var gain = clamp(Number(settings.hitGain) || 1, 0.25, 4);
    var fxk = clamp(Number(settings.fxIntensity) || 1, 0.2, 2);
    var tier = hit.tier || (hit.power >= 0.8 ? 2 : 1);
    if (tier === 3 && !preview && now - lastDropAt < 6000) tier = 2;
    var E = hit.energy != null ? hit.energy : clamp(hit.power || 0.6, 0, 1);
    var level = hit.level != null ? hit.level : (E >= 0.9 ? 3 : E >= 0.7 ? 2 : E >= 0.35 ? 1 : 0);
    if (tier === 3) { level = 3; E = 1; }
    // Amplitude follows a curve, so light hits stay small and the biggest
    // hits get the full effect: light ~0.12-0.3, kick ~0.3-0.6, heavy
    // ~0.6-0.85, massive ~0.85-1.
    // Hit strength multiplies every magnitude (100 % = the tuned look, 400 % =
    // four times the movement), each capped where it would start to break.
    var A = clamp((0.12 + 0.88 * Math.pow(E, 1.5)) * gain * 1.1, 0.05, 5);
    var big = 0.75 + 0.25 * gain;            // reach/length multiplier for rings, flash, camera
    var dur = clamp((hit.length || 240) * (0.8 + 0.5 * E) * (0.9 + 0.12 * gain), 160, 700);

    // 1. The big Star of David breathes on every hit (scale + opacity only).
    if (settings.star) {
      var rest = Number(settings.starOpacity);
      var peakOp = clamp(rest + (cine ? 0.4 : 0.24) * A, 0, 1);
      var sc = Math.min(1.55, 1 + (cine ? 0.1 : 0.055) * A * (tier === 3 ? 1.8 : 1));
      play("star", bigStar, [
        { opacity: rest, transform: "scale(1)" },
        { opacity: peakOp, transform: "scale(" + sc.toFixed(3) + ")", offset: 0.14 },
        { opacity: rest + (peakOp - rest) * 0.2, transform: "scale(" + (1 + (sc - 1) * 0.15).toFixed(3) + ")", offset: 0.55 },
        { opacity: rest, transform: "scale(1)" }
      ], { duration: dur * (tier === 3 ? 2.2 : 1.2 + 0.4 * E), easing: EASE_OUT });
    }

    // 2. Flag stripes flare, height by strength.
    var stripe = [
      { opacity: clamp(0.85 + 0.15 * A, 0, 1), transform: "scaleY(" + Math.min(10, 1 + 2 * A).toFixed(2) + ")" },
      { opacity: 0.85, transform: "scaleY(1)" }
    ];
    play("stripe-top", document.querySelector(".Root__globalNav"), stripe, { duration: dur, easing: EASE_OUT, pseudoElement: "::after" });
    play("stripe-bot", document.querySelector(".Root__now-playing-bar"), stripe, { duration: dur, easing: EASE_OUT, pseudoElement: "::before" });

    // 3. Player Star button pulse.
    play("playbtn", document.querySelector('.Root__now-playing-bar [data-testid="control-button-playpause"]'),
      [{ transform: "scale(" + Math.min(1.6, 1 + 0.14 * A).toFixed(3) + ")" }, { transform: "scale(1)" }],
      { duration: Math.min(320, dur), easing: EASE_OUT });

    // 4. Hub stage reacts when open.
    if (hubVisible()) {
      play("hubstar", hub.querySelector(".il-hub-star"), [
        { opacity: 0.14, transform: "scale(1)" },
        { opacity: clamp(0.14 + 0.35 * A, 0, 1), transform: "scale(" + Math.min(1.4, 1 + 0.1 * A).toFixed(3) + ")", offset: 0.14 },
        { opacity: 0.14, transform: "scale(1)" }
      ], { duration: dur * 1.3, easing: EASE_OUT });
      play("hubcover", document.getElementById("il-cover"), [
        { transform: "scale(1)" }, { transform: "scale(" + Math.min(1.2, 1 + 0.05 * A).toFixed(3) + ")", offset: 0.16 }, { transform: "scale(1)" }
      ], { duration: dur, easing: EASE_OUT });
    }

    var bigHit = hit.cinema != null ? !!hit.cinema : (tier === 3 || (preview && hit.energy == null) || isCinemaHit(hit));
    var graded = settings.cineMode === "graded";
    if (graded) {
      // Graded: the cinema layer on every kick and up, sized by strength
      // (kick: vignette, flare, player bounce; heavy: + flash, shockwave,
      // camera). Upgrades over the old version: the song's own biggest
      // hits always land as massive, ordinary hits never do (so the double
      // shockwave stays rare), and kicks less than 180 ms after the last
      // cinema hit skip it, so fast rolls don't strobe.
      if (!cine || level < 1) return;
      if (bigHit) level = 3;
      else if (level === 3) level = 2;
      if (level === 1 && !preview && now - lastCineAt < 180) return;
      if (level === 3) A = Math.max(A, clamp(0.85 * gain * 1.1, 0.05, 5));
      else if (level === 1) A *= 0.85;
    } else {
      // Biggest only: just the song's top hits (and drops) get the cinema
      // layer; everything else stops at the breath above.
      if (bigHit && !preview && tier !== 3 && now - lastCineAt < 300) bigHit = false;
      if (!cine || !bigHit) return;
      // Where this hit sits among the song's cinema hits: 0 = just made it,
      // 1 = the very biggest. The top half of them hit as "massive".
      var cut = hit.cinema != null || preview ? 0.7 : Math.min(song.cut, 0.999);
      var Eb = tier === 3 ? 1 : clamp((E - cut) / (1 - cut), 0, 1);
      level = tier === 3 || Eb >= 0.5 ? 3 : 2;
      A = Math.max(A, clamp((0.7 + 0.3 * Eb) * gain * 1.1, 0.05, 5));
    }
    lastCineAt = now;

    // ---- Cinematic Mode ----
    var vigBase = 0.35 * fxk;

    // 5. Exposure: edges crush.
    play("vignette", FX.vignette, [
      { opacity: vigBase },
      { opacity: clamp(vigBase + 0.5 * A * fxk, 0, 1), offset: 0.12 },
      { opacity: vigBase }
    ], { duration: dur * 1.3, easing: EASE_OUT });

    // 6. Anamorphic lens flare: width, height and brightness follow strength.
    var flareW = 0.35 + 0.65 * Math.min(1.5, A);
    play("flare", FX.flare, [
      { opacity: 0, transform: "scaleX(" + (flareW * 0.35).toFixed(3) + ") scaleY(.6)" },
      { opacity: clamp((0.25 + 0.7 * A) * fxk, 0, 1), transform: "scaleX(" + flareW.toFixed(3) + ") scaleY(" + Math.min(6, 0.7 + 1.1 * A).toFixed(2) + ")", offset: 0.1 },
      { opacity: 0, transform: "scaleX(" + (flareW * 1.15).toFixed(3) + ") scaleY(.4)" }
    ], { duration: dur * (1.2 + 0.6 * E), easing: EASE_OUT });

    // 7. Player capsule kick.
    var capsule = document.querySelector(".main-nowPlayingBar-container");
    if (capsule && !calm) {
      var kick = Math.min(14, (0.6 + 3.2 * A) * (tier === 3 ? 1.3 : 1));
      play("capsule", capsule, [
        { transform: "translate3d(0,0,0)" },
        { transform: "translate3d(0," + (-kick).toFixed(2) + "px,0)", offset: 0.16 },
        { transform: "translate3d(0," + (kick * 0.25).toFixed(2) + "px,0)", offset: 0.45 },
        { transform: "translate3d(0,0,0)" }
      ], { duration: 200 + 80 * E, easing: EASE_HIT });
    }


    // Graded: kicks stop here; heavy and up keep going.
    if (graded && level < 2) return;

    // 8. Flash.
    play("flash", FX.flash, [
      { opacity: 0 },
      { opacity: clamp((tier === 3 ? 0.75 : level === 3 ? 0.45 : 0.18 + 0.15 * A) * fxk * (0.6 + 0.4 * gain), 0, 0.95), offset: 0.08 },
      { opacity: 0 }
    ], { duration: dur * (tier === 3 ? 2 : level === 3 ? 1.4 : 1.1), easing: EASE_OUT });

    // 9. Star of David shockwave + flare core; massive hits ring twice.
    if (now - lastRingAt > 320 || level === 3) {
      lastRingAt = now;
      var ring = rings[ringFlip ^= 1];
      var reach = Math.min(4.2, (tier === 3 ? 2.6 : level === 3 ? 2.1 : 1.4 + 0.3 * Math.min(1, A)) * big);
      var spin = (ringFlip ? 1 : -1) * (tier === 3 ? 40 : level === 3 ? 28 : 16);
      play("ring" + ringFlip, ring, [
        { opacity: clamp((0.55 + 0.35 * A) * fxk, 0, 1), transform: "scale(.35) rotate(0deg)" },
        { opacity: 0, transform: "scale(" + reach.toFixed(2) + ") rotate(" + spin + "deg)" }
      ], { duration: tier === 3 ? 1100 : level === 3 ? 900 : 650, easing: EASE_OUT });
      play("core", FX["flare-core"], [
        { opacity: 0, transform: "scale(.4)" },
        { opacity: clamp((0.5 + 0.4 * A) * fxk, 0, 1), transform: "scale(" + Math.min(2.2, 0.8 + 0.3 * A).toFixed(2) + ")", offset: 0.1 },
        { opacity: 0, transform: "scale(1.6)" }
      ], { duration: 420 + 200 * E, easing: EASE_OUT });
      if (level === 3 && tier !== 3) {
        setTimeout(function () {
          var r2 = rings[ringFlip ^= 1];
          play("ring" + ringFlip, r2, [
            { opacity: clamp(0.5 * fxk, 0, 1), transform: "scale(.3) rotate(0deg)" },
            { opacity: 0, transform: "scale(" + Math.min(3.4, 1.7 * big).toFixed(2) + ") rotate(-20deg)" }
          ], { duration: 800, easing: EASE_OUT });
        }, 110);
      }
    }

    // 10. Camera push (whole client, compositor-only, very short).
    if (settings.camera && !calm) {
      var push = Math.min(0.08, (tier === 3 ? 0.03 : level === 3 ? 0.018 : 0.009) * (0.5 + 0.5 * gain) * fxk);
      var root = document.querySelector(".Root__top-container");
      play("camera", root, [
        { transform: "scale(1)" },
        { transform: "scale(" + (1 + push).toFixed(4) + ")", offset: 0.12 },
        { transform: "scale(" + (1 - push * 0.12).toFixed(4) + ")", offset: 0.45 },
        { transform: "scale(1)" }
      ], { duration: tier === 3 ? 620 : level === 3 ? 420 : 280, easing: EASE_HIT });
    }

    // 11. The drop: letterbox closes in, light sweeps across, the star rings twice.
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
        var r3 = rings[ringFlip ^= 1];
        play("ring" + ringFlip, r3, [
          { opacity: clamp(0.7 * fxk, 0, 1), transform: "scale(.3) rotate(0deg)" },
          { opacity: 0, transform: "scale(" + Math.min(4.2, 2.1 * big).toFixed(2) + ") rotate(-30deg)" }
        ], { duration: 1000, easing: EASE_OUT });
      }, 140);
    }
  }

  // Preview the whole ladder: light, kick, heavy, massive, 420 ms apart.
  function previewLadder() {
    [0.15, 0.5, 0.8, 0.97].forEach(function (e, k) {
      setTimeout(function () { cinema({ energy: e, power: e, length: 300, tier: e >= 0.7 ? 2 : 1, cinema: e >= 0.7 }, true); }, k * 420);
    });
  }

  /* ---------- Start / stop ---------- */

  var ready = false;
  var handlers = {
    song: function () { loadSong(); syncSpeed(); updateHub(); updateAmbient(); updateHero(); },
    playpause: function () {
      setTimeout(function () {
        syncSpeed();
        updateHub();
        updateHero();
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
    var guard = function (fn, name) {
      try { fn(); } catch (e) { console.warn("[israel] " + name + " failed:", e); }
    };
    guard(startV4, "tabs");
    guard(intro, "intro");
    var p = player();
    p.addEventListener("songchange", handlers.song);
    p.addEventListener("onplaypause", handlers.playpause);
    guard(loadSong, "loadSong");
    guard(updateHub, "hub");
    guard(updateAmbient, "ambient");
    guard(syncSpeed, "speed");
    guard(startSongLoop, "songLoop");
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

  /* ==========================================================================
     v4 · Command tabs, route identity and the Home feature hero
     ========================================================================== */

  var TAB_ICON = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    library: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16M8.5 4v16"/><path d="m13 5 4.2-1 3.3 15.6-4.2 1Z"/></svg>',
    liked: ICON.heart,
    queue: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h12M4 11h12M4 16h7"/><path d="m15 14 5 3-5 3Z" fill="currentColor"/></svg>',
    recent: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4.5h4.5"/><path d="M12 7.5V12l3 2"/></svg>',
    lyrics: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
    stage: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M14.5 4v16"/></svg>',
    cinema: '<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="14" stroke-linejoin="round">' + STAR_PATHS + "</g></svg>"
  };

  var TABS = [
    { id: "home", label: "Home", he: "בית" },
    { id: "search", label: "Search", he: "חיפוש" },
    { id: "library", label: "Library", he: "ספרייה" },
    { id: "liked", label: "Liked", he: "אהובים" },
    { id: "queue", label: "Queue", he: "תור" },
    { id: "recent", label: "Recent", he: "אחרונים" },
    { id: "lyrics", label: "Lyrics", he: "מילים" },
    { id: "stage", label: "Now Playing", he: "מתנגן" },
    { id: "cinema", label: "Cinema", he: "קולנוע" }
  ];

  var tabs = node("nav", "il-tabs");
  tabs.id = "il-tabs";
  tabs.setAttribute("aria-label", "Israel command tabs");
  tabs.innerHTML = '<span class="il-tabs-ink" aria-hidden="true"></span>' + TABS.map(function (t) {
    return '<button type="button" class="il-tab" data-tab="' + t.id + '" title="' + t.label + '" aria-label="' + t.label + '">' +
      '<span class="il-tab-icon">' + TAB_ICON[t.id] + '</span><span class="il-tab-label">' + t.label + "</span></button>";
  }).join("");
  var tabInk = tabs.querySelector(".il-tabs-ink");

  var history = function () { return sp()?.Platform?.History; };
  var pathname = function () {
    try { return history()?.location?.pathname || "/"; } catch (e) { return "/"; }
  };
  var q = function (sel) { return document.querySelector(sel); };

  // Spotify's own controls, found by stable test ids / labels, so a tab is
  // just a nicer way into the real feature.
  var native = {
    library: function () { return q('button[aria-label="Open Your Library"], button[aria-label="Collapse Your Library"]'); },
    queue: function () { return q('[data-testid="control-button-queue"]'); },
    lyrics: function () { return q('[data-testid="lyrics-button"]'); },
    stage: function () {
      return q('.main-nowPlayingBar-extraControls button[aria-label*="Now playing view" i], [data-testid="control-button-npv"]');
    }
  };

  // Spotify's right panel has two tabs, "Queue" and "Recently played";
  // these find them by position so they work in any language.
  function panelTabs() {
    var right = q(".Root__right-sidebar");
    if (!right || !right.querySelector('[aria-controls="queue-panel"], #queue-panel')) {
      var list = right && right.querySelector('[role="tablist"]');
      if (!list || !/queue|recent/i.test(list.textContent)) return null;
    }
    var all = right.querySelectorAll('[role="tablist"] [role="tab"]');
    return all.length >= 2 ? all : null;
  }
  function recentOpen() {
    var t = panelTabs();
    return !!t && t[1].getAttribute("aria-selected") === "true";
  }
  // Recent tab: opens the right panel on "Recently played"; again folds it.
  function toggleRecent() {
    if (recentOpen()) { native.queue()?.click(); return; }
    var t = panelTabs();
    if (t) { t[1].click(); return; }
    var btn = native.queue();
    if (!btn) { toast("Recently played is not available here"); return; }
    btn.click();
    var tries = 0;
    (function pick() {
      var t2 = panelTabs();
      if (t2) { t2[1].click(); setTimeout(syncTabs, 80); return; }
      if (++tries < 25) setTimeout(pick, 80);
    })();
  }

  function routeName(path) {
    var seg = (path || "/").split("/")[1] || "home";
    if (path.indexOf("/collection/tracks") === 0) return "liked";
    if (seg === "preferences" || seg === "settings") return "settings";
    if (seg === "collection") return "library";
    return seg;
  }

  function activeTabs() {
    var path = pathname(), r = routeName(path);
    var right = q(".Root__right-sidebar");
    var navW = q(".Root__nav-bar")?.getBoundingClientRect().width || 0;
    return {
      home: r === "home",
      search: r === "search",
      liked: r === "liked",
      lyrics: r === "lyrics",
      library: navW > 140,
      queue: !!panelTabs() && !recentOpen(),
      recent: recentOpen(),
      stage: !!right?.querySelector('[aria-label="Now playing view"]'),
      cinema: hubVisible()
    };
  }

  function syncTabs() {
    var act = activeTabs(), first = null;
    tabs.querySelectorAll(".il-tab").forEach(function (b) {
      var on = !!act[b.dataset.tab];
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-current", on ? "page" : "false");
      if (on && !first && ["home", "search", "liked", "lyrics"].indexOf(b.dataset.tab) >= 0) first = b;
    });
    // The ink follows the active page tab (panels light up on their own).
    if (first) {
      tabInk.style.opacity = "1";
      tabInk.style.width = first.offsetWidth + "px";
      tabInk.style.transform = "translateX(" + first.offsetLeft + "px)";
    } else tabInk.style.opacity = "0";
  }

  tabs.addEventListener("click", function (e) {
    var b = e.target.closest(".il-tab");
    if (!b) return;
    var id = b.dataset.tab;
    try {
      if (id === "home") history().push("/");
      else if (id === "search") history().push("/search");
      else if (id === "liked") history().push("/collection/tracks");
      else if (id === "cinema") toggleHub();
      else if (id === "recent") toggleRecent();
      else {
        var el = native[id] && native[id]();
        if (el) el.click(); else toast(b.title + " is not available here");
      }
    } catch (err) { toast("Navigation unavailable"); }
    setTimeout(syncTabs, 80);
    setTimeout(syncTabs, 400);
  });

  // Fit the tab bar between the left button cluster and the search capsule.
  function layoutTabs() {
    var leftEl = q(".main-globalNav-historyButtonsContainer");
    var searchEl = q(".main-globalNav-searchContainer");
    if (!leftEl || !searchEl) { tabs.style.visibility = "hidden"; return; }
    var left = leftEl.getBoundingClientRect().right + 14;
    var right = searchEl.getBoundingClientRect().left - 14;
    var avail = right - left;
    tabs.style.visibility = avail > 120 ? "visible" : "hidden";
    tabs.classList.remove("is-compact", "is-tiny");
    tabs.style.left = left + "px";
    tabs.style.maxWidth = Math.max(0, avail) + "px";
    if (tabs.scrollWidth > avail) tabs.classList.add("is-compact");
    if (tabs.scrollWidth > avail) tabs.classList.add("is-tiny");
    // Centre within the free space when there is room to spare.
    var spare = avail - tabs.offsetWidth;
    if (spare > 0) tabs.style.left = (left + spare / 2) + "px";
    syncTabs();
  }

  /* ---------- Route identity ---------- */

  var lastRoute = "";
  function onRoute() {
    var path = pathname(), r = routeName(path);
    if (r !== lastRoute) {
      lastRoute = r;
      document.documentElement.dataset.ilRoute = r;
    }
    layoutTabs();
    setTimeout(layoutTabs, 500);
    ensureHero();
  }

  /* ---------- Home feature hero ---------- */

  var hero = node("section", "il-hero");
  hero.id = "il-hero";
  hero.setAttribute("aria-label", "Now featuring");
  hero.innerHTML =
    '<div class="il-hero-bg"></div>' +
    '<div class="il-hero-copy">' +
      '<p class="il-hero-kicker"><span lang="he" dir="rtl" class="il-hero-he"></span><span class="il-hero-greet"></span></p>' +
      '<p class="il-hero-pre">Tonight\'s feature</p>' +
      '<h2 class="il-hero-title" data-hero="album" title="Open album">Nothing playing</h2>' +
      '<p class="il-hero-artist">Pick something and the screen lights up</p>' +
      '<div class="il-hero-actions">' +
        '<button type="button" class="il-hero-play" data-hero="play">' + ICON.starFilled + "<span>Play</span></button>" +
        '<button type="button" class="il-hero-btn" data-hero="artist">Artist</button>' +
        '<button type="button" class="il-hero-btn" data-hero="album">Album</button>' +
        '<button type="button" class="il-hero-btn" data-hero="cinema">' + ICON.star + " Cinema</button>" +
      "</div>" +
      '<p class="il-hero-stats"></p>' +
    "</div>" +
    '<div class="il-hero-poster" data-hero="play" role="button" tabindex="0" title="Play / pause"><img alt="" /><i></i></div>';

  function greeting() {
    var h = new Date().getHours();
    if (h < 5) return ["לילה טוב", "Good night"];
    if (h < 12) return ["בוקר טוב", "Good morning"];
    if (h < 17) return ["צהריים טובים", "Good afternoon"];
    if (h < 21) return ["ערב טוב", "Good evening"];
    return ["לילה טוב", "Good night"];
  }

  function updateHero() {
    if (!hero.isConnected) return;
    var item = player()?.data?.item;
    var g = greeting();
    hero.querySelector(".il-hero-he").textContent = g[0];
    hero.querySelector(".il-hero-greet").textContent = g[1];
    var url = coverUrl(item);
    hero.querySelector(".il-hero-title").textContent = item ? (item.name || item.metadata?.title || "Untitled") : "Nothing playing";
    hero.querySelector(".il-hero-artist").textContent = item
      ? ((item.artists || []).map(function (a) { return a.name; }).join(", ") || item.metadata?.artist_name || "")
      : "Pick something and the screen lights up";
    var img = hero.querySelector(".il-hero-poster img");
    if (url) { img.src = url; hero.querySelector(".il-hero-bg").style.backgroundImage = 'url("' + url.replace(/"/g, "%22") + '")'; }
    hero.classList.toggle("has-art", !!url);
    var playing = isPlaying();
    hero.classList.toggle("is-playing", playing);
    hero.querySelector('[data-hero="play"] span').textContent = playing ? "Pause" : "Play";
    var tiers = [0, 0, 0, 0];
    song.hits.forEach(function (h) { tiers[h.tier || 1]++; });
    var stats = [];
    if (song.hits.length) stats.push(song.hits.length + " bass hits", song.hits.filter(isCinemaHit).length + " cinema hits", tiers[3] + " drops");
    else stats.push(settings.bass ? "Bass map loads when playback starts" : "Bass sync is off");
    stats.push(settings.hardHit ? "Cinematic Mode on" : "Cinematic Mode off");
    hero.querySelector(".il-hero-stats").textContent = stats.join("  ·  ");
  }

  hero.addEventListener("click", function (e) {
    var b = e.target.closest("[data-hero]");
    if (!b) return;
    var item = player()?.data?.item;
    var id = function (uri) { return (uri || "").split(":").pop(); };
    switch (b.dataset.hero) {
      case "play": player()?.togglePlay?.(); setTimeout(updateHero, 120); break;
      case "artist": if (item?.artists?.[0]?.uri) history().push("/artist/" + id(item.artists[0].uri)); break;
      case "album":
        if (item?.album?.uri) history().push("/album/" + id(item.album.uri));
        else if (item?.uri) history().push("/track/" + id(item.uri));
        break;
      case "cinema": toggleHub(true); break;
    }
  });

  hero.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("il-hero-poster")) { e.preventDefault(); e.target.click(); }
  });

  // Keep the hero mounted at the top of Home; React may re-render that page.
  function ensureHero() {
    if (lastRoute !== "home") { if (hero.isConnected) hero.remove(); return; }
    var host = q('.Root__main-view main > div');
    if (!host) return;
    if (hero.parentElement !== host || host.firstElementChild !== hero) host.insertBefore(hero, host.firstElementChild);
    updateHero();
  }

  var mainObserver = null, unlisten = null, tabTimer = 0, resizeObs = null;
  var bootTimer = 0;
  function startV4() {
    onRoute();
    layoutTabs();
    // On a cold start Spotify paints the top bar and the main view after
    // the theme boots; keep trying until both are there.
    var tries = 0;
    clearInterval(bootTimer);
    bootTimer = setInterval(function () {
      tries++;
      attachMainObserver();
      observeBar();
      onRoute();
      if ((tabs.style.visibility === "visible" && (lastRoute !== "home" || hero.isConnected)) || tries > 40) clearInterval(bootTimer);
    }, 500);
    try { unlisten = history()?.listen?.(function () { setTimeout(onRoute, 30); }); } catch (e) { /* api changed */ }
    attachMainObserver();
    if (window.ResizeObserver) {
      resizeObs = new ResizeObserver(function () { layoutTabs(); });
    }
    observeBar();
    window.addEventListener("resize", layoutTabs);
    // Panel tabs (queue, lyrics, now playing, library) change from many places;
    // a light poll keeps their lights honest.
    tabTimer = setInterval(function () { if (appVisible && !document.hidden) { syncTabs(); if (hero.isConnected && !hero.classList.contains("has-art") && player()?.data?.item) updateHero(); } }, 900);
  }
  function observeBar() {
    if (!resizeObs) return;
    [q(".Root__globalNav"), q(".main-globalNav-searchContainer"), q(".main-globalNav-historyButtonsContainer"), q(".Root__nav-bar"), q(".Root__right-sidebar")].forEach(function (el) { if (el) resizeObs.observe(el); });
  }
  function attachMainObserver() {
    if (mainObserver) return;
    var mv = mainView();
    if (mv && window.MutationObserver) {
      var pending = false;
      mainObserver = new MutationObserver(function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () { pending = false; if (lastRoute === "home" && !hero.isConnected) ensureHero(); });
      });
      mainObserver.observe(mv, { childList: true, subtree: true });
    }
  }
  function stopV4() {
    try { unlisten && unlisten(); } catch (e) { /* gone */ }
    if (mainObserver) mainObserver.disconnect();
    mainObserver = null;
    if (resizeObs) resizeObs.disconnect();
    window.removeEventListener("resize", layoutTabs);
    clearInterval(tabTimer);
    clearInterval(bootTimer);
    [tabs, hero].forEach(function (n) { n.remove(); });
    delete document.documentElement.dataset.ilRoute;
  }

  /* ---------- Mount ---------- */

  document.body.insertBefore(stage, document.body.firstChild);
  [fx, tabs, help, hub, brand].forEach(function (n) { document.body.appendChild(n); });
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
    version: "4.6.1-cinema",
    settings: settings,
    SCHEMES: SCHEMES,
    bassMap: bassMap,
    toggle: activate,
    hub: function (open) { toggleHub(open); },
    status: function () {
      var tiers = [0, 0, 0, 0];
      song.hits.forEach(function (h) { tiers[h.tier || 1]++; });
      return Object.assign({}, settings, {
        version: "4.6.1-cinema",
        hits: song.hits.length,
        kicks: tiers[1], heavy: tiers[2], drops: tiers[3],
        cinemaHits: song.hits.filter(isCinemaHit).length, cinemaCut: song.cut, cineMode: settings.cineMode,
        levels: song.hits.reduce(function (acc, h) { acc[LEVELS[h.level || 0]]++; return acc; }, { light: 0, kick: 0, heavy: 0, massive: 0 }),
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
    testImpact: function () { previewLadder(); },
    setCinemaMode: function (id) { setCineMode(id, true); return settings.cineMode; },
    testHit: function (energy, big) { cinema({ energy: energy, power: energy, length: 300, cinema: big != null ? !!big : energy >= 0.7 }, true); },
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
      stopV4();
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
