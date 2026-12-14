<p align="center">
  <img src="./icon.svg" alt="Parakeet Web logo" width="128" height="128" />
</p>

# Parakeet Web

**[English](./README.md) | [Français](./README_fr.md)**

> ⚠️ **EXPERIMENTAL WIP** – Made with care but with AI. Expect bugs, breaking changes, and rough edges.

**Try it now at [parakeetweb.olicorne.org](https://parakeetweb.olicorne.org/):** nothing to install, no account to create, no ads, and no personal or cross-site tracking. It runs anywhere Chrome is installed, with all transcription happening locally in your browser.

Made by Olivier Cornelis, psychiatrist and dev / data scientist ([bio](https://olicorne.org)).

---

## Table of Contents

- [Features](#features)
- [Quick Start](#quick-start)
- [Features in Detail](#features-in-detail)
  - [Dictation Mode](#dictation-mode)
  - [Drug-Name Correction](#drug-name-correction)
  - [Speaker Diarization](#speaker-diarization)
  - [Dictation Devices (SpeechMike)](#dictation-devices-speechmike)
  - [Live Transcription](#live-transcription)
  - [Phrase Boosting](#phrase-boosting)
  - [Remote Microphone (Phone as Mic)](#remote-microphone-phone-as-mic)
  - [Benchmark](#benchmark)
- [Performance and Hardware](#performance-and-hardware)
  - [Performance on commodity hardware](#performance-on-commodity-hardware)
  - [A CPU runtime built for this app](#a-cpu-runtime-built-for-this-app)
  - [Choosing between CPU and GPU](#choosing-between-cpu-and-gpu)
  - [Autoconfigure: measuring instead of guessing](#autoconfigure-measuring-instead-of-guessing)
- [Self-Hosting](#self-hosting)
  - [Offering several models](#offering-several-models)
  - [HuggingFace Model Relay](#huggingface-model-relay)
  - [OpenAI-Compatible API Server](#openai-compatible-api-server)
- [Troubleshooting](#troubleshooting)
  - [Resetting the app](#resetting-the-app)
  - [Mobile debugging](#mobile-debugging)
- [Project](#project)
  - [Architecture](#architecture)
  - [Related repositories](#related-repositories)
  - [Changelog](./app/ui/changelog/)
  - [License](#license)
  - [Acknowledgments](#acknowledgments)
  - [Credits](#credits)

---

Browser-based speech-to-text running entirely client-side using NVIDIA's [Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) model (converted to ONNX by [istupakov](https://huggingface.co/istupakov/parakeet-tdt-0.6b-v3-onnx), then re-quantized and graph-optimized for this app) on the WASM (CPU) backend. The default model is [moondream/parakeet-ultra](https://huggingface.co/moondream/parakeet-ultra), a further-trained v3, built the same way as [Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx).

**The reference deployment offers three models**, and you switch between them from the model picker in the sidebar (see [Offering several models](#offering-several-models)):

- [**Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx**](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx) (the default): an ONNX export of [moondream/parakeet-ultra](https://huggingface.co/moondream/parakeet-ultra), a further-trained Parakeet TDT 0.6B v3. On the full 25-language FLEURS validation split (greedy, int8) it scores 11.57 % macro WER against 13.14 % for the plain v3 export ([Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx), which it supersedes and which is no longer offered). `?model=ultra`.
- [**Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx**](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx): moondream's parakeet-ultra (a post-trained Parakeet TDT 0.6B v3) fine-tuned on French medical speech to transcribe medical topics more accurately. Since everything runs in your browser, medical dictation never leaves your machine. A link can select it directly with `?model=ultra-ultimed-v1`. This is UltiMed **v1**, the default medical model. [Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx) (`?model=ultra-ultimed-v2.1`), released on 2026-12-07, is a supported alternative on instances that list it: a retrain on [Olicorne/UltiMed-ASR-FR-v2](https://huggingface.co/datasets/Olicorne/UltiMed-ASR-FR-v2) with v1's recipe, better than v1 on real dictation (real-voice WER 9.5 vs 11.3, English 5.7 vs 7.4, drug names tied). It replaces UltiMed v2, which gave often far worse results on real dictation. The v2 id `Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2-onnx` (renamed on the hub) is read by the app as v2.1, and the former ids `Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-onnx` and `Olicorne/parakeet-tdt-0.6b-v3-UltiMed-onnx` as v1, so saved settings, old links and old `VITE_MODEL_REPO` values keep working.
- [**Olicorne/parakeet-tdt-0.6b-v3-redux-onnx**](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-redux-onnx): an ONNX export of [moondream/parakeet-redux](https://huggingface.co/moondream/parakeet-redux), whose encoder weights are ternary (each weight is -a, 0 or +a). That makes a 2-bit encoder lossless, so this repo also ships **w2a8**, a 190 MB encoder, about a third of the int8 download, which scores 12.64 % macro WER on the same split, identical to Redux int8 and fp32. `?model=redux`.

All three are listed with the rest of the stack under [Related repositories](#related-repositories).

![](./image.png)

## Features

| Feature | Details |
|---|---|
| 🔒 **100% Private** | Runs entirely in your browser, and no audio ever leaves your device |
| ⚡ **Runs Everywhere (WASM int8)** | Transcription runs on the WASM (CPU) backend with an int8 encoder, so it works in any modern browser with no GPU required, comfortably faster than real time on a typical machine. If your machine has a GPU, the app measures both paths on it and switches to WebGPU only when that is clearly faster there ([Choosing between CPU and GPU](#choosing-between-cpu-and-gpu)) |
| 🧵 **Parallel Encoding** | On long recordings, audio chunks are encoded concurrently in background workers while the main thread decodes, so idle CPU headroom does useful work. On by default on capable machines (8+ cores, 8+ GB RAM; it costs extra memory because each worker keeps its own copy of the encoder) and can be toggled off in Settings. How much it helps depends on how many cores are genuinely free: on a busy machine, splitting the thread budget across workers can end up slower than the plain path, so try it both ways on long files if you care about the last few percent |
| 🎙️ **Phone as Mic** | Use your phone as a wireless microphone via end-to-end encrypted WebRTC |
| ⏱️ **Live Transcription** | Optional streaming mode: text appears as you speak, dictation regex applied in real time |
| 🎯 **Phrase Boosting** | Bias the decoder toward your own list of phrases (names, jargon, drug names, acronyms), with optional per-phrase weights. Runs fully client-side |
| 🔦 **Beam Search** | Optional multi-hypothesis decoding (file transcription) that lets phrase boosting recover words greedy would discard; the default adapts to your device (greedy on phones, up to width 5 on desktops) |
| 📝 **Dictation Mode** | Post-processes transcriptions with regex rules (medical French vocabulary, punctuation, units) |
| 💊 **Drug-Name Correction** | Optional view that repairs the French drug names the model mishears ("dolut et gravir" becomes "dolutégravir"), and medical terms ("paniculite" becomes "panniculite"), with about 60,000 rules mined from the errors of the UltiMed v2 and v2.1 models |
| 🔢 **Numbers as Digits** | Numbers dictated as words are written as digits ("twenty-five milligrams" becomes "25 milligrams", "one point five" becomes "1.5"), in English and French. On by default, with a switch in the settings |
| 🗣️ **Speaker Diarization** | Optional "who spoke when" view: groups the transcript into colour-coded `First:`/`Second:`/... turns, fully client-side with NVIDIA's [Streaming Sortformer](https://huggingface.co/nvidia/Nemotron-3-Diarization) (in a background worker on the CPU, so it never freezes the UI). The speaker count is detected automatically (up to 8) and can be capped, extra speakers being merged; rename a speaker to another's label to merge them |
| 🕐 **Word Timestamps** | Per-word timestamps |
| 📁 **File or Mic** | Transcribe uploaded audio files or record directly from your microphone. Uploaded files are decoded to PCM by a locally-vendored **ffmpeg.wasm** (lazy-loaded on first upload), so the browser reproduces the command-line tool's decode byte-for-byte, including the AAC encoder-delay/priming trim the browser's native decoder skips (which otherwise mis-heard e.g. "Venlafaxine"). Falls back to the Web Audio decoder if ffmpeg cannot load. Every entry keeps the audio it was transcribed from, so its **⋮** menu can play it back and save it as a 16 kHz mono WAV (in-memory only, so it does not survive a reload) |
| 🎚️ **Capture Controls** | Per-recording toggles for noise suppression and auto gain control |
| 🌐 **Bilingual UI** | Interface available in English and French, auto-selected from your browser language (the underlying model itself is multilingual) |
| 🌗 **Day / Night Theme** | Follows the system setting by default; the sun / moon button in the header switches it, and the choice is remembered on the device |
| 🧭 **Guided Tour** | A short tour of the main controls runs on the first visit; replay it any time from the About dialog (or by opening the page with `?tour=1`) |
| 📦 **int8 Encoder by default** | The encoder runs as an **int8 model** by default: since 2026-09-03 that is a MatMulNBits 8-bit build (902 MB), weight-only int8 with the activations quantised dynamically at run time, so it needs no calibration data at all. Its accuracy matches fp32 on both benchmarks, on short clips (FLEURS, 25 languages: 12.88 macro WER against fp32's 12.85) and on long single passes (eight speeches: 8.1 % mean overall WER against fp32's 8.2 %), which is what matters here because a stock int8 cast degrades badly past ~30 s. From the encoder-precision picker you can opt into the full **sharded fp32** encoder (~2.4 GB, about 35 % slower on the CPU path as measured on the reference machine, split into <2 GB pieces by the model repo's `scripts/shard-fp32.py` so it fits the browser, and partly kept between loads: a browser refuses to read back more than about 2.1 GB of stored weights, so 1.5 GB of the set is cached and the rest is re-fetched, which makes a repeat load transfer about 0.95 GB instead of 2.4 GB) for maximum quality. A third option, **w4a8**, stores the weights on 4 bits: 648 MB, the fastest of the three to load, and the best short-clip accuracy per byte on offer (FLEURS 13.67), but it is clearly weaker on long single passes (11.2 % mean overall WER against the 8-bit build's 8.1 %) and it transcribes slower (about 2.6x real time on the CPU path against the same model's fp32 at 3.6x, and int8 is faster than either) because the encoder is limited by arithmetic rather than by memory traffic. A fourth, **w2a8**, stores the weights on 2 bits and appears only where the model repo ships it, which in practice means a model whose weights are ternary to begin with ([parakeet-redux](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-redux-onnx)): there it is exact, not an approximation, and its encoder is 190 MB. Any of them stops with a clear message rather than silently downgrading when the model repo doesn't ship the matching files. The decoder runs fp32 (about 70 MB against 18 MB for int8) whenever the model source ships it, and int8 otherwise: it always runs on the CPU, where fp32 is as fast as int8 at the default batch of 8 chunks, and unlike int8 it gives the same transcript whether chunks are decoded one at a time or batched together. On the WebGPU backend the encoder is fp16 by default (lossless, ~1.2 GB, half the fp32 download), which is what a visitor gets before choosing anything, and int8, fp32 or w4a8 can be picked by hand. int8 runs on the GPU because the shipped int8 encoder is a MatMulNBits build, which the GPU execution provider has a kernel for: measured through the app on the reference machine (RTX 3090 Ti, 3-minute clip, greedy, 3 interleaved runs each), it gave the same transcript as fp32 word for word and encoded in 1.8 s against fp32's 2.9 s (medians), from a download about a quarter the size. fp16 is used only on a GPU that reports the `shader-f16` feature, since without it the model builds and then returns an empty transcript; a GPU without that feature gets int8, still on the GPU. When the model source does not host the file, the load moves to the CPU at int8 before a byte is fetched. Neither case ever falls back to fp32 or w4a8, which are hand picks only (one nearly triples an unrequested download, the other is the weakest encoder on long audio). A precision this deployment cannot serve is not offered at all rather than discovered at the end of a load, and when int8 itself cannot be loaded from any source the app stops with a blocking message naming what is missing rather than a bare `Failed` |
| 📊 **One-click Benchmark** | A sidebar section measures every backend and precision your device can run, on a clip that ships with the app, and builds one anonymised report you can read, copy, or (if the instance collects them) send to help optimise the app for hardware like yours. See [Benchmark](#benchmark) |
| 🐳 **Docker Ready** | One-command self-hosted deployment |
| 🔌 **OpenAI-Compatible API** | Optional headless mode: serve the same pipeline over the OpenAI audio-transcription API (plus the whisper.cpp and whisper-asr-webservice dialects) so existing clients can transcribe locally, with phrase boosting and diarization exposed per request. See [OpenAI-Compatible API Server](#openai-compatible-api-server) |

> **Planned:** as it matures, I want to eventually add support for [WEBCAT](https://github.com/freedomofpress/webcat/) (Web-based Code Assurance and Transparency) for even stronger security guarantees, so you can cryptographically verify that the code running in your browser is the code that was actually published.

## Quick Start

```bash
# 1. Copy the example env file and edit it with your own values
cp docker/env.example docker/.env

# 2. Run the demo locally with Docker
sudo docker compose -f docker/docker-compose.yml up
```

3. Then visit `http://localhost:5173`

## Features in Detail

### Dictation Mode

<details>
<summary><strong>Details</strong></summary>

Parakeet Web includes an **experimental dictation mode** that post-processes transcriptions using regex rules to clean up spoken punctuation and unit abbreviations. This is especially useful for French medical dictation.

The regex rules are the dictation list (`rules/dictation_rules.csv`) of [UltiMed-ASR-FR-v2-regex-fixes](https://github.com/UltiMed-Org/UltiMed-ASR-FR-v2-regex-fixes), tracking its `main` branch so every container start gets the latest rules. They come from the [murmure-regex repository](https://framagit.org/interhop/murmure-regex) of the non-profit [interhop.org](https://interhop.org/), originally written for the [Murmure](https://github.com/Kieirra/murmure) software, which that repository supersedes. The CSV is downloaded on container startup.

The rules are in French and cover spoken punctuation and layout (comma, new line, new paragraph, parentheses, quotes) and vital signs and units (`tension 120 80` becomes `TA : 120/80`). Drug and medical term corrections are a separate step (the fix rules of the same repository).

This feature is very early and will improve rapidly.

#### How it works

- **Docker**: The entrypoint script downloads `rules/dictation_rules.csv` of [UltiMed-ASR-FR-v2-regex-fixes](https://github.com/UltiMed-Org/UltiMed-ASR-FR-v2-regex-fixes) (latest `main`) on every container start.
- **Frontend**: The app loads the CSV rules at startup via a manifest file and applies them as JavaScript `RegExp` replacements. After regex processing, each line is stripped of leading/trailing whitespace and its first letter is capitalized. Two display modes are available per transcription: **Raw** and **Dictation** (regex-cleaned).
- **Custom regex source**: Set the `DICTATION_REGEX_SOURCE` environment variable to override the default URL. This can be the https URL of one `.csv` file, a GitLab-compatible repo URL holding `regex.csv` (e.g. `https://framagit.org/interhop/murmure-regex`, now obsolete) or a local folder path containing CSV regex files (e.g. `/path/to/my/regex-csvs`). This allows you to iterate on regex rules locally without waiting for upstream changes.

</details>

### Drug-Name Correction

<details>
<summary><strong>Details</strong></summary>

The model sometimes hears a French drug name as ordinary words ("dolut et gravir" instead of "dolutégravir", "missile de garde" instead of "Mysildecard"). The **Correct misheard drug names** checkbox in the General section of the settings adds a **Drugs** view, right of **Raw**, on every transcript: it rewrites those mishearings, and misspelled medical terms ("paniculite" instead of "panniculite"), with 45,112 rules: 4,145 drug-name rules, then 38,864 medical-term rules (36,177 dictionary, 2,502 PARHAF, 138 PARROT, 47 acronyms), then 2,103 hand-written ones (`scanner lodose` -> `scanner low-dose`, `ceresta` -> `Seresta`) LAST, in that order. The learned ones come from the errors of the UltiMed v2 model, of its w4a8 quantisation and of the redux fine-tune on every split of the v2 UltiMed corpus, test included, plus the v1 rules respelled to the v2 spellings, so they are a list of fixes for every mistake seen on that dataset, not a measure of how they generalize. Together they change none of the 602,776 correct labels of the whole dataset and 0 of 1,662 French VoxPopuli transcripts, but they rewrite 67 of 100,000 French news sentences (about 0.07 %, half of them from the hand-written spelling conventions: `cardio-vasculaire` -> `cardiovasculaire`), so expect an occasional overcorrection on general French text. On the model author's own dictated clips (206 clips, 3,544 words, int8 greedy) the drug rules alone lower the WER of the UltiMed model from 8.69 % to 7.76 % and of parakeet-ultra from 24.52 % to 22.35 %, and all 45,110 rules (regex repo v2.0.2) together lower them to 7.51 % and 21.47 % (better on 38 clips and worse on 3 for UltiMed, better on 89 and worse on 1 for parakeet-ultra). The medical dictation mode switches the setting on, and the app remembers it otherwise.

- The view applies to the raw text **before** the Dictation regexes, because the rules were learned on raw model output. Each view can be toggled per transcript, so switching Drugs off shows what the model actually heard. Copy, auto-copy and the live preview use the same layers as the display.
- With the decoder debug view on (Debug settings), the **Debug** view of a transcript draws each rewrite over the tokens it replaced: the misheard pieces struck through under a "→ replacement" label, so you can tell whether a wrong word came from the decoder or from a rule.
- The rules are for **French** only: on other languages they can rewrite an ordinary word that looks like a misspelled drug or term (Spanish `tienen` -> `Tyenne`, Portuguese `ocorre` -> `Zocor`).
- The rules ship with the app, compiled (`app/ui/public/drug-rules/drug_rules.json`, provenance in its `SOURCE.md`), so they work whatever model is loaded. `node scripts/compile-drug-rules.mjs` recompiles the six rule files into that one file, and `--check` fails when any of them no longer matches the committed copy (or when the regex repo is not checked out). They come from the `rules/` folder of [UltiMed-ASR-FR-v2-regex-fixes](https://github.com/UltiMed-Org/UltiMed-ASR-FR-v2-regex-fixes) (AGPL-3.0-or-later); how they are built is in its [scripts/](https://github.com/UltiMed-Org/UltiMed-ASR-FR-v2-regex-fixes/tree/main/scripts).
- The compiled file (about 3.6 MB as served, brotli; 50.3 MB once decompressed) is only downloaded once the setting is on, and each regex is only built the first time a transcript contains its word. The rules are indexed by their longest word, so a transcript only runs the handful whose word it contains: about 0.3 ms per text instead of 120 ms for all of them in order, with the same output (measured in Node on the shipped rules).

</details>

### Speaker Diarization

<details>
<summary><strong>Details</strong></summary>

Parakeet Web can answer **"who spoke when"**: it splits a transcription into per-speaker turns, grouping the words into colour-coded `First:`, `Second:`, `Third:` ... blocks (speakers beyond the twelfth fall back to `Speaker 13:` and up). Everything runs **locally in your browser**: no audio leaves your device, exactly like the transcription itself.

Diarization is fully **opt-in** and never runs unless you ask for it:

- **Per transcription**: a **Speakers** button sits right after the **Dictation** button on each transcription. Click it to diarize that one entry; the view switches to coloured speaker turns. Click **Raw** / **Dictation** to switch back.
- **Automatically for everything**: in the settings sidebar, set the default display mode to **Speakers** (next to **Raw** and **Dictation**). Every new transcription is then diarized automatically, just like the dictation default.

The **number of speakers is detected automatically** by default, so you do not have to specify it. If you do know it, you can set a fixed count:

- a **Number of speakers** control in the settings sidebar sets the default (**Auto**, or 1-10), and
- each transcription's **⋮** menu has its own **Number of speakers** override that **re-segments that recording** when you change it (handy when auto over- or under-splits a particular clip). Re-segmentation runs in a background worker, so the page never freezes; a **Cancel** button next to **Speakers** aborts a run in progress.

**Rename speakers**: click a speaker label (e.g. **First**) to edit it inline. The new name replaces that speaker everywhere in the transcript. **Merge two speakers** by renaming one to another's current label (e.g. rename **Third** to **Second**): they fuse into a single speaker with one colour, and the colours/numbers re-pack so there are no gaps. **Copying** a diarized transcription yields clean `Name: text` blocks ready to paste.

**Reuse names across recordings**: once you have named a speaker, diarizing another recording in the same session automatically reuses that name for the same voice. The app compares a voice embedding of each speaker against the ones you have already named and labels a match for you (you can still rename it). This matching happens entirely in memory for the current session only: the voice embeddings are biometric data, so they are never written to disk and are gone when you reload the page.

**Persistence**: when **Save transcript history locally** is enabled, the speaker turns and your custom names are saved alongside the text, so a diarized transcription comes back in the **Speakers** view (same colours and renamed labels) after a reload. To protect privacy only the grouped turns (`Speaker: text`) and names are stored, never the per-word timings or the raw audio segments.

#### How it works

Diarization runs NVIDIA's [Nemotron-3-Diarization](https://huggingface.co/nvidia/Nemotron-3-Diarization) (a Streaming Sortformer), exported for the browser as [Olicorne/Nemotron-3-Diarization-web-onnx](https://huggingface.co/Olicorne/Nemotron-3-Diarization-web-onnx), on the same ONNX Runtime as the transcription. It reads the 16 kHz audio already in memory and gives, every 80 ms, the probability that each of up to 8 speakers is talking; speakers are numbered in order of first appearance, so there is no clustering step. The model is one small feature graph plus one encoder graph per precision, and only the precision your backend runs is downloaded: int8 (~100 MB) on the CPU, fp16 (~200 MB) on a GPU with `shader-f16`, fp32 (~400 MB) on other GPUs. On the CPU it runs in a background worker; on WebGPU it runs on the GPU. A [3D-Speaker CAM++](https://huggingface.co/csukuangfj/speaker-embedding-models) voice model (~28 MB) is used only to recognise a voice across recordings.

The resulting speaker segments are matched to the existing word timestamps (each word gets the speaker whose segment overlaps it most), and consecutive words from the same speaker are grouped into turns.

- The models are fetched from the same model hub as the ASR model (`VITE_DIARIZATION_*` env vars, with the `/models` relay as fallback) and cached in IndexedDB. They are prefetched in the background once the ASR model has loaded only when **Speakers** is your default display; otherwise they download on your first click on **Speakers**, so the feature costs nothing if you never use it. If that download fails, the **Speakers** button and the **Speakers** default-display option are greyed out and show the reason on hover (instead of an error popup).
- Changing the speaker count of an entry only regroups the result already computed, it does not run the model again.

This feature was wired up with [Claude Code](https://www.anthropic.com/claude-code).

</details>

### Dictation Devices (SpeechMike)

<details>
<summary><strong>Details</strong></summary>

Parakeet Web supports physical dictation devices (Philips SpeechMike and similar) via [GoogleChromeLabs/dictation_support](https://github.com/GoogleChromeLabs/dictation_support). The device's RECORD, PLAY/PAUSE and STOP buttons control the in-app recording lifecycle:

- **RECORD**: start a new recording (ignored while already recording; use PLAY to pause/resume instead).
- **PLAY**: pause or resume the current recording.
- **STOP**: stop the recording (or start a new one when idle).

Pair the device once via the **Connect Dictation Device** button in settings; on subsequent visits the page auto-reconnects with no extra click.

> **Browser limitation:** this feature uses the [WebHID API](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API), which is currently only available in **Chromium-based browsers** (Chrome, Edge, Brave, Opera, Vivaldi, ...). Firefox and Safari do not implement WebHID, so the physical buttons cannot drive the app there. You can still use the device as a regular USB microphone in any browser, but you have to start and stop recording with the on-screen controls. On non-Chromium browsers Parakeet Web tries to detect a plugged-in SpeechMike from the audio-input device list and shows a hint pointing you to a compatible browser.

This integration was wired up with [Claude Code](https://www.anthropic.com/claude-code).

</details>

### Live Transcription

<details>
<summary><strong>Details</strong></summary>

By default, transcription runs once when you stop recording. If you'd rather see the text appear as you speak, enable **Live transcription** in the settings panel. The model is then re-run every few seconds on a sliding window of recent audio, and the transcript updates incrementally during the recording. The dictation regex (if loaded) is applied to the entire visible text on every update, so corrections like "point virgule" → ";" happen live too.

This works for both the local microphone and the [phone-as-mic](#remote-microphone-phone-as-mic) path, since the live transcriber consumes the same audio buffer either way.

#### How it works

Parakeet's encoder is non-streaming (it sees the whole window at once with self-attention), so accuracy depends heavily on having enough acoustic context. The live transcriber maintains a sliding **context window** of the last *N* seconds of audio and re-runs the model on it every few seconds. Words near the trailing edge of the window are "pending" (may be revised by the next, larger-context window) and words past a 3-second commit boundary are frozen for good. The result: every word is eventually transcribed with at least 3 seconds of right-context, while you still see updates as you speak.

When you hit stop, the canonical full-audio transcription pass runs as it always has, and its result replaces the live one, so the live mode never affects the final accuracy.

#### Settings

- **Live transcription** (off by default): toggle the streaming mode on or off.
- **Context window**: how many seconds of recent audio the encoder sees on each update.
  - **Auto** (recommended): starts at 15 s and adapts itself between **10 s and 60 s** based on how fast your machine actually transcribes. Faster machines get a larger window (more context, better accuracy); slower machines get a smaller one (so updates can keep up).
  - Or pick a fixed value (10/15/20/30/45/60 s) if you want to override the auto-adapter: for example, choose 60 s on a fast desktop to maximize accuracy, or 10 s on a phone to keep latency low.

The cadence (how often the live transcript updates) is always auto-adapted: if a transcription pass takes longer than expected, updates back off so the queue never grows. Enable **Display more details** in settings to see the current window size, step interval, and per-tick processing time below the live transcript.

This feature was implemented with [Claude Code](https://www.anthropic.com/claude-code).

</details>

### Phrase Boosting

<details>
<summary><strong>Details</strong></summary>

Speech models reliably mis-hear words they rarely saw in training: personal names, local place names, drug names, niche jargon, acronyms. **Phrase boosting** lets you give the decoder a short list of words and phrases to favor, so acoustically ambiguous audio resolves toward them instead of a more common look-alike.

Open the settings panel and find the **Phrase boosting** group:

- **Boost phrases**: one phrase per line, with up to three optional colon-separated fields (`phrase:WEIGHT:MINP:AUG`). The full per-line syntax is in the collapsible reference below; the two most common fields are:
  - `phrase:WEIGHT`, e.g. `acetaminophen:2.5`. A positive weight nudges the decoder *toward* the phrase; a **negative** weight pushes it *away* (a penalty), e.g. `um:-3` to suppress a filler word. The valid range is -10 to 10 (nonzero); an out-of-range or zero weight is ignored with an inline warning and treated as 1.
  - `phrase:WEIGHT:MINP`, e.g. `venlafaxine:5:0.1`, sets a per-phrase **min-p gate**: the phrase is only nudged when its token is at least `MINP` times as likely as the model's top candidate for that step. This keeps boosting a ranking nudge rather than a hammer that can hallucinate a phrase the model never considered, and unlike a fixed top-k it adapts to how confident the model is at each step (tight near a confident peak, wider when the model is unsure). Default min-p is 0.1 (at least 10% as likely as the top candidate).
- **Boost strength**: a global multiplier applied on top of every phrase's weight. Ranges from -10 to 10; set it to 0 to disable boosting without clearing your list. A negative strength inverts every phrase at once (boosts become penalties).
- **Augmenting a phrase into extra surface forms**: the decoder matches case-sensitive tokens, so `venlafaxine` alone does not match `Venlafaxine`. Add the `AUG` field (the third colon-separated field, see the reference below) to expand a phrase into Title Case, ALL CAPS, proclitic prefixes (so a vowel-initial term like `amoxicilline` also boosts `l'amoxicilline` / `d'amoxicilline`), and symbol-stripped forms (so `alpha-methyl` also boosts `alpha methyl`), e.g. `amoxicilline:5::faph`. Apply it to every following line at once with a `*:::AUG` defaults line.

Your phrase list and strength are saved locally (IndexedDB) and survive reloads. Like everything else in this app, boosting runs **100% in your browser**: nothing about your phrases is sent anywhere.

**Operator-provided lists (optional, self-hosted):** set the `BOOST_PHRASES_SOURCE` environment variable to a local folder of `.txt` files (one phrase per line, same per-line syntax as the box) or to an https URL pointing at a single `.txt` file. When at least one list is found, a selector appears above the box so users can pick which list to load; choosing one fills the box with that file's contents. The selector always includes a **Custom** entry for typing your own phrases (and that custom text is saved across sessions independently of the loaded files) and a **Disabled** entry that turns boosting off; switching to **Disabled** is instant even from a very large list because it just clears the phrases without rebuilding anything. A served list can ship pre-tuned by carrying its own per-phrase defaults on a `*:WEIGHT:MINP:AUG` line (see the collapsible reference below), and very large lists can be precompiled to `.pwc` files so the container skips re-encoding them on every boot (a server-startup saving, not a visitor-side one; see the collapsible reference below). When the variable is unset, no selector is shown and the box works exactly as described above (manual entry only). The bundled `docker-compose.yml` ships one curated list out of the box: it bind-mounts the repo's `phrase_boosting/` folder (currently a `french_medical` list) at `/boost-defaults` and defaults `BOOST_PHRASES_SOURCE` to it, so the selector is populated without any extra setup. Set `BOOST_PHRASES_SOURCE=` (empty) in your `.env` to ship no lists.

**Pre-selecting a default list:** set `VITE_PHRASE_BOOST_DEFAULT` to one of the served list names (a bare name like `medical` or `medical.txt`) to have it pre-selected for first-time visitors. The container refuses to start if the name does not match a list it is serving, so an operator typo can never silently fall back to manual entry. You can also pre-select a list per-link with the `?phrase_boost=<name>` query parameter (e.g. `https://your-host/?phrase_boost=medical`), which is handy for sharing a ready-to-use link. Neither the env default nor the URL parameter overrides a returning user's own saved selection; they only seed the default when the visitor has no saved choice yet. The bundled `docker-compose.yml` defaults this to `french_medical` (the shipped list); set `VITE_PHRASE_BOOST_DEFAULT=` (empty) in your `.env` to pre-select nothing.

<details>
<summary><strong>Full per-line syntax, how boosting works, and precompiled lists</strong></summary>

##### Per-line syntax

Each line is `phrase` followed by up to three optional colon-separated fields, `phrase:WEIGHT:MINP:AUG`:

- `WEIGHT` (default 1): the boost weight, -10 to 10 (nonzero). Positive nudges *toward* the phrase, negative *away* (a penalty). Out-of-range or zero is ignored with an inline warning and treated as 1.
- `MINP` (default 0.1): the per-phrase min-p gate, a number in (0, 1]; the phrase is only nudged when its token is at least `MINP` times as likely as the model's top candidate for that step. Unlike a fixed top-k rank, this adapts to the model's per-step confidence.
- `AUG` (default none): augment this phrase into extra surface forms. Any mix of `f` (Title Case), `a` (ALL CAPS), `p` (proclitic prefixes, e.g. `l'`/`d'` glued to a vowel-initial term), and `h` (strip symbols/separators, so `alpha-methyl` also boosts `alpha methyl`; covers `, . ' " - _ ? !` and friends). Two shorthands: `s` forces none (as-typed only) and `i` is all of them. Omit to leave the phrase as-typed, or set a list-wide default with a `*:::AUG` line (see below).

Leave an earlier field empty to keep its default while setting a later one, e.g. `venlafaxine::0.1` keeps weight 1 but sets min-p 0.1, and `amoxicilline:5::faph` sets all three.

A list can ship pre-tuned with a `*:WEIGHT:MINP:AUG` defaults line: it sets the default weight, min-p and augmentation for every line that follows it (until the next `*` line changes them), using the exact same fields as a phrase. So `*:2` makes the rest of the list weight 2, `*:::faph` augments the rest, and `*:1.5:0.1:fhp` sets all three; each empty field leaves that default unchanged, and a per-phrase field still overrides the `*` default. A `*` weight is a per-phrase *default*, not the global multiplier: the strength slider still scales everything (your typed phrases and the list) on top of it, so a list's `*:2` and a slider at 1.5 give an effective weight of 3. A list can also override the proclitic prefixes used by the `p` augmentation with a `#!prefixes a' b' ...` line (whitespace-separated); the default is the French elision set (`l'`, `d'`, `L'`, `D'`). A prefix ending in an apostrophe only attaches before a vowel (so `l'amoxicilline` but never `l'beta`); any other prefix (e.g. Arabic `al-`) attaches unconditionally.

##### How it works

This is a browser port of the *concept* behind NVIDIA NeMo's [GPU-Accelerated Phrase-Boosting](https://github.com/NVIDIA-NeMo/NeMo/pull/14277) (see also issue [#14772](https://github.com/NVIDIA-NeMo/NeMo/issues/14772)). Each phrase is tokenized with a faithful reimplementation of the model's BPE tokenizer and inserted into a token-level **boosting trie**. During decoding, before each token is chosen, the trie adds an additive reward (shallow fusion) in **logit space** to the tokens that would start or continue one of your phrases. That reward is proportional to how much of the phrase the match commits to, so the first token of a long phrase earns only a fraction of its weight and the full weight is reached only when the phrase completes: without that, a token that merely *starts* a phrase would be rewarded as much as one that nearly finishes it, and on a large list that puts a standing bonus on a big slice of the vocabulary at every step (a reliable source of spurious inserted words). Deeper matches are also rewarded a little more on top, to encourage finishing a phrase once it starts. Adding to a logit is the principled log-domain nudge: it multiplies that token's probability before the softmax renormalizes, rather than crudely scaling the final probability. A **min-p gate** keeps the reward honest: a token is only boosted when its probability is at least a fixed fraction of the model's top candidate for that step (default 0.1, i.e. 10%, configurable per phrase), so a strong weight nudges the ranking without forcing a word the model never considered. This is the min-p rule from LLM sampling: it adapts to the per-step distribution (tight near a confident peak, wider when the model is unsure), where a fixed top-k rank would admit junk on confident steps and miss a plausible rare term on uncertain ones. A negative weight applies the same reward with the opposite sign, penalizing the phrase instead.

At beam width 1 this app decodes **greedily** (one best token per step), so boosting is best-effort: it biases each step toward your phrases, but it cannot recover a phrase the greedy decoder already discarded on an earlier frame. Raising the **Beam Width** setting (file transcription only; see below) lets the decoder keep several competing hypotheses, so a boosted phrase can survive in a lower-ranked beam until the audio confirms it, which is exactly the case greedy cannot recover. Beam search costs roughly Nx the decode time for width N, and a benchmark sweep showed a wider beam only helps when a phrase list gives the decoder a vocabulary to aim for (without one it is slower and slightly less accurate on technical speech), so the default is automatic and coupled to boosting: greedy while no phrase list is loaded, and a device-adapted width (up to 5 on a typical desktop) once one is. Setting the width yourself turns the automatic coupling off. Boost strength helps too, but very large values can distort otherwise-correct text, so start small and increase only as needed. Accented Latin text and ligatures (e.g. `isotrétinoïne`, `sœur`) are fully supported. Scripts the tokenizer has no tokens for (e.g. Chinese/Japanese/Korean) collapse to a single unknown token and cannot be boosted; such phrases are automatically skipped and listed in an inline warning rather than silently ignored. This is a tokenizer limitation, not a bug.

##### Precompiled lists (`.pwc`, self-hosted only)

When the model relay is on (the default), the container encodes each operator-provided list to token ids at boot and serves the result (a sibling `.json`) so visitors' browsers skip that work. Visitors are already fast either way; what is not free is that boot encode itself, which reruns on **every** container start and is slow for a very large (10k-100k phrase) list. Precompiling spares the **server** that repeated startup work (it does not change visitor speed). Compile the list once:

```bash
node scripts/compile-boost.mjs my-list.txt --model-dir /path/to/model
```

(any local download of the same model repo works, e.g. `hf download <repo> --local-dir /path/to/model`) and drop the resulting `my-list.pwc` next to `my-list.txt` in your `BOOST_PHRASES_SOURCE` folder. The `.pwc` is a gzip-compressed file (it is only ever read back by the container, never fetched by a browser, so it ships smaller). The container then reuses the `.pwc`'s token ids at boot instead of re-encoding, cutting container startup time, as long as its vocab signature matches the model. If the model (hence vocab) differs, the stale `.pwc` is silently ignored and the `.txt` is re-encoded, so a mismatched `.pwc` is never wrong, only skipped. `.pwc` reuse is local-folder only (the single-URL form always re-encodes).

</details>

This feature was implemented with [Claude Code](https://www.anthropic.com/claude-code).

</details>

### Remote Microphone (Phone as Mic)

<details>
<summary><strong>Details</strong></summary>

**No microphone? No problem!** Use your phone as a wireless mic via WebRTC. Audio is encrypted between the two browsers with a hybrid post-quantum key exchange (ECDH P-384 + ML-KEM-1024, then AES-GCM-256, the CNSA 2.0 sizes): an attacker must break both halves to read a session, so a recording made today stays safe against a future quantum computer. The signaling server and any relay only carry encrypted data and never see the plaintext audio. The keys are renewed every 10 minutes without interrupting the audio, so a key stolen later cannot decrypt what was sent before it. When both browsers support it (WebCodecs), the audio is compressed with Opus (about 16 times smaller than raw PCM), which helps on weak mobile connections; otherwise it is sent as raw 16-bit PCM.

That guarantee has one limit worth knowing: the same server that relays the audio also serves the web page (the JavaScript doing the encryption) to both the computer and the phone. It holds against a relay or network that is hostile, or a server that is curious after the fact, but not against an instance that serves modified code: a compromised or malicious operator could ship a page that sends the audio elsewhere, and no in-page check can detect that. Use an instance you trust, or host your own.

1. Click the **Phone Mic** button in the app
2. A QR code appears, scan it with your phone
3. Grant microphone permission on the phone
4. The two devices pair on their own, with no code to compare. The QR code carries a one-time secret in its `#` fragment, which browsers never send to any server, and both devices mix it into the encryption keys. A signaling server that tried to swap the encryption keys (a man-in-the-middle on the supposedly end-to-end channel) cannot know that secret, so its keys do not match, the first encrypted message fails to decrypt, and pairing aborts with an error instead of connecting. This is why the QR code must only be shown to the phone you are pairing: anyone who sees it holds the secret. Note that when the phone's camera app opens the QR, the browser saves the full link, secret included, in its history (and history sync) before the page can do anything; the page only clears it from the address bar. To make that saved link worthless, the computer retires the QR's secrets as soon as your phone has paired: it sends the phone fresh ones over the encrypted channel (kept in memory only) and the server stops accepting the old ones. The remaining window is before the first pairing: someone who read the history in those few seconds could pair in the phone's place and send audio to your computer (you would see a phone connected), though never decrypt your own session. Details in the remote-mic threat model in [ARCHITECTURE.md](ARCHITECTURE.md#remote-mic-threat-model).
5. Speak, and encrypted audio streams to the computer in real time
6. Click **Stop** on either device, and the audio is transcribed normally

#### Send a saved audio file from the phone

Once paired, the phone page also offers **📁 Send an audio file**. Pick any
audio file on the phone (mp3, m4a, wav, ...) and it is decoded to PCM **on the
phone**, then streamed through the exact same end-to-end encrypted tunnel the
live mic uses. The computer chunks, resamples and transcribes it identically
to a recording, including resumable long-audio chunking, and there is no separate
upload path and the relay still only ever sees ciphertext. A progress bar
shows the (faster-than-real-time) transfer, which you can cancel. Very long
files are truncated on the phone with a warning (the session limit is roughly
60 minutes of 16 kHz audio). The phone never resamples: it sends the decoded
PCM and the desktop downsamples it, exactly like a live phone mic, so the
decode path stays robust across browsers including iOS Safari. This is handy
when the file lives on your phone but you want it transcribed on the desktop.
Built with the help of Claude Code.

#### Reconnecting after a drop

Phone connections drop (the screen locks, you switch apps, the Wi-Fi flaps).
When that happens the desktop **keeps the same room open and waits** for the
phone to come back, rather than forcing you to start over. The QR code it then
shows is a refreshed one: the codes of a pairing that already happened stop
working (see the history note above). Two layers of recovery cover it:

- **Automatic reconnect.** The phone remembers the pairing (with the refreshed
  secrets the computer sent it) and silently re-joins the same room with a
  short exponential backoff. A brief flap usually
  recovers on its own with no interaction.
- **In-page camera re-scan.** If auto-reconnect can't recover (too many
  failures, or the phone page was reloaded and lost the link), tap **📷 Scan QR
  code** on the phone. The rear camera opens right in the page and you scan the
  QR now shown on the computer to re-pair, with no need to leave the page or open
  a separate barcode app. This is also the way back if the phone dropped right
  after pairing, before it received the refreshed secrets. (Re-pairing always
  runs a fresh key exchange and key confirmation, so the end-to-end guarantee is
  unchanged.)

If you ever want a brand-new pairing instead, click **Generate new QR** on the
computer. An unused room expires after 10 minutes; a room in use (phone connected) stays alive until 10 minutes after the phone leaves, with a hard cap of 60 minutes, after which you'll need a new QR.
Built with the help of Claude Code.

#### Requirements

- **Local network only**: works out of the box with no extra config (STUN-only / direct P2P).
- **Over the internet**: requires a [coturn](https://github.com/coturn/coturn) TURN relay. A commented-out coturn service is included in `docker/docker-compose.yml`: uncomment it and set `TURN_SERVER`, `TURN_SECRET`, and `TURN_EXTERNAL_IP` in `docker/.env`. If you already run coturn (e.g. for [WebSend](https://github.com/nicMusic/websend) or Nextcloud Talk), point to it and reuse the same `TURN_SECRET`.
- **Restrictive networks (last resort)**: when both direct WebRTC and TURN/TURNS are blocked (some corporate proxies strip UDP and the TURNS CONNECT upgrade), the signaling sidecar can forward the encrypted audio frames itself, over WebSocket (preferred) or HTTP long-poll. After the SDP exchange the client races WebRTC and the relay in parallel for ~10 s: WebRTC wins if it gets through, otherwise the relay takes over and the peer connection is torn down. Audio stays AES-256-GCM end-to-end, so the relay only ever sees ciphertext (it is purely a transport fallback). Enabled by default; toggle with `RELAY_ENABLE` (server) and `VITE_RELAY_ENABLE` (client).

See `docker/env.example` for all configuration options.

</details>

### Benchmark

<details>
<summary><strong>Details</strong></summary>

The sidebar has a **Benchmark** section that measures, in one click, every backend and precision your device can actually run, and folds the result into a single report you can read, copy, or send to whoever runs the instance.

Why it exists: the app's speed depends on hardware the maintainer does not own (how much SIMD your CPU exposes, how many cores are genuinely free, which GPU adapter your browser hands out, how your browser's WASM engine compiles the kernels). Real timings from real machines are the only way to decide what to optimise next.

**While it runs.** The benchmark drives the same loading and transcription paths you do, so the recording and file controls disappear for its duration: a capture would only fight the run for the model it is timing. When it finishes, the sidebar reopens on the results and scrolls to the report. If you had no model loaded when you started, none is left loaded afterwards (the weights in memory would be whichever combination the run ended on, not the one your settings show), so the Load model button comes back and the next load is the one you asked for.

**The table.** The whole table is drawn the moment you press Run: every row the run will measure is there from the start, marked as waiting, then shows what it is doing (loading, transcribing) while it does it, then settles into its number. A row that has already been measured keeps its result whatever happens to the rest of the run. The speed column reads audio per second of work, so 5x means five minutes of recording handled in one minute and bigger is better. Combinations this instance cannot serve are left out of the plan rather than measured into a failure, and a benchmark load never accepts a substitute precision: a row has to be the precision it claims or say it could not run at all.

**What it does.** It transcribes a short clip that ships with the app (an 11 s public-domain excerpt of JFK's inaugural address) once per selected combination, through the exact same code path a normal transcription uses, so the numbers describe what you really get rather than a synthetic micro-benchmark. You can add a long-audio profile (the clip repeated to about 90 s, which exercises chunking, seam stitching and parallel encoding) and ask for up to 3 runs per combination, in which case the median is reported.

**Before you start.** Only one model is kept in the browser cache at a time, so testing several precisions downloads them one after another, and the model you normally use is downloaded again afterwards. The estimated download is shown above the button, the row you already use costs nothing, and the ~2.3 GB fp32 rows are never pre-selected. The run finishes on your own combination, so the cache is left holding the model you actually use.

**What the report contains:** the timings (model load, wall time, time-per-second-of-audio, encode/decode split), what your CPU and GPU support (core count, memory class, CPU architecture and platform, WASM SIMD and threads, every WebGPU adapter your browser will hand out with its features and limits, the GPU names your browser reports through WebGL, the ONNX Runtime configuration in force), the app settings that change speed (threads, beam width, chunk window, whether phrase boosting was active), and a similarity score of each transcript against the clip's known sentence, which is how a backend that silently returns nothing gets caught. On a laptop with two GPUs, both the integrated and the discrete one are listed: a timing nobody can attribute to a chip answers nothing. Browsers expose no CPU model name, to anyone, so that is one thing no report can carry.

**What it does not contain:** no audio, no transcript, no user agent, no time zone, no languages, no screen size, no storage estimate, and no identifier of any kind. The anonymiser is an allowlist rather than a blocklist, so a probe added later cannot leak into a report by accident, and both halves of that promise (what is kept, what must never appear) are asserted by the test suite, including against a real browser.

**Sending is always a decision.** The full report text is shown before anything happens. Nothing is transmitted unless you press "Send to the developer"; a checkbox lets you opt into sending future reports automatically once you have seen what one looks like. If the instance does not collect reports, the send button does not exist at all and the section is copy-only.

#### Collecting reports (self-hosting)

Report collection is off by default. To enable it on your own instance:

1. Uncomment the `../benchmark_reports:/benchmark-reports` volume in `docker/docker-compose.yml`.
2. Set `BENCHMARK_REPORTS_DIR=/benchmark-reports` in `docker/.env`.
3. Make sure the host folder is owned by UID 1000 (the container writes as that user).
4. To bring the reports to your machine, run `./benchmark_reports/sync.sh` (same `VPS_USERNAME`/`VPS_IP`/`VPS_PORT` environment as a deploy; `--dry-run` shows what would move). It is a two-way, add-only merge: no delete in either direction, a name already present on the receiving side is never overwritten, only top-level `report-*.json` files move, it pulls before it pushes, and it verifies afterwards that no pre-existing report changed and neither side is missing one.

The entrypoint probes the folder at startup and derives the client-side switch from it, so a folder it cannot write leaves the section copy-only with a warning in the container logs, instead of showing visitors a button that always fails.

Reports arrive at `POST /api/signal/benchmark-report` on the signaling sidecar: rate-limited to 3 per minute per IP and to 30 per minute for the whole instance (`BENCHMARK_REPORTS_MAX_PER_MINUTE`, so an address-rotating flood cannot fill the folder in minutes), capped at 32 KB each and at 20000 files total, checked for shape (known fields only, no prototype-polluting keys, bounded depth and string length, no control characters, so the stored file is safe to merge or print), and stored one report per file under a name the server picks itself (nothing from the request reaches a path). Nothing about the sender is written next to the payload, because a report that is anonymous in the browser should not stop being anonymous on arrival.

</details>

## Performance and Hardware

### Performance on commodity hardware

This app is meant to run on the machine you already own, which is usually a laptop with no usable GPU. A large share of the work here therefore goes into extracting as much speed as possible from ordinary hardware, and into never making your machine pay for a choice that does not suit it.

Concretely that has meant: decoder graphs that return only the top-K logits, so each decode step stops copying a full vocabulary row out of the model; a 60-second chunk window chosen by measurement rather than habit; encoding spread across background workers when, and only when, the machine has cores genuinely free; and a backend chosen by timing both paths on your own hardware instead of trusting a number from someone else's GPU ([Autoconfigure](#autoconfigure-measuring-instead-of-guessing)).

On the processor path the app also runs its own build of the inference engine, with integer kernels written for this model's quantized encoder: on a 3-minute recording it cut transcription time by about 40 % in Chromium and Firefox alike. See [A CPU runtime built for this app](#a-cpu-runtime-built-for-this-app).

The rule behind all of it is that a claim only survives if it was measured on a real machine through the real app. That is also how the largest win in this release was found: WebGPU had been switched off for a month on a diagnosis that turned out to be wrong (see the next section), and the actual fix took a 3-minute clip from 12 min 39 s to 8.5 s.

The same rule cuts the other way, so it is worth stating plainly. Comparing the shipped 9.9.0 build against the shipped 10.0.0 build on the same 6.5-minute recording, with the arm order rotated every repetition, the GPU path got **50x faster** (1004 s to 20 s) while the CPU path got about **7 % slower** (104 s to 111 s, 20 runs per arm). That CPU cost is not several changes each taking a little: everything 10.0.0 changed about CPU work other than the chunk window measures +0.5 %, which is nothing at all. The whole of it is the chunk window going from 20 s to 60 s, and that was bought deliberately, because a longer window means fewer stitch seams and about half a point of WER better accuracy. The window is adjustable in Settings if you would rather have the 7 % back.

Every measured change is listed in the [release notes](./app/ui/changelog/), and you can measure your own machine with the built-in [Benchmark](#benchmark).

### A CPU runtime built for this app

The app runs on [ONNX Runtime Web](https://onnxruntime.ai/), and the stock build of it leaves a lot on the table for this particular model. Profiling the encoder on the processor backend showed that 83 % of its time goes into one operator, `MatMulNBits`, the matrix product against the quantized (int8, 4-bit or 2-bit) weights. On WebAssembly the stock runtime has no integer path for it: every call expands the weights back to 32-bit floats and runs a float matrix product, so the quantized model pays float compute and only saves download size. Asking for integer accuracy in the model file changes nothing; on WebAssembly the flag is ignored.

So the app ships its own build of ONNX Runtime, identical to the stock one except for that operator:

- **Integer kernels for 8, 4 and 2-bit weights.** Activations are quantized per block on the fly and multiplied against the weights as integers with WebAssembly SIMD, with the scaling folded in once per block. Each kernel was checked against an exact reference (relative difference below 1e-6) before going near the app.
- **Two builds, picked by feature detection.** One uses relaxed SIMD (the dot-product instructions Chromium and Firefox expose), the other plain SIMD128 for engines without it, such as Safari. The page asks the engine which instructions it validates and loads the matching file, so the choice is deterministic rather than a timing guess.
- **An upstream bug fixed along the way.** A platform guard in the stock runtime zeroed every 4-bit output on WebAssembly once the integer path existed; the patch corrects it.
- **Reproducible and pinned.** `scripts/ort-custom/build.sh` builds it from the pinned upstream tag with a pinned compiler and records every input; a unit test fails if the vendored ONNX Runtime version, the patch, or the shipped bytes ever stop matching that record. The files go through the same integrity manifest as every other runtime file.
- **Stock is always the fallback.** A missing or tampered file, or a runtime that cannot build a one-node test session, puts that page on the stock runtime before any model loads, so the custom build can only add speed. The GPU backend keeps the stock runtime (the custom build has no WebGPU support), and switching between the two reloads the page once.

Measured through the real app, transcribing the 3-minute test recording on the processor backend with the int8 encoder (greedy, 3 interleaved runs per arm, on a busy machine):

| Browser | Stock runtime | Custom runtime | Change |
|---|---|---|---|
| Chromium 156 | 144 s | 86 s | -40 % |
| Firefox 157 | 117 s | 66 s | -44 % |

The custom transcripts were word-for-word identical in both browsers, and differed from stock by one word out of 360. Accuracy was also gated on 691 FLEURS utterances before shipping: word error rate 5.02 % against 5.08 % for int8, 4.99 % against 4.98 % for 4-bit, both within noise. The plain-SIMD build is slower than the relaxed one (in an encoder benchmark it gained little for int8 in Chromium, and about 1.5x for 4 and 2-bit); it has not been measured through the app.

To compare for yourself, or if something looks wrong, set **CPU runtime** to **Stock** under Model and performance in the settings, or add `?ortep=stock` to the address. (Kernels, build and measurements done with the help of [Claude Code](https://claude.com/claude-code).)

### Choosing between CPU and GPU

The app used to pin every user to the WASM (CPU) backend with the int8 encoder, on a reason that has since been proven wrong. It is worth telling properly, because the wrong answer sounded convincing for a year.

WebGPU used to measure roughly 15x slower than WASM int8 on this model. The blame fell on the encoder (a Conformer), which emits hundreds of dynamic-shape operators the browser WebGPU runtime ([onnxruntime-web](https://onnxruntime.ai/)) has no GPU kernels for: it runs those on the CPU, splitting the encoder into GPU/CPU islands, and the GPU sat near 0% utilization while the weights were plainly in VRAM. That story fit the symptom and was still wrong.

The real cause turned out to be the page itself. The runtime yields to the event loop about 2000 times per encoder run, and Chromium delivers those callbacks no faster than the page produces compositor frames, process-wide. The transcribing spinner alone was therefore taxing every one of those 2000 yields. Pausing page animations for the duration of a GPU run removed the whole tax: the same 3-minute clip went from 12 min 39 s to 8.5 s. On the reference machine (an RTX 3090 Ti) WebGPU now finishes a 6.5-minute recording in about 20 s against about 111 s for WASM int8, roughly 5x faster rather than 15x slower.

So WebGPU is available again. It is not selected for everyone, though, because "is the GPU faster here" is a question about your machine, not about this model, and getting it wrong is expensive in one direction: the GPU path downloads 1.2-2.4 GB of weights instead of about 600 MB. Rather than extrapolate from one measured GPU to every visitor, the app measures the machine it is running on and only moves you to the GPU on a clear win (see [Autoconfigure](#autoconfigure-measuring-instead-of-guessing) below). A machine with no GPU, or with a GPU that cannot run the model, stays on the CPU path exactly as before. And if the model source itself ships no GPU version of the encoder, which is what a self-hosted deployment pointed at a CPU-only model repo looks like, the load falls back to the CPU version and tells you it did, rather than failing.

The precision buttons also describe THIS instance, not the precisions the app knows in the abstract. While the page loads, the app asks whichever model source a load would really use what it holds, and greys out the precisions that source cannot serve, each one saying why: the backend cannot run it, this GPU does not report `shader-f16`, or the source does not host the file. Those point at three different people (the build, your hardware, your instance's operator), so they are never collapsed into one message. If the listing cannot be read, every precision stays offered exactly as before: an unsure check must not take away a choice that would have worked.

If the precision you are on turns out not to be hosted after all (a stale saved setting, a mirror that changed under you), the app looks for another precision the GPU can run and this source does host, cheapest download first, and loads that instead: you keep the backend you chose, and the notice names what was asked for, what was loaded and roughly how large it is. Only when no GPU precision can be served at all does it fall back to the processor.

When a fallback happens, the controls move with it: the backend switches (it has to, since the retry reads it) and the encoder precision follows, so your saved settings never quietly disagree with what the panel shows. The repository picker is deliberately left alone, so a model switch you just asked for is not cancelled behind your back.

Because the app is allowed to resolve your selection differently in all of those cases, the settings panel shows a **Currently loaded** line above the model controls whenever a model is up: the backend, the encoder precision that really mounted, and whether the weights came from HuggingFace or from this server. The controls under it describe what the NEXT load will ask for; that line describes what is answering right now, and says so explicitly when the two disagree.

If you ever need to rule the GPU out (troubleshooting, or a driver that misbehaves), add `?webgpu=0` to the address and reload: that forces WASM for that page load without changing your settings. (This analysis, and the app, were done with the help of [Claude Code](https://claude.com/claude-code).)

### Autoconfigure: measuring instead of guessing

Whether a GPU beats the CPU for this workload depends entirely on the machine, so the app measures it there instead of guessing. Two small ONNX graphs (about 5 MB together, shipped with the app) are downloaded quietly in the background of a normal page load, and the first time you load the model they are timed on both paths: the int8 one through WASM, the fp32 one through WebGPU. The processor side is what that backend really runs; the graphics side is the heavier of the two precisions it might, so the measurement understates the GPU rather than flattering it, which is the only direction a wrong answer here is affordable in. The faster one wins and is selected before the download starts, so the verdict decides which weights you fetch. The measurement is skipped entirely when the graphics card has nothing the app would put on it unasked (its default is fp16 with `shader-f16` and int8 without it, and the model source does not host that file): there is no point spending two timed runs proving a card is faster only to load on the processor anyway.

Some details that matter more than they look:

- **It only switches you to the GPU on a clear win** (at least 2x). A GPU that is merely a bit ahead is not worth 1.2-2.4 GB of extra download.
- **Every failure keeps you on the CPU.** No adapter, a GPU that cannot run the graph, a broken measurement, or an arm that hangs: all of them resolve to WASM, because that is the answer that costs nothing.
- **It never overrides a choice you made.** Pick a backend yourself and the probe stops deciding for you.
- **It runs once per machine.** The verdict is stored and reused, and re-measured only when the app updates, the GPU changes, or 90 days pass, since a driver update can move GPU speed silently.
- **You can re-run it at any time** with the "Autoconfigure optimal performance" button in Settings.

The measurement pauses page animations while it runs, for the same reason the real GPU runs do (see above). On a machine with no GPU, and under `?webgpu=0`, none of this runs or downloads anything at all. (Built with the help of [Claude Code](https://claude.com/claude-code).)

## Self-Hosting

### Offering several models

`VITE_MODEL_REPO` accepts a comma-separated list of HuggingFace repos, not
just one. With a list, the sidebar's *Model and performance* section grows a
model picker, and the first entry is what a visitor who has never chosen
gets:

```bash
# In docker/.env:
VITE_MODEL_REPO=Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx,Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx
```

That pair is what `docker/env.example` suggests: the multilingual default
first, then the French medical fine-tune, UltiMed v1 (see the top of this
README for what each one is). UltiMed v2.1
(`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx`) can be appended as an
alternative, a normal pick remembered like any other. The reference deployment appends
v2.1, `Olicorne/parakeet-tdt-0.6b-v3-redux-onnx` and the experimental
`Olicorne/parakeet-tdt-0.6b-v3-redux-UltiMed-v2-experimental-onnx` to the same list.

No spaces around the commas: a space is not a legal HuggingFace repo-id
character, and the container refuses to start rather than serve an id it
cannot resolve. A visitor's choice is remembered, and switching model
downloads the new weights and drops the old ones from the browser cache, so
switching back downloads again.

A link can pin one of them with `?model=<query>`, matched loosely against
the list, so `https://your-host/?model=ultra-ultimed-v1` selects
`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx`. Unlike `?phrase_boost=`, this
one **does** override a returning visitor's saved choice, since a link that
landed on whatever the recipient last used would not be worth sharing. It
is deliberately not saved over their choice: their own pick is back on their
next ordinary visit. A `?model=` value that matches nothing, or that matches
two repos equally well, is ignored rather than guessed (with both UltiMed
versions listed, `?model=ultimed` matches both, so it is ignored).

The pre-v2 UltiMed ids (`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-onnx` and
the older `Olicorne/parakeet-tdt-0.6b-v3-UltiMed-onnx`) are replaced by the v1
id, and the v2 id (`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2-onnx`) by the
v2.1 id, wherever they appear: in `VITE_MODEL_REPO` (the entrypoint logs the
substitution and the relay allowlists the new id), in a visitor's saved choice,
and in a `?model=` link. To serve UltiMed v2.1 too, list
`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx`.

A repo whose id ends in `-experimental-onnx` (the redux-UltiMed hybrids) is
listed last in the picker, marked experimental, warned about when picked, and
never remembered as the visitor's choice.

Built with [Claude Code](https://claude.com/claude-code).

### Medical Dictation Mode

There is a one-click setup for French medical dictation, reachable two ways:
the **Mode Dictée Médical** button at the top of the settings sidebar, or a
`?mode=med` link (`medecin`, `médecin`, `medical`, `doc`, `doctor` and
`ultimed` all work too, in any capitalisation). Both apply the same preset:

- the **UltiMed** model, if this instance offers it;
- the **French medical phrase list** (`french_medical.txt`) at its default
  strength and min-p gate;
- **30-second chunks** for long audio, instead of the usual 60;
- the audio **slowed down to 80%** before the final transcription (pitch kept, the live preview is unchanged), which helps with fast speakers; the "Slow down the audio" setting in the "Model and performance" section, 100 turns it off;
- the **dictation view** as the default transcript display, and the **drug-name and medical-term correction** view;
- **auto-copy to the clipboard**, so each finished utterance is ready to paste
  into a record. This is the one setting the preset switches *on* rather than
  resetting: it ships off because the system clipboard is readable by other apps
  and extensions, and a dictation station trades that for the click it saves on
  every utterance. Uncheck it in the General section if you would rather not;
- **int8** precision on the processor and **fp16** on the graphics card, so the
  choice is already right whichever backend this machine ends up on. Both are
  written, and both REPLACE an earlier hand-picked precision: a medical mode
  link sets up the whole station, so a station once switched to the 2.4 GB
  encoder by hand stops fetching it;
- a **French interface**;
- an **autoconfigure run on page load** rather than at the Load Model click, so
  the processor-vs-GPU question is settled before you touch anything. Here it
  measures even a machine whose backend was once picked by hand, unlike the run
  on an ordinary page load: asking for medical mode is asking for the whole
  station, and the preset above already replaces the model, the window, the
  view, the interface language and both encoder precisions, every one of which
  you may equally have set yourself. It still measures a given machine only
  once, and still does nothing at all on a machine with no GPU.

Unlike `?model=`, this one **is** saved: a link named "medical mode" is a setup
instruction, so the machine stays configured after a plain reload. Every one of
those settings is still an ordinary control you can change afterwards. A
`?mode=` value that is not one of the aliases above means "no opinion" and
changes nothing.

Two pieces depend on the operator: the preset can only select the UltiMed model
if it is listed in `VITE_MODEL_REPO`, and it can only load the medical lexicon
if `french_medical.txt` is among the lists served through
`BOOST_PHRASES_SOURCE`. When one is missing, the rest of the preset still
applies and a console warning says which piece was skipped.

Built with [Claude Code](https://claude.com/claude-code).

### HuggingFace Model Relay

Some visitors cannot reach huggingface.co (a hospital or corporate proxy, a national block) but can reach your site. For them, the container relays the models: the browser tries HuggingFace first, and if that fails it asks this server's `/models/` path instead. The signaling sidecar answers by **streaming** the file from HuggingFace as it arrives. Nothing is stored on disk, and memory stays at a few small buffers per download no matter how big the file is. Range requests are passed straight through, so an interrupted download resumes.

This is on by default and needs no setup. When a model came through the relay, the app tells the visitor: a notice above the transcript says HuggingFace was not reachable from their network, and the sidebar labels the loaded model "relayed by this server".

Only the repos in `VITE_MODEL_REPO` and the two diarization repos are relayed, each at its configured revision. Anything else gets a 404, so this is not an open proxy. At container **start** (not at image build, which is cached and says nothing about the host the container really runs on) the entrypoint fetches each relayed repo's file listing and `vocab.txt` from HuggingFace. If any of them fails, the container **refuses to boot**, so a relay that cannot reach HuggingFace is never deployed without anyone noticing.

Settings, all in `docker/.env` (see `docker/env.example`):

- `HF_TOKEN`: optional HuggingFace token, used only server-side and never sent to browsers. Anonymous requests share a lower rate limit per server IP; a token raises it. A token also lets the relay serve a private or gated repo the token can read, and that repo then becomes publicly downloadable through `/models/`. A read-only token is enough.
- `HF_RELAY_MAX_STREAMS`: maximum concurrent file downloads across all visitors (default 16, and 8 per visitor). Extra requests get a 503 with `Retry-After`, and the browser retries.
- `HF_MODEL_RELAY=false`: turns the relay off. Browsers then download straight from HuggingFace and nothing else.

Every relayed download crosses your server twice (in from HuggingFace, out to the visitor), so count that against your bandwidth.

The app also checks in the background, from page load, whether HuggingFace is reachable at all (a HEAD to its API, four-second budget). This matters on networks that blackhole outbound traffic rather than refusing it: there the HuggingFace-first attempt does not fail, it **stalls** for a full browser connect timeout before the relay is even tried. When the check comes back negative, the load starts from `/models/` and skips the doomed attempt, and the two diarization models follow the same answer. If `/models/` then fails, HuggingFace is tried anyway, so the reorder cannot cost a load. No answer at all leaves the ordering unchanged.

**Checking the relay from a browser.** On a machine where HuggingFace works, the relay normally never serves anything. To exercise it, open the sidebar's **Debug** section and set **Model source (/models relay)** to **Force relay**: every weight then comes through `/models/`, and the sidebar labels the loaded model "from HuggingFace, relayed by this server". **HuggingFace only** does the opposite and never touches `/models/`. **Auto** (the default) is the behaviour described above. The choice is saved, and the console logs `[App] relay debug mode: ...` while it is not Auto.

**Migrating from the old local mirror.** `LOCAL_MODEL_PATH`, `PRECOMPRESS_MODELS` and `VITE_MODEL_SOURCE` are gone, along with the bind-mounted model folder they configured. The container refuses to start while any of them is still set, or while anything is still mounted at `/models`, so a leftover setting cannot be silently ignored. Remove them from `docker/.env`, drop the model volume from your compose file, and delete the folder.

Built with [Claude Code](https://claude.com/claude-code).

### OpenAI-Compatible API Server

The browser app is the product; but the same pipeline can also be served headlessly over HTTP, for a client that already speaks the **OpenAI audio-transcription API** (the OpenAI SDKs, Open WebUI, note-taking plugins, `whisper.cpp`'s client, a curl script). That server lives in [`scripts/openai-like-server/`](./scripts/openai-like-server/README.md) and ships its own hardened `Dockerfile` + `docker-compose.yml`.

```bash
cd scripts/openai-like-server
cp env.example .env                 # MODEL_DIR is the only mandatory value
docker compose up -d --build

curl -sS -F file=@meeting.ogg http://127.0.0.1:8002/v1/audio/transcriptions
# {"text":"..."}
```

What it gives you beyond a plain wrapper:

- `POST /v1/audio/transcriptions` with `json` / `text` / `srt` / `vtt` / `verbose_json`, plus the whisper.cpp (`POST /inference`) and whisper-asr-webservice (`audio_file`, `output`, `initial_prompt`, `hotwords`, ...) spellings.
- **Phrase boosting over HTTP**: pick a wordlist per request with `phrase_boost=<name>`, or send terms inline. OpenAI's `prompt` field lands here, since parakeet has no text conditioning to bias with.
- **Speaker diarization** as an opt-in `diarize=true`, using the same engine the browser app uses, so labels match.
- Whisper flags/fields it cannot honour are **rejected with an explanation**, never silently ignored, so a transcript is always what was asked for.
- Bearer auth (empty key = no auth, and it refuses to start keyless on a non-loopback address), a strict FIFO queue with 429/504, an upload cap, non-root read-only container, and a log that never contains your transcripts.

It **imports** this repo's pipeline rather than reimplementing it, so its output is byte-identical to the `scripts/transcribe.mjs` CLI for the same options. See its [README](./scripts/openai-like-server/README.md) for the full API reference.

Built with [Claude Code](https://claude.com/claude-code).

## Troubleshooting

### Resetting the app

If a saved setting ever leaves the app in a broken or frozen state (so the in-app
**Reset All** can no longer be reached), load the page with `?reset` appended to the
URL, e.g. `https://your-instance/?reset`. This wipes the saved settings and boots on
defaults; the `?reset` is then stripped from the address bar so a normal reload does
not keep purging. Your transcript history lives in a separate store and is left
intact. A `#reset` hash fallback is also honoured on a fresh load or reload.

Built with [Claude Code](https://claude.com/claude-code).

### Mobile debugging

Append `?debug=1` to any URL to load the in-page [eruda](https://github.com/liriliri/eruda)
devtools, useful for inspecting console logs and network requests on a phone
where you cannot open desktop devtools. Eruda is vendored locally (served
from same-origin with SRI), so nothing is fetched from a CDN at runtime.

Examples:

- Main app: `https://your-host/?debug=1`
- Remote-mic page: `https://your-host/remote-mic.html?debug=1#ROOMID:SECRET:K`
  (the room info is in the hash fragment, so `?debug=1` goes before the `#`)

Without `?debug=1`, no devtools surface is shipped to the user.

## Project

### Architecture

For a file-by-file map of the codebase (the inference engine, the UI, the
signaling server, Docker packaging and the test suite) see
[ARCHITECTURE.md](./ARCHITECTURE.md).

### Related repositories

The models this app loads, and the French medical ASR stack behind them, are all public.

| Repository | What it is |
| --- | --- |
| [Olicorne/UltiMed-ASR-FR-v2](https://huggingface.co/datasets/Olicorne/UltiMed-ASR-FR-v2) | The dataset the fine-tune was trained on: 601,228 clips / 3,348 h of synthesized French medical speech, plus an eval-only [PARROT](https://doi.org/10.1016/j.ejrai.2025.100066) subset. |
| [Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx) | The French medical fine-tune (UltiMed v1), exported to ONNX (fp32 / fp16 / int8 / w4a8). The app's default medical model, the one medical mode picks. |
| [Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx) | UltiMed v2.1 (released 2026-12-07), exported to ONNX (fp32 / fp16 / int8 / w4a8): the v2 dataset retrained with v1's recipe, better than v1 on real dictation (real-voice WER 9.5 vs 11.3, English 5.7 vs 7.4, drug names tied). A supported alternative to v1, not experimental: same tokenizer and file layout, only the weights differ. |
| [Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx) | [moondream/parakeet-ultra](https://huggingface.co/moondream/parakeet-ultra) exported to ONNX (fp32 / fp16 / int8 / w4a8). |
| [Olicorne/parakeet-tdt-0.6b-v3-redux-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-redux-onnx) | [moondream/parakeet-redux](https://huggingface.co/moondream/parakeet-redux), a ternary-weight model, exported to ONNX (fp32 / fp16 / int8 / w4a8 / w2a8, the last three packing the ternary weights exactly). |
| [Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx) | The plain v3 export the fine-tune builds on: the upstream ONNX re-quantized for int8 accuracy on long audio and graph-optimized for browser speed. Superseded by the ultra export and no longer offered by the app; kept online so existing links keep working. |
| [Olicorne/Nemotron-3-Diarization-web-onnx](https://huggingface.co/Olicorne/Nemotron-3-Diarization-web-onnx) | [nvidia/Nemotron-3-Diarization](https://huggingface.co/nvidia/Nemotron-3-Diarization), the speaker-diarization model, exported to ONNX for the browser (fp32 / fp16 / int8). |
| [plumedorg](https://github.com/plumedorg/) | Plumed, cross-platform speech-to-text for French healthcare workers (a fork of [Murmure](https://github.com/Kieirra/murmure)), and its landing page. |
| [UltiMed-Org](https://github.com/UltiMed-Org) | The French medical ASR stack: the scripts that built the UltiMed-ASR-FR v1 and v2 datasets, the Voxtral TTS setups that voiced them, the NeMo training scripts of the fine-tunes, and the drug-name and medical-term fix rules behind the **Drugs** view. |
| **This repository** | The browser app documented here. |

### License

The application code is licensed under **AGPLv3** (see the LICENSE file).

Some bundled phrase-boosting lists include bacterial names derived from LPSN (List of Prokaryotic names with Standing in Nomenclature), which is licensed **CC BY-SA 4.0**, not AGPLv3: the `lorn` (List of Recommended Names for bacteria of medical importance) list, and the bacterial names merged into the `french_medical` list. See [ATTRIBUTION.md](./ATTRIBUTION.md) for details and the required attribution.

The interface font, [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) by the Braille Institute, is bundled under the **SIL Open Font License 1.1** (see `app/ui/vendor/atkinson-hyperlegible-next/LICENSE`).

The remote-mic post-quantum key exchange uses ML-KEM-1024 from [@noble/post-quantum](https://github.com/paulmillr/noble-post-quantum) by Paul Miller, bundled under the **MIT License** (see `app/ui/vendor/noble-post-quantum/LICENSE`).

### Acknowledgments

- **[ysdede/parakeet.js](https://github.com/ysdede/parakeet.js)** – Original project this is forked from
- **[LPSN (List of Prokaryotic names with Standing in Nomenclature)](https://lpsn.dsmz.de/)** – Source of the bacterial names in the `lorn` (List of Recommended Names for bacteria of medical importance) and `french_medical` boost lists, used under CC BY-SA 4.0 (see [ATTRIBUTION.md](./ATTRIBUTION.md))
- **[nvidia/parakeet-tdt-0.6b-v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3)** – The underlying ASR model by NVIDIA
- **[istupakov/parakeet-tdt-0.6b-v3-onnx](https://huggingface.co/istupakov/parakeet-tdt-0.6b-v3-onnx)** – ONNX conversion of the model
  - This was essential in allowing me to come up with my own improved quantization, available at [Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx)
- **[istupakov/onnx-asr](https://github.com/istupakov/onnx-asr)** – Python reference implementation
- **ONNX Runtime Web** – Makes browser inference possible
- **[nvidia/Nemotron-3-Diarization](https://huggingface.co/nvidia/Nemotron-3-Diarization)** – Streaming Sortformer speaker-diarization model by NVIDIA (OpenMDW-1.1), exported for the browser with Claude Code as [Olicorne/Nemotron-3-Diarization-web-onnx](https://huggingface.co/Olicorne/Nemotron-3-Diarization-web-onnx)
- **[3D-Speaker CAM++](https://huggingface.co/csukuangfj/speaker-embedding-models)** – Speaker-embedding model used to recognise a voice across recordings (Apache-2.0)

### Credits

This fork is based on **[ysdede/parakeet.js](https://github.com/ysdede/parakeet.js)** – all the heavy lifting and original implementation credit goes there. This would not exist without their excellent work.
