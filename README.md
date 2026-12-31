# OP Studio — Arogya Hospital

A browser-based daily OP poster editor. Plain HTML, CSS and vanilla JavaScript. No installation, build step, backend or API key required.

## Run locally
1. Extract the ZIP file.
2. Open `index.html` in a modern browser (Chrome or Edge recommended). Keep all files in their original folders. If browser file restrictions cause problems, serve the folder using VS Code Live Server or `python -m http.server 8000` and visit `http://localhost:8000`.
3. Connect to the internet for Anek Malayalam from Google Fonts. A fallback font is used if loading fails; export asks for confirmation in that case.

The extracted editor can use the background images packaged in the ZIP. To see later additions, use the published site after a new deployment. If Anek Malayalam is unavailable, export asks whether to continue with the fallback font.

## Deploy on GitHub Pages
1. Commit the contents of this folder to the repository root on `main`, including `.github/workflows/pages.yml`.
2. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. In **Actions**, run **Deploy OP Studio to GitHub Pages** on `main` if it has not already run. Each later push to `main` deploys the site and rebuilds the background list.

## Daily workflow
- Select the date, then open department sections in Today's doctors to select doctors directly. Search by doctor, department or qualification (including temporary doctors). The selected doctor's From/To timing fields appear immediately with their saved defaults; times can also be cleared or changed for the selected day, and overnight timings are allowed. Switch to **Selected** to review the poster order and timings, or remove doctors by tapping their Selected button.
- Add, edit or delete temporary doctors and departments in the library. Permanent records are read from GitHub. Reorder active groups and doctors using the arrows in the Editor.
- Select a template, colour theme and background independently. New posters use the OP cards template and Royal blue palette. OP cards group doctors beneath an overlapping dark department tab, with white timing badges. Changing the theme updates the poster’s cards, tabs, timing badges and text colours; backgrounds remain independent. Classic, Modern and Minimal templates remain available. The canvas automatically adjusts card height and font sizes, and warns about crowded content.
- Download a 12 × 16 inch portrait PNG or JPG at 300 DPI (3,600 × 4,800 px). Save to History to reuse a schedule later.
- Export JSON backups from Settings; restore to move to another browser/device.

## Design files
- `index.html`: editor, doctor library, departments, history and settings interface.
- `css/style.css`: responsive interface styling.
- `js/starter-data.js`: authoritative shared permanent doctor and department lists. Keep the window.starterData assignment, use unique stable IDs, and match each doctor’s departmentId to a department ID. Empty OP times are permitted. Commit changes to main; after Pages deploys, open browsers check for updates on open, focus, and approximately every minute while visible.
- `js/app.js`: local storage, management and Canvas poster renderer. The theme and template definitions are at the top of the file.
- Put complete poster images directly in `assets/backgrounds/` and commit them to `main`. The Pages workflow lists JPG, JPEG, PNG, and WebP files automatically, including uppercase extensions. If publishing with **Deploy from a branch**, update `assets/backgrounds/gallery.json` manually. New posters start without a selected background.

The initial doctor names and qualifications were transcribed from a small reference image and should be verified by the hospital before publishing. In particular, the second doctor's full qualifications were not legible enough to reproduce confidently. Use a 3,600 by 4,800 px image with the footer included. Older drafts with a preset or uploaded background need a new folder image selected. Temporary doctors, temporary departments, poster drafts and history are browser-local (backups can transfer them). Permanent records are never stored in the local workspace and cannot be overwritten by it. Duplicate temporary records matching a permanent ID or name/department are consolidated in favor of the GitHub record. The v1 migration keeps identifiable browser-generated records, drafts and valid history; old GitHub records and local edits to permanent profiles are not imported as temporary doctors. Old poster history remains a snapshot.

## Validation
Run `node tests/storage-sync.test.cjs` to exercise the storage and sync logic with simulated browser contexts, then open the app in a modern browser and check that GitHub and temporary doctors are shown separately and both can be selected. Refresh the browser after adding a temporary doctor; it should remain, while permanent data should match the latest deployed file.
