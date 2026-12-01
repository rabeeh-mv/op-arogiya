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
- Select the date and available doctors in the Editor. Edit OP start/end time for the selected day; overnight timings are allowed.
- Add or update reusable doctors and departments in the library. Reorder active groups and doctors using the arrows in the Editor.
- Select a template, text colour and background independently. Text colour affects only the generated poster text. The canvas automatically adjusts card height and font sizes, and warns about crowded content.
- Download a 12 × 16 inch portrait PNG or JPG at 300 DPI (3,600 × 4,800 px). Save to History to reuse a schedule later.
- Export JSON backups from Settings; restore to move to another browser/device.

## Design files
- `index.html`: editor, doctor library, departments, history and settings interface.
- `css/style.css`: responsive interface styling.
- `js/starter-data.js`: editable doctor and department lists for new workspaces. Use unique IDs and match each doctor’s departmentId to a department ID. Existing browser workspaces can be edited through the Doctors and Departments tabs.
- `js/app.js`: local storage, management and Canvas poster renderer. The theme and template definitions are at the top of the file.
- Put complete poster images directly in `assets/backgrounds/` and commit them to `main`. The Pages workflow lists JPG, JPEG, PNG, and WebP files automatically, including uppercase extensions. If publishing with **Deploy from a branch**, update `assets/backgrounds/gallery.json` manually. New posters start without a selected background.

The initial doctor names and qualifications were transcribed from a small reference image and should be verified by the hospital before publishing. In particular, the second doctor's full qualifications were not legible enough to reproduce confidently. Use a 3,600 by 4,800 px image with the footer included. Older drafts with a preset or uploaded background need a new folder image selected. Data is local to the browser and does not sync.

## Validation
JavaScript passed syntax validation. An inline Chromium test (with mock storage and image assets) exercised adding/removing doctors, changing template/theme, saving history, creating departments/doctors and downloading a PNG. Localhost/file navigation and external font loading could not be verified in the restricted test environment. Check Anek Malayalam rendering and actual persistence on your browser before production use.
