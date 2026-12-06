import Redis from "ioredis";

// Quick check that the Redis we point at actually supports Streams with
// consumer groups (XADD / XREADGROUP / XACK). Run this FIRST against any
// new Redis provider before building on it:
//   npm run check:redis

async function main() {
  const redis = new Redis(process.env.REDIS_URL as string);
  const id = await redis.xadd("check-stream", "*", "hello", "world");
  try {
    await redis.xgroup("CREATE", "check-stream", "check-group", "0");
  } catch (err) {
    if (!String((err as Error).message).includes("BUSYGROUP")) throw err;
  }
  const read = await redis.xreadgroup(
    "GROUP", "check-group", "c1", "COUNT", 10, "STREAMS", "check-stream", ">"
  );
  console.log("XADD id:", id);
  console.log("XREADGROUP got:", JSON.stringify(read));
  await redis.xack("check-stream", "check-group", id as string);
  await redis.del("check-stream");
  console.log("Streams + consumer groups OK on this Redis");
  redis.disconnect();
}

main().catch((err) => {
  console.error("REDIS CHECK FAILED:", (err as Error).message);
  process.exit(1);
});
