import { calculatePP } from './pp.ts'
import type { ConstantSource } from './ranking.ts'
import type { ScoringMode } from './config.ts'
import type { GameplayResult, Sil } from './types.ts'

export type RoundKind = 'tournament' | 'warmup' | 'rewind' | 'freeplay'

export type RoundRecord = {
    level: Sil | null
    edition?: string
    levelTitle?: string
    levelTag?: string
    levelRating?: number
    levelConstant?: number
    constantSource?: ConstantSource
    noteCount?: number
    difficulty?: string
    roundKind?: RoundKind
    roundLabel?: string
    countsTowardScore?: boolean
    rewindEligibleUserIds?: string[]
    results: Record<string, GameplayResult>
}

type RoundScoringContext = Pick<
    RoundRecord,
    'levelConstant' | 'levelRating' | 'noteCount' | 'difficulty' | 'constantSource'
>

export const PP_CONFIGURED = true

export function isPlayerX(result: GameplayResult | undefined): boolean {
    if (!result) return false
    return result.disqualified === true || (result.grade as string) === 'X'
}

export function formatGradeShortcut(result: GameplayResult | undefined): string {
    if (!result) return 'F'
    if (isPlayerX(result)) return 'X'
    switch (result.grade) {
        case 'allPerfect':
            return 'AP'
        case 'fullCombo':
            return 'FC'
        case 'pass':
            return 'P'
        case 'fail':
        default:
            return 'F'
    }
}

/**
 * Calculate Custom Room PP with the exact same calculator and validation
 * used by Ranked Room performances.
 */
export function roundPoints(
    result: GameplayResult | undefined,
    mode: ScoringMode,
    round?: RoundScoringContext,
): number {
    if (!result || isPlayerX(result)) return 0

    if (mode === 'rankedMatch') {
        const p = Number(result.perfect) || 0
        const g = Number(result.great) || 0
        const gd = Number(result.good) || 0
        return p * 3 + g * 2 + gd
    }

    const counts = [
        result.perfect,
        result.great,
        result.good,
        result.miss,
        result.combo,
        result.totalCount,
    ]

    if (!counts.every(n => Number.isSafeInteger(n) && n >= 0)) {
        return 0
    }

    const noteCount = round?.noteCount ?? result.totalCount

    if (
        !Number.isSafeInteger(noteCount) ||
        noteCount <= 0 ||
        result.totalCount !== noteCount ||
        result.combo > noteCount ||
        result.perfect + result.great + result.good + result.miss !== noteCount
    ) {
        return 0
    }

    if (
        result.grade === 'allPerfect' &&
        (result.perfect !== noteCount || result.combo !== noteCount)
    ) {
        return 0
    }

    if (
        result.grade === 'fullCombo' &&
        (result.miss !== 0 || result.combo !== noteCount)
    ) {
        return 0
    }

    const rating = Number(round?.levelConstant ?? round?.levelRating)

    if (!Number.isFinite(rating) || rating <= 0 || rating > 50) {
        return 0
    }

    return calculatePP({
        rating,
        noteCount,
        perfect: result.perfect,
        great: result.great,
        good: result.good,
        bad: 0,
        miss: result.miss,
        combo: result.combo,
        difficulty: round?.difficulty,
        constantSource: round?.constantSource,
        speed: 1,
    }).pp
}

/** Standings score: rounded up on PP. */
export function fmtScore(score: number, mode: ScoringMode): string {
    const safe = Number.isFinite(score) ? score : 0
    if (mode === 'rankedMatch') {
        return `${Math.round(safe)}`
    }
    return `${Math.ceil(safe)}pp`
}

/** Individual round score: exact 1-decimal PP without rounding up. */
export function fmtIndividualScore(pts: number, mode: ScoringMode): string {
    const safe = Number.isFinite(pts) ? pts : 0
    if (mode === 'rankedMatch') {
        return `${Math.round(safe)}`
    }
    const truncatedOrTenths = Math.round(safe * 10) / 10
    return `${truncatedOrTenths.toFixed(1)}pp`
}

export function fmtDetail(
    result: GameplayResult,
    mode: ScoringMode,
    round?: RoundScoringContext,
): string {
    const pts = roundPoints(result, mode, round)
    const gradeTag = formatGradeShortcut(result)
    const scoreText = fmtIndividualScore(pts, mode)

    const p = Number(result.perfect) || 0
    const g = Number(result.great) || 0
    const gd = Number(result.good) || 0
    const m = Number(result.miss) || 0

    if (isPlayerX(result)) {
        const notesHit = p + g + gd
        return `${gradeTag} · ${scoreText} · x${notesHit}`
    }

    const combo = Number(result.combo) || 0
    return `${gradeTag} · ${scoreText} · ${combo}x (${g}-${gd}-${m})`
}

export function compareResults(
    a: GameplayResult,
    b: GameplayResult,
    mode: ScoringMode,
    round?: RoundScoringContext,
): number {
    const ptsDiff = roundPoints(b, mode, round) - roundPoints(a, mode, round)
    if (ptsDiff !== 0) return ptsDiff

    const perfDiff = (Number(b.perfect) || 0) - (Number(a.perfect) || 0)
    if (perfDiff !== 0) return perfDiff

    return (Number(b.combo) || 0) - (Number(a.combo) || 0)
}

export function songKeyOf(level: Sil | null | undefined): string {
    if (!level?.address || !level?.name) return ''
    return `${level.address.replace(/\/+$/, '').toLowerCase()}::${level.name.trim().toLowerCase()}`
}

export function unresolvedXUsersForSong(
    level: Sil | null | undefined,
    priorHistory: RoundRecord[],
): Set<string> {
    const targetKey = songKeyOf(level)
    const hasUnresolvedX = new Map<string, boolean>()
    if (!targetKey) return new Set()

    for (const rec of priorHistory) {
        if (songKeyOf(rec.level) !== targetKey) continue
        const kind: RoundKind = rec.roundKind ?? 'tournament'
        if (kind !== 'tournament' && kind !== 'rewind') continue

        for (const [userId, res] of Object.entries(rec.results ?? {})) {
            if (isPlayerX(res)) {
                hasUnresolvedX.set(userId, true)
            } else if (hasUnresolvedX.get(userId)) {
                hasUnresolvedX.set(userId, false)
            }
        }
    }

    const eligible = new Set<string>()
    for (const [userId, activeX] of hasUnresolvedX.entries()) {
        if (activeX) eligible.add(userId)
    }
    return eligible
}

export function totals(
    history: RoundRecord[],
    mode: ScoringMode,
): { userId: string; score: number }[] {
    const map = new Map<string, number>()

    for (let i = 0; i < history.length; i++) {
        const rec = history[i]!
        const kind: RoundKind = rec.roundKind ?? 'tournament'
        const prior = history.slice(0, i)
        const eligibleForRewind =
            kind === 'rewind' ? unresolvedXUsersForSong(rec.level, prior) : new Set<string>()

        for (const [userId, res] of Object.entries(rec.results ?? {})) {
            map.set(userId, map.get(userId) ?? 0)

            if (kind === 'warmup' || kind === 'freeplay') {
                continue
            }

            if (kind === 'tournament') {
                map.set(userId, (map.get(userId) ?? 0) + roundPoints(res, mode, rec))
                continue
            }

            if (kind === 'rewind') {
                if (eligibleForRewind.has(userId) && !isPlayerX(res)) {
                    map.set(userId, (map.get(userId) ?? 0) + roundPoints(res, mode, rec))
                }
            }
        }
    }

    return [...map.entries()]
        .map(([userId, score]) => ({ userId, score }))
        .sort((a, b) => b.score - a.score)
}