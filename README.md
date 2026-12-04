# SALAM+ After School Program

A static rebuild of [salamplus.us](https://www.salamplus.us) (Google Sites) with the same
look: same teal "Simple" theme, Merriweather / PT Sans type, mosque header photo, pages and text.
No server, no build step. It runs on GitHub Pages as-is.

The difference: class schedules are no longer embedded spreadsheets (iframes that had to be
stretched tall and collapsed to a small square on phones). The page reads each sheet's
published CSV and renders it as native, mobile-friendly cards.

## Pages

| Path | Content | Data |
|---|---|---|
| `/` | Home: program buttons + weekly schedule | Landing sheet |
| `/seminars/` | Upcoming seminars, previous seminar flyer | Seminars sheet |
| `/learn-to-read-quran/` | Classes + link to resources | Learn to Read sheet |
| `/learn-to-read-quran/resources/` | Noorania lesson videos, Qaidah PDF (not in the menu, as on the original) | — |
| `/read-quran/` | Classes | Read Quran sheet |
| `/tutoring/` | Tutoring registration + classes | Tutoring sheet |
| `/memorization-quran/` | Classes | Memorization sheet |
| `/deen-classes/` | Classes | Deen Classes sheet |
| `/register/` | Registration form (Google Form) | — |

The paths match the old site, so existing links keep working (`/home` redirects to `/`).

## Editing

- **Classes, teachers, times, Zoom links, notes:** edit the Google Sheet as before. Changes show up
  within about 5 minutes (Google refreshes published sheets on its own schedule). Nothing here changes.
- **Columns** are matched by header text (`Title`, `Zoom Link`, `Notes/Description`, `Teacher`/`Speaker`,
  `Time`, `Date`, `Zoom ID`), so columns can be reordered or added freely.
- A row whose Date or Notes says *Discontinued*, *Not in session* or *Out this week* is shown greyed out
  with a label and no Join button.
- **Swap a sheet:** change its key in `SHEETS` at the top of `assets/app.js`. The key is the part
  between `/d/e/` and `/pubhtml` in the sheet's "Publish to the web" link. The sheet must stay published.
- **Page text, buttons, images:** edit the page's `index.html`. Shared look is in `assets/style.css`.

## Files

- `*/index.html`: one folder per page (clean URLs)
- `assets/app.js`: fetches the published CSVs and renders them; mobile menu
- `assets/style.css`: theme
- `assets/img/`: images copied from the original site

## Notes

- If a sheet can't be loaded, the page shows a link to open it in Google Sheets instead.
- Sheet text is HTML-escaped; only http(s) links are made clickable. Links to the old
  `salamplus.tk` / `salamplus.us` addresses are pointed at this site.
- A Content-Security-Policy limits the page to its own scripts, Google Fonts, fetching from Google
  Sheets, and frames from Google Forms, Google Drive and YouTube (privacy-enhanced mode).
- The original site's Google Analytics tag is not included.
- Everything in the published sheets (including Zoom links and passcodes) is public, both here and
  at the sheet's own link.
