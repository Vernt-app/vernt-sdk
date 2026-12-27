/** Public errors never include URLs, upstream messages, request bodies or causes. */
export class HttpError extends Error {
  constructor(status, retryAfterMs) {
    super(`HTTP request failed (${status})`);
    this.name = 'HttpError';
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}
export class ResponseError extends TypeError {
  constructor(message = 'Unexpected public response') {
    super(message);
    this.name = 'ResponseError';
  }
}
export class TimeoutError extends Error {
  constructor() {
    super('Request timed out');
    this.name = 'TimeoutError';
  }
}
export class QuotaError extends Error {
  constructor() {
    super('Client request budget exhausted');
    this.name = 'QuotaError';
  }
}
export class NetworkError extends Error {
  constructor() {
    super('Network request failed');
    this.name = 'NetworkError';
  }
}

function retryDelay(value) {
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return Math.min(Number(value) * 1000, Number.MAX_SAFE_INTEGER);
  // Date.parse also accepts negative numbers and decimal strings as calendar dates.
  const instant = Date.parse(value);
  if (!Number.isFinite(instant) || new Date(instant).toUTCString() !== value) return undefined;
  const ms = instant - Date.now();
  return Math.max(0, ms);
}

async function decode(response, asset) {
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (asset) {
    const allowed = asset === 'image' ? ['image/webp', 'image/jpeg'] : ['application/x-tgsticker'];
    if (allowed.includes(type)) return response.blob();
    throw new ResponseError('Unexpected gift asset type');
  }
  if (type !== 'application/json' && !type?.endsWith('+json')) {
    throw new ResponseError('Expected a JSON response');
  }
  try {
    return await response.json();
  } catch {
    throw new ResponseError('Invalid JSON response');
  }
}

export function transport({
  fetchImpl = globalThis.fetch,
  timeoutMs = 10000,
  maxRetries = 0,
  maxRequests = Number.MAX_SAFE_INTEGER,
}) {
  if (typeof fetchImpl !== 'function') throw new TypeError('Fetch is required');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) {
    throw new RangeError('timeoutMs must be between 1 and 30000');
  }
  if (!Number.isInteger(maxRetries) || maxRetries < 0 || maxRetries > 2) {
    throw new RangeError('maxRetries must be between 0 and 2');
  }
  if (!Number.isSafeInteger(maxRequests) || maxRequests < 1) {
    throw new RangeError('maxRequests must be a positive safe integer');
  }
  let remaining = maxRequests;
  let blockedUntil = 0;

  async function attempt(url, asset) {
    const wait = blockedUntil - Date.now();
    if (wait > 0) throw new HttpError(429, wait);
    if (!remaining) throw new QuotaError();
    remaining--;
    const controller = new AbortController();
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new TimeoutError());
        controller.abort();
      }, timeoutMs);
    });
    async function read() {
      const response = await fetchImpl(url, {
        method: 'GET',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        headers: {
          Accept:
            asset === 'image'
              ? 'image/webp, image/jpeg'
              : asset === 'animation'
                ? 'application/x-tgsticker'
                : 'application/json',
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        const delay = retryDelay(response.headers.get('retry-after'));
        if (response.status === 429) {
          blockedUntil = Math.max(blockedUntil, Date.now() + (delay ?? 1000));
        }
        throw new HttpError(response.status, delay);
      }
      return decode(response, asset);
    }
    try {
      return await Promise.race([read(), timeout]);
    } catch (error) {
      controller.abort();
      if (error instanceof HttpError || error instanceof TimeoutError || error instanceof ResponseError)
        throw error;
      throw new NetworkError();
    } finally {
      clearTimeout(timer);
    }
  }
  return async (url, asset) => {
    for (let n = 0; ; n++) {
      try {
        return await attempt(url, asset);
      } catch (error) {
        if (
          !(error instanceof HttpError) ||
          n >= maxRetries ||
          ![429, 502, 503, 504].includes(error.status) ||
          (error.status === 429 && error.retryAfterMs === undefined)
        )
          throw error;
        const delay = Math.max(250 * 2 ** n, error.retryAfterMs ?? 0);
        if (delay > 5000) throw error;
        if (!remaining) throw new QuotaError();
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  };
}
