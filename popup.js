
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

const games = [
    {
        id: "nba-001",
        league: "NBA",
        status: "live",
        startTime: "2026-12-07T19:30:00-06:00",
        period: 4,
        clock: "07:45",
        homeTeam: {
            id: "NYK",
            name: "New York Knicks",
            abbreviation: "NYK",
            score: 107
        },
        awayTeam: {
            id: "CHI",
            name: "Chicago Bulls",
            abbreviation: "CHI",
            score: 94
        }
    },
    {
        id: "nba-002",
        league: "NBA",
        status: "scheduled",
        startTime: "2026-12-07T20:00:00-06:00",
        period: null,
        clock: null,
        homeTeam: {
            id: "LAL",
            name: "Los Angeles Lakers",
            abbreviation: "LAL",
            score: null
        },
        awayTeam: {
            id: "BOS",
            name: "Boston Celtics",
            abbreviation: "BOS",
            score: null
        }
    },
    {
        id: "nba-003",
        league: "NBA",
        status: "final",
        startTime: "2026-12-06T18:00:00-06:00",
        period: 4,
        clock: "00:00",
        homeTeam: {
            id: "GSW",
            name: "Golden State Warriors",
            abbreviation: "GSW",
            score: 118
        },
        awayTeam: {
            id: "PHX",
            name: "Phoenix Suns",
            abbreviation: "PHX",
            score: 109
        }
    },
    {
        id: "nba-004",
        league: "NBA",
        status: "scheduled",
        startTime: "2026-12-08T18:30:00-06:00",
        period: null,
        clock: null,
        homeTeam: {
            id: "MIL",
            name: "Milwaukee Bucks",
            abbreviation: "MIL",
            score: null
        },
        awayTeam: {
            id: "DEN",
            name: "Denver Nuggets",
            abbreviation: "DEN",
            score: null
        }
    },
    {
        id: "nfl-001",
        league: "NFL",
        status: "halftime",
        startTime: "2026-12-07T19:30:00-06:00",
        period: 2,
        clock: "00:00",
        homeTeam: {
            id: "KC",
            name: "Kansas City Chiefs",
            abbreviation: "KC",
            score: 24
        },
        awayTeam: {
            id: "BAL",
            name: "Baltimore Ravens",
            abbreviation: "BAL",
            score: 17
        }
    },
    {
        id: "nfl-002",
        league: "NFL",
        status: "final",
        startTime: "2026-12-07T20:00:00-06:00",
        period: 4,
        clock: "00:00",
        homeTeam: {
            id: "PHI",
            name: "Philadelphia Eagles",
            abbreviation: "PHI",
            score: 21
        },
        awayTeam: {
            id: "DAL",
            name: "Dallas Cowboys",
            abbreviation: "DAL",
            score: 14
        }
    },
    {
        id: "nfl-003",
        league: "NFL",
        status: "final",
        startTime: "2026-12-06T15:25:00-06:00",
        period: 4,
        clock: "00:00",
        homeTeam: {
            id: "BUF",
            name: "Buffalo Bills",
            abbreviation: "BUF",
            score: 28
        },
        awayTeam: {
            id: "MIA",
            name: "Miami Dolphins",
            abbreviation: "MIA",
            score: 17
        }
    },
    {
        id: "nfl-004",
        league: "NFL",
        status: "scheduled",
        startTime: "2026-12-08T19:15:00-06:00",
        period: null,
        clock: null,
        homeTeam: {
            id: "DET",
            name: "Detroit Lions",
            abbreviation: "DET",
            score: null
        },
        awayTeam: {
            id: "SF",
            name: "San Francisco 49ers",
            abbreviation: "SF",
            score: null
        }
    }
]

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

    if (appState.games.length === 0) {
        const emptyState = document.createElement("div")
        emptyState.classList.add("empty-state")
        scoreboardEl.appendChild(emptyState)

        const emptyTitle = document.createElement("h3")
        const emptyDescription = document.createElement("p")
        const emptyIcon = document.createElement("img")

        emptyIcon.alt = ""
        emptyIcon.classList.add("empty-icon")

        emptyTitle.textContent = "No games scheduled"
        emptyDescription.textContent = `There are no ${appState.activeLeague} games for this date.`
        emptyIcon.src = "assets/icons/calendar-x.svg"

        emptyState.appendChild(emptyIcon)
        emptyState.appendChild(emptyTitle)
        emptyState.appendChild(emptyDescription)

        return
    }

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

updateLeagueButtons()
updateDateDisplay()
filterGames()
renderScoreboard()

console.log("ScorePulse v0.2.0 initialized")
