
/* =====================================
    01 - Game Status Normalization
   ===================================== */

function normalizeStatus(status) {
    if (typeof status !== "string") {
        return "unknown"
    }

    switch (status.trim().toLowerCase()) {
        case "scheduled":
        case "pre":
            return "scheduled"

        case "live":
        case "in_progress":
        case "in progress":
        case "in":
            return "live"

        case "halftime":
            return "halftime"

        case "final":
        case "post":
            return "final"

        case "postponed":
            return "postponed"

        case "cancelled":
        case "canceled":
            return "cancelled"

        case "delayed":
            return "delayed"

        default:
            return "unknown"
    }
}

/* =====================================
    02 - Team Normalization
   ===================================== */

function normalizeTeam(team, score) {
    if (!team || team.id == null) {
        throw new Error("Invalid team data")
    }

    return {
        id: String(team.id),
        name: team.full_name || team.name || "Unknown team",
        abbreviation: team.abbreviation || "UNK",
        score: Number.isFinite(score) ? score : null
    }
}

/* =====================================
    03 - Timestamp Normalization
   ===================================== */

function normalizeTimestamp(timestamp) {
    if (typeof timestamp !== "string") {
        return null
    }

    const date = new Date(timestamp)

    if (Number.isNaN(date.getTime())) {
        return null
    }

    return date.toISOString()
}

/* =====================================
    04 - Calendar Date Normalization
   ===================================== */

function normalizeGameDate(timestamp) {
    const normalizedTimestamp = normalizeTimestamp(timestamp)

    if (normalizedTimestamp === null) {
        return null
    }

    const date = new Date(normalizedTimestamp)

    return formatApiDate(date)
}

/* =====================================
    05 - NBA Game Normalization
   ===================================== */

function normalizeNbaGame(game) {
    if (!game || game.id == null) {
        throw new Error("Invalid NBA game data")
    }

    let status = normalizeStatus(game.status_state)
    const reportedStatus = normalizeStatus(game.status)

    if (game.postponed === true) {
        status = "postponed"
    } else if (
        ["halftime", "postponed", "cancelled", "delayed"]
            .includes(reportedStatus)
    ) {
        status = reportedStatus
    } else if (status === "unknown") {
        status = reportedStatus
    }

    const isScheduled = status === "scheduled"

    return {
        id: `nba-${game.id}`,
        league: "NBA",
        status: status,
        gameDate: normalizeGameDate(game.datetime) ?? game.date ?? null,
        startTime: normalizeTimestamp(game.datetime),
        period: isScheduled ? null : game.period ?? null,
        clock: status === "live" ? game.time ?? null : null,

        homeTeam: normalizeTeam(
            game.home_team,
            isScheduled ? null : game.home_team_score
        ),

        awayTeam: normalizeTeam(
            game.visitor_team,
            isScheduled ? null : game.visitor_team_score
        )
    }
}

/* =====================================
    06 - NFL Game Normalization
   ===================================== */

function normalizeNflGame(game) {
    if (!game || game.id == null) {
        throw new Error("Invalid NFL game data")
    }

    let status = normalizeStatus(game.status_state)
    const reportedStatus = normalizeStatus(game.status)

    if (
        ["halftime", "postponed", "cancelled", "delayed"]
            .includes(reportedStatus)
    ) {
        status = reportedStatus
    } else if (status === "unknown") {
        status = reportedStatus
    }

    const isScheduled = status === "scheduled"
    const startTime = normalizeTimestamp(game.date)

    return {
        id: `nfl-${game.id}`,
        league: "NFL",
        status: status,

        gameDate: normalizeGameDate(startTime),

        startTime: startTime,
        period: null,
        clock: null,

        homeTeam: normalizeTeam(
            game.home_team,
            isScheduled ? null : game.home_team_score
        ),

        awayTeam: normalizeTeam(
            game.visitor_team,
            isScheduled ? null : game.visitor_team_score
        )
    }
}

/* =====================================
    07 - Unified Game Normalization
   ===================================== */

function normalizeGames(games, league) {
    if (!Array.isArray(games)) {
        throw new Error("Invalid games data")
    }

    switch (league) {
        case "NBA":
            return games.map(normalizeNbaGame)

        case "NFL":
            return games.map(normalizeNflGame)

        default:
            throw new Error("Unsupported league")
    }
}
