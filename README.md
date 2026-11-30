# Fretstream

A browser-based guitar play-along workspace that pairs YouTube or Spotify embeds with synchronized tablature and an interactive fretboard.

## Run it locally

Use the included local server. Spotify requires the loopback address exactly as shown:

```bash
python3 server.py
```

Then visit `http://127.0.0.1:8080/`.

## Connect Spotify Premium

Spotify full-track playback uses OAuth with PKCE, so no client secret is stored or needed.

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Add `http://127.0.0.1:8080/` as a redirect URI. Spotify requires an exact match.
3. Start Fretstream with `python3 server.py`.
4. Choose **Spotify**, paste the app's client ID, and select **Connect**.
5. Sign in with the Spotify Premium account, paste a Spotify track URL, and load it.

The client ID can instead be supplied at startup:

```bash
SPOTIFY_CLIENT_ID=your_client_id python3 server.py
```

Tokens and per-track start offsets are stored only in this browser's local storage. The server listens on `127.0.0.1`, not the local network.

## Included

- YouTube URL loading and local Spotify Premium playback through the official Web Playback SDK
- Separate media and tab selection, with automatic matching for included songs
- Experimental local-audio analysis that detects intros, silent breaks, and tempo to build a content-based tab clock
- Synchronized tab playhead, scrubbing, speed controls, and section looping
- Playing-note, full-chord, and chromatic all-note fretboard modes
- Sharp/flat note naming, optional note labels, and left-handed layout
- Clickable frets with short pitch previews
- Responsive desktop, tablet, and mobile layouts

The included tablature is an illustrative practice arrangement. A pasted media URL loads the player; it does not generate or download tablature. Known included songs select their matching practice arrangement automatically. Accurate song-specific transcription at scale requires a licensed tab data source or a user-provided tab file.

Spotify playback uses the official Web Playback SDK and a Spotify developer app client ID. The player position is the source of truth for the tab clock, so play, pause, seek, and scrubbing remain together. Use **Tab starts here** at the first musical downbeat to save a version-specific intro offset for that track.

Spotify does not expose raw track audio to the app, so Fretstream cannot analyze or transcribe arbitrary Spotify streams. The current build synchronizes a selected practice arrangement to Spotify's exact playback position. Automatic guitar transcription still requires a user-provided local audio file or a future licensed analysis service. Spotify playback is intended here as a personal, local prototype and remains subject to Spotify's developer terms.

## Experimental auto-sync

Choose **Local audio** and select an audio file. Fretstream analyzes its amplitude envelope entirely inside the browser, detects the musical start and sustained silent breaks, estimates tempo, and maps media time to the selected practice arrangement. This prototype corrects silent intros and breaks; it does not yet identify non-silent dialogue, alternate sections, or generate a new transcription.
