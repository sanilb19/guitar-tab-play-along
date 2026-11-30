# Fretstream

A browser-based guitar play-along workspace that pairs YouTube or Spotify embeds with synchronized tablature and an interactive fretboard.

## Run it

Open `index.html` directly, or serve the folder locally:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Included

- YouTube and Spotify URL loading through their official embeds
- Separate media and tab selection, with automatic matching for included songs
- Experimental local-audio analysis that detects intros, silent breaks, and tempo to build a content-based tab clock
- Synchronized tab playhead, scrubbing, speed controls, and section looping
- Playing-note, full-chord, and chromatic all-note fretboard modes
- Sharp/flat note naming, optional note labels, and left-handed layout
- Clickable frets with short pitch previews
- Responsive desktop, tablet, and mobile layouts

The included tablature is an illustrative practice arrangement. A pasted media URL loads the player; it does not generate or download tablature. Known included songs select their matching practice arrangement automatically. Accurate song-specific transcription at scale requires a licensed tab data source or a user-provided tab file.

Spotify playback uses the official embed and does not require a developer API key. Spotify may ask listeners to sign in for full-track playback. Because the embed does not expose playback time to this static app, its tab clock is started manually with the app's play button.

## Experimental auto-sync

Choose **Local audio** and select an audio file. Fretstream analyzes its amplitude envelope entirely inside the browser, detects the musical start and sustained silent breaks, estimates tempo, and maps media time to the selected practice arrangement. This prototype corrects silent intros and breaks; it does not yet identify non-silent dialogue, alternate sections, or generate a new transcription.
