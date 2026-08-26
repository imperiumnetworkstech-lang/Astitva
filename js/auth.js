// ===================== Auth helpers =====================
import {
  auth, db, isAdminEmail,
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, updateProfile, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup,
  doc, getDoc, setDoc, serverTimestamp
} from "./firebase-config.js";

export function watchAuth(cb) {
  return onAuthStateChanged(auth, cb);
}

export async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      email: user.email,
      displayName: user.displayName || user.email.split("@")[0],
      createdAt: serverTimestamp(),
      role: isAdminEmail(user.email) ? "admin" : "user",
      freeTrialStart: serverTimestamp(),
      freeProgress: {},
      satisfactionResult: null,
      enrolled: false,
      enrolledPlan: null,
      challengeStart: null,
      challengeProgress: {},
      testimonials: [],
      expertSessionPaid: false
    });
    return await getDoc(ref);
  }
  return snap;
}

export async function getUserDoc(uid) {
  const ref = doc(db, "users", uid);
  return await getDoc(ref);
}

export async function signUp(name, email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  await ensureUserDoc({ ...cred.user, displayName: name });
  return cred.user;
}

export async function logIn(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserDoc(cred.user);
  return cred.user;
}

export async function googleAuth() {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  await ensureUserDoc(cred.user);
  return cred.user;
}

export async function logOut() {
  await signOut(auth);
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

export function friendlyAuthError(err) {
  const code = err && err.code ? err.code : "";
  const map = {
    "auth/email-already-in-use": "That email is already registered — try logging in instead.",
    "auth/invalid-email": "That doesn't look like a valid email address.",
    "auth/weak-password": "Please use at least 6 characters for your password.",
    "auth/user-not-found": "No account found with that email.",
    "auth/wrong-password": "Incorrect password. Try again or reset it.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/too-many-requests": "Too many attempts — please wait a moment and try again.",
    "auth/popup-closed-by-user": "Sign-in window was closed before finishing.",
    "auth/configuration-not-found": "Sign-in isn't switched on for this site yet. The site owner needs to enable Email/Password (and Google) sign-in in the Firebase console — see README.md, section 2.",
    "auth/operation-not-allowed": "This sign-in method isn't enabled yet. The site owner needs to turn it on in the Firebase console — see README.md, section 2."
  };
  return map[code] || (err && err.message ? err.message : "Something went wrong. Please try again.");
}
