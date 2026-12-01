// Susejing GTA FM v1.1.0
// Radios de la saga GTA como música nativa de Kino (apiVersion 8).
// Catálogo: GTATunes. Reproducción: /api/{game}/play cuando el host sirve audio.

const API = "https://gtatunes.net";
const UA = "SusejingGTAFM/1.1";

const API_GAMES = [
  { id: "sa", name: "San Andreas", play: "sa", artist: "GTA San Andreas" },
  { id: "vc", name: "Vice City", play: "vc", artist: "GTA Vice City" },
  { id: "iii", name: "GTA III", play: "iii", artist: "GTA III" },
  { id: "iv", name: "GTA IV", play: "iv", artist: "GTA IV" },
];

const GTA_V = {
  id: "v",
  name: "GTA V",
  artist: "GTA V",
  stations: [
    { key: "los-santos-rock-radio", name: "Los Santos Rock Radio" },
    { key: "non-stop-pop-fm", name: "Non-Stop Pop FM" },
    { key: "radio-los-santos", name: "Radio Los Santos" },
    { key: "channel-x", name: "Channel X" },
    { key: "wctr", name: "WCTR" },
    { key: "rebel-radio", name: "Rebel Radio" },
    { key: "soulwax-fm", name: "Soulwax FM" },
    { key: "east-los-fm", name: "East Los FM" },
    { key: "west-coast-classics", name: "West Coast Classics" },
    { key: "blaine-county-radio", name: "Blaine County Radio" },
    { key: "the-blue-ark", name: "The Blue Ark" },
    { key: "worldwide-fm", name: "Worldwide FM" },
    { key: "flylo-fm", name: "FlyLo FM" },
    { key: "the-lowdown-91-1", name: "The Lowdown 91.1" },
    { key: "radio-mirror-park", name: "Radio Mirror Park" },
    { key: "space-103-2", name: "Space 103.2" },
    { key: "vinewood-boulevard-radio", name: "Vinewood Boulevard Radio" },
    { key: "the-lab", name: "The Lab" },
    { key: "blonded-los-santos", name: "Blonded Los Santos" },
    { key: "los-santos-underground-radio", name: "Los Santos Underground Radio" },
    { key: "i-fruit-radio", name: "iFruit Radio" },
    { key: "kult-fm", name: "Kult FM" },
    { key: "the-romance-fm", name: "The Romance FM" },
    { key: "motomami-los-santos", name: "MOTOMAMI Los Santos" },
  ],
};

function isEs() {
  return String(kino.lang || "es").toLowerCase().indexOf("en") !== 0;
}

function t(key, vars) {
  const es = {
    unavailable: "La emisora no responde ahora. Prueba otra o inténtalo más tarde.",
    noAudio: "Esta emisora no tiene pistas reproducibles en el servidor ahora.",
    gone: "Esta pista ya no está disponible.",
    row_sa: "San Andreas",
    row_vc: "Vice City",
    row_iii: "GTA III",
    row_iv: "GTA IV",
    row_v: "GTA V",
    tab_games: "Juegos",
    track: "Pista {n}",
    stationOnly: "Escucha en la web (sin stream directo)",
    openWeb: "Abrir GTA FM en el navegador",
  };
  const en = {
    unavailable: "The station isn't answering right now. Try another or come back later.",
    noAudio: "This station has no playable tracks on the server right now.",
    gone: "This track is no longer available.",
    row_sa: "San Andreas",
    row_vc: "Vice City",
    row_iii: "GTA III",
    row_iv: "GTA IV",
    row_v: "GTA V",
    tab_games: "Games",
    track: "Track {n}",
    stationOnly: "Listen on the web (no direct stream)",
    openWeb: "Open GTA FM in the browser",
  };
  let s = (isEs() ? es : en)[key] || key;
  if (vars) {
    for (const k of Object.keys(vars)) s = s.replace("{" + k + "}", String(vars[k]));
  }
  return s;
}

async function apiJson(path) {
  const r = await kino.fetch(API + path, {
    headers: { Accept: "application/json", "User-Agent": UA },
    timeoutMs: 15000,
  });
  if (!r || !r.ok) return null;
  let body = r.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (_) {
      return null;
    }
  }
  return body;
}

function iconUrl(game, key) {
  return API + "/api/stations/" + game + "/" + key + "/icon";
}

function stationItem(game, st) {
  const id = "st:" + game + ":" + st.key;
  const g = API_GAMES.find(function (x) { return x.id === game; });
  const item = {
    id: id,
    ref: id,
    title: st.name,
    kind: "music",
    artist: (g && g.artist) || "GTA",
    poster: iconUrl(game, st.key),
  };
  return item;
}

function gtaVItem(st) {
  const id = "st:v:" + st.key;
  return {
    id: id,
    ref: id,
    title: st.name,
    kind: "music",
    artist: GTA_V.artist,
  };
}

async function stationsForGame(gameId) {
  if (gameId === "v") return GTA_V.stations.map(gtaVItem);
  const data = await apiJson("/api/stations/" + gameId);
  let list = Array.isArray(data) ? data : (data && data[gameId]) || [];
  if (!Array.isArray(list) || !list.length) {
    const all = await apiJson("/api/stations");
    list = (all && all[gameId]) || [];
  }
  if (!Array.isArray(list)) list = [];
  return list.map(function (s) {
    return stationItem(gameId, { key: s.key || s.id, name: s.name || s.key });
  });
}

async function stationDetail(gameId, key) {
  const data = await apiJson("/api/stations/" + gameId + "/" + key);
  if (!data || typeof data !== "object") return null;
  return data;
}

function parseStationRef(ref) {
  const m = String(ref || "").match(/^st:([a-z0-9]+):([a-z0-9_-]+)$/i);
  if (!m) return null;
  return { game: m[1], key: m[2] };
}

function parseTrackRef(ref) {
  const s = String(ref || "");
  if (s.indexOf("tr:") !== 0) return null;
  const rest = s.slice(3);
  const parts = rest.split(":");
  if (parts.length < 3) return null;
  return {
    game: parts[0],
    key: parts[1],
    song: parts.slice(2).join(":"),
  };
}

export async function search(query) {
  const q = String((query && query.q) || "").trim().toLowerCase();
  if (!q) return [];
  const out = [];
  for (const g of API_GAMES) {
    const items = await stationsForGame(g.id);
    for (const it of items) {
      if (it.title.toLowerCase().indexOf(q) >= 0 || (it.artist || "").toLowerCase().indexOf(q) >= 0) {
        out.push(it);
      }
    }
  }
  for (const st of GTA_V.stations) {
    if (st.name.toLowerCase().indexOf(q) >= 0) out.push(gtaVItem(st));
  }
  if (query && (query.type === "music" || query.type === "podcast")) {
    return out.filter(function (i) { return i.kind === query.type; });
  }
  return out;
}

export async function home() {
  const rows = [];
  rows.push({
    id: "game-v",
    title: t("row_v"),
    items: GTA_V.stations.slice(0, 20).map(gtaVItem),
  });
  for (const g of API_GAMES) {
    try {
      const items = await stationsForGame(g.id);
      if (items.length) {
        rows.push({
          id: "game-" + g.id,
          title: t("row_" + g.id),
          items: items,
        });
      }
    } catch (_) {}
  }
  return rows;
}

export async function browse(ref, cursor) {
  const r = String(ref || "");
  const m = r.match(/^game:([a-z0-9]+)$/i);
  if (!m) return { items: [] };
  const items = await stationsForGame(m[1]);
  return { items: items };
}

export async function episodes(ref) {
  const st = parseStationRef(ref);
  if (!st) throw kino.error("not_found", "not a station ref: " + String(ref).slice(0, 80));

  if (st.game === "v") {
    const meta = GTA_V.stations.find(function (s) { return s.key === st.key; });
    const title = (meta && meta.name) || st.key;
    return {
      series: {
        title: title,
        overview: t("stationOnly"),
      },
      episodes: [
        {
          season: 1,
          number: 1,
          ref: "tr:v:" + st.key + ":" + title,
          title: title,
        },
      ],
    };
  }

  const detail = await stationDetail(st.game, st.key);
  const songs = (detail && detail.songs) || [];
  const name = (detail && detail.name) || st.key;
  if (!songs.length) {
    throw kino.error("not_found", "no songs", { userMessage: t("noAudio") });
  }

  return {
    series: {
      title: name,
      poster: iconUrl(st.game, st.key),
    },
    episodes: songs.map(function (song, i) {
      const title = song.name || t("track", { n: i + 1 });
      return {
        season: 1,
        number: i + 1,
        ref: "tr:" + st.game + ":" + st.key + ":" + title,
        title: title,
      };
    }),
  };
}

export async function resolve(ref) {
  const tr = parseTrackRef(ref);
  if (!tr) throw kino.error("not_found", "not a track ref: " + String(ref).slice(0, 80));

  if (tr.game === "v") {
    throw kino.error("unavailable", "gta v has no public stream", { userMessage: t("unavailable") });
  }

  const detail = await stationDetail(tr.game, tr.key);
  const stationName = (detail && detail.name) || tr.key.replace(/_/g, " ");

  const path =
    "/api/" +
    tr.game +
    "/play?station=" +
    encodeURIComponent(stationName) +
    "&song=" +
    encodeURIComponent(tr.song) +
    "&stream=1&intro=0&outro=0";

  try {
    const probe = await kino.fetch(API + path, {
      method: "GET",
      headers: {
        Accept: "audio/mpeg,audio/*,*/*",
        "User-Agent": UA,
      },
      timeoutMs: 12000,
      maxBytes: 2048,
    });
    const ct = String((probe && probe.headers && (probe.headers["content-type"] || probe.headers["Content-Type"])) || "");
    const body = probe && probe.body;
    const looksHtml =
      ct.indexOf("text/html") >= 0 ||
      (typeof body === "string" && body.slice(0, 20).toLowerCase().indexOf("<!doctype") >= 0);
    if (!probe || !probe.ok || looksHtml) {
      throw kino.error("unavailable", "play returned non-audio", { userMessage: t("unavailable") });
    }
  } catch (e) {
    if (e && e.code) throw e;
    throw kino.error("unavailable", String((e && e.message) || e), { userMessage: t("unavailable") });
  }

  return {
    url: API + path,
    mime: "audio/mpeg",
    headers: {
      Accept: "audio/mpeg,audio/*,*/*",
      "User-Agent": UA,
    },
  };
}

export async function section(ctx) {
  const tab = (ctx && ctx.tab) || "games";
  const tabs = [{ id: "games", label: t("tab_games") }];
  const order = ["v", "sa", "vc", "iii", "iv"];
  const rows = [];
  for (const gid of order) {
    try {
      const items = await stationsForGame(gid);
      if (items.length) {
        rows.push({
          id: "sec-" + gid,
          title: t("row_" + gid),
          items: items,
        });
      }
    } catch (_) {}
  }
  const answer = { tabs: tabs, tab: "games", rows: rows };
  if (rows.length && rows[0].items && rows[0].items.length) {
    const it = rows[0].items[0];
    answer.hero = {
      title: it.title,
      text: it.artist || "GTA FM",
      item: it,
    };
  }
  return answer;
}
