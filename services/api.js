
// ======================================================
// 01 — API Endpoints
// ======================================================

const API_ENDPOINTS = Object.freeze({
    NBA: "/v1/games",
    NFL: "/nfl/v1/games"
})

// ======================================================
// 02 — API Protection Settings
// ======================================================

const API_POLICY = Object.freeze({
    minimumRequestInterval: 16000,
    rateLimitCooldown: 60000,
    todayCacheDuration: 60000,
    pastCacheDuration: 86400000,
    futureCacheDuration: 900000,
    requestTimeout: 15000,
    maximumCacheEntries: 100
})

const API_STORAGE_KEYS = Object.freeze({
    cache: "scorepulse_game_cache",
    lastRequest: "scorepulse_last_request",
    cooldown: "scorepulse_api_cooldown"
})

const pendingRequests = new Map()

let requestQueue = Promise.resolve()

// ======================================================
// 03 — Date Formatting
// ======================================================

function formatApiDate(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        throw new Error("Invalid game date")
    }

    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")

    return `${year}-${month}-${day}`
}

// ======================================================
// 04 — Cache Management
// ======================================================

function createCacheKey(league, date) {
    return `${league}:${formatApiDate(date)}`
}

function getCacheDuration(date) {
    const today = formatApiDate(new Date())
    const selectedDate = formatApiDate(date)

    if (selectedDate === today) {
        return API_POLICY.todayCacheDuration
    }

    if (selectedDate < today) {
        return API_POLICY.pastCacheDuration
    }

    return API_POLICY.futureCacheDuration
}

async function readGameCache() {
    const result = await chrome.storage.local.get(
        API_STORAGE_KEYS.cache
    )

    return result[API_STORAGE_KEYS.cache] || {}
}

async function getCachedGames(cacheKey) {
    const cache = await readGameCache()

    const entry = cache[cacheKey]

    if (!entry || !Array.isArray(entry.games)) {
        return null
    }

    return entry
}

async function saveCachedGames(cacheKey, games) {
    const cache = await readGameCache()

    cache[cacheKey] = {
        games: games,
        savedAt: Date.now()
    }

    const entries = Object.entries(cache)
        .sort((a, b) => b[1].savedAt - a[1].savedAt)
        .slice(0, API_POLICY.maximumCacheEntries)

    await chrome.storage.local.set({
        [API_STORAGE_KEYS.cache]: Object.fromEntries(entries)
    })
}

// ======================================================
// 05 — Request Timing
// ======================================================

function wait(milliseconds) {
    return new Promise(resolve => {
        setTimeout(resolve, milliseconds)
    })
}

async function getCooldownRemaining() {
    const result = await chrome.storage.local.get(
        API_STORAGE_KEYS.cooldown
    )

    const cooldownUntil =
        result[API_STORAGE_KEYS.cooldown] || 0

    return Math.max(0, cooldownUntil - Date.now())
}

async function enforceRequestInterval() {
    const result = await chrome.storage.local.get(
        API_STORAGE_KEYS.lastRequest
    )

    const lastRequest =
        result[API_STORAGE_KEYS.lastRequest] || 0

    const elapsed = Date.now() - lastRequest

    const remaining =
        API_POLICY.minimumRequestInterval - elapsed

    if (remaining > 0) {
        await wait(remaining)
    }
}

async function recordRequest() {
    await chrome.storage.local.set({
        [API_STORAGE_KEYS.lastRequest]: Date.now()
    })
}

// ======================================================
// 06 — Rate Limit Management
// ======================================================

function getRetryDelay(response) {
    const retryAfter = response.headers.get("Retry-After")

    if (retryAfter) {
        const seconds = Number(retryAfter)

        if (Number.isFinite(seconds) && seconds >= 0) {
            return Math.max(
                API_POLICY.rateLimitCooldown,
                seconds * 1000
            )
        }

        const retryDate = Date.parse(retryAfter)

        if (!Number.isNaN(retryDate)) {
            return Math.max(
                API_POLICY.rateLimitCooldown,
                retryDate - Date.now()
            )
        }
    }

    return API_POLICY.rateLimitCooldown
}

async function activateCooldown(response) {
    const delay = getRetryDelay(response)

    await chrome.storage.local.set({
        [API_STORAGE_KEYS.cooldown]: Date.now() + delay
    })

    return delay
}

function createRateLimitError(milliseconds) {
    const seconds = Math.ceil(milliseconds / 1000)

    return new Error(
        `API rate limit reached. Try again in ${seconds} seconds.`
    )
}

// ======================================================
// 07 — Network Requests
// ======================================================

async function requestGames(league, date, signal) {
    if (
        typeof API_CONFIG === "undefined" ||
        !API_CONFIG?.apiKey ||
        API_CONFIG.apiKey === "YOUR_API_KEY_HERE"
    ) {
        throw new Error("API credentials are missing")
    }

    signal?.throwIfAborted()

    let cooldown = await getCooldownRemaining()

    if (cooldown > 0) {
        throw createRateLimitError(cooldown)
    }

    await enforceRequestInterval()

    signal?.throwIfAborted()

    cooldown = await getCooldownRemaining()

    if (cooldown > 0) {
        throw createRateLimitError(cooldown)
    }

    const endpoint = API_ENDPOINTS[league]

    const url = new URL(endpoint, API_CONFIG.baseUrl)

    url.searchParams.set("dates[]", formatApiDate(date))
    url.searchParams.set("per_page", "100")

    await recordRequest()

    const controller = new AbortController()

    const abortRequest = () => controller.abort()

    signal?.addEventListener("abort", abortRequest, {
        once: true
    })

    if (signal?.aborted) {
        controller.abort()
    }

    const timeout = setTimeout(() => {
        controller.abort()
    }, API_POLICY.requestTimeout)

    try {
        const response = await fetch(url, {
            headers: {
                Authorization: API_CONFIG.apiKey
            },
            signal: controller.signal
        })

        if (response.status === 429) {
            const delay = await activateCooldown(response)

            throw createRateLimitError(delay)
        }

        if (!response.ok) {
            throw new Error(
                `API request failed: ${response.status}`
            )
        }

        const result = await response.json()

        if (!Array.isArray(result?.data)) {
            throw new Error("Invalid API response")
        }

        return result.data

    } catch (error) {
        if (error.name === "AbortError" && !signal?.aborted) {
            throw new Error("API request timed out")
        }

        throw error

    } finally {
        clearTimeout(timeout)

        signal?.removeEventListener("abort", abortRequest)
    }
}

// ======================================================
// 08 — Request Queue
// ======================================================

function enqueueRequest(task) {
    const request = requestQueue.then(task)

    requestQueue = request.catch(() => {})

    return request
}

// ======================================================
// 09 — Public API Service
// ======================================================

async function fetchGames(league, date, options = {}) {
    if (!Object.hasOwn(API_ENDPOINTS, league)) {
        throw new Error("Unsupported league")
    }

    const requestedDate = new Date(date.getTime())
    const cacheKey = createCacheKey(league, requestedDate)

    const forceRefresh = options.forceRefresh === true
    const signal = options.signal

    signal?.throwIfAborted()

    const cached = await getCachedGames(cacheKey)

    signal?.throwIfAborted()

    const cacheDuration = getCacheDuration(requestedDate)

    if (
        !forceRefresh &&
        cached &&
        Date.now() - cached.savedAt < cacheDuration
    ) {
        return cached.games
    }

    // Share identical requests when no cancellation
    // signal has been supplied.

    if (!signal && pendingRequests.has(cacheKey)) {
        return pendingRequests.get(cacheKey)
    }

    const request = enqueueRequest(async () => {
        signal?.throwIfAborted()

        // Recheck the cache after waiting in the queue.

        if (!forceRefresh) {
            const latestCache = await getCachedGames(cacheKey)

            if (
                latestCache &&
                Date.now() - latestCache.savedAt < cacheDuration
            ) {
                return latestCache.games
            }
        }

        const games = await requestGames(
            league,
            requestedDate,
            signal
        )

        await saveCachedGames(cacheKey, games)

        return games
    })

    if (!signal) {
        pendingRequests.set(cacheKey, request)
    }

    try {
        return await request

    } finally {
        if (pendingRequests.get(cacheKey) === request) {
            pendingRequests.delete(cacheKey)
        }
    }
}
