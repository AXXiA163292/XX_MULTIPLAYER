export const RANKING_SETTINGS = {
    maxScores: 39,
    decay: 0.96,
    pageSize: 50,
    tiers: [
        'beginner',
        'bronze',
        'silver',
        'gold',
        'platinum',
        'diamond',
        'master',
    ] as const,
} as const

export type RankedTier = typeof RANKING_SETTINGS.tiers[number]
export type ConstantSource = 'rating' | '39s' | 'custom' | 'sheet'

export type RegisteredUser = {
    handle: string
    name: string
    discordId: string
}

export type SeasonInfo = {
    id: string
    label: string
    startsAt: number
    endsAt: number
    endDate: string
}

export const DEFAULT_REGISTERED_USERS: RegisteredUser[] = [
    {
        handle: '163292',
        name: 'AXX!A',
        discordId: '',
    },
]

const SEASON_NAMES = ['WINTER', 'SPRING', 'SUMMER', 'FALL'] as const

export function isRankedTier(value: unknown): value is RankedTier {
    return (RANKING_SETTINGS.tiers as readonly string[]).includes(
        String(value ?? '').trim().toLowerCase(),
    )
}

export function normalizeRegisteredUsers(raw: unknown): RegisteredUser[] {
    if (!Array.isArray(raw)) return []

    const seenHandles = new Set<string>()
    const seenDiscords = new Set<string>()
    const result: RegisteredUser[] = []

    for (const entry of raw) {
        if (!entry || typeof entry !== 'object') continue
        const obj = entry as Record<string, unknown>

        const handle = String(obj.handle ?? '').trim()
        const name = String(obj.name ?? obj.displayName ?? '').trim().slice(0, 48)
        const discordId = String(obj.discordId ?? '').trim()

        if (!/^\d{1,24}$/.test(handle)) continue
        if (discordId && !/^\d{1,32}$/.test(discordId)) continue
        if (seenHandles.has(handle)) continue
        if (discordId && seenDiscords.has(discordId)) continue

        seenHandles.add(handle)
        if (discordId) seenDiscords.add(discordId)

        result.push({
            handle,
            name,
            discordId,
        })
    }

    return result
}

/**
 * A user is only considered registered on Rankma if they are in the list
 * AND have a Discord UID linked.
 */
export function isRegistered(
    handle: string,
    users: RegisteredUser[] = DEFAULT_REGISTERED_USERS,
): boolean {
    const clean = String(handle ?? '').trim()
    if (!clean) return false
    return users.some(
        (user) => user.handle === clean && /^\d{1,32}$/.test(user.discordId),
    )
}

export function handleForDiscordId(
    discordId: string,
    users: RegisteredUser[] = DEFAULT_REGISTERED_USERS,
): string | null {
    const clean = String(discordId ?? '').trim()
    if (!clean) return null
    const found = users.find((user) => user.discordId === clean)
    return found ? found.handle : null
}

export function displayNameForHandle(
    handle: string,
    users: RegisteredUser[] = DEFAULT_REGISTERED_USERS,
): string {
    const clean = String(handle ?? '').trim()
    const found = users.find((user) => user.handle === clean)
    return found?.name || ''
}

export function seasonAt(timestamp = Date.now()): SeasonInfo {
    const date = new Date(timestamp)
    const year = date.getUTCFullYear()
    const month = date.getUTCMonth()
    const quarter = Math.floor(month / 3)
    const seasonName = SEASON_NAMES[quarter]!
    const startMonth = quarter * 3
    const startsAt = Date.UTC(year, startMonth, 1, 0, 0, 0, 0)
    const endsAt = Date.UTC(year, startMonth + 3, 1, 0, 0, 0, 0)
    const endDay = new Date(endsAt - 1)
    const endDate = endDay.toISOString().slice(0, 10)

    return {
        id: `${year}-${seasonName}`,
        label: `${seasonName} ${year}`,
        startsAt,
        endsAt,
        endDate,
    }
}

export function seasonById(id: string): SeasonInfo | null {
    const match = String(id ?? '')
        .trim()
        .toUpperCase()
        .match(/^(\d{4})-(WINTER|SPRING|SUMMER|FALL)$/)

    if (!match) return null

    const year = Number(match[1]!)
    const seasonName = match[2] as typeof SEASON_NAMES[number]
    const quarter = SEASON_NAMES.indexOf(seasonName)
    const startMonth = quarter * 3
    const startsAt = Date.UTC(year, startMonth, 1, 0, 0, 0, 0)
    const endsAt = Date.UTC(year, startMonth + 3, 1, 0, 0, 0, 0)
    const endDay = new Date(endsAt - 1)
    const endDate = endDay.toISOString().slice(0, 10)

    return {
        id: `${year}-${seasonName}`,
        label: `${seasonName} ${year}`,
        startsAt,
        endsAt,
        endDate,
    }
}

export function topScores(
    existing: number[],
    newScore: number,
    copies = 1,
): number[] {
    const list = existing.filter((n) => Number.isFinite(n) && n > 0)
    if (Number.isFinite(newScore) && newScore > 0) {
        const count = Math.max(1, Math.min(5, Math.trunc(copies) || 1))
        for (let i = 0; i < count; i++) {
            list.push(newScore)
        }
    }
    return list
        .sort((a, b) => b - a)
        .slice(0, RANKING_SETTINGS.maxScores)
}

export function weightedPP(scores: number[]): number {
    const sorted = [...scores]
        .filter((n) => Number.isFinite(n) && n > 0)
        .sort((a, b) => b - a)
        .slice(0, RANKING_SETTINGS.maxScores)

    let total = 0
    for (let i = 0; i < sorted.length; i++) {
        total += sorted[i]! * Math.pow(RANKING_SETTINGS.decay, i)
    }
    return total
}

export type RankMatchPlayer = {
    id: string
    handle: string
    name: string
    outcome: 'win' | 'loss' | 'draw'
    copies?: number
    perf?: {
        rating: number
        baseConstant: number
        pp: number
        grade: string
        perfect: number
        great: number
        good: number
        miss: number
        combo: number
        totalCount: number
        points: number
        chartWeight: number
        arc: number
        aim: number
        skill: number
    } | null
}

export type RankMatch = {
    id: string
    tier: RankedTier
    startedAt: number
    endedAt: number
    chart: {
        title: string
        key: string
        difficulty: string
        rating: number
        constantSource?: ConstantSource
        noteCount: number
        coverUrl?: string | null
        judgment?: string | null
    }
    players: RankMatchPlayer[]
}

export type RankReceipt = {
    id: string
    season: SeasonInfo
    playedAt: number
    generation: number
    players: Record<
        string,
        {
            handle: string
            index: number
            delta: number
            pp: number
            plays: number
            wins: number
            losses: number
            outcome: 'win' | 'loss' | 'draw'
            completed: boolean
            copies: number
        }
    >
}

export function matchAwards(match: RankMatch) {
    return match.players.map((player) => ({
        player,
        perf: player.perf ?? null,
        outcome: player.outcome,
        copies: Math.max(1, Math.trunc(player.copies ?? 1) || 1),
    }))
}