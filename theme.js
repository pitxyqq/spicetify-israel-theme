/* Israel Custom — custom interface layer
 *
 * This is not just a colour patch. It builds real UI inside Spotify:
 *   - the Israel Hub: a custom dashboard with working transport, waveform
 *     visualizer, live theme sliders, palette swatches and quick navigation
 *   - the star button in the top bar (the only way to open the hub) and a brand chip
 *   - keyboard shortcuts, toasts and a context-menu entry
 *   - the startup intro and bass-reactive animation across the whole client
 *
 * All of it is local to the theme folder. Waveform data is read from Spotify's
 * own metadata extension; nothing changes playlists, likes or account data
 * except where a control is explicitly a transport button (play, skip, seek,
 * shuffle, repeat, volume, like).
 */
(function israelTheme() {
  "use strict";

  // A previous copy (hot apply, CDN duplicate) gets a clean teardown first.
  if (window.israelGold && typeof window.israelGold.destroy === "function") {
    window.israelGold.destroy();
  }

  var STORE = "israel-custom:settings:v1";
  var DEFAULTS = {
    intro: true,        // star draws itself when Spotify starts
    star: true,         // star visible in the main view
    spin: true,         // star rotates slowly
    bass: true,         // slam on bass hits
    hardHit: false,     // amplify bass flashes, star glow and player impact
    viz: true,          // waveform bars inside the hub
    pausedSpeed: 0.2,   // spin speed while paused (1 = full)
    scheme: "blue",     // blue | gold | ivory
    starOpacity: 0.18,  // 0..1
    starSize: 66,       // vmin
    spinTime: 54,       // seconds per turn
    strict: 0.5,        // 0.35 = more bass hits, 0.65 = only the heaviest
    punch: 0.22,        // how far the star jumps on a full hit
    offsetMs: 0         // raise if hits look early (Bluetooth), lower if late
  };

  var SCHEMES = [
    { id: "blue",  label: "Flag Blue", accent: "#3c7df0", bright: "#a9ceff", ink: "#020a1c" },
    { id: "gold",  label: "Jerusalem Gold", accent: "#e8b923", bright: "#ffd54a", ink: "#171003" },
    { id: "ivory", label: "Desert Ivory", accent: "#e6dcc4", bright: "#fff6df", ink: "#1c1811" }
  ];

  var ICON = {
    star: '<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="12"><path d="M0-80 69.3 40H-69.3Z"/><path d="M0 80 69.3-40H-69.3Z"/></g></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    palette: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/></svg>',
    bass: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h2l2-7 3 14 3-11 2 7 2-4 2 1h4"/></svg>',
    spin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 3.5V9H15"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.7" r="1.1" fill="currentColor" stroke="none"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 5 9 12l10 7Z" fill="currentColor" stroke="none"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5l10 7L5 19Z" fill="currentColor" stroke="none"/></svg>',
    starFilled: '<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M0-80 69.3 40H-69.3Z"/><path d="M0 80 69.3-40H-69.3Z"/></g></svg>',
    shuffle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c5 0 6 12 12 12h3M18 4l3 3-3 3M3 18h3c2 0 3-2 4-4M14 9c1-2 2-3 4-3h3M18 16l3 2-3 2"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V7a3 3 0 0 1 3-3h12l-3-3M20 15v2a3 3 0 0 1-3 3H5l3 3"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-4.8-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.2-8 10-8 10Z"/></svg>',
    volume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 1 0-5.7-5.7L11.5 6.8M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1.5-1.5"/></svg>'
  };

  var sp = function () { return typeof window.Spicetify !== "undefined" ? window.Spicetify : null; };
  var player = function () { return sp()?.Player || null; };
  var isPlaying = function () {
    try { return !!player()?.isPlaying?.(); } catch { return false; }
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

  /* ---------- Settings ---------- */

  function load() {
    try {
      var raw = sp()?.LocalStorage?.get(STORE) || window.localStorage.getItem(STORE);
      return Object.assign({}, DEFAULTS, raw ? JSON.parse(raw) : {});
    } catch {
      return Object.assign({}, DEFAULTS);
    }
  }

  var settings = load();

  function save() {
    var raw = JSON.stringify(settings);
    try { sp()?.LocalStorage?.set(STORE, raw); } catch { /* storage disabled */ }
    try { window.localStorage.setItem(STORE, raw); } catch { /* private mode */ }
  }

  function node(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function toast(text) {
    var t = node("div", "il-toast", text);
    t.setAttribute("role", "status");
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("is-in"); });
    setTimeout(function () {
      t.classList.remove("is-in");
      setTimeout(function () { t.remove(); }, 320);
    }, 1900);
  }

  function currentScheme() {
    return SCHEMES.find(function (s) { return s.id === settings.scheme; }) || SCHEMES[0];
  }

  /* ---------- Brand chip ---------- */
  // Decoration only. It turns into a clickable fallback opener (see ensureOpener)
  // when the star button in Spotify's top bar cannot be found.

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

  var toggleHTML = [
    { key: "star", label: "Star of David" },
    { key: "bass", label: "Bass hits" },
    { key: "spin", label: "Star spin" },
    { key: "viz",  label: "Visualizer" },
    { key: "hardHit", label: "Hard Hit Mode", detail: "BASS IMPACT · LIGHT + SHAKE" }
  ].map(function (t) {
    var label = t.detail
      ? '<span class="il-toggle-copy"><strong>' + t.label + '</strong><small>' + t.detail + '</small></span>'
      : "<span>" + t.label + "</span>";
    return '<button class="il-toggle' + (t.key === "hardHit" ? " il-toggle-hard-hit" : "") + '" data-toggle="' + t.key + '" aria-label="' + t.label + '" aria-pressed="false">' +
      label + '<i></i></button>';
  }).join("");

  var RANGES = [
    { key: "starOpacity", label: "Star opacity", min: 0, max: 1, step: 0.05, fmt: function (v) { return Math.round(v * 100) + "%"; } },
    { key: "starSize",    label: "Star size",    min: 30, max: 120, step: 1, fmt: function (v) { return v + "vmin"; } },
    { key: "spinTime",    label: "Spin time",    min: 8, max: 90, step: 1, fmt: function (v) { return v + "s"; } },
    { key: "strict",      label: "Bass filter",  min: 0.3, max: 0.7, step: 0.05, fmt: function (v) { return v.toFixed(2); } },
    { key: "punch",       label: "Hit strength", min: 0, max: 0.5, step: 0.02, fmt: function (v) { return Math.round(v * 100) + "%"; } },
    { key: "offsetMs",    label: "Hit offset",   min: -300, max: 300, step: 20, fmt: function (v) { return v + "ms"; } }
  ];

  var sliderHTML = RANGES.map(function (r) {
    return '<label class="il-slider"><span>' + r.label + ' <em data-val="' + r.key + '"></em></span>' +
      '<input type="range" data-setting="' + r.key + '" min="' + r.min + '" max="' + r.max + '" step="' + r.step + '" aria-label="' + r.label + '" /></label>';
  }).join("");

  var linksHTML = [
    { path: "/", label: "Home" },
    { path: "/search", label: "Search" },
    { path: "/collection/tracks", label: "Liked Songs" }
  ].map(function (l) {
    return '<button class="il-link" data-nav="' + l.path + '">' + l.label + "</button>";
  }).join("") + '<button class="il-link" data-hub="copy">' + ICON.link + " Copy track link</button>";

  hub.innerHTML =
    '<section class="il-hub-panel" role="dialog" aria-modal="true" aria-label="Israel Hub">' +
      '<header class="il-hub-head">' +
        '<span class="il-hub-mark">' + ICON.star + "</span>" +
        "<div><h2>Israel Hub</h2><p>Israel Custom · your listening command center</p></div>" +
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
          "<h4>Visual identity</h4>" +
          '<div class="il-swatches">' + swatchHTML + "</div>" +
          "<h4>Atmosphere</h4>" +
          '<div class="il-hub-toggles">' + toggleHTML + "</div>" +
          "<h4>Star dynamics</h4>" +
          '<div class="il-sliders">' + sliderHTML + "</div>" +
          "<h4>Navigate</h4>" +
          '<div class="il-hub-links">' + linksHTML + "</div>" +
          '<p class="il-hub-note">Transport buttons use Spotify normally. Everything else is theme-only.</p>' +
        "</div>" +
      "</div>" +
      "<footer class=\"il-hub-foot\">Alt+I star · Alt+P palette · Alt+B bass · Alt+Shift+B HARD HIT · Alt+S spin · Alt+H help · Ctrl+Alt+←/→ seek · Ctrl+Alt+↑/↓ volume</footer>" +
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
      title.textContent = item.name || "Untitled";
      artist.textContent = (item.artists || []).map(function (a) { return a.name; }).join(", ") || "Unknown artist";
      var img = (item.album?.images || item.images || [])[0]?.url;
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
    var t = e.target.closest("button");
    if (!t) return;
    if (t === hub) { toggleHub(false); return; }

    var pal = t.dataset.palette;
    if (pal) {
      settings.scheme = pal;
      save(); applySettings();
      toast(currentScheme().label + " palette");
      return;
    }
    var tg = t.dataset.toggle;
    if (tg) { activate(tg); return; }

    var nav2 = t.dataset.nav;
    if (nav2) {
      try { sp()?.Platform?.History?.push(nav2); toggleHub(false); }
      catch { toast("Navigation unavailable"); }
      return;
    }

    switch (t.dataset.hub) {
      case "close": toggleHub(false); break;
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
          } catch { toast("Could not copy link"); }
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
      var v = Number(input.value) / 100;
      player()?.setVolume?.(v);
      var label = document.getElementById("il-volval");
      if (label) label.textContent = input.value + "%";
    } else if (input.dataset.setting) {
      settings[input.dataset.setting] = Number(input.value);
      save(); applySettings();
    }
  });

  hub.addEventListener("click", function (e) {
    if (e.target === hub) toggleHub(false);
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
      if (label) label.textContent = r.fmt(settings[r.key]);
    });
  }

  /* ---------- Waveform visualizer ---------- */

  var WAVEFORM = 237; // Spotify metadata extension id for the 3-band waveform
  var waves = new Map();     // uri -> Promise<wave|null>
  var waveCache = new Map(); // uri -> resolved wave
  var maps = new Map();      // uri -> Promise<{hits}>

  function metadata() {
    try { return sp()?.Platform?.Registry?.resolve(Symbol.for("MetadataExtensions")); }
    catch { return null; }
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
      } catch { /* try again */ }
    }
    return null;
  }

  function waveFor(uri) {
    if (!waves.has(uri)) {
      if (waves.size > 30) { var old = waves.keys().next().value; waves.delete(old); waveCache.delete(old); }
      var request = readWave(uri).then(function (w) {
        if (w) waveCache.set(uri, w);
        else {
          // A temporary missing registry/metadata response must never become
          // a permanent cached failure for this track.
          waves.delete(uri);
        }
        return w;
      }, function () {
        waves.delete(uri);
        return null;
      });
      waves.set(uri, request);
    }
    return waves.get(uri);
  }

  var vizVals = new Array(48).fill(0);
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
    var barW = cssW / vizVals.length;
    ctx.fillStyle = vizAccent;
    // Canvas shadows force an expensive blur pass for every bar on every frame.
    // The bright fill and alpha already give the waveform enough contrast.
    ctx.shadowBlur = 0;

    vizVals.forEach(function (_, j) {
      var band = bands[Math.floor(j / (vizVals.length / 3))] || wave.lows;
      var at = Math.min(band.length - 1, idx + ((j * 7) % 11));
      var target = Math.max(0, Math.min(1, band[at] || 0));
      vizVals[j] += (target - vizVals[j]) * 0.28;
      var h = Math.max(2, vizVals[j] * cssH * (settings.hardHit ? 0.9 : 0.68));
      ctx.globalAlpha = settings.hardHit ? 0.48 + 0.52 * vizVals[j] : 0.28 + 0.72 * vizVals[j];
      ctx.fillRect(j * barW + 1, cssH - h, Math.max(1, barW - 2), h);
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  // Animation loops only run while the app is visible and their UI is needed.
  var appVisible = !document.hidden;
  if (!appVisible) document.documentElement.dataset.ilAppHidden = "true";
  var hubRaf = 0, lastHubTick = 0, lastHubDraw = 0;
  function hubFrame(ts) {
    hubRaf = 0;
    if (!appVisible || document.hidden || !hubVisible()) return;
    if (ts - lastHubDraw >= 1000 / 30) {
      drawViz();
      lastHubDraw = ts;
    }
    if (ts - lastHubTick >= 120) {
      lastHubTick = ts;
      var p = player();
      if (p) {
        var dur = safeCall(p, "getDuration", 0), pos = safeProgress();
        var seek = document.getElementById("il-seek");
        var elapsed = document.getElementById("il-elapsed");
        var total = document.getElementById("il-total");
        var vol = document.getElementById("il-volume");
        if (seek) seek.value = dur ? Math.round((pos / dur) * 1000) : 0;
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
    if (!hubRaf && appVisible && !document.hidden && hubVisible()) {
      hubRaf = requestAnimationFrame(hubFrame);
    }
  }
  function stopHubLoop() {
    if (hubRaf) cancelAnimationFrame(hubRaf);
    hubRaf = 0;
  }

  /* ---------- Interaction ---------- */

  function activate(key) {
    switch (key) {
      case "star": settings.star = !settings.star; toast(settings.star ? "Star of David on" : "Star of David off"); break;
      case "bass":
        settings.bass = !settings.bass;
        if (!settings.bass) {
          song = { uri: song.uri, hits: [] };
          index = -1;
          stopSongLoop();
          clearSongRetry();
        } else loadSong(true);
        toast(settings.bass ? "Bass hits on" : "Bass hits off");
        break;
      case "hardHit":
        settings.hardHit = !settings.hardHit;
        toast(settings.hardHit ? "HARD HIT MODE · MAX POWER" : "Hard Hit Mode off");
        break;
      case "spin": settings.spin = !settings.spin; toast(settings.spin ? "Star spinning" : "Star held still"); break;
      case "viz": settings.viz = !settings.viz; toast(settings.viz ? "Visualizer on" : "Visualizer off"); break;
      case "scheme": {
        var i = SCHEMES.findIndex(function (s) { return s.id === settings.scheme; });
        settings.scheme = SCHEMES[(i + 1) % SCHEMES.length].id;
        toast(currentScheme().label + " palette");
        break;
      }
      case "info": toggleHelp(); return;
      default: return;
    }
    save();
    applySettings();
  }

  function onKey(e) {
    if (e.ctrlKey && e.altKey && !e.metaKey && !e.shiftKey && player()) {
      var step = e.key === "ArrowRight" || e.key === "ArrowLeft";
      var volKey = e.key === "ArrowUp" || e.key === "ArrowDown";
      if (step) {
        e.preventDefault();
        var delta = e.key === "ArrowRight" ? 10000 : -10000;
        player()?.seek?.(Math.max(0, safeProgress() + delta));
        return;
      }
      if (volKey) {
        e.preventDefault();
        var level = safeCall(player(), "getVolume", 0.5);
        player()?.setVolume?.(Math.min(1, Math.max(0, level + (e.key === "ArrowUp" ? 0.1 : -0.1))));
        return;
      }
    }
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "b") {
      e.preventDefault();
      activate("hardHit");
      return;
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
        "<div><h2>Israel Custom</h2><p>A whole custom layer on top of Spotify.</p></div>" +
        '<button class="il-card-close" type="button" data-il-close aria-label="Close">' + ICON.close + "</button></header>" +
      '<div class="il-card-grid">' +
        "<div><kbd>Alt</kbd>+<kbd>I</kbd><span>Star of David</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>P</kbd><span>Palette</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>B</kbd><span>Bass hits</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd><span>Hard Hit Mode</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>S</kbd><span>Star spin</span></div>" +
        "<div><kbd>Alt</kbd>+<kbd>H</kbd><span>This panel</span></div>" +
        "<div><kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>←→</kbd><span>Seek 10s</span></div>" +
        "<div><kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>↑↓</kbd><span>Volume</span></div>" +
      "</div>" +
      '<p class="il-card-note">The star in the top bar opens the hub, which has its own transport, visualizer, palette swatches and live sliders. Hard Hit Mode adds a brief, subtle whole-interface shake, synchronized edge-light pulses and a stronger Star of David flash on bass hits. Palettes: Gold · Blue · Ivory.</p>' +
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
    // Let CSS own the continuous rotation. Updating Web Animations objects
    // directly was fragile for pseudo-elements on some Spotify/Chromium builds.
    var rate = isPlaying() ? 1 : Math.max(0.05, Number(settings.pausedSpeed) || 0.2);
    var duration = Math.max(1, Number(settings.spinTime) || 54) / rate;
    document.documentElement.style.setProperty("--il-spin-duration", duration + "s");
  }

  function applySettings() {
    var r = document.documentElement;
    r.dataset.ilScheme = settings.scheme;
    r.dataset.ilStar = settings.star ? "on" : "off";
    r.dataset.ilSpin = settings.spin ? "on" : "off";
    r.dataset.ilViz = settings.viz ? "on" : "off";
    r.dataset.ilHardHit = settings.hardHit ? "on" : "off";
    r.style.setProperty("--il-star-opacity", String(settings.starOpacity));
    r.style.setProperty("--il-star-size", settings.starSize + "vmin");
    r.style.setProperty("--il-spin-time", settings.spinTime + "s");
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

  /* ---------- Startup intro ---------- */

  function intro() {
    if (!settings.intro) return;
    if (document.getElementById("il-intro")) return;
    var overlay = node("div");
    overlay.id = "il-intro";
    overlay.innerHTML =
      '<svg viewBox="-100 -100 200 200" fill="none">' +
        '<path pathLength="1" d="M0-80 69.3 40H-69.3Z"/><path pathLength="1" d="M0 80 69.3-40H-69.3Z"/>' +
      "</svg>";
    document.body.appendChild(overlay);
    setTimeout(function () { overlay.remove(); }, 2600);
  }

  /* ---------- Bass hits ---------- */

  function bassMap(wave) {
    var w = wave.sampleWindowSizeMs, n = wave.lows.length;
    var span = Math.max(1, Math.round(60 / w));
    var near = Math.max(1, Math.round(70 / w));
    var hold = Math.max(0, Math.round(20 / w) - 1);

    var scaled = function (band) {
      var top = Array.from(band).sort(function (a, b) { return a - b; })[Math.floor(n * 0.995)] || 1;
      return Array.from(band, function (v, i) {
        for (var j = Math.max(0, i - hold); j < i; j++) v = Math.max(v, band[j]);
        return Math.min(1, Math.max(0, v / top));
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
      var power = Math.min(1, Math.max(0.25, 0.25 + 0.75 * (weight - 0.5) / 0.55));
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
    return hits;
  }

  function mapSong(uri) {
    if (!maps.has(uri)) {
      if (maps.size > 30) maps.delete(maps.keys().next().value);
      var mapped = waveFor(uri).then(function (wave) {
        if (!wave) {
          maps.delete(uri);
          return { hits: [], available: false };
        }
        if (wave.sampleWindowSizeMs > 130) {
          return { hits: [], available: true };
        }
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
      // Retry the same track after transient metadata-extension failures.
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
    // Keep a frame queued only during active playback with mapped bass hits.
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
    slam(lastHit);
  }

  var running = [];
  function playAnimation(el, frames, options) {
    if (!el || typeof el.animate !== "function") return null;
    try {
      var animation = el.animate(frames, Object.assign({ fill: "none" }, options || {}));
      running.push(animation);
      animation.onfinish = function () {
        running = running.filter(function (item) { return item !== animation; });
      };
      animation.oncancel = function () {
        running = running.filter(function (item) { return item !== animation; });
      };
      return animation;
    } catch { return null; }
  }

  function slam(hit) {
    // Replace only this theme's previous hit effects. The CSS il-spin animation
    // is not in this list, so bass pulses can never cancel the star's rotation.
    running.forEach(function (a) { try { a.cancel(); } catch { /* already finished */ } });
    running = [];

    var hard = !!settings.hardHit;
    var power = Math.max(0.35, Math.min(1.45, hit.power || 0.6));
    var duration = Math.max(190, Math.min(420, (hit.length || 220) * (hard ? 1.18 : 0.9)));
    var ease = "cubic-bezier(.16,.72,.24,1)";
    var main = mainView();

    // Beat-reactive main Star of David: animate its independent scale + opacity
    // properties. Its transform remains dedicated to continuous CSS rotation.
    if (main && settings.star) {
      var rest = hard
        ? Math.min(0.55, settings.starOpacity * 0.4 + 0.12)
        : Math.max(0.035, settings.starOpacity * 0.32);
      var peak = Math.min(hard ? 1.0 : 0.7, rest + (hard ? 0.6 : 0.35) * power);
      var scale = hard ? 1 + 0.45 * power : 1 + 0.22 * power;
      playAnimation(main, [
        { opacity: rest, scale: 1 },
        { opacity: peak, scale: scale, offset: 0.13 },
        { opacity: rest + (peak - rest) * 0.18, scale: 1.012 },
        { opacity: rest, scale: 1 }
      ], { duration: duration, easing: ease, pseudoElement: "::before", composite: "replace" });
    }

    // Strong thump on navigation and player dock, like the original edition.
    var thump = [{ scale: "1 " + (1 + 1.4 * power) }, { scale: "1 1" }];
    playAnimation(document.querySelector(".Root__globalNav"), thump, { duration: duration, pseudoElement: "::after" });
    playAnimation(document.querySelector(".Root__nav-bar"), thump, { duration: duration, pseudoElement: "::before" });
    playAnimation(document.querySelector(".Root__now-playing-bar"), thump, { duration: duration, pseudoElement: "::before" });
    playAnimation(document.querySelector(".Root__now-playing-bar"), [
      { opacity: 0.35 + 0.5 * power }, { opacity: 0.12 }
    ], { duration: duration, pseudoElement: "::after" });
    playAnimation(document.querySelector('[data-testid="control-button-playpause"]'),
      [{ scale: 1 + 0.14 * power }, { scale: 1 }], { duration: duration });

    // A synchronized pulse on the Hub's own large star, without filter blur.
    var hubStar = hub.querySelector(".il-hub-star");
    if (hard && hubStar && hubVisible()) {
      playAnimation(hubStar, [
        { scale: 1, opacity: 0.14 },
        { scale: 1.08, opacity: 0.34, offset: 0.14 },
        { scale: 1.025, opacity: 0.2, offset: 0.55 },
        { scale: 1, opacity: 0.14 }
      ], { duration: duration, easing: ease, composite: "replace" });
    }

    // The full fixed player dock gets a clearly visible but restrained double
    // kick. Hard Hit is an explicit opt-in; even with OS reduced-motion enabled
    // we retain a minimal 1px feedback rather than silently disabling the hit.
    var playerBar = document.querySelector(".Root__now-playing-bar");
    if (hard && playerBar) {
      var reduceMotion = false;
      try { reduceMotion = !!window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* unavailable */ }
      var kick = reduceMotion ? 1.0 : Math.min(3.0, 1.65 + power * 0.9);
      var side = reduceMotion ? 0.35 : Math.min(1.25, 0.35 + power * 0.55);
      playAnimation(playerBar, [
        { transform: "translate3d(0,0,0)" },
        { transform: "translate3d(0," + (-kick).toFixed(2) + "px,0)", offset: 0.16 },
        { transform: "translate3d(" + side.toFixed(2) + "px," + (kick * 0.22).toFixed(2) + "px,0)", offset: 0.34 },
        { transform: "translate3d(" + (-side * 0.72).toFixed(2) + "px,0,0)", offset: 0.56 },
        { transform: "translate3d(0,0,0)" }
      ], { duration: reduceMotion ? 150 : 205, easing: ease, composite: "replace" });

      // Flash the dock's existing light overlay by opacity only; no animated
      // box-shadow/filter and no layout reads.
      playAnimation(playerBar, [
        { opacity: 0.10 },
        { opacity: 0.34, offset: 0.16 },
        { opacity: 0.16, offset: 0.54 },
        { opacity: 0.10 }
      ], { duration: duration, easing: ease, pseudoElement: "::after", composite: "replace" });
    }

    // The playing Star button in the dock also receives a compact light pulse.
    if (hard) {
      var playButton = document.querySelector('.Root__now-playing-bar [data-testid="control-button-playpause"][aria-label="Pause"], .Root__now-playing-bar button[aria-label="Pause"]');
      if (playButton) {
        playAnimation(playButton, [
          { scale: 1, opacity: 1 },
          { scale: 1.13, opacity: 1, offset: 0.16 },
          { scale: 1.025, opacity: 0.94, offset: 0.58 },
          { scale: 1, opacity: 1 }
        ], { duration: Math.min(320, duration), easing: ease, composite: "replace" });
      }
    }

    // Artwork gets a small lift only while the Hub is open (never the whole page).
    var cover = hard && hubVisible() ? document.getElementById("il-cover") : null;
    if (cover) {
      playAnimation(cover, [
        { scale: 1 },
        { scale: 1.035, offset: 0.16 },
        { scale: 1 }
      ], { duration: duration, easing: ease, composite: "replace" });
    }
  }

  /* ---------- Start / stop ---------- */

  var ready = false;
  var handlers = {
    song: function () { loadSong(); syncSpeed(); updateHub(); },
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
      // Discard any half-finished flash while hidden so it never bursts on restore.
      running.forEach(function (a) { try { a.cancel(); } catch { /* already finished */ } });
      running = [];
      return;
    }
    delete root.dataset.ilAppHidden;
    syncSpeed();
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
    syncSpeed();
    startSongLoop();
  }

  function waitForPlayer() {
    if (!ready && player()?.addEventListener && mainView()) start();
    else if (!ready) setTimeout(waitForPlayer, 200);
  }

  /* ---------- Native extras ---------- */

  var menuItems = [], topItem = null, openerTimers = [];
  try {
    var Item = sp()?.ContextMenu?.Item;
    if (Item) {
      var starItem = new Item("Toggle Israel star", function () { activate("star"); }, function () { return true; }, ICON.star);
      starItem.register();
      menuItems = [starItem];
    }
  } catch { /* context menu API changed */ }

  // The star button in Spotify's top bar is the only thing that opens the hub.
  try {
    var TopButton = sp()?.Topbar?.Button;
    if (TopButton) {
      topItem = new TopButton("Israel Hub", ICON.star, function () { toggleHub(); });
      if (topItem.register) topItem.register();
    }
  } catch { /* topbar API changed */ }

  // Safety net: if the top-bar star never shows up, the brand chip becomes the
  // opener so the hub can never be unreachable. With the star present the chip stays decoration.
  function ensureOpener() {
    var present = !!document.querySelector('button[title="Israel Hub"]') || !!topItem?.element?.isConnected;
    brand.classList.toggle("is-opener", !present);
    brand.tabIndex = present ? -1 : 0;
    brand.setAttribute("aria-hidden", present ? "true" : "false");
    if (present) brand.removeAttribute("title"); else brand.title = "Open Israel Hub";
  }
  [3000, 9000, 20000].forEach(function (ms) { openerTimers.push(setTimeout(ensureOpener, ms)); });

  /* ---------- Mount ---------- */

  [help, hub, brand].forEach(function (n) { document.body.appendChild(n); });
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
    settings: settings,
    SCHEMES: SCHEMES,
    bassMap: bassMap,
    toggle: activate,
    hub: function (open) { toggleHub(open); },
    status: function () {
      return Object.assign({}, settings, {
        hits: song.hits.length,
        hub: hubVisible(),
        track: song.uri,
        playing: isPlaying(),
        ready: ready,
        appVisible: appVisible && !document.hidden,
        metadataAvailable: !!metadata(),
        waveAvailable: waveCache.has(song.uri),
        starTargetFound: !!mainView(),
        starAnimation: mainView() ? getComputedStyle(mainView(), "::before").animationName : "no-main-view",
        starPlayState: mainView() ? getComputedStyle(mainView(), "::before").animationPlayState : "no-main-view",
        playerBarFound: !!document.querySelector(".Root__now-playing-bar")
      });
    },
    testImpact: function () { slam({ power: 1, length: 260 }); },
    retryBass: function () { loadSong(true); },
    destroy: function () {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("freeze", onFreeze);
      document.removeEventListener("resume", onResume);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      running.forEach(function (a) { a.cancel(); });
      running = [];
      cancelAnimationFrame(songRaf);
      cancelAnimationFrame(hubRaf);
      clearSongRetry();
      openerTimers.forEach(clearTimeout);
      [help, hub, brand, document.getElementById("il-intro")].forEach(function (n) { if (n) n.remove(); });
      document.body.classList.remove("il-help-open", "il-hub-open");
      try { menuItems.forEach(function (m) { m?.deregister?.(); }); } catch { /* unavailable */ }
      try { topItem?.deregister?.(); } catch { /* unavailable */ }
      try {
        if (ready) {
          player()?.removeEventListener?.("songchange", handlers.song);
          player()?.removeEventListener?.("onplaypause", handlers.playpause);
        }
      } catch { /* unavailable */ }
      ready = false;
    }
  };
})();
