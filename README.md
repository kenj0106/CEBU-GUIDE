# CEBU-GUIDE

THIS IS A PROJECT THING ONLY

## Discover Cebu

[Open the travel guide](https://kenj0106.github.io/CEBU-GUIDE/) · [Photo credits](#photo-credits)

### Team handoff

The live site runs on GitHub Pages. Its nine destination cards are in `index.html`. The layout is in `index.css`, and `index.js` handles combined search and category filtering, expandable details and mobile navigation.

**Back-end status** — The separate `Discover-Cebu-Complete.zip` development package passed five local API tests. Its server and feedback form have not been deployed to this repository. Use that package for the following steps.

| Request | What it does |
| --- | --- |
| `GET /api/destinations?category=nature&search=osmena` | Reads destinations.json and returns Osmeña Peak even if the visitor omits the accent. |
| `POST /api/feedback` | Checks the destination, rating (1–5) and public comment (1–500 characters), then saves the review. |
| `GET /api/feedback` | Returns the ten latest reviews, newest first. |

### Run the development version

1. Extract the complete package and open the folder containing `package.json`. Use Node.js 24.
2. Run `npm ci`, then `npm test`, then `npm start`. Open [the local guide](http://localhost:3000).
3. Search for Osmena under Nature, expand the card and post a sample review. Restart the server and check that the review remains in SQLite.
4. For the project report, document local tests separately from the live site. The hosted version needs an Express service and PostgreSQL database. Keep `DATABASE_URL` in the hosting service’s environment settings. Only the public API address belongs in the browser code.

## Photo credits

The following Wikimedia Commons photographs are selected for the guide. The web copies use local filenames and the layout crops them to fit the cards. Each photograph retains its listed licence. Malapascua also supplies the banner and Osmeña Peak appears in About Cebu.

| Destination and source | Photographer | Licence |
| --- | --- | --- |
| [Magellan's Cross](https://commons.wikimedia.org/wiki/File:Cebu_magellans_cross_exterior.jpg) | Editor999999 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Fort San Pedro](https://commons.wikimedia.org/wiki/File:Cc_wall_fort_san_pedro_cebu_city_entrance.jpg) | Øyvind Holmstad | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Temple of Leah](https://commons.wikimedia.org/wiki/File:Temple_of_Leah,_Cebu_City,_Jan_2024.jpg) | Ralff Nestor Nacor | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Sirao Garden](https://commons.wikimedia.org/wiki/File:Sirao_Garden.jpg) | Maria Glenda Perico | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Kawasan Falls](https://commons.wikimedia.org/wiki/File:Kawasan_Falls,_Cebu,_Philippines1.jpg) | Andrewhaimerl | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Moalboal](https://commons.wikimedia.org/wiki/File:Sardine_run_over_seafloor_in_Moalboal_01.jpg) | Iampjanz | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Bantayan Island](https://commons.wikimedia.org/wiki/File:Bantayan_island_beach,_Santa_Fe,_Cebu_-_panoramio.jpg) | Mats Sjödin | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Osmeña Peak](https://commons.wikimedia.org/wiki/File:Osmena_Peak_-_Cebu.jpg) | Doyyyyyj | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Malapascua Island](https://commons.wikimedia.org/wiki/File:Malapascua_%28island%29,_Tropical_beach,_Turquoise_water,_Philippines.jpg) | © Vyacheslav Argenberg | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
