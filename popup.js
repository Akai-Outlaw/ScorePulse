const scoreboardEl = document.getElementById("scoreboard")
const selectedDateEl = document.getElementById("selected-date")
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
gameStatus.classList.add("game-status")
gameTime.classList.add("game-time")
homeTeamRow.classList.add("team-row")
homeTeamName.classList.add("team-name")
homeTeamScore.classList.add("team-score")
awayTeamRow.classList.add("team-row")
awayTeamName.classList.add("team-name")
awayTeamScore.classList.add("team-score")

gameStatus.textContent = "LIVE"
gameTime.textContent = "Q4 · 07:45"
homeTeamName.textContent = "New York Knicks"
homeTeamScore.textContent = 107
awayTeamName.textContent = "Chicago Bulls"
awayTeamScore.textContent = 94

scoreboardEl.appendChild(gameCard)
gameCard.appendChild(gameHeader)
gameHeader.appendChild(gameStatus)
gameHeader.appendChild(gameTime)
gameCard.appendChild(homeTeamRow)
homeTeamRow.appendChild(homeTeamName)
homeTeamRow.appendChild(homeTeamScore)
gameCard.appendChild(awayTeamRow)
awayTeamRow.appendChild(awayTeamName)
awayTeamRow.appendChild(awayTeamScore)

console.log("ScorePulse v0.2.0 initialized")

const games = [
    {
        id: "nba-001",
        league: "NBA",
        status: "live",
        startTime: "2026-11-27T19:30:00-06:00",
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
    status: "live",
    startTime: "2026-11-27T20:00:00-06:00",
    period: 3,
    clock: "04:32",
    homeTeam: {
        id: "LAL",
        name: "Los Angeles Lakers",
        abbreviation: "LAL",
        score: 82
    },
    awayTeam : {
        id: "BOS",
        name: "Boston Celtics",
        abbreviation: "BOS",
        score: 78
    }
}
]

const appState = {
    activeLeague: "NBA",
    activeScreen: "scoreboard",
    selectedDate: "2026-11-27",
    games: [],
    isLoading: false,
    error: null,
    lastUpdated: null
}

appState.games = games 

console.log(appState)


