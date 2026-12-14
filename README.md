# SOUND-FORGE

Offline-first audio stem and spectrum workstation.

- Svelte 5 and pure ES2024 JavaScript.
- Browser-native Web Audio processing.
- Local-first project storage.
- Capacitor 6 Android packaging.
- Vercel static deployment.

## Development

```sh
npm ci
npm run dev
```

Neural separation is optional and requires a compatible user-imported ONNX model. Built-in DSP separation is an estimate, not neural source separation.
