# CEBU-GUIDE

Discover Cebu is a student project. [Open the guide](https://kenj0106.github.io/CEBU-GUIDE/) · [Photo credits](#photo-credits) · [Original Node.js and Express backup](https://github.com/kenj0106/CEBU-GUIDE/tree/backup/node-express)

## Current status

GitHub Pages serves the guide. The Firebase version uses Cloud Firestore for destinations and reviews and Firebase Authentication for admin email and password sign-in. No Express server, Render account or SQL database is required. While firebase-config.js is empty, the nine original cards, search and filters work independently. The review form and dashboard link stay hidden.

## First-time setup for the project owner

1. Sign in to the [Firebase console](https://console.firebase.google.com/) with a Google account. Create a dedicated project named Discover Cebu, keep the Spark plan and skip Analytics. Avoid using a project that already stores unrelated data.
2. Register a **Web app** using the web icon and name it Cebu Guide. Skip Hosting because GitHub Pages serves the files. Keep the Web app configuration available for step 6.
3. In Firestore Database, create the default database in production mode. Choose a location near your users. Open Rules, replace the new project's rules with the contents of [firestore.rules](firestore.rules) and publish. GitHub commits alone do not publish rules. Never enable unrestricted test access.
4. In Authentication enable Email/Password. Under Users add the administrator with a private password and copy the UID. Under Settings → Authorised domains add kenj0106.github.io if absent.
5. In Firestore Data create a collection named **admins**. Use the exact UID as the document ID and add a string field named role with value admin. The existence of that UID document grants access. Delete it to revoke access. Signing up alone never grants admin privileges.
6. Copy apiKey, authDomain, projectId and appId from Project settings → Your apps into the matching fields in [firebase-config.js](firebase-config.js). Leave the configured check intact. Commit the file on main. Only the public web settings belong in the repository. Never upload an admin password, private key, access token or service account JSON.
7. Once Pages updates, open [Admin](https://kenj0106.github.io/CEBU-GUIDE/admin.html) and sign in. The first authorised login imports the nine places and records settings/guide in one transaction. Refresh the visitor page. If a place was later deleted, signing in again will not recreate it.

## Team demonstration

Search for Osmena under Nature. Change the category to Beaches and confirm there are no results. Submit a review of Moalboal. Refresh the admin dashboard and open Reviews → Pending. Approve the comment, then reload the public guide to see the rating. Reject it to remove it from the public feed. Add and edit a temporary destination. Delete only the test entry because deletion also removes its reviews.

## Implementation and limits

- index.js filters names and categories in the browser after loading Firestore once. It ignores accents. Refresh to see new data. If Firestore is unavailable, the labelled offline copy can contain outdated destinations.
- database.js calls the browser SDK. Destinations are in destinations/{id}. Reviews reference place_id and store a score, comment, server time and moderation status. Only approved reviews contribute to ratings. The public feed displays the latest ten.
- admin.js uses tab-session persistence. Firestore rules enforce access on the server. Only administrators can change places or moderate reviews. Public submissions must be pending and use a valid place, a score of 1–5 and a comment of up to 500 characters.
- Photos stay in images. The editor uses the credited photo choices from destinations.json. Old SQLite or PostgreSQL data stays separate. No private review records were imported.
- This small class project loads all approved comments to calculate averages. Anonymous submissions have no server rate limiter. Monitor usage and add abuse protection before a wider launch. Deleting a place and cleaning up its reviews are separate operations. If interrupted, check Firestore for orphaned reviews.
- The original Express server and key-based admin are preserved on the backup branch. The optional Node scripts on main only preview the static files and run checks.

## Verification

Run npm test with Node 24 for static checks and npm start for a local preview at http://127.0.0.1:3000/. Use a web server because browser modules require HTTP.

The Firebase Authentication and Firestore emulators were used for initial import, admin sign-in, adding, editing and deleting a place, search, review submission and approval, sign-out and unauthorised write checks. These tests used a disposable project. Repeat the demonstration after connecting a live project.

To test locally without a cloud project, use the Firebase CLI with Java 21 and run `firebase emulators:start --only auth,firestore --project demo-cebu`. In a local copy only, set projectId to demo-cebu, apiKey to demo-key and appId to demo-app. The SDK connects to local ports 9099 and 8080 on localhost or 127.0.0.1. Provision an emulator user and matching admins document through the emulator APIs. Never publish the demo settings.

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
