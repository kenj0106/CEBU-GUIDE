# CEBU-GUIDE

THIS IS A PROJECT THING ONLY

## Discover Cebu

[Open the travel guide](https://kenj0106.github.io/CEBU-GUIDE/) · [Photo credits](#photo-credits)

This edition includes the public guide and an admin dashboard. The nine photographs and their credits are included. The trip planner is reserved for the next phase.

## Start on your computer

Install [Node.js 24](https://nodejs.org/en/download), extract the ZIP and open the extracted folder containing package.json in VS Code. Choose Terminal → New Terminal. Run these commands one at a time.

```sh
npm ci
npm run setup
npm test
npm start
```

Save the private admin key printed by setup in a password manager. It appears once. Skip setup on later runs. Keep the terminal open while you visit [the guide](http://127.0.0.1:3000/) and [the dashboard](http://127.0.0.1:3000/admin). Opening index.html directly only shows the static guide.

Stop the server with Ctrl+C. Use `npm start` to run it again. To replace a lost key, stop the server, run `node setup.js --reset` and restart. Resetting the key leaves the data intact.

## Five-minute demonstration

1. Search for **Osmena** under Nature. The server returns **Osmeña Peak**. Switch to Beaches to show how both filters work together.
2. Submit a review of Moalboal. It stays private until an administrator approves it.
3. Sign in at /admin. Open Reviews, select Pending and approve the entry. Refresh the guide to see the comment and rating. Switch to Approved in the dashboard to reject it or return it to the queue. Only approved ratings count towards the average.
4. Open Destinations and add a sample place. Choose a photograph and fill all fields. Edit the location, refresh the public guide and verify the change. Delete only your sample. **Deletion permanently removes the destination and its associated reviews.**
5. Sign out. Reopen /admin to confirm the login screen returns. Restart the server to demonstrate that stored records survive.

## What the team built

| Feature | How it works |
| --- | --- |
| Destination management | An administrator adds, changes and deletes database records. Stable IDs keep reviews attached across name changes. |
| Admin login | One generated key authenticates the administrator. The server checks its SHA-256 fingerprint and issues a one-hour session cookie. Sign-out and server restarts invalidate sessions. |
| Ratings and reviews | Visitors choose a destination, score it from 1 to 5 and enter up to 500 characters. The public feed shows the ten latest approved comments. |
| Search and filtering | Express normalises names and queries the database by category and partial name. If the service fails, a labelled static copy of the original guide remains searchable and may show older information. |
| Dashboard | Counts show places, pending reviews and approved reviews. Refresh retrieves changes from other visitors. Reviews can be approved, rejected or put back in the queue. |

### How to explain it during the defence

The browser sends a request to Express, which checks the input, queries a database and returns JSON. For example, open [a filtered request](http://127.0.0.1:3000/api/destinations?category=nature&search=osmena) while the server is running. The same API supplies the cards. The server checks permission for every admin operation, so hiding a button is never the only access check.

- **Front end** — index.html, index.css and index.js display the guide. admin.html, admin.css and admin.js implement the dashboard.
- **Back end** — server.js contains the routes and login checks. database.js creates tables and supplies queries. setup.js generates a key. api.test.js checks the API with an isolated database.
- **Data** — places has one row per destination. reviews.place_id references places.id. versions tracks the initial import. destinations.json seeds the database once. Later changes belong in the dashboard.
- **Photographs** — the dashboard selects existing local JPEGs. For a new photograph, add a licensed .jpg with a lowercase hyphenated name to images, credit it below and restart the server. The hero and About photos remain fixed.

### API reference

| Method and path | Access and purpose |
| --- | --- |
| GET /api/destinations | Public. Optional search and category parameters. |
| GET /api/feedback | Public. Latest approved reviews. |
| POST /api/feedback | Public. Send place_id, integer rating and comment. Returns pending status. |
| POST /api/admin/login | Exchange the private key for a session. |
| GET /api/admin/dashboard | Admin. Read destinations, review queue and photo names. |
| POST /api/admin/destinations | Admin. Create a place. |
| PUT or DELETE /api/admin/destinations/:id | Admin. Replace or delete a place. |
| PATCH /api/admin/reviews/:id | Admin. Set status to approved, rejected or pending. |
| POST /api/admin/logout | Admin. End the current session. |

Admin writes require the X-Cebu-Admin header set to 1. The dashboard sends this automatically. Use the dashboard on the API server's own origin.

## Storage and deployment

Local mode uses feedback.sqlite. Back up that file while the server is stopped. To reuse the earlier prototype, copy a backup of its feedback.sqlite into this folder before the first start. Matching comments from its feedback table enter the pending queue once. Its original table remains intact. Never commit the database, .admin-hash, a private key, .env files or node_modules.

GitHub Pages serves the static guide. Admin controls and reviews stay hidden until the separate API is connected. To deploy later:

1. Use a server running Node 24 and a persistent PostgreSQL database. For example, connect a Render web service to a project copy and use a Neon PostgreSQL connection string. Choose npm ci as the build command and npm start as the start command.
2. Run `node setup.js --hosted` locally. Save the new private key securely. Set ADMIN_KEY_HASH on the server to the printed fingerprint. Set DATABASE_URL to the private PostgreSQL connection string and NODE_ENV to production. Use HTTPS. The database starts with the nine destinations and no local reviews.
3. Open the service address with /admin and test sign-in. The same server can serve the whole guide. To keep the public guide on kenj0106.github.io, set renderOrigin in index.js to the service HTTPS origin without a trailing slash and publish the updated public index files and images. Keep the dashboard on the service.
4. Check the live search, submit a sample review and confirm it stays hidden until approved. This deployment step has not been performed.

This class project uses a single admin identity, one server process and in-memory sessions. It has no individual staff roles, photo upload service or password recovery emails. Avoid collecting personal data in comments. For a larger service, add individual accounts, backups, pagination and shared session storage.

## Verification

Nine API checks passed on SQLite and a local PostgreSQL instance. Chromium checks at 360 and 1280 pixels covered combined search, details, review submission and approval, admin login and logout, and creating, editing and deleting a sample place. These were local tests, not a user study. Run npm test to repeat the SQLite checks.

## Photo credits

Each destination links to its original Wikimedia Commons file page. These are web-sized copies with local filenames. The site crops the view to fit each card. Each photograph retains the licence shown below.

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
