import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import "./loadEnv.js";
import { doc, setDoc } from "firebase/firestore";
import { db } from "./services/firebase.js";

const TMDB_API_KEY =
  process.env.EXPO_PUBLIC_TMDB_API_KEY || process.env.TMDB_API_KEY;

if (!TMDB_API_KEY) {
  console.error("Missing TMDb API key.");
  process.exit(1);
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`TMDb HTTP ${res.status}`);
  return res.json();
}

async function seedMovies() {
  const genreJson = await fetchJson(
    `https://api.themoviedb.org/3/genre/movie/list?api_key=${TMDB_API_KEY}&language=en-US`
  );
  const genreMap = new Map((genreJson.genres ?? []).map((g) => [g.id, g.name]));

  // Fetch 2 pages of popular + 1 page of top_rated (~50-60 unique movies)
  const urls = [
    `https://api.themoviedb.org/3/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=1`,
    `https://api.themoviedb.org/3/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=2`,
    `https://api.themoviedb.org/3/movie/top_rated?api_key=${TMDB_API_KEY}&language=en-US&page=1`,
  ];

  const uniqueMovies = new Map();
  for (const url of urls) {
    const data = await fetchJson(url);
    for (const item of data.results ?? []) {
      if (item.id && !uniqueMovies.has(item.id)) {
        uniqueMovies.set(item.id, item);
      }
    }
  }

  for (const item of uniqueMovies.values()) {
    const movieId = `tmdb_${item.id}`;
    const genres = (item.genre_ids ?? [])
      .map((id) => genreMap.get(id))
      .filter(Boolean);

    const payload = {
      title: item.title ?? "Untitled",
      genres,
      overview: item.overview ?? "",
      posterUrl: item.poster_path
        ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
        : "",
      rating: Number((item.vote_average ?? 0).toFixed(1)),
      releaseYear: item.release_date
        ? Number(item.release_date.slice(0, 4)) || 0
        : 0,
    };

    await setDoc(doc(db, "movies", movieId), payload, { merge: true });
    console.log(`Seeded: ${payload.title} (${payload.releaseYear})`);
  }

  console.log(`Done! Seeded ${uniqueMovies.size} unique movies into Firestore.`);
}

seedMovies().catch((err) => {
  console.error("Error seeding movies:", err);
  process.exit(1);
});