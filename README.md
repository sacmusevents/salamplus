# SALAM+ After School Program

A static rebuild of [salamplus.us](https://www.salamplus.us) (Google Sites) with the same
look: same teal "Simple" theme, Merriweather / PT Sans type, mosque header photo, pages and text.
No server, no build step. It runs on GitHub Pages as-is.

The difference: schedules are no longer iframe embeds (which had to be stretched tall and
collapsed to a small square on phones). Each page fetches the sheet's own published HTML and
places that table directly in the page, exactly as the sheet's editor designed it: colours,
bold/red text, merged cells, column widths and links. Nothing is re-interpreted, so any layout
the editor makes shows up as they made it. The table is as tall as its content; on narrow
screens it scrolls sideways inside its box instead of shrinking.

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

- **Schedules:** edit the Google Sheet as before, in any layout. The site shows the sheet as it
  looks in Google Sheets. Changes appear within about 5 minutes (Google refreshes published
  sheets on its own schedule). Nothing here changes.
- **Swap a sheet:** change its key in `SHEETS` at the top of `assets/app.js`. The key is the part
  between `/d/e/` and `/pubhtml` in the sheet's "Publish to the web" link. The sheet must stay published.
- **Show a different tab of a sheet:** change `GID` in `assets/app.js` (the `gid=` number in the tab's URL).
- **Page text, buttons, images:** edit the page's `index.html`. Shared look is in `assets/style.css`.

## Files

- `*/index.html`: one folder per page (clean URLs)
- `assets/app.js`: fetches each published sheet and places its table in the page; mobile menu
- `assets/style.css`: theme
- `assets/img/`: images copied from the original site

## Notes

- If a sheet can't be loaded, the page shows a link to open it in Google Sheets instead.
- The sheet's HTML is copied element by element: only table markup, text formatting and http(s)
  links are kept (no scripts, images or forms). Google's `google.com/url?q=` link wrappers are
  removed, and links to the old `salamplus.tk` / `salamplus.us` addresses point at this site.
- Each sheet's cell formats are scoped to that sheet, so two sheets on one page can't clash.
- A Content-Security-Policy limits the page to its own scripts, Google Fonts, fetching from Google
  Sheets, and frames from Google Forms, Google Drive and YouTube (privacy-enhanced mode).
- The original site's Google Analytics tag is not included.
- Everything in the published sheets (including Zoom links and passcodes) is public, both here and
  at the sheet's own link.
