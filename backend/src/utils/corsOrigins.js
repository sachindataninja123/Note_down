export const getAllowedOrigins = () => {
  const raw = [
    process.env.CORS_ORIGIN,
    process.env.CLIENT_URL,
    "http://localhost:5173",
  ];

  const origins = new Set();
  for (const entry of raw) {
    if (!entry) continue;
    for (const part of entry.split(",")) {
      const trimmed = part.trim();
      if (trimmed) origins.add(trimmed);
    }
  }
  return [...origins];
};
