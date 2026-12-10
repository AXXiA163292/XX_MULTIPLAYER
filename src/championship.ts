import { GROUP_ORDER, type GroupName } from './config.ts'
import type { RegisteredUser } from './ranking.ts'

export type ChampionshipPhase =
    | 'spotlight'
    | 'qualifications'
    | 'groups'
    | 'finals'
    | 'completed'

export type PoolSetKey = 'A' | 'B'
export type BracketKey = 'upper' | 'lower'

export type ChampionshipChart = {
    url: string
    address: string
    name: string
    title: string
    artists: string
    charter: string
    difficulty: string
    rating: number | null
    constant: number | null
    coverUrl: string | null
}

export type GroupScheduleEntry = {
    group: GroupName
    set: PoolSetKey
    schedule: string
}

export type ParticipantResult = {
    id: string
    phase: 'qualifications' | 'groups' | 'finals'
    chartTitle: string
    chartUrl: string
    score: string
    grade: string
    notes: string
    recordedAt: number
}

export type ChampionshipParticipant = {
    handle: string
    name: string
    group: string
    bracket: '' | 'Upper Bracket' | 'Lower Bracket'
    skill: number | null
    results: ParticipantResult[]
}

export type ChampionshipEdition = {
    code: string
    name: string
    theme: string
    currentPhase: ChampionshipPhase
    isActive: boolean
    periods: {
        spotlight: string
        qualifications: string
        groups: string
        finals: string
    }
    splitSets: boolean
    splitFinalsBrackets: boolean
    pools: {
        qualifications: {
            default: ChampionshipChart[]
            setA: ChampionshipChart[]
            setB: ChampionshipChart[]
        }
        groups: {
            default: ChampionshipChart[]
            setA: ChampionshipChart[]
            setB: ChampionshipChart[]
        }
        finals: {
            default: ChampionshipChart[]
            upper: ChampionshipChart[]
            lower: ChampionshipChart[]
        }
    }
    groupSchedules: GroupScheduleEntry[]
    participants: ChampionshipParticipant[]
    updatedAt: number
}

export type ChampionshipIndexEntry = {
    code: string
    name: string
    theme: string
    currentPhase: ChampionshipPhase
    isActive: boolean
    updatedAt: number
}

const EDITIONS_INDEX_KEY = 'championship/index.json'
const editionKey = (code: string) => `championship/editions/${code}.json`

const SEASON_CODE_PREFIX: Record<string, string> = {
    WINTER: 'W',
    SPRING: 'P',
    SUMMER: 'S',
    FALL: 'F',
    ULTIMATE: 'U',
}

export function editionShortCode(rawNameOrCode: string): string {
    const clean = String(rawNameOrCode ?? '')
        .trim()
        .replace(/\s+/g, ' ')
        .toUpperCase()

    if (!clean) return ''

    if (/^[WPSFU]\d{2}$/.test(clean)) {
        return clean
    }

    const seasonal = clean.match(/^(WINTER|SPRING|SUMMER|FALL|ULTIMATE)\s+(\d{4})$/)
    if (seasonal) {
        const prefix = SEASON_CODE_PREFIX[seasonal[1]!]!
        return `${prefix}${seasonal[2]!.slice(-2)}`
    }

    return clean
        .replace(/[^A-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 24)
}

export function parseChartReference(rawInput: string): {
    url: string
    address: string
    name: string
} | null {
    const trimmed = String(rawInput ?? '').trim().replace(/^<(.+)>$/, '$1')
    if (!trimmed) return null

    if (/^UnCh-[0-9a-f]+$/i.test(trimmed)) {
        const name = 'UnCh-' + trimmed.slice(5).toLowerCase()
        return {
            url: `https://untitledcharts.com/levels/${name}`,
            address: 'https://untitledcharts.com',
            name,
        }
    }

    if (/^[0-9a-f]{32}$/i.test(trimmed)) {
        const name = `UnCh-${trimmed.toLowerCase()}`
        return {
            url: `https://untitledcharts.com/levels/${name}`,
            address: 'https://untitledcharts.com',
            name,
        }
    }

    const normalizedUrl = trimmed.replace(/^sonolus:\/\//i, 'https://')

    try {
        const parsed = new URL(normalizedUrl)
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            return null
        }

        const match = parsed.pathname
            .replace(/\/+$/, '')
            .match(/^(.*?)\/(?:sonolus\/)?levels\/([^/]+)$/)

        if (!match) return null

        const prefix = match[1] ?? ''
        const levelName = decodeURIComponent(match[2]!)
        const address = `${parsed.origin}${prefix}`.replace(/\/+$/, '')

        return {
            url: `${address}/levels/${encodeURIComponent(levelName)}`,
            address,
            name: levelName,
        }
    } catch {
        return null
    }
}

export async function hydrateChartMetadata(
    chart: Partial<ChampionshipChart>,
): Promise<ChampionshipChart> {
    const rawUrl = String(chart.url ?? '').trim()
    const parsed = parseChartReference(rawUrl)

    const fallback: ChampionshipChart = {
        url: parsed?.url ?? rawUrl,
        address: parsed?.address ?? String(chart.address ?? '').trim(),
        name: parsed?.name ?? String(chart.name ?? '').trim(),
        title: String(chart.title ?? '').trim(),
        artists: String(chart.artists ?? '').trim(),
        charter: String(chart.charter ?? '').trim(),
        difficulty: String(chart.difficulty ?? '').trim().toUpperCase(),
        rating:
            chart.rating !== null &&
            chart.rating !== undefined &&
            Number.isFinite(Number(chart.rating))
                ? Number(chart.rating)
                : null,
        constant:
            chart.constant !== null &&
            chart.constant !== undefined &&
            Number.isFinite(Number(chart.constant))
                ? Number(chart.constant)
                : null,
        coverUrl: chart.coverUrl ? String(chart.coverUrl).trim() : null,
    }

    if (!parsed) return fallback

    try {
        const endpoint = `${parsed.address}/sonolus/levels/${encodeURIComponent(parsed.name)}`
        const response = await fetch(endpoint, {
            headers: {
                Accept: 'application/json',
                'Cache-Control': 'no-cache',
            },
            signal: AbortSignal.timeout(8000),
        })

        if (!response.ok) return fallback

        const data: any = await response.json()
        const item = data?.item ?? data

        if (!item || typeof item !== 'object') return fallback

        const rawCover =
            typeof item.cover === 'string'
                ? item.cover
                : typeof item.cover?.url === 'string'
                    ? item.cover.url
                    : ''

        const coverUrl = rawCover
            ? rawCover.startsWith('/')
                ? `${parsed.address}${rawCover}`
                : rawCover
            : fallback.coverUrl

        const rating = Number(item.rating)

        return {
            url: parsed.url,
            address: parsed.address,
            name: parsed.name,
            title: String(item.title ?? fallback.title ?? parsed.name).trim(),
            artists: String(item.artists ?? fallback.artists ?? '').trim(),
            charter: String(item.author ?? fallback.charter ?? '').trim(),
            difficulty: fallback.difficulty,
            rating: Number.isFinite(rating) ? rating : fallback.rating,
            constant: fallback.constant ?? (Number.isFinite(rating) ? rating : null),
            coverUrl,
        }
    } catch {
        return fallback
    }
}

function normalizeChartList(raw: unknown, maxLen: number): ChampionshipChart[] {
    if (!Array.isArray(raw)) return []
    const out: ChampionshipChart[] = []
    for (const item of raw) {
        if (!item || typeof item !== 'object') continue
        const obj = item as Record<string, unknown>
        const url = String(obj.url ?? '').trim()
        if (!url) continue
        const parsed = parseChartReference(url)
        out.push({
            url: parsed?.url ?? url,
            address: parsed?.address ?? String(obj.address ?? '').trim(),
            name: parsed?.name ?? String(obj.name ?? '').trim(),
            title: String(obj.title ?? '').trim(),
            artists: String(obj.artists ?? '').trim(),
            charter: String(obj.charter ?? '').trim(),
            difficulty: String(obj.difficulty ?? '').trim().toUpperCase(),
            rating:
                obj.rating !== null &&
                obj.rating !== undefined &&
                obj.rating !== '' &&
                Number.isFinite(Number(obj.rating))
                    ? Number(obj.rating)
                    : null,
            constant:
                obj.constant !== null &&
                obj.constant !== undefined &&
                obj.constant !== '' &&
                Number.isFinite(Number(obj.constant))
                    ? Number(obj.constant)
                    : null,
            coverUrl: obj.coverUrl ? String(obj.coverUrl).trim() : null,
        })
        if (out.length >= maxLen) break
    }
    return out
}

function normalizePhase(raw: unknown): ChampionshipPhase {
    const val = String(raw ?? '').trim().toLowerCase()
    if (
        val === 'spotlight' ||
        val === 'qualifications' ||
        val === 'groups' ||
        val === 'finals' ||
        val === 'completed'
    ) {
        return val
    }
    return 'spotlight'
}

export function normalizeChampionshipEdition(
    raw: unknown,
    users: RegisteredUser[] = [],
): ChampionshipEdition {
    const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
    const name = String(obj.name ?? obj.code ?? '').trim().replace(/\s+/g, ' ').toUpperCase()
    const code = editionShortCode(String(obj.code ?? name)) || 'EDITION'

    const periodsRaw =
        obj.periods && typeof obj.periods === 'object'
            ? (obj.periods as Record<string, unknown>)
            : {}

    const poolsRaw =
        obj.pools && typeof obj.pools === 'object'
            ? (obj.pools as Record<string, any>)
            : {}

    const splitSets = Boolean(obj.splitSets)
    const splitFinalsBrackets = Boolean(obj.splitFinalsBrackets)

    const rawSchedules = Array.isArray(obj.groupSchedules) ? obj.groupSchedules : []
    const scheduleMap = new Map<GroupName, GroupScheduleEntry>()
    for (const item of rawSchedules) {
        if (!item || typeof item !== 'object') continue
        const s = item as Record<string, unknown>
        const g = String(s.group ?? '').trim().toUpperCase() as GroupName
        if (!(GROUP_ORDER as readonly string[]).includes(g)) continue
        scheduleMap.set(g, {
            group: g,
            set: String(s.set ?? 'A').toUpperCase() === 'B' ? 'B' : 'A',
            schedule: String(s.schedule ?? '').trim().slice(0, 120),
        })
    }

    const groupSchedules: GroupScheduleEntry[] = GROUP_ORDER.map(
        (group) =>
            scheduleMap.get(group) ?? {
                group,
                set: 'A',
                schedule: '',
            },
    )

    const userMap = new Map(users.map((u) => [u.handle, u.name]))
    const rawParticipants = Array.isArray(obj.participants) ? obj.participants : []
    const seenHandles = new Set<string>()
    const participants: ChampionshipParticipant[] = []

    for (const item of rawParticipants) {
        if (!item || typeof item !== 'object') continue
        const p = item as Record<string, unknown>
        const handle = String(p.handle ?? '').trim()
        if (!/^\d{1,24}$/.test(handle) || seenHandles.has(handle)) continue
        seenHandles.add(handle)

        const rawBracket = String(p.bracket ?? '').trim()
        const bracket: '' | 'Upper Bracket' | 'Lower Bracket' =
            rawBracket === 'Upper Bracket' || rawBracket === 'Lower Bracket'
                ? rawBracket
                : ''

        const skillNum = Number(p.skill)
        const skill =
            p.skill !== null &&
            p.skill !== undefined &&
            p.skill !== '' &&
            Number.isFinite(skillNum)
                ? Math.round(skillNum * 100) / 100
                : null

        const rawResults = Array.isArray(p.results) ? p.results : []
        const results: ParticipantResult[] = rawResults
            .filter((r) => r && typeof r === 'object')
            .map((r: any, idx: number) => {
                const ph = String(r.phase ?? 'qualifications').toLowerCase()
                const phase: 'qualifications' | 'groups' | 'finals' =
                    ph === 'groups' || ph === 'finals' ? ph : 'qualifications'

                return {
                    id: String(r.id ?? `${handle}-${idx}-${Date.now()}`),
                    phase,
                    chartTitle: String(r.chartTitle ?? '').trim().slice(0, 120),
                    chartUrl: String(r.chartUrl ?? '').trim().slice(0, 300),
                    score: String(r.score ?? '').trim().slice(0, 48),
                    grade: String(r.grade ?? '').trim().slice(0, 16),
                    notes: String(r.notes ?? '').trim().slice(0, 200),
                    recordedAt: Number(r.recordedAt) || Date.now(),
                }
            })

        participants.push({
            handle,
            name: String(p.name ?? userMap.get(handle) ?? '').trim().slice(0, 48),
            group: String(p.group ?? '').trim().toUpperCase().slice(0, 8),
            bracket,
            skill,
            results,
        })
    }

    return {
        code,
        name: name || code,
        theme: String(obj.theme ?? '').trim().slice(0, 120),
        currentPhase: normalizePhase(obj.currentPhase),
        isActive: Boolean(obj.isActive),
        periods: {
            spotlight: String(periodsRaw.spotlight ?? '').trim().slice(0, 120),
            qualifications: String(periodsRaw.qualifications ?? '').trim().slice(0, 120),
            groups: String(periodsRaw.groups ?? '').trim().slice(0, 120),
            finals: String(periodsRaw.finals ?? '').trim().slice(0, 120),
        },
        splitSets,
        splitFinalsBrackets,
        pools: {
            qualifications: {
                default: normalizeChartList(poolsRaw.qualifications?.default, 6),
                setA: normalizeChartList(poolsRaw.qualifications?.setA, 6),
                setB: normalizeChartList(poolsRaw.qualifications?.setB, 6),
            },
            groups: {
                default: normalizeChartList(poolsRaw.groups?.default, 6),
                setA: normalizeChartList(poolsRaw.groups?.setA, 6),
                setB: normalizeChartList(poolsRaw.groups?.setB, 6),
            },
            finals: {
                default: normalizeChartList(poolsRaw.finals?.default, 4),
                upper: normalizeChartList(poolsRaw.finals?.upper, 4),
                lower: normalizeChartList(poolsRaw.finals?.lower, 4),
            },
        },
        groupSchedules,
        participants,
        updatedAt: Number(obj.updatedAt) || Date.now(),
    }
}

export async function listChampionshipIndex(
    bucket: R2Bucket | null,
): Promise<ChampionshipIndexEntry[]> {
    if (!bucket) return []
    const obj = await bucket.get(EDITIONS_INDEX_KEY).catch(() => null)
    if (!obj) return []
    try {
        const parsed = await obj.json()
        if (!Array.isArray(parsed)) return []
        return parsed
            .filter((e) => e && typeof e === 'object' && typeof e.code === 'string')
            .map((e: any) => ({
                code: String(e.code),
                name: String(e.name ?? e.code),
                theme: String(e.theme ?? ''),
                currentPhase: normalizePhase(e.currentPhase),
                isActive: Boolean(e.isActive),
                updatedAt: Number(e.updatedAt) || 0,
            }))
    } catch {
        return []
    }
}

export async function readChampionshipEdition(
    bucket: R2Bucket | null,
    codeOrName: string,
    users: RegisteredUser[] = [],
): Promise<ChampionshipEdition | null> {
    if (!bucket) return null
    const code = editionShortCode(codeOrName)
    if (!code) return null

    const obj = await bucket.get(editionKey(code)).catch(() => null)
    if (!obj) return null

    try {
        return normalizeChampionshipEdition(await obj.json(), users)
    } catch {
        return null
    }
}

export async function saveChampionshipEdition(
    bucket: R2Bucket,
    editionInput: ChampionshipEdition,
    users: RegisteredUser[] = [],
): Promise<ChampionshipEdition> {
    const normalized = normalizeChampionshipEdition(
        {
            ...editionInput,
            updatedAt: Date.now(),
        },
        users,
    )

    const existingIndex = await listChampionshipIndex(bucket)

    if (normalized.isActive) {
        for (const entry of existingIndex) {
            if (entry.code !== normalized.code && entry.isActive) {
                const other = await readChampionshipEdition(bucket, entry.code, users)
                if (other) {
                    other.isActive = false
                    await bucket.put(editionKey(other.code), JSON.stringify(other), {
                        httpMetadata: { contentType: 'application/json' },
                    })
                }
            }
        }
    }

    await bucket.put(editionKey(normalized.code), JSON.stringify(normalized), {
        httpMetadata: { contentType: 'application/json' },
    })

    const nextIndex: ChampionshipIndexEntry[] = existingIndex
        .filter((e) => e.code !== normalized.code)
        .map((e) => (normalized.isActive ? { ...e, isActive: false } : e))

    nextIndex.unshift({
        code: normalized.code,
        name: normalized.name,
        theme: normalized.theme,
        currentPhase: normalized.currentPhase,
        isActive: normalized.isActive,
        updatedAt: normalized.updatedAt,
    })

    await bucket.put(EDITIONS_INDEX_KEY, JSON.stringify(nextIndex), {
        httpMetadata: { contentType: 'application/json' },
    })

    return normalized
}

export async function deleteChampionshipEdition(
    bucket: R2Bucket,
    codeOrName: string,
): Promise<boolean> {
    const code = editionShortCode(codeOrName)
    if (!code) return false

    const existingIndex = await listChampionshipIndex(bucket)
    const filtered = existingIndex.filter((e) => e.code !== code)
    if (filtered.length === existingIndex.length) return false

    await bucket.delete(editionKey(code)).catch(() => {})
    await bucket.put(EDITIONS_INDEX_KEY, JSON.stringify(filtered), {
        httpMetadata: { contentType: 'application/json' },
    })

    return true
}

export async function listAllChampionshipEditions(
    bucket: R2Bucket | null,
    users: RegisteredUser[] = [],
): Promise<ChampionshipEdition[]> {
    const index = await listChampionshipIndex(bucket)
    const editions = await Promise.all(
        index.map((entry) => readChampionshipEdition(bucket, entry.code, users)),
    )
    return editions.filter((e): e is ChampionshipEdition => e !== null)
}