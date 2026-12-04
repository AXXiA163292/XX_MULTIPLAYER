import { calculatePP } from './pp.ts'
import type { GameplayResult } from './types.ts'

export const REGISTERED_USERS = [
    ['163292','690568238605533214'],
    ['3227470',''],
    ['409518','805205736627634206'],
    ['663833','1223053823652659294'],
    ['283420','1088451901886046289'],
    ['570154','1450170494170169486'],
    ['616342','619842965636120577'],
    ['13336','711973124358275153'],
] as const

export function handleForDiscordId(discordUserId: string): string | null {
    const id = String(discordUserId).trim()
    return REGISTERED_USERS.find(([, uid]) => uid === id)?.[0] ?? null
}

export const RANKING_SETTINGS = {
    tiers: ['diamond', 'master'] as const,
    topCount: 39,
    weight: 0.9,
    minBattlePlayers: 2,
    winnerCopies: 2,
    pageSize: 20,
} as const

export type ConstantSource = '39s' | 'custom' | 'rating' | 'judgment' | 'sheet'

export type Season = {
    id: string
    label: string
    startsAt: number
    endsAt: number
    endDate: string
}

export type RankParticipant = {
    id: string
    handle: string
    name: string
    started: boolean
    result?: GameplayResult
}

export type RankMatch = {
    id: string
    startedAt: number
    endedAt: number
    tier: string
    chart: {
        key: string
        title: string
        difficulty: string
        rating: number | null
        constant: number | null
        constantSource?: ConstantSource
        noteCount: number | null
    }
    participants: RankParticipant[]
}

export type RankUpdate = {
    handle: string
    index: number
    delta: number
    pp: number
    plays: number
    wins: number
    losses: number
    outcome: 'win' | 'loss' | 'draw' | 'solo'
    completed: boolean
    copies: number
}

export type RankReceipt = {
    id: string
    season: Season
    playedAt: number
    generation: number
    players: Record<string, RankUpdate>
}

export type RankingRebuildState = {
    name: string
    scores: number[]
    plays: number
    wins: number
    losses: number
    weighted: number
    index: number
}

export const isRegistered = (handle: string) =>
    REGISTERED_USERS.some(([registeredHandle]) =>
        registeredHandle === String(handle).trim()
    )

export const isRankedTier = (tier: string) =>
    (RANKING_SETTINGS.tiers as readonly string[])
        .includes(String(tier).toLowerCase())

export function seasonById(id: string): Season | null {
    const m = /^(\d{4})-(WINTER|SPRING|SUMMER|AUTUMN)$/
        .exec(id.toUpperCase())

    if (!m) return null

    const year = Number(m[1])

    if (year < 2020 || year > 2200) return null

    const name = m[2]!

    const endMonth = ({
        WINTER: 1,
        SPRING: 4,
        SUMMER: 7,
        AUTUMN: 10,
    } as Record<string, number>)[name]!

    const startsAt = Date.UTC(year, endMonth - 3, 27)
    const endsAt = Date.UTC(year, endMonth, 27)

    return {
        id: `${year}-${name}`,
        label: `${name} ${year}`,
        startsAt,
        endsAt,
        endDate: new Date(endsAt - 1)
            .toISOString()
            .slice(0, 10),
    }
}

export function seasonAt(time = Date.now()): Season {
    const year = new Date(time).getUTCFullYear()

    for (const name of [
        'WINTER',
        'SPRING',
        'SUMMER',
        'AUTUMN',
    ]) {
        const season = seasonById(`${year}-${name}`)!

        if (time < season.endsAt) return season
    }

    return seasonById(`${year + 1}-WINTER`)!
}

export function topScores(
    scores: number[],
    pp: number,
    copies = 1,
): number[] {
    const values = scores.filter(
        n => Number.isFinite(n) && n >= 0,
    )

    if (Number.isFinite(pp) && pp >= 0) {
        for (let i = 0; i < copies; i++) {
            values.push(pp)
        }
    }

    return values
        .sort((a, b) => b - a)
        .slice(0, RANKING_SETTINGS.topCount)
}

export function weightedPP(scores: number[]): number {
    return scores
        .filter(n => Number.isFinite(n) && n >= 0)
        .sort((a, b) => b - a)
        .slice(0, RANKING_SETTINGS.topCount)
        .reduce(
            (sum, pp, i) =>
                sum + pp * Math.pow(
                    RANKING_SETTINGS.weight,
                    i,
                ),
            0,
        )
}

export const indexOf = (scores: number[]) =>
    Math.trunc(weightedPP(scores))

export function rebuildRankingStates(
    receipts: RankReceipt[],
    performancePPById: Map<string, number>,
    namesByHandle: Map<string, string>,
): Map<string, RankingRebuildState> {
    const states = new Map<string, RankingRebuildState>()

    for (const receipt of receipts) {
        for (const update of Object.values(receipt.players ?? {})) {
            const handle = String(update.handle ?? '').trim()

            if (!handle) {
                throw new Error(
                    `Invalid player handle in receipt ${receipt.id}`,
                )
            }

            let state = states.get(handle)

            if (!state) {
                state = {
                    name: namesByHandle.get(handle) || handle,
                    scores: [],
                    plays: 0,
                    wins: 0,
                    losses: 0,
                    weighted: 0,
                    index: 0,
                }

                states.set(handle, state)
            }

            const previousIndex = state.index
            let pp = 0

            if (update.completed) {
                const performanceId = `${receipt.id}:${handle}`
                const storedPP = performancePPById.get(performanceId)

                if (
                    storedPP === undefined ||
                    !Number.isFinite(storedPP) ||
                    storedPP < 0
                ) {
                    throw new Error(
                        `Missing or invalid performance: ${performanceId}`,
                    )
                }

                pp = storedPP

                const copies = Math.max(
                    1,
                    Math.trunc(Number(update.copies) || 1),
                )

                state.scores = topScores(
                    state.scores,
                    pp,
                    copies,
                )
            }

            state.plays++

            if (update.outcome === 'win') {
                state.wins++
            }

            if (update.outcome === 'loss') {
                state.losses++
            }

            state.weighted = weightedPP(state.scores)
            state.index = Math.trunc(state.weighted)

            update.pp = pp
            update.index = state.index
            update.delta = state.index - previousIndex
            update.plays = state.plays
            update.wins = state.wins
            update.losses = state.losses
        }
    }

    return states
}

function performance(
    match: RankMatch,
    player: RankParticipant,
) {
    const r = player.result

    if (
        !player.started ||
        !r ||
        r.disqualified ||
        r.grade === 'X'
    ) return null

    const counts = [
        r.perfect,
        r.great,
        r.good,
        r.miss,
        r.combo,
        r.totalCount,
    ]

    if (!counts.every(
        n => Number.isSafeInteger(n) && n >= 0,
    )) return null

    const nc = match.chart.noteCount ?? r.totalCount

    if (
        !Number.isSafeInteger(nc) ||
        nc <= 0 ||
        r.totalCount !== nc ||
        r.combo > nc ||
        r.perfect + r.great + r.good + r.miss !== nc
    ) return null

    if (
        r.grade === 'allPerfect' &&
        (r.perfect !== nc || r.combo !== nc)
    ) return null

    if (
        r.grade === 'fullCombo' &&
        (r.miss !== 0 || r.combo !== nc)
    ) return null

    const rating = Number(
        match.chart.constant ?? match.chart.rating,
    )

    if (
        !Number.isFinite(rating) ||
        rating <= 0 ||
        rating > 50
    ) return null

    const result = calculatePP({
        rating,
        noteCount: nc,
        perfect: r.perfect,
        great: r.great,
        good: r.good,
        bad: 0,
        miss: r.miss,
        combo: r.combo,
        difficulty: match.chart.difficulty,
        constantSource: match.chart.constantSource,
        speed: 1,
    })

    return {
        pp: result.pp,
        rating: result.chartRating,
        baseConstant: rating,
        grade:
            r.grade === 'allPerfect' ? 'AP' :
            r.grade === 'fullCombo' ? 'FC' :
            r.grade === 'pass' ? 'P' : 'F',
        points:
            3 * r.perfect +
            2 * r.great +
            r.good,
        perfect: r.perfect,
        combo: r.combo,
    }
}

type Perf = NonNullable<ReturnType<typeof performance>>

const comparePerformance = (a: Perf, b: Perf) =>
    b.points - a.points ||
    b.perfect - a.perfect ||
    b.combo - a.combo

export function matchAwards(match: RankMatch) {
    const unique = [
        ...new Map(
            match.participants.map(p => [p.handle, p]),
        ).values(),
    ]

    const all = unique.map(p => ({
        player: p,
        perf: performance(match, p),
    }))

    const valid = all
        .filter(
            (x): x is {
                player: RankParticipant
                perf: Perf
            } => x.perf !== null,
        )
        .sort((a, b) =>
            comparePerformance(a.perf, b.perf),
        )

    const registered = all.filter(
        x =>
            isRegistered(x.player.handle) &&
            x.player.started,
    )

    const battle =
        registered.length >=
            RANKING_SETTINGS.minBattlePlayers &&
        valid.length > 0

    const tied =
        battle &&
        valid.length > 1 &&
        comparePerformance(
            valid[0]!.perf,
            valid[1]!.perf,
        ) === 0

    const winner =
        battle && !tied
            ? valid[0]?.player.handle
            : undefined

    if (!valid.length) return []

    return registered
        .filter(x => x.perf !== null || battle)
        .map(x => {
            const outcome: RankUpdate['outcome'] =
                !battle ? 'solo' :
                tied
                    ? x.perf && comparePerformance(x.perf, valid[0]!.perf) === 0
                        ? 'draw'
                        : 'loss'
                    : x.player.handle === winner
                        ? 'win'
                        : 'loss'

            return {
                ...x,
                outcome,
                copies:
                    outcome === 'win' && x.perf
                        ? RANKING_SETTINGS.winnerCopies
                        : x.perf ? 1 : 0,
            }
        })
}