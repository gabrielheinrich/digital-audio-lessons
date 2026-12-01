# Digital Audio for Composers

An interactive, self-contained website for teaching the basics of digital audio to film music
composers: sound as a signal, bits and floats, sampling and bit depth, A/D and D/A conversion,
audio in memory, MIDI, DAW buffers and threads, and the most common audio effects, each one
shown as what it does to the numbers, with sound.

No build step, no framework, no server-side code. Plain HTML, CSS and JavaScript using the
Web Audio API and Canvas.

## Running it

Open `index.html` in Chrome or Edge (Web MIDI and microphone input work there). Opening the file
directly works, because all audio is embedded in `js/samples-data.js`. If your browser refuses
something on `file://`, serve the folder instead:

```bash
python3 -m http.server 8791
```

and open <http://localhost:8791/>.

Keys while presenting: `→` / `←` next and previous page, `S` hide the sidebar, `C` show the
pseudo-code blocks, the ⛶ button for fullscreen.

## Structure

- `index.html` — overview and the suggested lesson paths
- `01-…` to `08-…` — Part 1: sound becomes numbers (today's 60-minute lesson, plus page 9)
- `09-…` to `12-…` — Part 2: inside the DAW
- `13-…` to `23-…` — Part 3: effects, one at a time
- `js/common.js` — navigation, audio playback, DSP helpers (FFT, biquads, resampling), drawing, widgets
- `js/samples-data.js` — generated: the embedded audio clips as base64 mp3
- `css/style.css` — the one stylesheet
- `tools/build_samples.py` — regenerates `js/samples-data.js` and `assets/audio/` from raw samples

Each page is one HTML file with its own inline script; shared behaviour lives in `common.js`.
Dashed "Deeper" boxes are optional depth that can be skipped in a lesson.

## Audio credits

All instrument samples are from the **VSCO 2 Community Edition** by Versilian Studios
(<https://github.com/sgossner/VSCO-2-CE>), released under CC0 (public domain). The phrases
(piano, orchestra, drum loop) were sequenced from those single notes by `tools/build_samples.py`.

To rebuild the assets, download the raw wav files listed in the script into a folder and run

```bash
python3 tools/build_samples.py /path/to/raw-wavs
```

(needs `numpy` and `ffmpeg`).

## Publishing

The site is live on GitHub Pages: <https://gabrielheinrich.github.io/digital-audio-lessons/>

It is served from the root of the `main` branch, so every push to `main` updates the site
within a minute or two. The site is static, so it can also be copied to any other web host.
