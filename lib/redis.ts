import Redis from "ioredis";

// One shared Redis connection for the API side (the worker opens its own).
const globalForRedis = globalThis as unknown as { redis?: Redis };

export const redis =
  globalForRedis.redis ??
  new Redis(process.env.REDIS_URL as string, {
    // while (re)connecting, commands wait in ioredis's queue; after 2 failed
    // retries they reject, so a down redis turns into our 503 within seconds
    maxRetriesPerRequest: 2,
    connectTimeout: 5000,
  });

if (process.env.NODE_ENV !== "production") globalForRedis.redis = redis;

redis.on("error", (err) => {
  // without a listener ioredis would crash the process on connection errors
  console.error("redis error:", err.message);
});

export const STREAM_KEY = "score-events";
export const GROUP = "scorers";
