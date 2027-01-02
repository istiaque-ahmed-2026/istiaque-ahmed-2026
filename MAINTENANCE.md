Publish the files at the root of the public istiaque-ahmed-2026/istiaque-ahmed-2026 repository on its default branch. If the repository already has a README, preserve the original in Git history before replacing it.

Visuals live in `assets/v5`, each with a dark and a light version. `design/build.js` generates all of them except the activity graphic, the certificate cards and the two video cards. To rebuild after changing a screenshot in `design/sources` or some text in the script:

1. Install the Inter and Inter Display fonts. Set `INTER_DIR` if they are not in `/usr/share/fonts/opentype/inter`.
2. Run `npm install --no-save playwright opentype.js@1.3.4`, then `npx playwright install chromium`.
3. Run `node design/build.js`.

The Ghorer Hisab screenshot uses sample amounts. Animations stop for visitors who ask for reduced motion. Keep demo links working without a login, never invent missing demos, and keep credential titles, issuers and dates unchanged.

Browsers can keep showing an old image after it changes. When the text in an image changes, give the file a new name in `design/build.js` and `README.md`.

In a `<picture>`, put the wide dark source first. When a visitor has chosen Dark in GitHub's settings instead of following the system, the first dark source seems to be used at every width, so a phone version listed first appears enlarged on a computer.

## Projects

Projects and Research are listed newest first, each with the month it was finished. To add one, put a screenshot in `design/sources/`, add it in date order to `design/build.js` and `README.md`, then run the build. Feature the two newest with a large image and move the older one into `cards`. Where no month is on record, the semester is shown.

## Videos

`scripts/videos.py` runs in the daily workflow and shows the two newest videos from the Zero Days Code feed. It skips Shorts and any title containing "live". If YouTube cannot be reached, the current videos stay. It also writes `assets/v5/videos.json`, which the portfolio website reads to show the same two videos. Do not edit between the `videos` markers in the README.

## Certificates

`.github/workflows/certificates.yml` runs every hour. It asks the portfolio (`/api/certificates`) which files are in the shared Drive folder, adds new ones to `certifications/credentials.json` and rebuilds the Certificates section. The portfolio reads the same `credentials.json`, so both show the same list. The latest added certificate comes first. The folder ID is the environment variable `CERTIFICATES_FOLDER_ID` in the portfolio's Vercel project, and the folder must stay shared with anyone who has the link.

Any PDF, PNG, JPG or WebP works, and everything put in the folder becomes public. `Title - Issuer.pdf` or `2027-02-10 - Title - Issuer.pdf` gives the best card. If a file name says nothing, such as `IMG_2041.jpg`, the name of its subfolder is used. Renaming the file in Drive updates a certificate that was added this way. Deleting it in Drive does not remove it: delete the file there first, then its entry in `credentials.json`. Do not edit between the `certificates` markers in the README.

## Activity refresh

Run Actions → Refresh profile activity → Run workflow after publishing. The workflow also runs daily. The repository must allow the workflow to write contents. If the first run has not succeeded, the generated graphics may show a waiting message. Failed refreshes preserve existing graphics.

Commit contributions and daily counts follow GitHub’s contribution calendar for the displayed rolling UTC window. Repository counts and stars cover owned public repositories; original repositories exclude forks. Language footprint counts the original public repositories with each detected language; counts may overlap. Categories group repositories by curated purpose. Monthly counts include partial boundary months. The 90-day heatmap and recent contribution totals use the same calendar data. The daily schedule and manual dispatch remain enabled; source changes on main also trigger validation and refresh. Generated SVG-only commits do not trigger the push workflow. The renderer requires Python 3 and Node.js, available on the GitHub-hosted Ubuntu runner.

## Profile refinement audit — 9 December 2026

Phases 01–04 are recorded in commits `fb32d746`, `5da3c8c4`, `71ad731e`, `822ca4fc`, and `52c3da8d`. Phase 05 checked all 12 README sections. The Project Showcase block matched each of these revisions exactly; the existing visual theme and analytics workflow were retained.

- README references: 79 distinct link strings, including 33 local references and 27 repository or repository-path references; all 60 local/repository checks resolved against the repository trees. Of 32 referenced image assets, 31 SVGs passed a basic tag-balance and viewBox inspection; the PNG exists. This is not a full XML conformance or browser-rendering test.
- All eight linked Vercel production hostnames resolved to READY deployment records. This does not verify page rendering, route behavior, authentication, or every external HTTP link. Both selected YouTube video IDs matched the Zero Days Code channel.
- Research documentation distinguishes completed group coursework, prior implementation and ongoing work. The exact CSV source/license and independent notebook reproduction remain pending. The 14 credential entries are retained; no direct issuer verification URLs are documented.
- The four most recent inspected refresh runs succeeded. The current activity summary is dated 2026-12-09 UTC. Do not replace generated counters with hard-coded README statistics.
- Pending manual checks: actual mobile/desktop browser rendering, external social links and deployed page routes, GitHub profile settings (bio, website, location, pins and repository descriptions), and the exact Zero Days Code Facebook Page URL. Do not substitute an unrelated personal profile or invent a link. Update dated channel statistics only from a verified channel snapshot.
