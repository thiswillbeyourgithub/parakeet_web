# 13.4.0 (2026-12-14)

## Look and feel

- New violet color scheme, with a light and a dark version.
- The app follows your system's light or dark setting by default. The new sun / moon button at the top switches it, and the choice is remembered on this device.
- The header now shows the version number and the author's name.

## New

- Guided tour: on your first visit, a short tour points out the main controls (loading the model, recording, opening a file, the settings). You can replay it any time from the About dialog.
- When a newer version is online while your tab is open, a banner offers to reload. The app never reloads by itself, so a recording or a transcription in progress is never interrupted.

## Privacy

- The anonymous usage statistics now also count whether a model loaded (and on which backend and precision), whether a transcription finished, with the audio length rounded into broad ranges, and whether the guided tour was finished or skipped. No file name, no audio and no text is ever sent.

## Security

- A third-party library (protobufjs) was updated to fix two flaws in how it decodes malformed input.
