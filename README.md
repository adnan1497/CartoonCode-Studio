# কার্টুন স্টুডিও

A free, Android-first, browser-based 2D cartoon studio. HTML, CSS and vanilla JavaScript. No backend, no login, no paid services.

## Status: Phase 1
Dashboard, New Project (9:16 / 16:9), My Projects (open, rename, delete), Recent Projects, Settings, local saving with IndexedDB, offline support.

## Structure
    index.html          page shell and dialogs
    manifest.json       install information
    service-worker.js   offline cache
    icon-192.png        app icon
    icon-512.png        app icon
    css/style.css       design and desktop/tablet layout
    css/mobile.css      phone layout and bottom navigation
    js/storage.js       IndexedDB access (stores for characters, scenes, animations, audio, settings)
    js/project-manager.js   validation and project actions
    js/app.js           screens, navigation, events

Later features go in new files (for example js/character-studio.js), loaded from index.html and added to FILES in service-worker.js.

## Publish with GitHub Pages
Settings > Pages > Source: Deploy from a branch > main, / (root) > Save.

## Run on a computer
    python3 -m http.server 8000
Then open http://localhost:8000

## Known limitations
- Projects exist only in one browser on one device. No sync, export or backup yet.
- Clearing browser data deletes projects.
- Offline use works after one successful online visit.
- Studios and editing tools are not built yet.
