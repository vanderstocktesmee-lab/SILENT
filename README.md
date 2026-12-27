# SILENT · capture your forest, in sound

**SILENT listens to your patch of forest or garden.** Record a minute of audio or upload a sound clip, a bird-sound AI identifies which species are calling, and SILENT turns that into honest, concrete advice to make your patch healthier for birds and wildlife.

No account. No upload. The analysis runs **entirely in your browser** and your audio never leaves your device.

**Live demo:** https://samvdstockt-silent.static.hf.space

---

## How it works

```mermaid
flowchart LR
    A["Record or upload audio"] --> B["BirdNET AI in your browser"]
    B --> C["Species list + confidence"]
    B --> D["Acoustic profile: noise, wind, nature share"]
    C --> E["Advice for a healthier patch"]
    D --> E
    C --> F["AI ecologist (species list only, never audio)"]
    D --> F
```

**BirdNET is the ears, the AI ecologist is the expert.**

1. **Record or upload** - one big button, or drop any audio file (WAV, MP3, ...). Best results: 1-3 minutes, ideally around dawn.
2. **Species detection in the browser** - BirdNET+ (Cornell Lab of Ornithology and Chemnitz University of Technology, model V3.0-preview3.1) runs locally via onnxruntime-web. Audio is analysed in 3-second segments; species count from 35% confidence. The model (~95 MB) downloads once on the first measurement and is cached.
3. **Listen and verify** - every detection has a play button that replays the exact 3-second fragment. False positives (a "seal" in your garden) can be removed with one tap; all statistics and tips are rebuilt.
4. **Acoustic profile** - honest DSP measurements on the clip itself: acoustic activity, background noise floor, nature share of sound (energy above 2 kHz where birds sing vs below 2 kHz where traffic lives), clipping, and a wind signature. Bad recording? You get tips to record better, not a fake result.
5. **Quick tips (no AI needed)** - deterministic, local advice that always works, even offline.
6. **AI ecologist** - a language model turns the detection list into species-specific habitat advice ("this woodpecker needs dead wood: leave that standing trunk"). Only the species list and the acoustic profile are sent, through a tiny proxy so the API key stays a server-side secret. Strict rules: never invent detections, flag unlikely species as probable false positives, keep facts and interpretation separate.
7. **Location (optional)** - stays local, makes AI advice region-specific (native plants that fit your area).
8. **Measurements** - saved in your browser (IndexedDB + localStorage), replayable per species, exportable as a full .txt report. Saving can be turned off entirely.
9. **Installable app** - it is a PWA: install as an Android app (fullscreen, own icon), and analysis works offline after the first load. Only the AI advice needs internet.
10. **Two languages** - Dutch and English, one tap.

## Privacy

- Audio stays on your device. Always.
- Nothing is uploaded to any server by the app itself.
- The AI step sends only: species names with confidence, the acoustic profile numbers, and (optionally) your saved location.
- No accounts, no tracking, no cookies.

## Run it locally

Any static file server works:

```bash
# from this repository's root
python3 -m http.server 8000
# then open http://localhost:8000
```

The first measurement loads the embedded model files from `model/` and `ort/` (~112 MB). After that it works offline thanks to the service worker (`sw.js`).

## AI proxy (optional)

The AI ecologist works out of the box via a free Cloudflare Worker. To run your own, see [`proxy/`](proxy/): deploy `worker.mjs`, add your Z.ai key as the `ZAI_KEY` secret, and set the proxy URL in the app's AI panel.

## Android app

The PWA can be packaged as a Trusted Web Activity (PWABuilder / Bubblewrap) and installed directly. Users need no store: the signed APK can simply be shared.

## Repository layout

```
index.html          main app (web version)
app.js              all logic: recording, analysis, history, AI, i18n
styles.css          design system
sw.js + manifest    PWA: offline + installable
telefoon.html       phone-styled version
icons/              app icons
model/              BirdNET V3 model + species labels (base64-wrapped JS)
ort/                onnxruntime-web runtime files
proxy/              Cloudflare Worker proxy for the AI ecologist
```

## Credits and license

- Species detection: [BirdNET](https://github.com/klai24/BirdNET) by the Cornell Lab of Ornithology and Chemnitz University of Technology, model V3.0-preview3.1.
- Code of this repository: CC BY-NC-SA 4.0 (non-commercial). The BirdNET model keeps its own CC BY-NC-SA terms, so SILENT as a whole is non-commercial too.
- Made for a hackathon. Field advice is AI interpretation, not a field survey: always verify in the field.
