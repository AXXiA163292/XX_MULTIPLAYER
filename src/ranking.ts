import {
    calculatePP,
    roundPP,
        type ConstantSource,
    type PPResult,
} from './pp.ts'
import type { GameplayResult } from './types.ts'

export type { ConstantSource }

export type RankedTierName =
    | 'master'
    | 'diamond'
    | 'platinum'
    | 'gold'
    | 'silver'
    | 'bronze'
    | 'beginner'

export type SeasonInfo = {
    id: string
    label: string
    year: number
    season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL'
    startsAt: number
    endsAt: number
}

export type RegisteredUser = {
    discordId: string
    handle: string
    name?: string
}

export const DEFAULT_REGISTERED_USERS: RegisteredUser[] = [
    { discordId: '698916667452325929', handle: '163292', name: 'AXX!A' },
    { discordId: '1086330570428285050', handle: '197071', name: 'Dab050' },
]

export function normalizeDirectoryUsers(raw: unknown): RegisteredUser[] {
    if (!Array.isArray(raw)) return []
    const seenHandles = new Set<string>()
    const seenDiscords = new Set<string>()
    const out: RegisteredUser[] = []

    for (const item of raw) {
        if (!item || typeof item !== 'object') continue
        const obj = item as Record<string, unknown>
        const handle = String(obj.handle ?? '').trim()
        const discordId = String(obj.discordId ?? '').trim()
        const name = String(obj.name ?? '').trim()

        if (!handle || !/^\d+$/.test(handle)) continue
        if (discordId && !/^\d{5,30}$/.test(discordId)) continue
        if (seenHandles.has(handle)) continue
        if (discordId && seenDiscords.has(discordId)) continue

        seenHandles.add(handle)
        if (discordId) seenDiscords.add(discordId)

        out.push({
            handle,
            discordId,
            ...(name ? { name } : {}),
        })
    }

    return out
}

export const normalizeRegisteredUsers = normalizeDirectoryUsers

export const RANKING_SETTINGS = {
    tiers: ['diamond', 'master'] as const,
    topCount: 39,
    weight: 0.9,
    minBattlePlayers: 2,
    winnerCopies: 2,
    pageSize: 20,
} as const

export function isRegistered(
    handle: string,
    users: readonly RegisteredUser[] = DEFAULT_REGISTERED_USERS,
): boolean {
    const clean = String(handle ?? '').trim()
    if (!clean) return false
    return users.some((u) => u.handle === clean && Boolean(u.discordId?.trim()))
}

export function handleForDiscordId(
    discordId: string,
    users: readonly RegisteredUser[] = DEFAULT_REGISTERED_USERS,
): string | null {
    const clean = String(discordId ?? '').trim()
    if (!clean) return null
    const found = users.find((u) => u.discordId === clean)
    return found ? found.handle : null
}

const VALID_TIERS = new Set<RankedTierName>([
    'master',
    'diamond',
    'platinum',
    'gold',
    'silver',
    'bronze',
    'beginner',
])

export function isRankedTier(value: string): value is RankedTierName {
    return VALID_TIERS.has(String(value ?? '').trim().toLowerCase() as RankedTierName)
}

export function seasonAt(ts = Date.now()): SeasonInfo {
    const d = new Date(ts)
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Paris',
        year: 'numeric',
        month: 'numeric',
    }).formatToParts(d)

    const year = Number(parts.find((p) => p.type === 'year')?.value) || d.getUTCFullYear()
    const month = Number(parts.find((p) => p.type === 'month')?.value) || d.getUTCMonth() + 1

    if (month === 12) {
        return makeSeasonInfo(year + 1, 'WINTER')
    }
    if (month <= 2) {
        return makeSeasonInfo(year, 'WINTER')
    }
    if (month <= 5) {
        return makeSeasonInfo(year, 'SPRING')
    }
    if (month <= 8) {
        return makeSeasonInfo(year, 'SUMMER')
    }
    return makeSeasonInfo(year, 'FALL')
}

function makeSeasonInfo(
    year: number,
    season: SeasonInfo['season'],
): SeasonInfo {
    const startMonth =
        season === 'WINTER'
            ? { y: year - 1, m: 11 }
            : season === 'SPRING'
                ? { y: year, m: 2 }
                : season === 'SUMMER'
                    ? { y: year, m: 5 }
                    : { y: year, m: 8 }

    const endMonth =
        season === 'WINTER'
            ? { y: year, m: 2 }
            : season === 'SPRING'
                ? { y: year, m: 5 }
                : season === 'SUMMER'
                    ? { y: year, m: 8 }
                    : { y: year, m: 11 }

    const startsAt = Date.UTC(startMonth.y, startMonth.m, 1, 0, 0, 0)
    const endsAt = Date.UTC(endMonth.y, endMonth.m, 1, 0, 0, 0)

    return {
        id: `${year}-${season}`,
        label: `${season} ${year}`,
        year,
        season,
        startsAt,
        endsAt,
    }
}

export function seasonById(id: string): SeasonInfo | null {
    const match = String(id ?? '')
        .trim()
        .toUpperCase()
        .match(/^(\d{4})-(WINTER|SPRING|SUMMER|FALL)$/)

    if (!match) return null
    const year = Number(match[1])
    const season = match[2] as SeasonInfo['season']
    if (!Number.isInteger(year) || year < 2024 || year > 2100) return null
    return makeSeasonInfo(year, season)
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
        judgment?: string | null
        coverUrl?: string | null
    }
    participants: RankParticipant[]
}

export type RankReceiptPlayer = {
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
    season: SeasonInfo
    playedAt: number
    generation: number
    players: Record<string, RankReceiptPlayer>
}

export type StoredPerformance = {
    id: string
    matchId: string
    playedAt: number
    handle: string
    name: string
    tier: string
    chartKey: string
    chartTitle: string
    difficulty: string
    rating: number | null
    constant: number
    constantSource: ConstantSource
    noteCount: number
    coverUrl: string | null
    grade: string
    completed: boolean
    arcadeScore: number
    accuracyScore: number
    combo: number
    perfect: number
    great: number
    good: number
    miss: number
    pp: number
        breakdown: PPResult
    indexBefore: number
    indexAfter: number
    indexDelta: number
    outcome: 'win' | 'loss' | 'draw' | 'solo'
}

export type PlayerSeasonStanding = {
    handle: string
    name: string
    index: number
    peakIndex: number
    totalPP: number
    matches: number
    wins: number
    losses: number
    draws: number
    bestPP: number
    updatedAt: number
}

export function evaluateMatchPerformance(
    chart: RankMatch['chart'],
    result: GameplayResult | undefined,
): {
    completed: boolean
    pp: number
    breakdown: PPBreakdown
    constant: number
    constantSource: ConstantSource
    noteCount: number
} {
    const constant = chart.constant ?? chart.rating ?? 25
    const constantSource: ConstantSource = chart.constantSource ?? (chart.constant ? 'sheet' : 'rating')
    const noteCount = Math.max(
        1,
        chart.noteCount ?? result?.totalCount ?? ((result?.perfect ?? 0) + (result?.great ?? 0) + (result?.good ?? 0) + (result?.miss ?? 0)),
    )

    const completed =
        Boolean(result) &&
        result?.disqualified !== true &&
        result?.grade !== 'fail' &&
        result?.grade !== 'X'

    if (!result || !completed) {
        const zeroBreakdown = calculatePP({
            rating: constant,
            noteCount,
            perfect: 0,
            great: 0,
            good: 0,
            bad: 0,
            miss: noteCount,
            combo: 0,
            difficulty: chart.difficulty,
        })
        return {
            completed: false,
            pp: 0,
            breakdown: { ...zeroBreakdown, pp: 0 },
            constant,
            constantSource,
            noteCount,
        }
    }

    const breakdown = calculatePP({
        rating: constant,
        noteCount,
        perfect: result.perfect,
        great: result.great,
        good: result.good,
        bad: 0,
        miss: result.miss,
        combo: result.combo,
        difficulty: chart.difficulty,
    })

    return {
        completed: true,
        pp: roundPP(breakdown.pp),
        breakdown,
        constant,
        constantSource,
        noteCount,
    }
}

export function computeWeightedTotalPP(performances: readonly StoredPerformance[]): number {
    const bestByChart = new Map<string, number>()
    for (const perf of performances) {
        if (!perf.completed || perf.pp <= 0) continue
        const prev = bestByChart.get(perf.chartKey) ?? 0
        if (perf.pp > prev) bestByChart.set(perf.chartKey, perf.pp)
    }
    const sorted = [...bestByChart.values()].sort((a, b) => b - a)
    let total = 0
    for (let i = 0; i < sorted.length; i++) {
        total += sorted[i]! * Math.pow(0.95, i)
    }
    return roundPP(total)
}

export function computeIndexDelta(params: {
    playerIndex: number
    opponentIndex: number | null
    playerPP: number
    opponentPP: number | null
    playerScore: number
    opponentScore: number | null
    completed: boolean
    opponentCompleted: boolean
}): { delta: number; outcome: 'win' | 'loss' | 'draw' | 'solo' } {
    const {
        playerIndex,
        opponentIndex,
        playerPP,
        opponentPP,
        playerScore,
        opponentScore,
        completed,
        opponentCompleted,
    } = params

    if (opponentIndex === null || opponentPP === null || opponentScore === null) {
        if (!completed) return { delta: -12, outcome: 'solo' }
        const expectedPP = Math.max(80, playerIndex * 0.42)
        const diff = playerPP - expectedPP
        const raw = Math.round(Math.max(-18, Math.min(24, diff * 0.08 + 4)))
        return { delta: raw, outcome: 'solo' }
    }

    let outcome: 'win' | 'loss' | 'draw' = 'draw'
    if (completed && !opponentCompleted) {
        outcome = 'win'
    } else if (!completed && opponentCompleted) {
        outcome = 'loss'
    } else if (Math.abs(playerPP - opponentPP) > 0.05) {
        outcome = playerPP > opponentPP ? 'win' : 'loss'
    } else if (playerScore !== opponentScore) {
        outcome = playerScore > opponentScore ? 'win' : 'loss'
    }

    const actual = outcome === 'win' ? 1 : outcome === 'loss' ? 0 : 0.5
    const expected = 1 / (1 + Math.pow(10, (opponentIndex - playerIndex) / 400))
    const k = 32
    let delta = Math.round(k * (actual - expected))

    if (outcome === 'win' && delta < 3) delta = 3
    if (outcome === 'loss' && delta > -3) delta = -3
    if (!completed && outcome === 'loss') delta -= 6

    return { delta, outcome }
}

type MatchPerformance = {
    pp: number
    rating: number
    baseConstant: number
    grade: string
    points: number
    perfect: number
    great: number
    good: number
    miss: number
    combo: number
    totalCount: number
    chartWeight: number
    arc: number
    aim: number
    skill: number
}

function performance(
    match: RankMatch,
    player: RankParticipant,
): MatchPerformance | null {
    const result = player.result

    if (
        !player.started ||
        !result ||
        result.disqualified ||
        result.grade === 'X' ||
        result.grade === 'fail'
    ) return null

    const counts = [
        result.perfect,
        result.great,
        result.good,
        result.miss,
        result.combo,
        result.totalCount,
    ]

    if (!counts.every(n => Number.isSafeInteger(n) && n >= 0)) {
        return null
    }

    const noteCount = match.chart.noteCount ?? result.totalCount

    if (
        !Number.isSafeInteger(noteCount) ||
        noteCount <= 0 ||
        result.totalCount !== noteCount ||
        result.combo > noteCount ||
        result.perfect + result.great + result.good + result.miss !== noteCount
    ) return null

    if (
        result.grade === 'allPerfect' &&
        (result.perfect !== noteCount || result.combo !== noteCount)
    ) return null

    if (
        result.grade === 'fullCombo' &&
        (result.miss !== 0 || result.combo !== noteCount)
    ) return null

    const evaluated = evaluateMatchPerformance(match.chart, result)

    if (!evaluated.completed) return null

    return {
        pp: roundPP(evaluated.pp),
        rating: evaluated.breakdown.chartRating,
        baseConstant: evaluated.constant,
        grade:
            result.grade === 'allPerfect' ? 'AP' :
            result.grade === 'fullCombo' ? 'FC' :
            result.grade === 'pass' ? 'P' : 'F',
        points: 3 * result.perfect + 2 * result.great + result.good,
        perfect: result.perfect,
        great: result.great,
        good: result.good,
        miss: result.miss,
        combo: result.combo,
        totalCount: result.totalCount,
        chartWeight: evaluated.breakdown.chartWeight,
        arc: evaluated.breakdown.arc,
        aim: evaluated.breakdown.aim,
        skill: evaluated.breakdown.skill,
    }
}

export function matchAwards(
    match: RankMatch,
    registeredUsers: readonly RegisteredUser[] = DEFAULT_REGISTERED_USERS,
) {
    const unique = [
        ...new Map(match.participants.map(p => [p.handle, p])).values(),
    ]

    const all = unique.map(player => ({
        player,
        perf: performance(match, player),
    }))

    const valid = all
        .filter((item): item is {
            player: RankParticipant
            perf: MatchPerformance
        } => item.perf !== null)
        .sort((a, b) =>
            b.perf.points - a.perf.points ||
            b.perf.perfect - a.perf.perfect ||
            b.perf.combo - a.perf.combo,
        )

    const registered = all.filter(
        item =>
            isRegistered(item.player.handle, registeredUsers) &&
            item.player.started,
    )

    const battle =
        registered.length >= RANKING_SETTINGS.minBattlePlayers &&
        valid.length > 0

    const tied =
        battle &&
        valid.length > 1 &&
        valid[0]!.perf.points === valid[1]!.perf.points &&
        valid[0]!.perf.perfect === valid[1]!.perf.perfect &&
        valid[0]!.perf.combo === valid[1]!.perf.combo

    const winner = battle && !tied ? valid[0]?.player.handle : undefined

    if (!valid.length) return []

    return registered
        .filter(item => item.perf !== null || battle)
        .map(item => {
            const outcome: RankReceiptPlayer['outcome'] =
                !battle ? 'solo' :
                tied
                    ? item.perf &&
                      item.perf.points === valid[0]!.perf.points &&
                      item.perf.perfect === valid[0]!.perf.perfect &&
                      item.perf.combo === valid[0]!.perf.combo
                        ? 'draw'
                        : 'loss'
                    : item.player.handle === winner
                        ? 'win'
                        : 'loss'

            return {
                ...item,
                outcome,
                copies:
                    outcome === 'win' && item.perf
                        ? RANKING_SETTINGS.winnerCopies
                        : item.perf ? 1 : 0,
            }
        })
}

export function topScores(
    scores: number[],
    pp: number,
    copies = 1,
): number[] {
    const values = scores.filter(
        value => Number.isFinite(value) && value >= 0,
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
        .filter(value => Number.isFinite(value) && value >= 0)
        .sort((a, b) => b - a)
        .slice(0, RANKING_SETTINGS.topCount)
        .reduce(
            (sum, pp, i) =>
                sum + pp * Math.pow(RANKING_SETTINGS.weight, i),
            0,
        )
}
