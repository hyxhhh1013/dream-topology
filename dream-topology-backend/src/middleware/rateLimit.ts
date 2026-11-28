import { Context, Next } from 'hono';
import { createLRU } from 'lru.min';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
  message?: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const getClientIp = (c: Context): string => {
  const realIp = c.req.header('x-real-ip')?.trim();
  if (realIp) return realIp;
  const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  return 'unknown';
};

export function createRateLimiter({ windowMs, max, keyPrefix, message }: RateLimitOptions) {
  const buckets = createLRU<string, Bucket>({ max: 5000 });

  return async (c: Context, next: Next) => {
    const now = Date.now();
    const key = `${keyPrefix}:${getClientIp(c)}`;
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 1, resetAt: now + windowMs };
      buckets.set(key, bucket);
    } else {
      bucket.count += 1;
      buckets.set(key, bucket);
    }

    const remaining = Math.max(0, max - bucket.count);
    c.header('X-RateLimit-Limit', String(max));
    c.header('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      c.header('Retry-After', String(retryAfterSec));
      return c.json(
        {
          success: false,
          error: message || '请求过于频繁，请稍后再试',
          code: 'RATE_LIMITED',
          retryAfterSec,
        },
        429,
      );
    }

    await next();
  };
}

export const apiRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 180,
  keyPrefix: 'api',
});

export const aiRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: 'ai',
  message: 'AI 解析请求过于频繁，请稍后再试（每 15 分钟最多 20 次）',
});

export const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  keyPrefix: 'auth',
  message: '登录或注册尝试过于频繁，请 15 分钟后再试',
});
