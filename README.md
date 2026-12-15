# The Calvin Collection

A personal audiobook library for Calvin, built by Kaylee for Christmas 2026.

## Run it locally
Open the folder in VS Code, open a terminal, and run:

```
py -m http.server 8000
```

Then visit http://localhost:8000. Press Ctrl+C to stop. Don't open index.html directly; the page loads books.json over HTTP.

## Files
- `index.html` — page structure (hero, moods, featured, recently added, library, dedication)
- `style.css` — Elegant Lodge Library styling
- `script.js` — filtering, mood tiles, Pick for Me, listening list, ratings
- `books.json` — the collection
- `_backup_2026-12-14/` — the starter version, kept for reference

## Adding a book
Copy any record in `books.json`, paste it at the end of the array (mind the commas), and give it the next unused `id`.

| Field | Notes |
|---|---|
| `title`, `subtitle`, `author`, `narrator` | From the exact Audible edition |
| `duration`, `durationMinutes` | e.g. `"9h 4m"` and `544` (used by the length filter) |
| `genre`, `secondaryGenres` | Wilderness & Survival, Outdoor Living, Nature & Ecology, Adventure & Exploration, Cults & Fringe Communities, Investing & Financial Markets, Business & Success, History, Psychology & Human Behavior |
| `type`, `secondaryTypes` | Practical Guide, Educational Deep Dive, True Story, Investigative Documentary, Personal Memoir, Biography, Strategy & Analysis, Historical Account, Fiction & Entertainment |
| `format` | Nonfiction, Fiction, Fictionalized Biography, etc. |
| `moods` | Must match the six homepage moods exactly |
| `tags` | Any subject tags; tapping one on a card filters by it. `Foraging` or `Edible plants` adds a plant-safety note automatically |
| `listenWhen` | One sentence starting with "You…" |
| `listeningSuitability` | Audio Friendly, Visual Reference Helpful, Focused Listening (add "Companion PDF" only when verified) |
| `companionMaterials`, `editionNote` | Optional; shown under "More details" |
| `note` | Your personal note; leave `""` to hide |
| `cover` | Optional path such as `images/covers/deep-survival.jpg` |
| `audibleUrl` | Direct product link; if blank, the button searches Audible |
| `featured` | `true` puts it in the "Start here" shelf |
| `dateAdded` | `YYYY-MM-DD`; the newest four appear in "Recently added" |

## Notes
- Listening list, finished status and ratings are saved in the browser only (localStorage). They don't sync between Calvin's phone and computer, and clearing browser data erases them.
- GitHub Pages sites are public, so keep anything private out of these files.
