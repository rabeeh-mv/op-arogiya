# OP Studio — Arogya Hospital

A browser-based daily OP poster editor. Plain HTML, CSS and vanilla JavaScript. No installation, build step, backend or API key required.

## Run locally
1. Extract the ZIP file.
2. Open `index.html` in a modern browser (Chrome or Edge recommended). Keep all files in their original folders. If browser file restrictions cause problems, serve the folder using VS Code Live Server or `python -m http.server 8000` and visit `http://localhost:8000`.
3. Connect to the internet for Anek Malayalam from Google Fonts. A fallback font is used if loading fails; export asks for confirmation in that case.

Built-in images can be exported when opening index.html directly. For newly added gallery files, serve the project from a local web server or use the custom image upload in Settings. If Anek Malayalam is unavailable, export asks whether to continue with the fallback font.

## Deploy on GitHub Pages
1. Commit the contents of this folder to the repository root on `main`, including `.github/workflows/pages.yml`.
2. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. In **Actions**, run **Deploy OP Studio to GitHub Pages** on `main` if it has not already run. Each later push to `main` deploys the site and rebuilds the background list.

## Daily workflow
- Select the date and available doctors in the Editor. Edit OP start/end time for the selected day; overnight timings are allowed.
- Add or update reusable doctors and departments in the library. Reorder active groups and doctors using the arrows in the Editor.
- Select a template, text colour and background independently. Text colour affects only the generated poster text. The canvas automatically adjusts card height and font sizes, and warns about crowded content.
- Download a 12 × 16 inch portrait PNG or JPG at 300 DPI (3,600 × 4,800 px). Save to History to reuse a schedule later.
- Export JSON backups from Settings; restore to move to another browser/device.

## Design files
- `index.html`: editor, doctor library, departments, history and settings interface.
- `css/style.css`: responsive interface styling.
- `js/app.js`: starter doctor/department data, local storage, management and Canvas poster renderer. The theme and template definitions are at the top of the file.
- Put complete poster images directly in `assets/backgrounds/` and commit them to `main`. The Pages workflow lists JPG, JPEG, PNG and WebP files automatically, including uppercase extensions. If publishing with **Deploy from a branch**, update `assets/backgrounds/gallery.json` manually. When opening `index.html` from disk, the included images are available and you can add a custom image through Settings.

The initial doctor names and qualifications were transcribed from a small reference image and should be verified by the hospital before publishing. In particular, the second doctor's full qualifications were not legible enough to reproduce confidently. The three included backgrounds have the existing hospital footer baked into the bottom of each image. For custom artwork, use one 3,600 by 4,800 px background with the footer already included. Leave the bottom fifth for the artwork and keep the schedule area readable. Custom images can be uploaded in Settings (2 MB maximum per image; local storage capacity may be smaller overall). Old saved schedules with a procedural background now use Blue Wash. Previously uploaded backgrounds remain available, and old separate footer uploads are ignored. Saved schedules using Custom image use the current workspace background upload. Data is local to the browser/origin and does not sync. Exported JSON includes custom images and saved history.

## Validation
JavaScript passed syntax validation. An inline Chromium test (with mock storage and image assets) exercised adding/removing doctors, changing template/theme, saving history, creating departments/doctors and downloading a PNG. Localhost/file navigation and external font loading could not be verified in the restricted test environment. Check Anek Malayalam rendering and actual persistence on your browser before production use.
