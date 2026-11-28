import argparse
import os
import requests
import firebase_admin
from firebase_admin import credentials, firestore

TMDB_BASE = "https://api.themoviedb.org/3"
POSTER_BASE = "https://image.tmdb.org/t/p/w500"


def init_firestore(cred_path: str | None):
    if not firebase_admin._apps:
        if cred_path:
            cred = credentials.Certificate(cred_path)
            firebase_admin.initialize_app(cred)
        else:
            firebase_admin.initialize_app()
    return firestore.client()


def fetch_genre_map(api_key: str) -> dict[int, str]:
    resp = requests.get(
        f"{TMDB_BASE}/genre/movie/list",
        params={"api_key": api_key, "language": "en-US"},
        timeout=15,
    )
    resp.raise_for_status()
    genres = resp.json().get("genres", [])
    return {g["id"]: g["name"] for g in genres if "id" in g and "name" in g}


def fetch_popular_movies(api_key: str, pages: int = 5) -> list[dict]:
    genre_map = fetch_genre_map(api_key)
    movies_by_id: dict[str, dict] = {}

    for page in range(1, pages + 1):
        resp = requests.get(
            f"{TMDB_BASE}/movie/popular",
            params={"api_key": api_key, "language": "en-US", "page": page},
            timeout=15,
        )
        resp.raise_for_status()
        results = resp.json().get("results", [])

        for item in results:
            tmdb_id = item.get("id")
            if not tmdb_id:
                continue

            doc_id = f"tmdb_{tmdb_id}"
            release_date = item.get("release_date") or ""
            release_year = int(release_date[:4]) if len(release_date) >= 4 and release_date[:4].isdigit() else None
            poster_path = item.get("poster_path")
            poster_url = f"{POSTER_BASE}{poster_path}" if poster_path else ""
            genres = [
                genre_map[gid]
                for gid in (item.get("genre_ids") or [])
                if gid in genre_map
            ]

            movies_by_id[doc_id] = {
                "id": doc_id,
                "movieId": doc_id,
                "tmdbId": tmdb_id,
                "title": item.get("title") or item.get("original_title") or "Untitled",
                "genres": genres,
                "releaseYear": release_year,
                "rating": round(float(item.get("vote_average") or 0.0), 1),
                "overview": item.get("overview") or "",
                "posterUrl": poster_url,
            }

    return list(movies_by_id.values())


def seed_movies(db, movies: list[dict], chunk_size: int = 400):
    total = len(movies)
    for start in range(0, total, chunk_size):
        batch = db.batch()
        chunk = movies[start : start + chunk_size]
        for movie in chunk:
            doc_ref = db.collection("movies").document(movie["id"])
            batch.set(doc_ref, movie, merge=True)
        batch.commit()
        print(f"Committed {min(start + chunk_size, total)}/{total} movies...")


def main():
    parser = argparse.ArgumentParser(description="Seed real TMDB movies into Firestore.")
    parser.add_argument(
        "--pages",
        type=int,
        default=5,
        help="Number of TMDB popular pages to fetch (20 movies per page)",
    )
    parser.add_argument(
        "--tmdb-key",
        type=str,
        default=os.environ.get("TMDB_API_KEY"),
        help="TMDB v3 API key (or set TMDB_API_KEY)",
    )
    parser.add_argument(
        "--cred",
        type=str,
        default=os.environ.get("GOOGLE_APPLICATION_CREDENTIALS"),
        help="Path to Firebase service account JSON",
    )
    args = parser.parse_args()

    if not args.tmdb_key:
        raise ValueError("Missing TMDB API key. Pass --tmdb-key or set TMDB_API_KEY.")

    db = init_firestore(args.cred)
    movies = fetch_popular_movies(args.tmdb_key, pages=args.pages)
    seed_movies(db, movies)
    print(f"Done. Seeded {len(movies)} real TMDB movies into 'movies'.")


if __name__ == "__main__":
    main()