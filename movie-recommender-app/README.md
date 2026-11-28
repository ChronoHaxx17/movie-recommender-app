Movie Recommendation App
A mobile movie discovery and recommendation application built with React Native (Expo), Cloud Firestore, and a Python recommendation pipeline using TF-IDF and cosine similarity.

Overview
Discover & Browse (app/(tabs)/index.jsx): Displays the movie catalog, genre filtering, watchlist toggles, star ratings, and personalized Top Picks for You rankings with match scores.

Library (app/(tabs)/two.tsx): Tracks saved watchlist items, user ratings, and profile synchronization.

Film Details (app/modal.tsx): Detail modal view for inspecting movie metadata.

Data & Hook Layer (services/useMovieAppData.js): Connects the UI to Firestore for movies, user profiles, ratings, and generated recommendations.

Python Recommendation Script
Run generate_recommendations.py to read movies and user ratings/interactions from Firestore, compute content-based similarity scores, and save ranked recommendations back to Firestore:

Install dependencies: pip install firebase-admin scikit-learn

Run the script: python generate_recommendations.py

(Note: Firebase service account JSON keys and .env files are excluded via .gitignore. Configure your credentials locally before running the script.)

Author
Graeme