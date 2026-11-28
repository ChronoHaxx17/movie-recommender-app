import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { auth, db } from "../../services/firebase";
import { ensureUserProfile, fetchMovies } from "../../services/movieFirestore";

export default function WatchlistAndRatingsScreen() {
  const [movies, setMovies] = useState<any[]>([]);
  const [watchlistIds, setWatchlistIds] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearUserData = useCallback(() => {
    setWatchlistIds([]);
    setRatings({});
  }, []);

  const loadTabTwoData = useCallback(async (uid: string) => {
    const allMovies = await fetchMovies();
    setMovies(allMovies);

    if (!uid) {
      clearUserData();
      return;
    }

    const profile: any = await ensureUserProfile(uid);
    setWatchlistIds(Array.isArray(profile?.watchlist) ? profile.watchlist : []);

    const userSnap = await getDoc(doc(db, "users", uid));
    const userData: any = userSnap.exists() ? userSnap.data() : {};
    if (Array.isArray(userData?.watchlist)) {
      setWatchlistIds(userData.watchlist);
    }

    const ratingsSnap = await getDocs(collection(db, "users", uid, "ratings"));
    const nextRatings: Record<string, number> = {};
    ratingsSnap.forEach((docSnap) => {
      const data: any = docSnap.data();
      if (typeof data?.rating === "number") {
        nextRatings[docSnap.id] = data.rating;
      }
    });
    setRatings(nextRatings);
  }, [clearUserData]);

  const syncNow = useCallback(
    async (isPullRefresh = false) => {
      try {
        if (isPullRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const currentUser = auth.currentUser;
        if (!currentUser) {
          clearUserData();
          return;
        }
        await loadTabTwoData(currentUser.uid);
      } catch (err: any) {
        setError(err?.message ?? "Failed to load library");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [clearUserData, loadTabTwoData]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      try {
        setError(null);
        if (!user) {
          clearUserData();
          setLoading(false);
          return;
        }
        await loadTabTwoData(user.uid);
      } catch (err: any) {
        setError(err?.message ?? "Auth check failed");
      } finally {
        setLoading(false);
      }
    });
    return unsub;
  }, [clearUserData, loadTabTwoData]);

  const handleSignOut = async () => {
    try {
      setError(null);
      await signOut(auth);
    } catch (err: any) {
      setError(err?.message ?? "Sign out failed");
    }
  };

  const movieMap = new Map(movies.map((m) => [m.id, m]));
  const watchlistMovies = watchlistIds.map((id) => movieMap.get(id)).filter(Boolean);
  const ratedMovieEntries = Object.entries(ratings)
    .map(([movieId, score]) => ({
      movie: movieMap.get(movieId),
      movieId,
      score,
    }))
    .filter((entry) => Boolean(entry.movie));

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="small" color="#F5F5F7" />
        <Text style={styles.empty}>Loading library...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => syncNow(true)} />
      }
    >
      <View style={styles.topBar}>
        <Text style={styles.pageTitle}>Library</Text>
        <View style={styles.headerActions}>
          <Pressable style={styles.refreshBtn} onPress={() => syncNow(false)}>
            <Text style={styles.refreshText}>Sync</Text>
          </Pressable>
          <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </View>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Text style={styles.sectionTitle}>
        Watchlist <Text style={styles.countText}>({watchlistMovies.length})</Text>
      </Text>

      {watchlistMovies.length === 0 ? (
        <Text style={styles.empty}>Nothing saved yet.</Text>
      ) : (
        watchlistMovies.map((movie) => (
          <View key={movie.id} style={styles.rowItem}>
            <Text style={styles.itemTitle}>
              {movie.title}{" "}
              <Text style={styles.yearText}>{movie.releaseYear}</Text>
            </Text>
            <Text style={styles.itemSub}>{(movie.genres ?? []).join(", ")}</Text>
          </View>
        ))
      )}

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
        Rated <Text style={styles.countText}>({ratedMovieEntries.length})</Text>
      </Text>

      {ratedMovieEntries.length === 0 ? (
        <Text style={styles.empty}>No ratings yet.</Text>
      ) : (
        ratedMovieEntries.map(({ movie, movieId, score }) => (
          <View key={movieId} style={styles.rowItem}>
            <View style={styles.ratedRow}>
              <Text style={styles.itemTitle}>{movie.title}</Text>
              <Text style={styles.starsText}>
                {"★".repeat(score)}
                <Text style={styles.emptyStars}>{"★".repeat(5 - score)}</Text>
              </Text>
            </View>
            <Text style={styles.itemSub}>{(movie.genres ?? []).join(", ")}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0C" },
  content: { padding: 18, paddingBottom: 36 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerActions: { flexDirection: "row", gap: 8 },
  pageTitle: {
    color: "#F5F5F7",
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  refreshBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#2C2C30",
  },
  refreshText: { color: "#F5F5F7", fontSize: 13, fontWeight: "500" },
  signOutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#2C2C30",
  },
  signOutText: { color: "#8E8E93", fontSize: 13, fontWeight: "500" },
  sectionTitle: {
    color: "#F5F5F7",
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 8,
  },
  countText: { color: "#6E6E73", fontWeight: "500" },
  empty: { color: "#6E6E73", fontSize: 13, paddingVertical: 6 },
  rowItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1C1C1F",
  },
  ratedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemTitle: { color: "#F5F5F7", fontSize: 15, fontWeight: "600" },
  yearText: { color: "#6E6E73", fontWeight: "400" },
  itemSub: { color: "#8E8E93", fontSize: 12, marginTop: 3 },
  starsText: { color: "#E5A93C", fontSize: 13, letterSpacing: 1 },
  emptyStars: { color: "#2C2C30" },
  errorText: { color: "#FF453A", fontSize: 13, marginBottom: 10 },
  centered: {
    flex: 1,
    backgroundColor: "#0B0B0C",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
});