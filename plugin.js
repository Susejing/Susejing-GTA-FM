// Susejing GTA FM v1.0.0
// Radios de la saga GTA. Catálogo vía GTATunes + escucha en GTA FM / GTA Music.

const GAMES = [
  { id: "v", name: "GTA V", api: null, web: "https://www.gtafm.com/gta-5", music: "https://gtamusic.fun/gta-5-radio-stations/" },
  { id: "sa", name: "San Andreas", api: "sa", web: "https://www.gtafm.com/", music: "https://gtamusic.fun/gta-san-andreas-radio-stations/" },
  { id: "vc", name: "Vice City", api: "vc", web: "https://www.gtafm.com/", music: "https://gtamusic.fun/gta-vice-city-radio-stations/" },
  { id: "iii", name: "GTA III", api: "iii", web: "https://www.gtafm.com/", music: "https://gtamusic.fun/gta-3-radio-stations/" },
  { id: "iv", name: "GTA IV", api: "iv", web: "https://www.gtafm.com/", music: "https://gtamusic.fun/gta-4-radio-stations/" },
];

const GTA_V_STATIONS = [
  { id: "los-santos-rock-radio", name: "Los Santos Rock Radio" },
  { id: "non-stop-pop-fm", name: "Non-Stop Pop FM" },
  { id: "radio-los-santos", name: "Radio Los Santos" },
  { id: "channel-x", name: "Channel X" },
  { id: "wctr", name: "WCTR" },
  { id: "rebel-radio", name: "Rebel Radio" },
  { id: "soulwax-fm", name: "Soulwax FM" },
  { id: "east-los-fm", name: "East Los FM" },
  { id: "west-coast-classics", name: "West Coast Classics" },
  { id: "blaine-county-radio", name: "Blaine County Radio" },
  { id: "the-blue-ark", name: "The Blue Ark" },
  { id: "worldwide-fm", name: "Worldwide FM" },
  { id: "flylo-fm", name: "FlyLo FM" },
  { id: "the-lowdown-91-1", name: "The Lowdown 91.1" },
  { id: "radio-mirror-park", name: "Radio Mirror Park" },
  { id: "space-103-2", name: "Space 103.2" },
  { id: "vinewood-boulevard-radio", name: "Vinewood Boulevard Radio" },
  { id: "the-lab", name: "The Lab" },
  { id: "blonded-los-santos", name: "Blonded Los Santos" },
  { id: "los-santos-underground-radio", name: "Los Santos Underground Radio" },
  { id: "i-fruit-radio", name: "iFruit Radio" },
  { id: "music-locker", name: "Still Sliding · Music Locker" },
  { id: "kult-fm", name: "Kult FM" },
  { id: "the-romance-fm", name: "The Romance FM" },
  { id: "radio-thirty", name: "MOTOMAMI Los Santos" },
];

function isEs(lang) {
  return String(lang || "es").toLowerCase().indexOf("en") !== 0;
}

function iconUrl(gameKey, stationKey) {
  return "https://gtatunes.net/api/stations/" + gameKey + "/" + stationKey + "/icon";
}

function stationWebUrl(game, stationId) {
  if (game.music) {
    return game.music.replace(/\/?$/, "/") + (stationId || "");
  }
  return game.web || "https://www.gtafm.com/";
}

async function loadStations(gameId) {
  const game = GAMES.find(function (g) { return g.id === gameId; }) || GAMES[0];
  if (!game.api) {
    return GTA_V_STATIONS.map(function (s) {
      return {
        id: s.id,
        name: s.name,
        icon: null,
        web: stationWebUrl(game, s.id),
      };
    });
  }
  try {
    const r = await kino.fetch("https://gtatunes.net/api/stations/" + game.api, {
      headers: { Accept: "application/json", "User-Agent": "SusejingGTAFM/1.0" },
      timeoutMs: 12000,
    });
    if (!r || !r.ok) return [];
    let data = r.body;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch (_) { data = null; }
    }
    let list = Array.isArray(data) ? data : (data && data[game.api]) || [];
    if (!Array.isArray(list)) list = [];
    return list.map(function (s) {
      const key = s.key || s.id || "";
      return {
        id: key,
        name: s.name || key,
        icon: iconUrl(game.api, key),
        web: stationWebUrl(game, key.replace(/_/g, "-")),
      };
    });
  } catch (_) {
    return [];
  }
}

function openSite(url) {
  return { go: { url: url } };
}

function buildScreen(state, lang) {
  const es = isEs(lang);
  const gameId = state.gameId || "v";
  const game = GAMES.find(function (g) { return g.id === gameId; }) || GAMES[0];
  const stations = Array.isArray(state.stations) ? state.stations : [];
  const loading = state.loading === true;
  const error = state.error || null;

  const gameChips = GAMES.map(function (g) {
    return {
      type: "Button",
      key: "game_" + g.id,
      variant: g.id === gameId ? "primary" : "secondary",
      labelText: g.name,
      onPressed: "setGame",
      arg: g.id,
    };
  });

  const body = [
    {
      type: "Text",
      text: es ? "Radios de la saga GTA" : "GTA saga radio",
      style: "title",
    },
    {
      type: "Text",
      text: es
        ? "Elige un juego y una emisora. Se abre la web de radio (GTA FM / GTA Music) para escuchar en vivo."
        : "Pick a game and station. Opens the radio site (GTA FM / GTA Music) to listen live.",
      style: "body",
      color: "muted",
    },
    {
      type: "Row",
      gap: 8,
      wrap: true,
      children: gameChips,
    },
    {
      type: "Card",
      key: "open_main",
      onTap: openSite(game.web || "https://www.gtafm.com/"),
      children: [
        {
          type: "ListTile",
          title: es ? "Abrir " + game.name + " en la web" : "Open " + game.name + " on the web",
          subtitle: "gtafm.com · gtamusic.fun",
          leading: { type: "Icon", name: "radio" },
          trailing: { type: "Icon", name: "open_in_new" },
        },
      ],
    },
  ];

  if (loading) {
    body.push({ type: "Skeleton", key: "sk", shape: "block", height: 120 });
  } else if (error) {
    body.push({
      type: "MaterialBanner",
      key: "err",
      role: "error",
      text: error,
      action: { label: es ? "Reintentar" : "Retry", onTap: "reload" },
    });
  } else if (!stations.length) {
    body.push({
      type: "emptyState",
      title: es ? "Sin emisoras" : "No stations",
      text: es ? "Prueba otro juego o abre la web" : "Try another game or open the web",
      icon: "radio",
    });
  } else {
    const cards = stations.map(function (s) {
      return {
        type: "Card",
        key: "st_" + s.id,
        onTap: openSite(s.web || game.web),
        children: [
          {
            type: "ListTile",
            title: s.name,
            subtitle: game.name,
            leading: s.icon
              ? {
                  type: "Image",
                  url: s.icon,
                  w: 40,
                  h: 40,
                  radius: "medium",
                  fit: "cover",
                }
              : { type: "Icon", name: "radio" },
            trailing: { type: "Icon", name: "play_arrow" },
          },
        ],
      };
    });
    body.push({
      type: "Column",
      gap: 8,
      children: cards,
    });
  }

  body.push({
    type: "Text",
    text: es
      ? "Nota: gtafm.com no ofrece API pública de audio; este plugin abre la radio en el navegador. Fuente de catálogo: GTATunes (III/VC/SA/IV)."
      : "Note: gtafm.com has no public audio API; this plugin opens the radio in the browser. Catalog: GTATunes (III/VC/SA/IV).",
    style: "caption",
    color: "muted",
  });

  return {
    type: "Scaffold",
    appBar: {
      type: "AppBar",
      mergeWithKinoBar: true,
      dense: true,
      title: "GTA FM",
      leading: {
        type: "IconButton",
        icon: "close",
        labelText: es ? "Cerrar" : "Close",
        onPressed: { close: true },
      },
      actions: [
        {
          type: "IconButton",
          icon: "refresh",
          labelText: es ? "Recargar" : "Reload",
          onPressed: "reload",
        },
        {
          type: "IconButton",
          icon: "open_in_new",
          labelText: "GTA FM",
          onPressed: openSite("https://www.gtafm.com/"),
        },
      ],
    },
    body: {
      type: "SingleChildScrollView",
      children: [
        {
          type: "Column",
          padding: 16,
          gap: 12,
          children: body,
        },
      ],
    },
  };
}

export async function screen(ctx) {
  const lang = (ctx && ctx.lang) || "es";
  let state = (ctx && ctx.state) || {};
  if (!state.gameId) state.gameId = "v";
  if (!state.stations && !state.loading) {
    state.loading = true;
    try {
      const stations = await loadStations(state.gameId);
      state = Object.assign({}, state, {
        stations: stations,
        loading: false,
        error: stations.length ? null : (isEs(lang) ? "No se cargaron emisoras" : "Could not load stations"),
      });
    } catch (e) {
      state = Object.assign({}, state, {
        loading: false,
        error: String((e && e.message) || e),
        stations: [],
      });
    }
  }
  return buildScreen(state, lang);
}

export async function screenEvent(ctx) {
  const name = ctx && ctx.name;
  const arg = ctx && ctx.arg;
  let state = (ctx && ctx.state) || {};
  const lang = (ctx && ctx.lang) || "es";

  if (name === "setGame" || name === "reload") {
    const gameId = name === "setGame" ? String(arg || "v") : (state.gameId || "v");
    state = { gameId: gameId, loading: true, stations: [], error: null };
    try {
      const stations = await loadStations(gameId);
      state = {
        gameId: gameId,
        loading: false,
        stations: stations,
        error: stations.length ? null : (isEs(lang) ? "No se cargaron emisoras" : "Could not load stations"),
      };
    } catch (e) {
      state = {
        gameId: gameId,
        loading: false,
        stations: [],
        error: String((e && e.message) || e),
      };
    }
    return { state: state, screen: buildScreen(state, lang) };
  }

  if (name === "open" || name === "state") {
    if (!state.stations) {
      return screenEvent(Object.assign({}, ctx, { name: "reload" }));
    }
    return { state: state, screen: buildScreen(state, lang) };
  }

  return null;
}
