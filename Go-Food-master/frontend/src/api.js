// Single source of truth for the backend base URL.
// Previously Login/Signup/Cart pointed at localhost:9000 (broken in production);
// everything now uses the deployed backend.
export const API_BASE = "https://go-food2-4.onrender.com";
