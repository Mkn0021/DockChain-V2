import { Elysia } from "elysia";

import { redis } from "../../redis";
import { AppError } from "../errors";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 60;

export const rateLimitPlugin = new Elysia({
  name: "plugin.rate-limit",
}).onRequest(async ({ request, server }) => {
  if (!new URL(request.url).pathname.startsWith("/verify")) {
    return;
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ??
    server?.requestIP(request)?.address ??
    "unknown";
  const key = `ratelimit:verify:${ip}`;

  const results = await redis
    .multi()
    .incr(key)
    .expire(key, WINDOW_SECONDS, "NX")
    .exec();

  if (Number(results?.[0]?.[1]) > MAX_REQUESTS) {
    throw new AppError("Too many requests", 429, "RATE_LIMITED");
  }
});
