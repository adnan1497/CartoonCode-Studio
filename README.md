# Cartoon Studio

A free, Android-first, browser-based 2D cartoon studio. HTML, CSS and vanilla JavaScript. No backend, no login, no paid services.

## Status: Phase 4 (story to video)
Dashboard, New Project (9:16 / 16:9), My Projects (open, rename, delete), Recent Projects, Settings, local saving with IndexedDB, offline support.
Character Studio: Boy, Girl, Cat and Dog SVG characters, customization, expressions, action previews, library, duplicate, delete, JSON import and export.
Scene Studio: 13 SVG backgrounds, templates, 12 props, uploads, saved characters, text and bubbles, touch move/pinch/rotate, layers, duration, still preview, JSON import and export.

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
    css/character.css   Character Studio layout
    js/character-art.js      SVG parts and action poses (CCArt.svg, CCArt.pose)
    js/character-manager.js  character data, validation, import/export
    js/character-studio.js   library and editor screens
    css/scene.css       Scene Studio layout
    js/scene-assets.js       backgrounds, props, templates (SVG)
    js/scene-renderer.js     canvas drawing and hit testing
    js/scene-manager.js      scene data, validation, import/export
    js/scene-studio.js       Scene Studio screens and editor
    css/generator.css   story to video screen
    js/story.js              story parser and planner (Bangla, English)
    js/video.js              animation, sound and video recording
    js/generator-ui.js       story screen, voice recording, My Videos
    js/backup.js             full backup and restore
    js/app.js           screens, navigation, events

Later features go in new files (for example js/character-studio.js), loaded from index.html and added to FILES in service-worker.js.

## Publish with GitHub Pages
Settings > Pages > Source: Deploy from a branch > main, / (root) > Save.

## Run on a computer
    python3 -m http.server 8000
Then open http://localhost:8000

## Known limitations
- Data exists only in one browser on one device. No sync. Characters can be exported as JSON; projects cannot yet.
- Characters are front view only, so walking and running are simple previews.
- Clearing browser data deletes projects.
- Offline use works after one successful online visit.
- Story reading is rule based: it does not invent stories. No automatic male/female voices yet; record your own.
- Video is recorded in real time with the screen on. WebM files may not show their length in some players.
- The Scene Studio preview is still a still picture, and Scene Studio scenes are separate from story videos.
- Each scene stores its own copy of uploaded pictures. No undo yet.
