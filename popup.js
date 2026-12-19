 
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

// ======================================================
// 02 — Mock Data
// ======================================================

let games = []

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
    lastUpdated: null
}

// ======================================================
// 04 — Application Logic
// ======================================================
async function loadGames(league) {
    const response = await fetch(`data/${league.toLowerCase()}.json`)

    if (!response.ok) {
        throw new Error(
            `Failed to retrieve ${league} games: HTTP ${response.status}`
        )
    }

    const data = await response.json()

    if (!Array.isArray(data)) {
        throw new Error(`Invalid ${league} scoreboard data`)
    }

    return data
}
function filterGames() {
    appState.games = games.filter(function(game) {
        const gameDate = new Date(game.startTime).toDateString()
        const selectedDate = appState.selectedDate.toDateString()

        const leagueMatches = game.league === appState.activeLeague
        const dateMatches = gameDate === selectedDate

        return leagueMatches && dateMatches
    })
}

function switchLeague(league) {
    appState.activeLeague = league
    updateLeagueButtons()
    filterGames()
    renderScoreboard()
}

function changeDate(days) {
    const currentDay = appState.selectedDate.getDate()
    const newDay = currentDay + days

    appState.selectedDate.setDate(newDay)

    updateDateDisplay()
    filterGames()
    renderScoreboard()
}

// ======================================================
// 05 — UI Rendering
// ======================================================

function updateLeagueButtons() {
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

    if (game.status === "live") {
        gameStatus.textContent = "Live"
        gameTime.textContent = `Q${period} · ${clock}`

    } else if (game.status === "scheduled") {
        gameStatus.textContent = "Upcoming"

        const startTime = new Date(game.startTime)

        gameTime.textContent = startTime.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
        })

    } else if (game.status === "halftime") {
        gameStatus.textContent = "Halftime"
        gameTime.textContent = `End of Q${period}`

    } else if (game.status === "final") {
        gameStatus.textContent = "Final"
        gameTime.textContent = "Completed"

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
    scoreboardEl.replaceChildren()

    // Loading state
    if (appState.isLoading) {
        const loadingState = document.createElement("div")
        const loadingSpinner = document.createElement("div")
        const loadingTitle = document.createElement("h3")
        const loadingDescription = document.createElement("p")

        loadingState.classList.add("loading-state")
        loadingSpinner.classList.add("loading-spinner")

        loadingTitle.textContent = "Loading games..."
        loadingDescription.textContent = "Retrieving scoreboard data"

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
        errorDescription.textContent =
            "Something went wrong while loading the scoreboard."

        retryButton.textContent = "Try again"

        retryButton.addEventListener("click", function() {
            initializeApp()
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

        emptyTitle.textContent = "No games scheduled"
        emptyDescription.textContent =
            `There are no ${appState.activeLeague} games for this date.`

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
    const formattedDate = appState.selectedDate.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
    })

    selectedDateEl.textContent = formattedDate
    updateDateLabel()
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

// ======================================================
// 07 — Initialization
// ======================================================

async function initializeApp() {
    updateLeagueButtons()
    updateDateDisplay()

    appState.isLoading = true
    appState.error = null
    renderScoreboard()

    try {
        const nbaGames = await loadGames("NBA")
        const nflGames = await loadGames("NFL")

        games = [...nbaGames, ...nflGames]

    } catch (error) {
        appState.error = "Unable to retrieve games"
        console.error(error)

    } finally {
        appState.isLoading = false
        filterGames()
        renderScoreboard()
    }

    console.log("ScorePulse v0.3.0 initialization finished")
}

initializeApp()