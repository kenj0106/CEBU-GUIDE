# Discover Cebu

[Explore the guide](https://kenj0106.github.io/CEBU-GUIDE/) · [Admin dashboard](https://kenj0106.github.io/CEBU-GUIDE/admin.html) · [Photo credits](#photo-credits)

Discover Cebu is a student-built travel guide to Cebu, Philippines. Browse beaches, historical sites, nature spots and local attractions, or search by name. Try `Osmena` to find Osmeña Peak even without the accent.

## Using the guide

**Visitors** can open a destination for more details, read approved reviews and submit a rating from 1 to 5 with a comment of up to 500 characters. No account is required.

**Administrators** sign in to add, edit or delete destinations and moderate reviews. Only approved reviews count towards a destination’s average rating. The public feed shows the ten most recent approved reviews. Refresh the guide to see changes.

## How it works

GitHub Pages serves the HTML, CSS, JavaScript and photographs. The browser connects directly to Cloud Firestore and Firebase Authentication. There is no build step.

| Files | Purpose |
| --- | --- |
| [index.html](index.html) · [index.js](index.js) | Visitor guide, search, filters and reviews |
| [admin.html](admin.html) · [admin.js](admin.js) | Destination editor and review moderation |
| [database.js](database.js) · [firebase-config.js](firebase-config.js) | Firebase connection, sign-in and data access |
| [firestore.rules](firestore.rules) | Access control and validation for database writes |
| [destinations.json](destinations.json) · [images](images/) | Nine starter destinations and the editor’s photo choices |

If Firestore is unavailable, the guide falls back to a built-in copy of the destinations. That copy may be out of date.

## Local preview

From the repository root, use Python 3 to serve the files locally.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local guide](http://127.0.0.1:8000/). **The default configuration connects to the live database**, so local edits and review submissions affect the public project. Use a separate Firebase project for write tests.

### Check the public guide manually

Search for `Osmena` under Nature and confirm that Osmeña Peak appears. Switch to Beaches and check that there are no matches. Clear the search, select All and check that each photograph loads. Open a card with **Learn More** and collapse it with **Show Less**.

### Check the review workflow

In a test project, submit a review for Moalboal. Confirm it stays hidden until an administrator approves it under **Reviews → Pending**. Refresh the guide and check the comment and rating. Reject the review, refresh again and confirm the rating updates.

## Administrator access

1. In Firebase Authentication, enable **Email/Password** and add the user under **Users**. Copy the user’s UID.
2. In Firestore, create a document in `admins` using that exact UID as its ID. Add a string field named `role` with the value `admin`.
3. Sign in to the dashboard with the new account. To revoke access, delete the matching `admins/{uid}` document. The rules check whether the document exists, so changing the role field alone leaves access in place.

<details>
<summary>Set up a separate Firebase project</summary>

1. Create a project in the [Firebase console](https://console.firebase.google.com/), register a web app and create the default Firestore database in production mode.
2. Copy [firestore.rules](firestore.rules) into **Firestore Database → Rules** and publish. Repeat this whenever you change the rules in GitHub.
3. In your local copy of [firebase-config.js](firebase-config.js), replace the web settings with those from the new project. Keep the `configured` check. Keep passwords, service account files and private keys out of Git.
4. Follow the administrator steps above in the new project. Add your preview or deployment hostname to Authentication’s authorised domains if needed.
5. Open the dashboard on your own preview or deployment. The first authorised sign-in imports the nine starter destinations and creates `settings/guide`. Later sign-ins leave your edits and deletions intact.

</details>

## Maintenance notes

- Deleting a destination also starts a separate cleanup of its reviews. If interrupted, check for reviews that still reference the deleted destination.
- The guide reads all approved reviews to calculate averages. Monitor Firestore usage and add abuse protection before promoting the site to a larger audience.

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
