
// ======================================================
// 01 — DOM References
// ======================================================

const scoreboardEl = document.getElementById("scoreboard")
const selectedDateEl = document.getElementById("selected-date")
const dateLabelEl = document.getElementById("date-label")
const nbaBtn = document.getElementById("nba-btn")
const nflBtn = document.getElementById("nfl-btn")
const prevDateBtn = document.getElementById("prev-date-btn")
const nextDateBtn = document.getElementById("next-date-btn")
const refreshBtn = document.getElementById("refresh-btn")
const lastUpdatedEl = document.getElementById("last-updated")

// ======================================================
// 02 — Request Management
// ======================================================

let latestRequestId = 0
let activeRequestController = null
let navigationTimer = null

const NAVIGATION_DELAY = 500

// ======================================================
// 03 — Application State
// ======================================================

const appState = {
    activeLeague: "NBA",
    activeScreen: "scoreboard",
    selectedDate: new Date(),
    games: [],
    isLoading: false,
    error: null,
    lastUpdated: null,
    isCached: false,
    isStale: false
}

// ======================================================
// 04 — Application Logic
// ======================================================

function cancelActiveRequest() {
    latestRequestId++

    if (activeRequestController) {
        activeRequestController.abort()
        activeRequestController = null
    }
}

async function loadGames(forceRefresh = false) {
    clearTimeout(navigationTimer)

    cancelActiveRequest()

    const requestId = latestRequestId
    const controller = new AbortController()

    activeRequestController = controller

    const league = appState.activeLeague
    const date = new Date(appState.selectedDate)
    const dateKey = formatApiDate(date)
    const cacheKey = createCacheKey(league, date)

    appState.isLoading = true
    appState.error = null
    appState.games = []
    appState.lastUpdated = null
    appState.isCached = false
    appState.isStale = false

    renderScoreboard()
    updateRefreshControls()

    try {
        const previousCache = await getCachedGames(cacheKey)

        controller.signal.throwIfAborted()

        const rawGames = await fetchGames(league, date, {
            forceRefresh: forceRefresh,
            signal: controller.signal
        })

        if (requestId !== latestRequestId) return

        const currentCache = await getCachedGames(cacheKey)

        if (requestId !== latestRequestId) return

        appState.games = normalizeGames(rawGames, league)
            .filter(game => game.gameDate === dateKey)

        appState.lastUpdated = currentCache
            ? new Date(currentCache.savedAt)
            : null

        appState.isCached = Boolean(
            previousCache &&
            currentCache &&
            previousCache.savedAt === currentCache.savedAt
        )

    } catch (error) {
        if (
            requestId !== latestRequestId ||
            controller.signal.aborted
        ) {
            return
        }

        // Recover using previously cached games.

        try {
            const cached = await getCachedGames(cacheKey)

            if (requestId !== latestRequestId) return

            if (cached) {
                appState.games = normalizeGames(
                    cached.games,
                    league
                ).filter(game => game.gameDate === dateKey)

                appState.lastUpdated = new Date(cached.savedAt)
                appState.isCached = true
                appState.isStale = true

            } else {
                appState.error =
                    error.message || "Unable to retrieve games"
            }

        } catch (cacheError) {
            if (requestId !== latestRequestId) return

            appState.error =
                error.message || "Unable to retrieve games"

            console.error("Cache recovery failed", cacheError)
        }

        console.error("ScorePulse request failed", error)

    } finally {
        if (requestId === latestRequestId) {
            appState.isLoading = false
            activeRequestController = null

            renderScoreboard()
            updateRefreshControls()
        }
    }
}

function scheduleGameLoad() {
    clearTimeout(navigationTimer)

    cancelActiveRequest()

    appState.isLoading = true
    appState.error = null
    appState.games = []
    appState.lastUpdated = null
    appState.isCached = false
    appState.isStale = false

    renderScoreboard()
    updateRefreshControls()

    navigationTimer = setTimeout(() => {
        loadGames()
    }, NAVIGATION_DELAY)
}

function switchLeague(league) {
    if (league === appState.activeLeague) return

    appState.activeLeague = league

    updateLeagueButtons()
    scheduleGameLoad()
}

function changeDate(days) {
    appState.selectedDate.setDate(
        appState.selectedDate.getDate() + days
    )

    updateDateDisplay()
    scheduleGameLoad()
}

function refreshGames() {
    if (appState.isLoading) return

    loadGames(true)
}

// ======================================================
// 05 — UI Rendering
// ======================================================

function updateLeagueButtons() {
    nbaBtn.setAttribute(
        "aria-pressed",
        String(appState.activeLeague === "NBA")
    )

    nflBtn.setAttribute(
        "aria-pressed",
        String(appState.activeLeague === "NFL")
    )

    if (appState.activeLeague === "NBA") {
        nbaBtn.classList.add("active")
        nflBtn.classList.remove("active")
    } else {
        nbaBtn.classList.remove("active")
        nflBtn.classList.add("active")
    }
}

function createGameCard(game) {
    const gameCard = document.createElement("article")
    const gameHeader = document.createElement("div")
    const gameStatus = document.createElement("span")
    const gameTime = document.createElement("span")
    const homeTeamRow = document.createElement("div")
    const homeTeamName = document.createElement("span")
    const homeTeamScore = document.createElement("span")
    const awayTeamRow = document.createElement("div")
    const awayTeamName = document.createElement("span")
    const awayTeamScore = document.createElement("span")

    gameCard.classList.add("game-card")
    gameHeader.classList.add("game-header")
    gameStatus.classList.add("game-status", game.status)
    gameTime.classList.add("game-time")
    homeTeamRow.classList.add("team-row")
    homeTeamName.classList.add("team-name")
    homeTeamScore.classList.add("team-score")
    awayTeamRow.classList.add("team-row")
    awayTeamName.classList.add("team-name")
    awayTeamScore.classList.add("team-score")

    const period = game.period
    const clock = game.clock

    // Live games

    if (game.status === "live") {
        gameStatus.textContent = "Live"

        gameTime.textContent = [
            period > 0
                ? (
                    period > 4
                        ? `OT${period > 5 ? period - 4 : ""}`
                        : `Q${period}`
                )
                : null,
            clock || null
        ].filter(Boolean).join(" · ") || "In progress"

    // Scheduled games

    } else if (game.status === "scheduled") {
        gameStatus.textContent = "Upcoming"

        const startTime = new Date(game.startTime)

        gameTime.textContent =
            game.startTime && !Number.isNaN(startTime.getTime())
                ? startTime.toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit"
                })
                : "Time TBD"

    // Halftime

    } else if (game.status === "halftime") {
        gameStatus.textContent = "Halftime"

        gameTime.textContent =
            period > 0 ? `End of Q${period}` : "Break"

    // Completed games

    } else if (game.status === "final") {
        gameStatus.textContent = "Final"
        gameTime.textContent = "Completed"

    // Interrupted games

    } else if (
        ["postponed", "cancelled", "delayed"].includes(game.status)
    ) {
        gameStatus.textContent = game.status
        gameTime.textContent = "—"

    // Unknown status

    } else {
        gameStatus.textContent = "Unknown"
        gameTime.textContent = "—"
    }

    homeTeamName.textContent = game.homeTeam.name
    homeTeamScore.textContent = game.homeTeam.score ?? "-"

    awayTeamName.textContent = game.awayTeam.name
    awayTeamScore.textContent = game.awayTeam.score ?? "-"

    gameCard.appendChild(gameHeader)
    gameHeader.appendChild(gameStatus)
    gameHeader.appendChild(gameTime)

    gameCard.appendChild(homeTeamRow)
    homeTeamRow.appendChild(homeTeamName)
    homeTeamRow.appendChild(homeTeamScore)

    gameCard.appendChild(awayTeamRow)
    awayTeamRow.appendChild(awayTeamName)
    awayTeamRow.appendChild(awayTeamScore)

    return gameCard
}

function renderScoreboard() {
    scoreboardEl.setAttribute(
        "aria-busy",
        String(appState.isLoading)
    )

    scoreboardEl.replaceChildren()

    // Loading state

    if (appState.isLoading) {
        const loadingState = document.createElement("div")
        const loadingSpinner = document.createElement("div")
        const loadingTitle = document.createElement("h3")
        const loadingDescription = document.createElement("p")

        loadingState.classList.add("loading-state")
        loadingSpinner.classList.add("loading-spinner")

        loadingState.setAttribute("role", "status")
        loadingSpinner.setAttribute("aria-hidden", "true")

        loadingTitle.textContent = "Loading games..."

        loadingDescription.textContent =
            "Retrieving scoreboard data"

        loadingState.appendChild(loadingSpinner)
        loadingState.appendChild(loadingTitle)
        loadingState.appendChild(loadingDescription)

        scoreboardEl.appendChild(loadingState)

        return
    }

    // Error state

    if (appState.error) {
        const errorState = document.createElement("div")
        const errorIcon = document.createElement("img")
        const errorTitle = document.createElement("h3")
        const errorDescription = document.createElement("p")
        const retryButton = document.createElement("button")

        errorState.classList.add("error-state")
        errorIcon.classList.add("error-icon")
        retryButton.classList.add("retry-btn")

        errorIcon.src = "assets/icons/error.svg"
        errorIcon.alt = ""

        errorTitle.textContent = appState.error

        if (
            appState.error.toLowerCase().includes("rate limit")
        ) {
            errorDescription.textContent =
                "The API request limit has been reached. " +
                "Please wait before trying again."

        } else {
            errorDescription.textContent =
                "Something went wrong while loading the scoreboard."
        }

        retryButton.textContent = "Try again"

        retryButton.addEventListener("click", function() {
            loadGames()
        })

        errorState.appendChild(errorIcon)
        errorState.appendChild(errorTitle)
        errorState.appendChild(errorDescription)
        errorState.appendChild(retryButton)

        scoreboardEl.appendChild(errorState)

        return
    }

    // Empty state

    if (appState.games.length === 0) {
        const emptyState = document.createElement("div")
        const emptyTitle = document.createElement("h3")
        const emptyDescription = document.createElement("p")
        const emptyIcon = document.createElement("img")

        emptyState.classList.add("empty-state")
        emptyIcon.classList.add("empty-icon")

        emptyIcon.alt = ""
        emptyIcon.src = "assets/icons/calendar-x.svg"

        emptyTitle.textContent = appState.isStale
            ? "No cached games"
            : "No games scheduled"

        emptyDescription.textContent = appState.isStale
            ? "The latest scoreboard data is unavailable."
            : `There are no ${appState.activeLeague} games for this date.`

        emptyState.appendChild(emptyIcon)
        emptyState.appendChild(emptyTitle)
        emptyState.appendChild(emptyDescription)

        scoreboardEl.appendChild(emptyState)

        return
    }

    // Scoreboard state

    for (const game of appState.games) {
        const card = createGameCard(game)

        scoreboardEl.appendChild(card)
    }
}

function updateDateLabel() {
    const today = new Date()
    const yesterday = new Date(today)
    const tomorrow = new Date(today)

    const currentDay = today.getDate()
    const previousDay = currentDay - 1

    yesterday.setDate(previousDay)

    const nextDay = currentDay + 1

    tomorrow.setDate(nextDay)

    const selectedDateString = appState.selectedDate.toDateString()
    const todayString = today.toDateString()
    const yesterdayString = yesterday.toDateString()
    const tomorrowString = tomorrow.toDateString()

    if (selectedDateString === todayString) {
        dateLabelEl.textContent = "Today"

    } else if (selectedDateString === yesterdayString) {
        dateLabelEl.textContent = "Yesterday"

    } else if (selectedDateString === tomorrowString) {
        dateLabelEl.textContent = "Tomorrow"

    } else if (appState.selectedDate < today) {
        dateLabelEl.textContent = "Past games"

    } else {
        dateLabelEl.textContent = "Upcoming games"
    }
}

function updateDateDisplay() {
    const formattedDate = appState.selectedDate.toLocaleDateString(
        "en-US",
        {
            weekday: "long",
            month: "long",
            day: "numeric"
        }
    )

    selectedDateEl.textContent = formattedDate

    updateDateLabel()
}

function updateRefreshControls() {
    if (refreshBtn) {
        refreshBtn.disabled = appState.isLoading

        refreshBtn.textContent = appState.isLoading
            ? "Loading..."
            : "Refresh"
    }

    if (!lastUpdatedEl) return

    lastUpdatedEl.classList.toggle(
        "stale",
        appState.isStale
    )

    if (appState.isLoading) {
        lastUpdatedEl.textContent = "Retrieving games..."
        return
    }

    if (appState.error) {
        lastUpdatedEl.textContent = "Update unavailable"
        return
    }

    if (!appState.lastUpdated) {
        lastUpdatedEl.textContent = "Not updated yet"
        return
    }

    const formattedTime =
        appState.lastUpdated.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            second: "2-digit"
        })

    const formattedDate =
        appState.lastUpdated.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric"
        })

    const updateLabel = `${formattedDate}, ${formattedTime}`

    if (appState.isStale) {
        lastUpdatedEl.textContent =
            `API unavailable · Cached ${updateLabel}`

    } else if (appState.isCached) {
        lastUpdatedEl.textContent =
            `Cached · ${updateLabel}`

    } else {
        lastUpdatedEl.textContent =
            `Updated ${updateLabel}`
    }
}

// ======================================================
// 06 — Event Listeners
// ======================================================

nbaBtn.addEventListener("click", function() {
    switchLeague("NBA")
})

nflBtn.addEventListener("click", function() {
    switchLeague("NFL")
})

prevDateBtn.addEventListener("click", function() {
    changeDate(-1)
})

nextDateBtn.addEventListener("click", function() {
    changeDate(1)
})

refreshBtn?.addEventListener("click", refreshGames)

// ======================================================
// 07 — Initialization
// ======================================================

function initializeApp() {
    updateLeagueButtons()
    updateDateDisplay()

    return loadGames()
}

initializeApp()
