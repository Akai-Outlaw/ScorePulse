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

for (const game of games) {
    console.log(game.id)
    console.log(game.homeTeam.name)
    console.log(game.homeTeam.score)
    console.log(game.awayTeam.name)
    console.log(game.awayTeam.score)
}
