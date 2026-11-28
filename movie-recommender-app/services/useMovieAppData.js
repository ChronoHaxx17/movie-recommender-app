import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, getDocs } from "firebase/firestore";
import { auth, db } from "./firebase";
import {
  ensureUserProfile,
  fetchMovies,
  saveMovieRating,
  toggleWatchlistMovie,
} from "./movieFirestore";

export function useMovieAppData() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [movies, setMovies] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [ratings, setRatings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadUserSubdata = useCallback(async (uid) => {
    const [ensuredProfile, ratingsSnap, recSnap] = await Promise.all([
      ensureUserProfile(uid),
      getDocs(collection(db, "users", uid, "ratings")),
      getDocs(collection(db, "users", uid, "recommendations")),
    ]);

    setProfile(ensuredProfile);

    const ratingsMap = {};
    ratingsSnap.forEach((docSnap) => {
      const data = docSnap.data() || {};
      const movieId = String(data.movieId ?? docSnap.id);
      if (typeof data.rating === "number") {
        ratingsMap[movieId] = data.rating;
      }
    });
    setRatings(ratingsMap);

    const recList = recSnap.docs
      .map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
    setRecommendations(recList);
  }, []);

  const refreshAll = useCallback(
    async (activeUser) => {
      try {
        setLoading(true);
        setError(null);

        const allMovies = await fetchMovies();
        setMovies(allMovies);

        const currentUser = activeUser ?? auth.currentUser;
        if (currentUser) {
          await loadUserSubdata(currentUser.uid);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load movie data");
      } finally {
        setLoading(false);
      }
    },
    [loadUserSubdata]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        setError(null);
        setUser(firebaseUser);

        if (!firebaseUser) {
          setProfile(null);
          setRatings({});
          setRecommendations([]);
          setLoading(false);
          return;
        }

        await refreshAll(firebaseUser);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load user data");
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [refreshAll]);

  const handleToggleWatchlist = useCallback(
    async (movieId) => {
      const activeUser = auth.currentUser ?? user;
      if (!activeUser) {
        setError("Please sign in to update your watchlist.");
        return;
      }

      try {
        setError(null);
        const currentProfile = profile ?? (await ensureUserProfile(activeUser.uid));
        const currentWatchlist = Array.isArray(currentProfile?.watchlist)
          ? currentProfile.watchlist
          : [];
        const isSaved = currentWatchlist.includes(movieId);
        const nextWatchlist = isSaved
          ? currentWatchlist.filter((id) => id !== movieId)
          : [...currentWatchlist, movieId];

        setProfile({ ...currentProfile, watchlist: nextWatchlist });
        await toggleWatchlistMovie(activeUser.uid, movieId, !isSaved);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to update watchlist");
        await loadUserSubdata(activeUser.uid);
      }
    },
    [user, profile, loadUserSubdata]
  );

  const handleRateMovie = useCallback(
    async (movieId, ratingValue) => {
      const activeUser = auth.currentUser ?? user;
      if (!activeUser) {
        setError("Please sign in to rate movies.");
        return;
      }

      const previousRatings = ratings;

      try {
        setError(null);
        await ensureUserProfile(activeUser.uid);

        setRatings((prev) => ({
          ...prev,
          [movieId]: ratingValue,
        }));

        await saveMovieRating(activeUser.uid, movieId, ratingValue);
      } catch (err) {
        setRatings(previousRatings);
        setError(err instanceof Error ? err.message : "Failed to save rating");
        await loadUserSubdata(activeUser.uid);
      }
    },
    [user, ratings, loadUserSubdata]
  );

  const feedMovies = movies;
  const watchlistMovies = movies.filter((m) => (profile?.watchlist ?? []).includes(m.id));
  const ratedMovies = movies.filter((m) => typeof ratings[m.id] === "number");

  return {
    user,
    profile,
    movies,
    recommendations,
    feedMovies,
    watchlistMovies,
    ratedMovies,
    ratings,
    loading,
    error,
    refreshAll: () => refreshAll(user),
    handleToggleWatchlist,
    handleRateMovie,
  };
}