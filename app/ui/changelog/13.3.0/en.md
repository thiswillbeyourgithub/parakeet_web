# 13.3.0 (2026-12-10)

## Models

- UltiMed v2.1 is now offered as a regular choice alongside UltiMed v1, which stays the default medical model. On real dictation v2.1 measured a word error rate of 9.5% against 11.3% for v1 (5.7% against 7.4% in English), with drug names tied. Links and saved choices that pointed to the old UltiMed v2 now load v2.1.

## Medical mode

- The French medical word list is now split in two: drug names are boosted at strength 1, other medical terms more gently (0.33). On 400 French medical clips (UltiMed v1, int8, beam 5) this lowered the word error rate from 4.37% without boosting to 4.19%.
- New **Slow down the audio** setting (Model and performance): the audio is stretched before transcription, without changing the pitch, which can help with fast speakers. Playback, saved audio and word timestamps are unaffected. Medical mode sets it to 80%.
- The drug-name and medical-term fixes now hold about 60,000 rules (up from about 25,000), including variants mined from UltiMed v2.1 on noisy, slowed-down and sped-up audio.
- A fix whose replacement starts with an article no longer doubles it after an elision: "l'asperlatine" stays as written instead of becoming "l'la scarlatine" (about 5,700 rules concerned).
- Dictation: "trois points" alone no longer becomes an ellipsis, so "trois points de suture" stays as written. "Trois petits points" and "points de suspension" still work.

## Remote microphone

- The phone-to-computer link now uses a hybrid key exchange (P-384 + ML-KEM-1024) and a longer QR secret, so a recorded session stays protected even against a future quantum computer.
- Once a phone has connected, the secret contained in the QR code is replaced, so someone reading the phone's browser history can no longer use it to take the phone's place.
- Both sides must run this version: an older tab left open on the phone or the computer will refuse to pair. Reload it.

## Fixes

- In rare cases the app could forget all your settings on the next reload. They are now kept.

## Security

- The signaling server's WebSocket library was updated to fix a flaw that let a peer exhaust the server's memory by flooding it with pings.
