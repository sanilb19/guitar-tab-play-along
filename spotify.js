(() => {
  const TOKEN_KEY = "fretstream.spotify.token";
  const CLIENT_KEY = "fretstream.spotify.clientId";
  const VERIFIER_KEY = "fretstream.spotify.verifier";
  const STATE_KEY = "fretstream.spotify.state";
  const SCOPES = ["streaming", "user-read-email", "user-read-private", "user-read-playback-state", "user-modify-playback-state"];
  const data = { config: null, token: null, player: null, deviceId: null, sdkReady: false, latest: null };

  const emit = (name, detail = {}) => window.dispatchEvent(new CustomEvent(`spotify:${name}`, { detail }));
  const randomString = (length = 64) => {
    const bytes = crypto.getRandomValues(new Uint8Array(length));
    return [...bytes].map(value => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~"[value % 66]).join("");
  };
  const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const challengeFor = async verifier => base64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));

  function saveToken(token) {
    data.token = { ...token, expiresAt: Date.now() + (token.expires_in || 3600) * 1000 };
    localStorage.setItem(TOKEN_KEY, JSON.stringify(data.token));
  }

  function loadToken() {
    try { data.token = JSON.parse(localStorage.getItem(TOKEN_KEY)); } catch (_) { data.token = null; }
    return data.token;
  }

  async function fetchConfig() {
    const local = ["127.0.0.1", "localhost"].includes(location.hostname);
    let server = {};
    if (local) {
      try {
        const response = await fetch("/api/config", { cache: "no-store" });
        if (response.ok) server = await response.json();
      } catch (_) {}
    }
    data.config = {
      local,
      clientId: server.spotifyClientId || localStorage.getItem(CLIENT_KEY) || "",
      redirectUri: server.redirectUri || `${location.origin}/`
    };
    return data.config;
  }

  async function exchangeCode(code) {
    const verifier = sessionStorage.getItem(VERIFIER_KEY);
    const expectedState = sessionStorage.getItem(STATE_KEY);
    const params = new URLSearchParams(location.search);
    if (!verifier || !expectedState || params.get("state") !== expectedState) throw new Error("Spotify sign-in state did not match. Please connect again.");
    const body = new URLSearchParams({
      client_id: data.config.clientId,
      grant_type: "authorization_code",
      code,
      redirect_uri: data.config.redirectUri,
      code_verifier: verifier
    });
    const response = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
    if (!response.ok) throw new Error("Spotify could not complete sign-in.");
    saveToken(await response.json());
    sessionStorage.removeItem(VERIFIER_KEY);
    sessionStorage.removeItem(STATE_KEY);
    history.replaceState({}, "", `${location.pathname}${location.hash}`);
  }

  async function accessToken() {
    if (!data.token) loadToken();
    if (!data.token) return null;
    if (Date.now() < data.token.expiresAt - 60000) return data.token.access_token;
    if (!data.token.refresh_token) return null;
    const body = new URLSearchParams({ client_id: data.config.clientId, grant_type: "refresh_token", refresh_token: data.token.refresh_token });
    const response = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
    if (!response.ok) { logout(); return null; }
    const refreshed = await response.json();
    saveToken({ ...data.token, ...refreshed, refresh_token: refreshed.refresh_token || data.token.refresh_token });
    return data.token.access_token;
  }

  async function api(path, options = {}) {
    const token = await accessToken();
    if (!token) throw new Error("Connect Spotify first.");
    const response = await fetch(`https://api.spotify.com/v1${path}`, {
      ...options,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(options.headers || {}) }
    });
    if (!response.ok && response.status !== 204) throw new Error(`Spotify request failed (${response.status}).`);
    return response;
  }

  async function connectPlayer() {
    if (!data.sdkReady || data.player || !data.config || !await accessToken()) return;
    data.player = new Spotify.Player({ name: "Fretstream Local", volume: 0.8, getOAuthToken: async callback => callback(await accessToken()) });
    data.player.addListener("ready", ({ device_id }) => { data.deviceId = device_id; emit("player", { ready: true, deviceId: device_id }); });
    data.player.addListener("not_ready", () => { data.deviceId = null; emit("player", { ready: false }); });
    data.player.addListener("player_state_changed", playerState => {
      if (!playerState) return;
      const track = playerState.track_window.current_track;
      data.latest = {
        position: playerState.position,
        duration: playerState.duration,
        paused: playerState.paused,
        measuredAt: performance.now(),
        track: track ? { id: track.id, name: track.name, artist: track.artists.map(artist => artist.name).join(", ") } : null
      };
      emit("state", data.latest);
    });
    ["initialization_error", "authentication_error", "account_error", "playback_error"].forEach(name => {
      data.player.addListener(name, ({ message }) => emit("error", { message }));
    });
    const connected = await data.player.connect();
    if (!connected) emit("error", { message: "Spotify player could not connect." });
  }

  async function init() {
    await fetchConfig();
    const params = new URLSearchParams(location.search);
    if (params.get("error")) {
      history.replaceState({}, "", location.pathname);
      emit("error", { message: `Spotify sign-in was cancelled: ${params.get("error")}` });
    }
    if (params.get("code")) {
      try { await exchangeCode(params.get("code")); } catch (error) { emit("error", { message: error.message }); }
    } else loadToken();
    emit("auth", { connected: Boolean(await accessToken()), ...data.config });
    await connectPlayer();
    return { connected: Boolean(data.token), ...data.config };
  }

  async function login(clientId) {
    if (!data.config?.local) throw new Error("Spotify playback is enabled on the local app only.");
    const id = (clientId || data.config.clientId || "").trim();
    if (!id) throw new Error("Enter your Spotify app client ID.");
    data.config.clientId = id;
    localStorage.setItem(CLIENT_KEY, id);
    const verifier = randomString();
    const oauthState = randomString(24);
    sessionStorage.setItem(VERIFIER_KEY, verifier);
    sessionStorage.setItem(STATE_KEY, oauthState);
    const query = new URLSearchParams({
      client_id: id,
      response_type: "code",
      redirect_uri: data.config.redirectUri,
      scope: SCOPES.join(" "),
      code_challenge_method: "S256",
      code_challenge: await challengeFor(verifier),
      state: oauthState
    });
    location.assign(`https://accounts.spotify.com/authorize?${query}`);
  }

  function logout() {
    data.player?.disconnect();
    data.player = null; data.deviceId = null; data.token = null; data.latest = null;
    localStorage.removeItem(TOKEN_KEY);
    emit("auth", { connected: false, ...data.config });
  }

  async function playTrack(trackId, positionMs = 0) {
    if (!data.deviceId) throw new Error("Spotify player is still connecting.");
    await api(`/me/player/play?device_id=${encodeURIComponent(data.deviceId)}`, { method: "PUT", body: JSON.stringify({ uris: [`spotify:track:${trackId}`], position_ms: Math.round(positionMs) }) });
  }

  async function setPlaying(playing) {
    if (!data.player) throw new Error("Connect Spotify first.");
    const current = await data.player.getCurrentState();
    if (!current) throw new Error("Load a Spotify track first.");
    if (playing === current.paused) await data.player.togglePlay();
  }

  const seek = milliseconds => data.player ? data.player.seek(Math.max(0, milliseconds)) : Promise.reject(new Error("Connect Spotify first."));
  function positionSeconds() {
    if (!data.latest) return 0;
    const elapsed = data.latest.paused ? 0 : performance.now() - data.latest.measuredAt;
    return Math.min(data.latest.duration, data.latest.position + elapsed) / 1000;
  }

  window.onSpotifyWebPlaybackSDKReady = () => { data.sdkReady = true; connectPlayer(); };
  window.spotifyController = { init, login, logout, playTrack, setPlaying, seek, positionSeconds, snapshot: () => ({ ...data, player: Boolean(data.player) }) };
})();
