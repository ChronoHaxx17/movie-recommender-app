import "./loadEnv.js";
import { doc, setDoc } from "firebase/firestore";
import { db } from "./services/firebase.js";

const TMDB_API_KEY =
  process.env.EXPO_PUBLIC_TMDB_API_KEY || process.env.TMDB_API_KEY;

if (!TMDB_API_KEY) {
  console.error("Missing TMDb API key. Pass TMDB_API_KEY when running the script.");
  process.exit(1);
}

async function seedMovies() {
  const genreUrl = `https://api.themoviedb.org/3/genre/movie/list?api_key=${TMDB_API_KEY}&language=en-US`;
  const genreRes = await fetch(genreUrl);
  if (!genreRes.ok) {
    throw new Error(`TMDb genre request failed (${genreRes.status})`);
  }
  const genreJson = await genreRes.json();
  const genreMap = new Map(
    (genreJson.genres ?? []).map((g) => [g.id, g.name])
  );

  const popularUrl = `https://api.themoviedb.org/3/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=1`;
  const popularRes = await fetch(popularUrl);
  if (!popularRes.ok) {
    throw new Error(`TMDb popular movies request failed (${popularRes.status})`);
  }
  const popularJson = await popularRes.json();
  const moviesList = (popularJson.results ?? []).slice(0, 20);

  for (const item of moviesList) {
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

  console.log(`Done! Seeded ${moviesList.length} movies into Firestore.`);
}

seedMovies().catch((err) => {
  console.error("Error seeding movies:", err);
  process.exit(1);
});