import argparse
import datetime
from typing import Any, Dict, List, Set, Tuple

import firebase_admin
from firebase_admin import credentials, firestore
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def init_firestore(service_account_path: str) -> firestore.Client:
    if not firebase_admin._apps:
        cred = credentials.Certificate(service_account_path)
        firebase_admin.initialize_app(cred)
    return firestore.client()


def build_movie_text(movie: Dict[str, Any]) -> str:
    title = str(movie.get("title") or "")
    genres = movie.get("genres") or []
    if isinstance(genres, list):
        genre_str = " ".join(str(g) for g in genres)
    else:
        genre_str = str(genres)

    overview = str(
        movie.get("overview")
        or movie.get("description")
        or movie.get("plot")
        or ""
    )
    director = str(movie.get("director") or "")
    cast = movie.get("cast") or []
    cast_str = " ".join(str(c) for c in cast) if isinstance(cast, list) else str(cast)

    return f"{title} {genre_str} {genre_str} {director} {cast_str} {overview}".strip()


def fetch_movies(db: firestore.Client) -> Tuple[List[str], List[Dict[str, Any]], Dict[str, int]]:
    docs = list(db.collection("movies").stream())
    movie_ids: List[str] = []
    movies_data: List[Dict[str, Any]] = []
    id_to_idx: Dict[str, int] = {}

    for doc in docs:
        data = doc.to_dict() or {}
        doc_id = str(data.get("id") or doc.id)
        if doc_id in id_to_idx:
            continue
        id_to_idx[doc_id] = len(movie_ids)
        movie_ids.append(doc_id)
        data["_doc_id"] = doc.id
        movies_data.append(data)

    return movie_ids, movies_data, id_to_idx


def fetch_all_user_ids(db: firestore.Client) -> List[str]:
    user_docs = list(db.collection("users").stream())
    return [doc.id for doc in user_docs if doc.id]


def fetch_user_preferences(db: firestore.Client, uid: str) -> Tuple[Dict[str, float], Set[str]]:
    user_ref = db.collection("users").document(uid)
    user_snap = user_ref.get()
    user_data = user_snap.to_dict() if user_snap.exists else {} or {}

    watchlist = user_data.get("watchlist") or []
    seen_ids: Set[str] = set(str(mid) for mid in watchlist if mid)

    weights_by_movie: Dict[str, float] = {}
    for mid in seen_ids:
        weights_by_movie[mid] = max(weights_by_movie.get(mid, 0.0), 1.5)

    ratings_snaps = user_ref.collection("ratings").stream()
    for r_doc in ratings_snaps:
        r_data = r_doc.to_dict() or {}
        movie_id = str(r_data.get("movieId") or r_doc.id)
        rating_val = r_data.get("rating")
        seen_ids.add(movie_id)

        if isinstance(rating_val, (int, float)):
            centered_weight = float(rating_val) - 3.0
            weights_by_movie[movie_id] = centered_weight

    return weights_by_movie, seen_ids


def build_tfidf_index(movies_data: List[Dict[str, Any]]) -> Tuple[TfidfVectorizer, Any]:
    corpus = [build_movie_text(m) for m in movies_data]
    vectorizer = TfidfVectorizer(stop_words="english", max_features=5000)
    tfidf_matrix = vectorizer.fit_transform(corpus)
    return vectorizer, tfidf_matrix


def compute_recommendations(
    movie_ids: List[str],
    movies_data: List[Dict[str, Any]],
    id_to_idx: Dict[str, int],
    tfidf_matrix: Any,
    weights_by_movie: Dict[str, float],
    seen_ids: Set[str],
    top_k: int = 20,
) -> List[Dict[str, Any]]:
    if not movie_ids or tfidf_matrix is None:
        return []

    weighted_indices: List[int] = []
    sample_weights: List[float] = []

    for mid, weight in weights_by_movie.items():
        if mid in id_to_idx and abs(weight) > 1e-6:
            weighted_indices.append(id_to_idx[mid])
            sample_weights.append(weight)

    if weighted_indices:
        user_vec = np.asarray(
            tfidf_matrix[weighted_indices].multiply(
                np.array(sample_weights)[:, None]
            ).sum(axis=0)
        )
        if np.allclose(user_vec, 0.0):
            pos_indices = [idx for idx, w in zip(weighted_indices, sample_weights) if w > 0]
            if pos_indices:
                user_vec = np.asarray(tfidf_matrix[pos_indices].mean(axis=0))
            else:
                user_vec = np.asarray(tfidf_matrix.mean(axis=0))
    else:
        user_vec = np.asarray(tfidf_matrix.mean(axis=0))

    if user_vec.ndim == 1:
        user_vec = user_vec.reshape(1, -1)

    scores = cosine_similarity(user_vec, tfidf_matrix).flatten()

    ranked: List[Dict[str, Any]] = []
    for idx, score in enumerate(scores):
        mid = movie_ids[idx]
        if mid in seen_ids:
            continue
        movie = movies_data[idx]
        ranked.append(
            {
                "movieId": mid,
                "title": movie.get("title"),
                "genres": movie.get("genres") or [],
                "releaseYear": movie.get("releaseYear"),
                "score": round(float(score), 6),
            }
        )

    ranked.sort(key=lambda item: item["score"], reverse=True)
    return ranked[:top_k]


def write_recommendations(
    db: firestore.Client,
    uid: str,
    recommendations: List[Dict[str, Any]],
    replace_existing: bool = True,
) -> None:
    rec_col = db.collection("users").document(uid).collection("recommendations")

    if replace_existing:
        existing_docs = list(rec_col.stream())
        batch = db.batch()
        op_count = 0
        for doc in existing_docs:
            batch.delete(doc.reference)
            op_count += 1
            if op_count >= 400:
                batch.commit()
                batch = db.batch()
                op_count = 0
        if op_count > 0:
            batch.commit()

    now = datetime.datetime.now(datetime.timezone.utc)
    batch = db.batch()
    op_count = 0

    for rank, item in enumerate(recommendations, start=1):
        doc_ref = rec_col.document(item["movieId"])
        batch.set(
            doc_ref,
            {
                **item,
                "rank": rank,
                "updatedAt": now,
            },
        )
        op_count += 1
        if op_count >= 400:
            batch.commit()
            batch = db.batch()
            op_count = 0

    if op_count > 0:
        batch.commit()


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate TF-IDF movie recommendations in Firestore.")
    parser.add_argument("--creds", required=True, help="Path to Firebase service account JSON key")
    parser.add_argument("--uid", help="Single target Firebase Auth user UID")
    parser.add_argument("--all-users", action="store_true", help="Generate for all users in Firestore")
    parser.add_argument("--top-k", type=int, default=20, help="Number of recommendations to write")
    args = parser.parse_args()

    if not args.all_users and not args.uid:
        parser.error("Provide either --uid <UID> or --all-users.")

    db = init_firestore(args.creds)
    movie_ids, movies_data, id_to_idx = fetch_movies(db)
    print("Movies count:", len(movie_ids))

    if not movie_ids:
        print("No movies found in Firestore. Skipping recommendation generation.")
        return

    _, tfidf_matrix = build_tfidf_index(movies_data)

    target_uids = fetch_all_user_ids(db) if args.all_users else [args.uid]
    print("Target users count:", len(target_uids))

    for uid in target_uids:
        weights_by_movie, seen_ids = fetch_user_preferences(db, uid)
        recs = compute_recommendations(
            movie_ids=movie_ids,
            movies_data=movies_data,
            id_to_idx=id_to_idx,
            tfidf_matrix=tfidf_matrix,
            weights_by_movie=weights_by_movie,
            seen_ids=seen_ids,
            top_k=args.top_k,
        )
        write_recommendations(db, uid, recs, replace_existing=True)
        print(f"Wrote {len(recs)} recommendations for uid={uid} (seen={len(seen_ids)})")


if __name__ == "__main__":
    main()