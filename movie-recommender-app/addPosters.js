import "./loadEnv.js";
import { doc, setDoc } from "firebase/firestore";
import { db } from "./services/firebase.js";

// Map existing Firestore movie IDs -> poster URLs
// Replace or add URLs as needed; leave "" to keep the clean text fallback box.
const posterMap = {
  movie_inception: "https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
  movie_interstellar: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
  movie_dark_knight: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
  movie_parasite: "https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg",
  movie_spiderverse: "https://image.tmdb.org/t/p/w500/iiZZdoQBEYBv6id8su7ImL0OcbD.jpg",
  movie_whiplash: "https://image.tmdb.org/t/p/w500/7fn624j5lj3xTme2Sgi4eEUd1IW.jpg",
  movie_arrival: "https://image.tmdb.org/t/p/w500/x2FJsf1ElAgr63Y3PNPtJ8mpoEH.jpg",
  movie_blade_runner_2049: "https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg",
  movie_dune_part_two: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
  movie_ex_machina: "https://image.tmdb.org/t/p/w500/dmNB06l7v6u5m1vS1nE6m9x5p0E.jpg",
  movie_mad_max_fury_road: "https://image.tmdb.org/t/p/w500/8tZYtuWezp8JbcsvHYO0O46tFbo.jpg",
  movie_john_wick: "https://image.tmdb.org/t/p/w500/fZPSd91yGE9fCcCe6OoQr6E3Bev.jpg",
  movie_pulp_fiction: "https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg",
  movie_fight_club: "https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",
  movie_se7en: "https://image.tmdb.org/t/p/w500/6yoghtyTpznpBik8EngEmJskVUO.jpg",
  movie_prisoners: "https://image.tmdb.org/t/p/w500/uhviyGl60n6T2K9qG9N9g2pX6sE.jpg",
  movie_gone_girl: "https://image.tmdb.org/t/p/w500/gdiLTof3AvBQ00TmplyisehBPKh.jpg",
  movie_social_network: "https://image.tmdb.org/t/p/w500/n0ybibhJtQ5icDqTp8eRytcIHJx.jpg",
  movie_oppenheimer: "https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
  movie_spirited_away: "https://image.tmdb.org/t/p/w500/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg",
  movie_princess_mononoke: "https://image.tmdb.org/t/p/w500/cMYftZIyz44m030N3O8V4hV8yN.jpg",
  movie_your_name: "https://image.tmdb.org/t/p/w500/q719jXXEzOoYaps6babgKnONONX.jpg",
  movie_grand_budapest: "https://image.tmdb.org/t/p/w500/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg",
  movie_superbad: "https://image.tmdb.org/t/p/w500/ek8e8txIYu782FwqgVXvDFvab.jpg",
  movie_get_out: "https://image.tmdb.org/t/p/w500/tFXcEccSQMf3zyhfHOSU91X3yV6.jpg",
  movie_hereditary: "https://image.tmdb.org/t/p/w500/p9fMU5n4k4pL5K1p7c3N2n2g5d7.jpg",
  movie_la_la_land: "https://image.tmdb.org/t/p/w500/uDO8zWDhfWWOfdKS4f3UUh03.jpg",
  movie_eternal_sunshine: "https://image.tmdb.org/t/p/w500/5MwkWH9tYHv3mV9OdkeFa5oxjoR.jpg",
  movie_gladiator: "https://image.tmdb.org/t/p/w500/ty8TGRuvPUUFnz1L1k0kS1n4V2E.jpg",
  movie_lotr_fellowship: "https://image.tmdb.org/t/p/w500/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg",
};

async function run() {
  let updated = 0;
  for (const [movieId, posterUrl] of Object.entries(posterMap)) {
    if (!posterUrl) continue;
    await setDoc(doc(db, "movies", movieId), { posterUrl }, { merge: true });
    console.log(`Updated poster: ${movieId}`);
    updated++;
  }
  console.log(`Done! Updated ${updated} movie posters.`);
}

run().catch((err) => {
  console.error("Poster update failed:", err);
  process.exit(1);
});