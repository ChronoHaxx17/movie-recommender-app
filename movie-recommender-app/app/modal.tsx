import React, { useMemo } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMovieAppData } from "../services/useMovieAppData";

type MovieItem = {
  id?: string;
  movieId?: string;
  _doc_id?: string;
  title?: string;
  genres?: string[];
  releaseYear?: number | string;
  overview?: string;
  posterUrl?: string;
  rating?: number | string;
  rank?: number;
  score?: number | null;
};

type MovieProfile = {
  watchlist?: string[];
};

type MovieRatingsMap = Record<string, number>;

export default function MovieDetailModal() {
  const router = useRouter();
  const { movieId } = useLocalSearchParams<{ movieId?: string }>();

  const {
    movies,
    recommendations,
    profile,
    ratings,
    loading,
    handleToggleWatchlist,
    handleRateMovie,
  } = useMovieAppData();

  const targetId = String(movieId ?? "").trim();

  const movie = useMemo<MovieItem | null>(() => {
    if (!targetId) return null;

    const matchesTarget = (item: any) =>
      [item?.id, item?.movieId, item?._doc_id]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== "")
        .map((v) => String(v).trim())
        .includes(targetId);

    const catalogHit = (movies as MovieItem[] | undefined)?.find(matchesTarget);
    const recHit = (recommendations as MovieItem[] | undefined)?.find(matchesTarget);

    if (!catalogHit && !recHit) return null;

    return {
      ...(catalogHit ?? {}),
      ...(recHit ?? {}),
      id: targetId,
      title: recHit?.title ?? catalogHit?.title ?? "Untitled",
      genres:
        Array.isArray(recHit?.genres) && recHit.genres.length > 0
          ? recHit.genres
          : catalogHit?.genres ?? [],
      releaseYear: recHit?.releaseYear ?? catalogHit?.releaseYear,
      overview:
        catalogHit?.overview ?? recHit?.overview ?? "No overview available.",
      posterUrl: catalogHit?.posterUrl ?? recHit?.posterUrl ?? "",
      rating: catalogHit?.rating ?? recHit?.rating,
      rank: recHit?.rank,
      score: typeof recHit?.score === "number" ? recHit.score : null,
    };
  }, [movies, recommendations, targetId]);

  if (loading && !movie) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="small" color="#F5F5F7" />
        <Text style={styles.mutedText}>Loading film...</Text>
      </View>
    );
  }

  if (!movie) {
    return (
      <View style={styles.centered}>
        <Text style={styles.mutedText}>Film not found.</Text>
        <Text style={styles.debugText}>
          movieId: {targetId || "(none)"} · movies: {movies?.length ?? 0} · recs:{" "}
          {recommendations?.length ?? 0}
        </Text>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeBtnText}>Close</Text>
        </Pressable>
      </View>
    );
  }

  const typedProfile = profile as MovieProfile | null | undefined;
  const typedRatings = ratings as MovieRatingsMap | undefined;

  const watchlist = Array.isArray(typedProfile?.watchlist)
    ? typedProfile.watchlist
    : [];
  const isSaved = watchlist.includes(movie.id ?? "");
  const currentRating = typedRatings?.[movie.id ?? ""] ?? 0;
  const matchPct =
    typeof movie.score === "number" ? Math.round(movie.score * 100) : null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <Text style={styles.topLabel}>Film Details</Text>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>

      <View style={styles.heroRow}>
        {movie.posterUrl ? (
          <Image source={{ uri: movie.posterUrl }} style={styles.poster} />
        ) : (
          <View style={styles.posterFallback}>
            <Text style={styles.posterFallbackText} numberOfLines={3}>
              {movie.title}
            </Text>
          </View>
        )}

        <View style={styles.heroInfo}>
          {movie.rank ? (
            <Text style={styles.recPill}>
              Top Pick #{movie.rank}
              {matchPct !== null ? ` · ${matchPct}% Match` : ""}
            </Text>
          ) : null}

          <Text style={styles.title}>{movie.title}</Text>

          <Text style={styles.metaText}>
            {[movie.releaseYear, movie.rating ? `★ ${movie.rating}` : null]
              .filter(Boolean)
              .join(" · ")}
          </Text>

          <View style={styles.genreWrap}>
            {(movie.genres ?? []).map((g: string) => (
              <View key={g} style={styles.genreChip}>
                <Text style={styles.genreChipText}>{g}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Overview</Text>
        <Text style={styles.overview}>{movie.overview}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Rating</Text>
        <View style={styles.ratingRow}>
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = star <= currentRating;
            return (
              <Pressable
                key={star}
                onPress={() => handleRateMovie(movie.id, star)}
                style={styles.starBtn}
              >
                <Text style={[styles.starIcon, filled && styles.starIconFilled]}>
                  ★
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        style={[styles.watchlistBtn, isSaved && styles.watchlistBtnActive]}
        onPress={() => handleToggleWatchlist(movie.id)}
      >
        <Text
          style={[
            styles.watchlistBtnText,
            isSaved && styles.watchlistBtnTextActive,
          ]}
        >
          {isSaved ? "Saved in Watchlist" : "+ Add to Watchlist"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0C" },
  content: { padding: 20, paddingBottom: 40, gap: 22 },
  centered: {
    flex: 1,
    backgroundColor: "#0B0B0C",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topLabel: { color: "#6E6E73", fontSize: 13, fontWeight: "600" },
  doneText: { color: "#E5A93C", fontSize: 15, fontWeight: "600" },
  heroRow: { flexDirection: "row", gap: 16 },
  poster: {
    width: 108,
    height: 162,
    borderRadius: 8,
    backgroundColor: "#161618",
  },
  posterFallback: {
    width: 108,
    height: 162,
    borderRadius: 8,
    backgroundColor: "#161618",
    borderWidth: 1,
    borderColor: "#26262A",
    padding: 10,
    justifyContent: "flex-end",
  },
  posterFallbackText: { color: "#6E6E73", fontSize: 12, fontWeight: "600" },
  heroInfo: { flex: 1, gap: 8, justifyContent: "center" },
  recPill: {
    alignSelf: "flex-start",
    color: "#E5A93C",
    backgroundColor: "#1F1A10",
    borderWidth: 1,
    borderColor: "#3D3014",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: "700",
  },
  title: {
    color: "#F5F5F7",
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  metaText: { color: "#8E8E93", fontSize: 13, fontWeight: "500" },
  genreWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 2 },
  genreChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "#161618",
    borderWidth: 1,
    borderColor: "#242428",
  },
  genreChipText: { color: "#A1A1A6", fontSize: 12, fontWeight: "500" },
  section: { gap: 8 },
  sectionTitle: { color: "#F5F5F7", fontSize: 15, fontWeight: "700" },
  overview: { color: "#A1A1A6", fontSize: 14, lineHeight: 21 },
  ratingRow: { flexDirection: "row", gap: 10 },
  starBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#161618",
    borderWidth: 1,
    borderColor: "#242428",
  },
  starIcon: { color: "#3A3A3F", fontSize: 22 },
  starIconFilled: { color: "#E5A93C" },
  watchlistBtn: {
    paddingVertical: 13,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2C2C30",
    alignItems: "center",
    backgroundColor: "#161618",
  },
  watchlistBtnActive: {
    backgroundColor: "#E5A93C",
    borderColor: "#E5A93C",
  },
  watchlistBtnText: { color: "#F5F5F7", fontSize: 14, fontWeight: "700" },
  watchlistBtnTextActive: { color: "#0B0B0C" },
  mutedText: { color: "#8E8E93", fontSize: 14 },
  debugText: { color: "#6E6E73", fontSize: 12, textAlign: "center" },
  closeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: "#F5F5F7",
  },
  closeBtnText: { color: "#0B0B0C", fontWeight: "600", fontSize: 13 },
});