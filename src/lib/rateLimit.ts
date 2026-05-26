/**
 * In-memory rate limiter using token-bucket algorithm.
 * Each IP gets a bucket that refills over time.
 */

interface RateLimitEntry {
    tokens: number
    lastRefill: number
}

const buckets = new Map<string, RateLimitEntry>()

// Clean up old entries every 5 minutes
setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of buckets) {
        if (now - entry.lastRefill > 600_000) { // 10 minutes stale
            buckets.delete(key)
        }
    }
}, 300_000)

interface RateLimitOptions {
    maxRequests: number // Max tokens in the bucket
    windowMs: number   // Time window for full refill (ms)
}

export function rateLimit(
    identifier: string,
    options: RateLimitOptions
): { success: boolean; remaining: number } {
    const { maxRequests, windowMs } = options
    const now = Date.now()

    let entry = buckets.get(identifier)

    if (!entry) {
        // First request — create a full bucket minus one token
        entry = { tokens: maxRequests - 1, lastRefill: now }
        buckets.set(identifier, entry)
        return { success: true, remaining: entry.tokens }
    }

    // Calculate token refill since last request
    const elapsed = now - entry.lastRefill
    const refillRate = maxRequests / windowMs // tokens per ms
    const refill = elapsed * refillRate
    entry.tokens = Math.min(maxRequests, entry.tokens + refill)
    entry.lastRefill = now

    if (entry.tokens < 1) {
        return { success: false, remaining: 0 }
    }

    entry.tokens -= 1
    return { success: true, remaining: Math.floor(entry.tokens) }
}

/**
 * Extract client IP from request headers.
 */
export function getClientIP(request: Request): string {
    const forwarded = request.headers.get('x-forwarded-for')
    if (forwarded) {
        return forwarded.split(',')[0].trim()
    }
    const realIp = request.headers.get('x-real-ip')
    if (realIp) {
        return realIp
    }
    return '127.0.0.1'
}
