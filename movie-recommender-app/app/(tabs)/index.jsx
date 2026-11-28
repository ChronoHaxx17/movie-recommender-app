import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useMovieAppData } from "../../services/useMovieAppData";

export default function DiscoverScreen() {
  const router = useRouter();

  const {
    feedMovies,
    recommendations,
    profile,
    ratings,
    loading,
    error,
    refreshAll,
    handleToggleWatchlist,
    handleRateMovie,
  } = useMovieAppData();

  const [selectedGenre, setSelectedGenre] = useState("All");

  const movieById = useMemo(() => {
    const map = new Map();
    for (const m of feedMovies ?? []) {
      const id = String(m.id ?? m.movieId ?? "");
      if (id) map.set(id, m);
    }
    return map;
  }, [feedMovies]);

  const enrichedRecommendations = useMemo(() => {
    return (recommendations ?? [])
      .map((rec, index) => {
        const id = String(rec.movieId ?? rec.id ?? "");
        const catalogMovie = movieById.get(id);
        return {
          ...(catalogMovie ?? {}),
          ...rec,
          id: id || catalogMovie?.id || String(index),
          title: rec.title ?? catalogMovie?.title ?? "Untitled",
          genres:
            Array.isArray(rec.genres) && rec.genres.length > 0
              ? rec.genres
              : catalogMovie?.genres ?? [],
          releaseYear: rec.releaseYear ?? catalogMovie?.releaseYear,
          overview: catalogMovie?.overview ?? rec.overview ?? "",
          posterUrl: catalogMovie?.posterUrl ?? rec.posterUrl ?? "",
          rating: catalogMovie?.rating ?? rec.rating,
          rank: rec.rank ?? index + 1,
          score: typeof rec.score === "number" ? rec.score : null,
        };
      })
      .filter((item) =>
        selectedGenre === "All"
          ? true
          : (item.genres ?? []).includes(selectedGenre)
      );
  }, [recommendations, movieById, selectedGenre]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="small" color="#F5F5F7" />
        <Text style={styles.mutedText}>Loading catalog...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.primaryBtn} onPress={() => refreshAll()}>
          <Text style={styles.primaryBtnText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const allGenres = [
    "All",
    ...Array.from(new Set(feedMovies.flatMap((m) => m.genres ?? []))),
  ];

  const visibleMovies =
    selectedGenre === "All"
      ? feedMovies
      : feedMovies.filter((m) => (m.genres ?? []).includes(selectedGenre));

  const watchlistIds = new Set(profile?.watchlist ?? []);

  const openMovieModal = (item) => {
    const resolvedId = String(item?.id ?? item?.movieId ?? item?._doc_id ?? "").trim();
    if (!resolvedId) return;
    router.push({
      pathname: "/modal",
      params: { movieId: resolvedId },
    });
  };

  const renderMovieCard = (item, options = {}) => {
    const { isRec = false } = options;
    const itemId = String(item?.id ?? item?.movieId ?? item?._doc_id ?? "").trim();
    const isSaved = watchlistIds.has(itemId);
    const currentRating = ratings[itemId] ?? 0;
    const matchPct =
      typeof item.score === "number" ? `${Math.round(item.score * 100)}% match` : null;

    return (
      <View style={styles.card}>
        <Pressable onPress={() => openMovieModal(item)}>
          {item.posterUrl ? (
            <Image source={{ uri: item.posterUrl }} style={styles.poster} />
          ) : (
            <View style={styles.posterFallback}>
              <Text style={styles.posterFallbackTitle} numberOfLines={3}>
                {item.title}
              </Text>
            </View>
          )}
        </Pressable>

        <View style={styles.cardBody}>
          <Pressable
            style={styles.cardTextArea}
            onPress={() => openMovieModal(item)}
          >
            <View style={styles.titleRow}>
              {isRec && <Text style={styles.rankBadge}>#{item.rank}</Text>}
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
            </View>

            <Text style={styles.metaText}>
              {[
                item.releaseYear,
                (item.genres ?? []).join(", "),
                item.rating ? `★ ${item.rating}` : null,
                isRec && matchPct ? matchPct : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>

            {!!item.overview && (
              <Text numberOfLines={2} style={styles.overview}>
                {item.overview}
              </Text>
            )}
          </Pressable>

          <View style={styles.controlsRow}>
            <Pressable
              style={[
                styles.watchlistBtn,
                isSaved && styles.watchlistBtnActive,
              ]}
              onPress={() => handleToggleWatchlist(itemId)}
            >
              <Text
                style={[
                  styles.watchlistBtnText,
                  isSaved && styles.watchlistBtnTextActive,
                ]}
              >
                {isSaved ? "Saved" : "+ Watchlist"}
              </Text>
            </Pressable>

            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= currentRating;
                return (
                  <Pressable
                    key={star}
                    onPress={() => handleRateMovie(itemId, star)}
                    hitSlop={6}
                  >
                    <Text
                      style={[
                        styles.starIcon,
                        filled && styles.starIconFilled,
                      ]}
                    >
                      ★
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderRecommendationsHeader = () => {
    if (enrichedRecommendations.length === 0) {
      return (
        <Text style={styles.sectionLabel}>
          {selectedGenre === "All" ? "All Films" : selectedGenre}
        </Text>
      );
    }

    return (
      <View style={styles.recBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>Top Picks for You</Text>
          <Text style={styles.sectionCount}>
            {enrichedRecommendations.length}
          </Text>
        </View>

        {enrichedRecommendations.map((rec, idx) => (
          <React.Fragment key={`rec-${rec.id}-${idx}`}>
            {renderMovieCard(rec, { isRec: true })}
            {idx < enrichedRecommendations.length - 1 && (
              <View style={styles.separator} />
            )}
          </React.Fragment>
        ))}

        <View style={styles.sectionDivider} />
        <Text style={styles.sectionLabel}>
          {selectedGenre === "All" ? "Browse Catalog" : `More in ${selectedGenre}`}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBlock}>
        <Text style={styles.header}>
          {recommendations.length > 0 ? "For You" : "Discover"}
        </Text>
        <Text style={styles.subHeader}>
          {visibleMovies.length} {visibleMovies.length === 1 ? "film" : "films"}
        </Text>
      </View>

      <FlatList
        horizontal
        data={allGenres}
        keyExtractor={(g) => g}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        renderItem={({ item: genre }) => {
          const active = selectedGenre === genre;
          return (
            <Pressable
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setSelectedGenre(genre)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {genre}
              </Text>
            </Pressable>
          );
        }}
      />

      <FlatList
        data={visibleMovies}
        keyExtractor={(item, index) => String(item.id ?? index)}
        ListHeaderComponent={renderRecommendationsHeader}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <Text style={styles.mutedText}>No films in {selectedGenre}.</Text>
        }
        renderItem={({ item }) => renderMovieCard(item)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0C", paddingTop: 18 },
  headerBlock: {
    paddingHorizontal: 18,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  header: {
    color: "#F5F5F7",
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subHeader: { color: "#6E6E73", fontSize: 13, fontWeight: "500" },
  filterRow: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    gap: 8,
    alignItems: "center",
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#161618",
    borderWidth: 1,
    borderColor: "#242428",
  },
  filterChipActive: {
    backgroundColor: "#F5F5F7",
    borderColor: "#F5F5F7",
  },
  filterText: { color: "#8E8E93", fontSize: 13, fontWeight: "500" },
  filterTextActive: { color: "#0B0B0C", fontWeight: "600" },
  listContent: { paddingHorizontal: 18, paddingBottom: 32 },
  recBlock: { marginBottom: 4 },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionLabel: {
    color: "#F5F5F7",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },
  sectionCount: { color: "#6E6E73", fontSize: 12, fontWeight: "600" },
  sectionDivider: {
    height: 1,
    backgroundColor: "#26262A",
    marginVertical: 18,
  },
  separator: { height: 1, backgroundColor: "#1C1C1F", marginVertical: 14 },
  card: {
    flexDirection: "row",
    gap: 14,
  },
  poster: {
    width: 76,
    height: 114,
    borderRadius: 6,
    backgroundColor: "#161618",
  },
  posterFallback: {
    width: 76,
    height: 114,
    borderRadius: 6,
    backgroundColor: "#161618",
    borderWidth: 1,
    borderColor: "#26262A",
    padding: 8,
    justifyContent: "flex-end",
  },
  posterFallbackTitle: {
    color: "#6E6E73",
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 14,
  },
  cardBody: { flex: 1, justifyContent: "space-between", gap: 6 },
  cardTextArea: { gap: 6 },
  title: {
    color: "#F5F5F7",
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  metaText: { color: "#8E8E93", fontSize: 12, fontWeight: "500" },
  overview: { color: "#A1A1A6", fontSize: 13, lineHeight: 18 },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  watchlistBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#2C2C30",
    backgroundColor: "transparent",
  },
  watchlistBtnActive: {
    backgroundColor: "#E5A93C",
    borderColor: "#E5A93C",
  },
  watchlistBtnText: { color: "#F5F5F7", fontSize: 12, fontWeight: "600" },
  watchlistBtnTextActive: { color: "#0B0B0C" },
  ratingRow: { flexDirection: "row", gap: 4 },
  starIcon: { color: "#3A3A3F", fontSize: 18 },
  starIconFilled: { color: "#E5A93C" },
  primaryBtn: {
    backgroundColor: "#F5F5F7",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  primaryBtnText: { color: "#0B0B0C", fontWeight: "600", fontSize: 13 },
  centered: {
    flex: 1,
    backgroundColor: "#0B0B0C",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  mutedText: { color: "#8E8E93", textAlign: "center", fontSize: 13 },
  errorText: { color: "#FF453A", textAlign: "center", fontSize: 13 },
});