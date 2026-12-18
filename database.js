import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserSessionPersistence,
  signInWithEmailAndPassword,
  signOut,
  connectAuthEmulator,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  runTransaction,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  connectFirestoreEmulator,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
if (
  firebaseConfig.projectId === "demo-cebu" &&
  ["127.0.0.1", "localhost"].includes(location.hostname)
) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}
const places = collection(db, "destinations"),
  reviews = collection(db, "reviews");
const ready = doc(db, "settings", "guide");
const rows = async (q) =>
  (await getDocs(q)).docs.map((d) => ({ ...d.data(), id: d.id }));
export async function catalogue(admin = false) {
  if (!(await getDoc(ready)).exists())
    throw Error("The guide is awaiting initialisation.");
  const [items, comments] = await Promise.all([
    rows(places),
    rows(admin ? reviews : query(reviews, where("status", "==", "approved"))),
  ]);
  const byId = new Map(items.map((p) => [p.id, { ...p, total: 0, score: 0 }]));
  for (const r of comments) {
    const p = byId.get(r.place_id);
    r.destination = p?.name || "Deleted destination";
    r.created_at = r.created_at?.toMillis() || 0;
    if (p && r.status === "approved") {
      p.score = (p.score * p.total + r.rating) / (p.total + 1);
      p.total++;
    }
  }
  return {
    places: [...byId.values()].sort((a, b) => a.name.localeCompare(b.name)),
    reviews: comments
      .filter((r) => admin || byId.has(r.place_id))
      .sort((a, b) => b.created_at - a.created_at),
  };
}
export function submitReview({ place_id, rating, comment }) {
  if (!comment.trim()) throw Error("Write a short review first.");
  return addDoc(reviews, {
    place_id,
    rating,
    comment: comment.trim(),
    status: "pending",
    created_at: serverTimestamp(),
  });
}
async function dashboard() {
  const user = auth.currentUser;
  if (!user) throw Error("Sign in to continue.");
  if (!(await getDoc(doc(db, "admins", user.uid))).exists()) {
    await signOut(auth);
    throw Error("This account has no admin access.");
  }
  const seed = await fetch("./destinations.json").then((r) => r.json());
  // Initialise once, even when two administrators log in at the same time.
  if (!(await getDoc(ready)).exists())
    await runTransaction(db, async (tx) => {
      if ((await tx.get(ready)).exists()) return;
      for (const { id, ...p } of seed) {
        if ((await tx.get(doc(places, id))).exists())
          throw Error(
            "Existing data detected. Check the guide before importing.",
          );
      }
      for (const { id, ...p } of seed) tx.set(doc(places, id), p);
      tx.set(ready, { ready: true });
    });
  return { ...(await catalogue(true)), photos: seed.map((p) => p.image) };
}
export async function adminAction(path, method, body) {
  await auth.authStateReady();
  if (path === "login") {
    await setPersistence(auth, browserSessionPersistence);
    return signInWithEmailAndPassword(auth, body.email.trim(), body.password);
  }
  if (path === "logout") return signOut(auth);
  if (path === "dashboard") return dashboard();
  const [resource, id] = path.split("/");
  if (resource === "reviews")
    return updateDoc(doc(reviews, id), { status: body.status });
  if (method === "DELETE") {
    await deleteDoc(doc(places, id));
    const related = await getDocs(query(reviews, where("place_id", "==", id)));
    for (let n = 0; n < related.size; n += 400) {
      const batch = writeBatch(db);
      related.docs.slice(n, n + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    return;
  }
  for (const key of Object.keys(body)) body[key] = body[key].trim();
  return id ? updateDoc(doc(places, id), body) : addDoc(places, body);
}
