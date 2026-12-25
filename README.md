# 2T Engine Optimizer Pro — v1.0.1

A local-first engineering calculator for two-stroke cylinder development. It is a **static website**: no server, backend, account, telemetry, build system, or runtime CDN dependency is required.

## Run locally

Use Node.js 20+ for the included core tests. To serve the website locally, run this from the project root:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in a modern browser. Serving over HTTP is recommended because the app uses JavaScript ES modules.

## Deploy to GitHub Pages (automated)

This repository includes `.github/workflows/pages.yml`. After the files are in the repository:

1. Push or upload the project to the repository's **`main`** branch.
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions** (not “Deploy from a branch”).
4. Open the **Actions** tab. The “Test and deploy to GitHub Pages” workflow runs the core tests and, if they pass, publishes the site.
5. When the deployment job completes, open the Pages URL shown in the workflow summary or Settings → Pages.

Every subsequent push to `main` runs the tests and deploys the updated site automatically. You can also start a run from Actions → Test and deploy to GitHub Pages → Run workflow.

### Important: upload the contents, not the enclosing folder

At the top level of the GitHub repository, `index.html` must be visible immediately. The correct layout is:

```text
repository-root/
├── index.html
├── styles.css
├── package.json
├── README.md
├── 2T-Engine-Optimizer-Calculator.xlsx
├── .gitignore
├── .github/
│   └── workflows/
│       └── pages.yml
├── src/
│   ├── app.js
│   └── core/
│       ├── analysis.js
│       ├── geometry.js
│       ├── math.js
│       └── optimizer.js
├── tests/
│   └── core.test.mjs
└── examples/
    └── example-project.json
```

If you extract the ZIP and see a folder named `2t-engine-optimizer-pro`, open that folder and upload **everything inside it**, including hidden `.github` and `.gitignore` entries. Do not upload only the ZIP, and do not leave the project nested one folder too deep. Keep the `src/core/` folder structure intact.

## Included capabilities

- Slider-crank displacement, piston position, velocity derivative and acceleration derivative equations.
- Numerical inversion from port top-edge height to crank angle; symmetric port events.
- Geometric port opening area with explicit shape factors, port count and user-supplied discharge coefficient.
- 1° angular integration for nominal and coefficient-weighted area-time.
- Blowdown angle and time-area reporting.
- Geometric and trapped compression ratio; measured clearance volume option.
- Squish annulus area and volume.
- First-order exhaust round-trip wave travel estimate.
- Multi-candidate deterministic geometric parameter sweep with objective-weighted proxy ranking.
- Developed-cylinder SVG map in physical millimetres, 50 × 50 mm control square.
- Browser print-to-PDF, project JSON import/export and localStorage persistence.
- Companion XLSX workbook with formulas.

## Model definitions and limitations

1. Port edges are represented as constant-width windows. Area is exposed vertical height × width × documented shape factor × port count. This is a geometric approximation, not a CAD-derived curved port contour.
2. Port timing is derived from the exact slider-crank equation, assuming a deck-referenced port top edge and flat piston crown at the reference plane. Piston crown profile, chamfers, ring snag clearance and port roof curvature are not yet represented.
3. The 1° area-time integral is a numerical approximation. Reduce the angular step in `src/core/analysis.js` for convergence studies.
4. Effective area = geometric area × user-entered Cd. Cd is not inferred or silently assumed to be a measured value.
5. The trapped compression calculation uses cylinder volume remaining above the piston at exhaust closure. It is a geometric trapped ratio, not a thermodynamic pressure or effective compression prediction. The clearance-volume convention assumes chamber volume excludes deck clearance; do not double count.
6. Exhaust tuning sums the entered centreline lengths and estimates round-trip travel at the entered effective wave speed. This is not a full expansion-chamber solver or 1-D gas-dynamics simulation.
7. Optimizer score is a relative geometric proxy. It must not be interpreted as horsepower, torque, scavenging efficiency or guaranteed best design.
8. Squish safety, bridge strength, liner wall thickness and stinger suitability require material, thermal, structural and physical measurement data. User limits are project constraints, not universal safe values.
9. Portmap uses simplified window outlines positioned by the entered angular centre around the bore, with equal angular spacing for repeated port count. It is not a full CAD contour. For machining release, use measured angular locations and full port contour coordinates from CAD/metrology.
10. Browser PDF output depends on the print engine. Use Actual size / 100%, disable fit-to-page and verify the 50 mm control square with a ruler.

## Tests

```bash
npm test
```

The current test suite checks core slider-crank identities, displacement, inverse position, timing symmetry and selected analysis outputs. It is a useful regression check, not validation against dyno data or physical flow-bench measurements. Excel formulas should be recalculated by Excel or LibreOffice; preview-only readers may not show cached formula values.

## Directory guide

- `index.html`, `styles.css` — website shell and styling
- `src/app.js` — UI orchestration
- `src/core/` — math, analysis, optimization and geometry
- `tests/` — numerical regression tests
- `examples/` — example project JSON
- `2T-Engine-Optimizer-Calculator.xlsx` — editable formula workbook
- `.github/workflows/pages.yml` — automated test and GitHub Pages deployment
