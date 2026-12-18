// Public Firebase Web App settings. Firestore rules enforce access.
export const firebaseConfig = {
  apiKey: "AIzaSyDd2rZA__sMPDtbm9E0-tCcGrDhzZFI4dw",
  authDomain: "guideluxe-8323f.firebaseapp.com",
  projectId: "guideluxe-8323f",
  storageBucket: "guideluxe-8323f.firebasestorage.app",
  messagingSenderId: "204148494656",
  appId: "1:204148494656:web:d23b9f91d796a1a1802aa5"
};
export const configured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);
