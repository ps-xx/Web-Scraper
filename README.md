# Web Scraper Tool

A lightweight, modern web app that scrapes page metadata and OpenGraph data from any URL using a CORS proxy.

**Credit:** Pablo.ejs · [ps-xx](https://github.com/ps-xx)

---

## Clone & run

```bash
git clone https://github.com/ps-xx/Web-Scraper.git
cd web-scraper
# Open index.html in browser or: npx serve .
```

## Features

- **URL input** – Paste any http(s) link to scrape
- **Metadata extraction** – Title, description, main image (OpenGraph / Twitter cards)
- **Live preview card** – See extracted data immediately
- **List view** – Links and images in a searchable table (up to 50 links, 30 images)
- **Export** – Download results as JSON
- **Dark/Light mode** – Toggle with persistence
- **Loading state** – Skeleton animation while fetching
- **Error handling** – Clear messages for invalid URLs or blocked requests

## Tech

- HTML5, CSS3 (Tailwind via CDN), Vanilla JavaScript
- CORS proxy: [allorigins.win](https://allorigins.win) for fetching cross-origin HTML
- Parsing: `DOMParser` for meta tags, links, and images

## Run locally

Open `index.html` in a browser, or serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8080
```

Then go to `http://localhost:8080` (or the port shown).

## Usage

1. Enter a valid URL (e.g. `https://example.com`) and click **Scrape** or press Enter.
2. Wait for the skeleton; the preview card and list (if any) will appear.
3. Use the search box to filter links/images in the table.
4. Click **Export JSON** to download the full result.

Sites that block scraping or return non-HTML may show an error; try another URL.

---

## Deploy (e.g. GitHub Pages)

1. Push this repo to GitHub.
2. **Settings → Pages** → Source: **Deploy from a branch**.
3. Branch: `main` (or `master`), folder: **/ (root)**.
4. Save; your site will be at `https://github.com/ps-xx/Web-Scraper.git`.

---

## License

MIT © [Pablo.ejs (ps-xx)](https://github.com/ps-xx) — see [LICENSE](LICENSE).
