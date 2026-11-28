import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";

// 1. Fetch all movies (sorted by rating descending)
export async function fetchMovies() {
  const moviesQuery = query(collection(db, "movies"), orderBy("rating", "desc"));
  const snapshot = await getDocs(moviesQuery);

  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));
}

// 2. Fetch ranked recommendation IDs for a user and map them to Movie objects
export async function fetchUserRecommendations(uid) {
  const recRef = doc(db, "recommendations", uid);
  const recSnap = await getDoc(recRef);

  if (!recSnap.exists()) {
    return [];
  }

  const { movieIds } = recSnap.data();
  if (!Array.isArray(movieIds) || movieIds.length === 0) {
    return [];
  }

  const allMovies = await fetchMovies();
  const movieMap = new Map(allMovies.map((movie) => [movie.id, movie]));

  return movieIds.map((id) => movieMap.get(id)).filter(Boolean);
}

// 3. Ensure a user profile document exists in Firestore
export async function ensureUserProfile(uid, defaults = {}) {
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    return snap.data();
  }

  const initialProfile = {
    email: defaults.email ?? null,
    isAnonymous: defaults.isAnonymous ?? true,
    preferredGenres: defaults.preferredGenres ?? [],
    watchlist: defaults.watchlist ?? [],
  };

  await setDoc(userRef, initialProfile);
  return initialProfile;
}

// 4. Add or remove a movieId in users/{uid}.watchlist
export async function toggleWatchlistMovie(uid, movieId, shouldAdd) {
  const userRef = doc(db, "users", uid);
  await setDoc(
    userRef,
    {
      watchlist: shouldAdd ? arrayUnion(movieId) : arrayRemove(movieId),
    },
    { merge: true }
  );
}

// 5. Save or update a 1-5 star rating under users/{uid}/ratings/{movieId}
export async function saveMovieRating(uid, movieId, rating) {
  const clampedRating = Math.max(1, Math.min(5, rating));
  const ratingRef = doc(db, "users", uid, "ratings", movieId);
  const payload = {
    rating: clampedRating,
    updatedAt: new Date().toISOString(),
  };

  await setDoc(ratingRef, payload, { merge: true });
}