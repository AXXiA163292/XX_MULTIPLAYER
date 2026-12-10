import {
    listAllChampionshipEditions,
    listChampionshipIndex,
    readChampionshipEdition,
    type ChampionshipChart,
    type ChampionshipEdition,
} from './championship.ts'
import { setSheetDivisions } from './config.ts'
import type { RankedTier } from './ranking.ts'
import type { Env } from './types.ts'

export type { RankedTier }

export type SheetChart = {
    id: string
    address: string
    name: string
    title?: string
    artists?: string
    author?: string
    difficulty?: string
    rating?: number
    constant?: number
    constantSource?: 'rating' | '39s' | 'custom' | 'sheet'
    noteCount?: number
    coverUrl?: string
}

export type SheetPlaylist = {
    name: string
    charts: SheetChart[]
}

export type EditionData = {
    edition: string
    code: string
    theme: string
    groupStage: SheetChart[]
    groupStageSetA: SheetChart[]
    groupStageSetB: SheetChart[]
    qualifications: SheetChart[]
    qualificationsSetA: SheetChart[]
    qualificationsSetB: SheetChart[]
    final: SheetChart[]
    upperBracket: SheetChart[]
    lowerBracket: SheetChart[]
    splitSets: boolean
    splitFinalsBrackets: boolean
    divisions: Record<string, string>
}

export type UltimateEditionData = {
    edition: string
    code: string
    theme: string
    charts: SheetChart[]
}

function toSheetChart(chart: ChampionshipChart, index: number): SheetChart {
    return {
        id: chart.name || `chart-${index + 1}`,
        address: chart.address,
        name: chart.name,
        title: chart.title || undefined,
        artists: chart.artists || undefined,
        author: chart.charter || undefined,
        difficulty: chart.difficulty || undefined,
        rating: chart.rating ?? undefined,
        constant: chart.constant ?? chart.rating ?? undefined,
        constantSource: 'sheet',
        coverUrl: chart.coverUrl ?? undefined,
    }
}

function buildDivisionsMap(edition: ChampionshipEdition): Record<string, string> {
    const divisions: Record<string, string> = {}
    for (const participant of edition.participants) {
        if (participant.bracket) {
            divisions[participant.handle] = participant.bracket
        } else if (participant.group) {
            divisions[participant.handle] = `Group ${participant.group}`
        }
    }
    return divisions
}

let cachedLiveEdition = ''

export function getLiveEdition(): string {
    return cachedLiveEdition
}

export async function getAvailableEditions(env?: Env): Promise<string[]> {
    const bucket = env?.COMMUNITY_BUCKET ?? null
    const index = await listChampionshipIndex(bucket)
    const active = index.find((e) => e.isActive)
    if (active) {
        cachedLiveEdition = active.name
    }
    return index.map((e) => e.name)
}

export async function getCurrentEdition(env?: Env): Promise<string> {
    const bucket = env?.COMMUNITY_BUCKET ?? null
    const index = await listChampionshipIndex(bucket)
    const active = index.find((e) => e.isActive) ?? index[0]
    cachedLiveEdition = active?.name ?? ''
    return cachedLiveEdition
}

export async function getEditionData(
    editionName: string,
    env?: Env,
): Promise<EditionData | null> {
    const bucket = env?.COMMUNITY_BUCKET ?? null
    let edition = await readChampionshipEdition(bucket, editionName)

    if (!edition && bucket) {
        const all = await listAllChampionshipEditions(bucket)
        edition =
            all.find(
                (e) =>
                    e.name.toUpperCase() === editionName.trim().toUpperCase() ||
                    e.code.toUpperCase() === editionName.trim().toUpperCase(),
            ) ?? null
    }

    if (!edition) return null

    const divisions = buildDivisionsMap(edition)
    setSheetDivisions(divisions)

    const groupDefault = edition.pools.groups.default.map(toSheetChart)
    const groupA = edition.pools.groups.setA.map(toSheetChart)
    const groupB = edition.pools.groups.setB.map(toSheetChart)

    const qualDefault = edition.pools.qualifications.default.map(toSheetChart)
    const qualA = edition.pools.qualifications.setA.map(toSheetChart)
    const qualB = edition.pools.qualifications.setB.map(toSheetChart)

    const finalsDefault = edition.pools.finals.default.map(toSheetChart)
    const upperBracket = edition.pools.finals.upper.map(toSheetChart)
    const lowerBracket = edition.pools.finals.lower.map(toSheetChart)

    const groupStage = edition.splitSets
        ? [...groupA, ...groupB]
        : groupDefault

    const qualifications = edition.splitSets
        ? [...qualA, ...qualB]
        : qualDefault

    const final = edition.splitFinalsBrackets
        ? [...upperBracket, ...lowerBracket]
        : finalsDefault

    return {
        edition: edition.name,
        code: edition.code,
        theme: edition.theme,
        groupStage,
        groupStageSetA: groupA,
        groupStageSetB: groupB,
        qualifications,
        qualificationsSetA: qualA,
        qualificationsSetB: qualB,
        final,
        upperBracket,
        lowerBracket,
        splitSets: edition.splitSets,
        splitFinalsBrackets: edition.splitFinalsBrackets,
        divisions,
    }
}

export async function getUltimateEditionData(
    editionName: string,
    env?: Env,
): Promise<UltimateEditionData | null> {
    const data = await getEditionData(editionName, env)
    if (!data) return null

    const combined = [
        ...data.qualifications,
        ...data.groupStage,
        ...data.final,
    ]

    const seen = new Set<string>()
    const charts: SheetChart[] = []
    for (const chart of combined) {
        const key = `${chart.address}::${chart.name}`
        if (seen.has(key)) continue
        seen.add(key)
        charts.push(chart)
    }

    return {
        edition: data.edition,
        code: data.code,
        theme: data.theme,
        charts,
    }
}

const ultimatePicksKey = (edition: string, handle: string) =>
    `championship/ultimate-picks/${encodeURIComponent(edition.trim().toUpperCase())}/${encodeURIComponent(handle.trim())}.json`

export async function getSavedUltimatePicks(
    edition: string,
    handle: string,
    env?: Env,
): Promise<string[]> {
    const bucket = env?.COMMUNITY_BUCKET ?? null
    if (!bucket) return []
    const obj = await bucket.get(ultimatePicksKey(edition, handle)).catch(() => null)
    if (!obj) return []
    try {
        const parsed = await obj.json()
        return Array.isArray(parsed) ? parsed.map(String) : []
    } catch {
        return []
    }
}

export async function saveUltimatePicks(
    edition: string,
    handle: string,
    picks: string[],
    env?: Env,
): Promise<void> {
    const bucket = env?.COMMUNITY_BUCKET ?? null
    if (!bucket) return
    const cleanPicks = Array.isArray(picks) ? picks.map(String) : []
    await bucket.put(ultimatePicksKey(edition, handle), JSON.stringify(cleanPicks), {
        httpMetadata: { contentType: 'application/json' },
    })
}

const PAGE_SIZE = 20

async function readAssetJson<T>(env: Env, key: string): Promise<T | null> {
    const bucket = env.SONOLUS_ASSETS_BUCKET
    if (!bucket) return null
    const obj = await bucket.get(key).catch(() => null)
    if (!obj) return null
    try {
        return (await obj.json()) as T
    } catch {
        return null
    }
}

export async function getCustomLevels(env: Env): Promise<SheetChart[]> {
    const cached = await readAssetJson<any>(env, 'server/custom-levels/index.json')
    if (Array.isArray(cached)) return cached as SheetChart[]
    if (Array.isArray(cached?.charts)) return cached.charts as SheetChart[]
    return []
}

export async function getCustomLevelPage(
    page: number,
    env: Env,
): Promise<{ charts: SheetChart[]; pageCount: number }> {
    const all = await getCustomLevels(env)
    const pageCount = Math.max(1, Math.ceil(all.length / PAGE_SIZE))
    const safePage = Math.max(0, Math.min(pageCount - 1, page))
    return {
        charts: all.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
        pageCount,
    }
}

export async function getPlaylists(env: Env): Promise<SheetPlaylist[]> {
    const cached = await readAssetJson<any>(env, 'server/playlists-sheet/index.json')
    if (Array.isArray(cached)) return cached as SheetPlaylist[]
    if (Array.isArray(cached?.playlists)) return cached.playlists as SheetPlaylist[]
    return []
}

export async function pickRankedLevel(
    tier: RankedTier,
    env?: Env,
    excludeKeys?: Iterable<string>,
): Promise<SheetChart | null> {
    if (!env) return null
    const tierUpper = String(tier ?? 'master').toUpperCase()
    const cached = await readAssetJson<any>(
        env,
        `ranked-match/${tierUpper}/levels.json`,
    )
    const rawList: any[] = Array.isArray(cached)
        ? cached
        : Array.isArray(cached?.charts)
            ? cached.charts
            : Array.isArray(cached?.levels)
                ? cached.levels
                : []

    const excluded = new Set(excludeKeys ? Array.from(excludeKeys) : [])
    const candidates: SheetChart[] = rawList
        .map((entry: any, idx: number) => {
            const item = entry?.item ?? entry
            if (!item || typeof item !== 'object') return null
            const address = String(item.source ?? entry?.address ?? '').trim()
            const name = String(item.name ?? entry?.name ?? `ranked-${idx}`).trim()
            if (!address || !name) return null
            const rating = Number(item.rating ?? entry?.rating)
            const constant = Number(entry?.constant ?? item.rating)
            return {
                id: String(entry?.id ?? name),
                address,
                name,
                title: typeof item.title === 'string' ? item.title : undefined,
                artists: typeof item.artists === 'string' ? item.artists : undefined,
                author: typeof item.author === 'string' ? item.author : undefined,
                difficulty: typeof entry?.difficulty === 'string' ? entry.difficulty : undefined,
                rating: Number.isFinite(rating) ? rating : undefined,
                constant: Number.isFinite(constant) ? constant : undefined,
                constantSource: entry?.constantSource ?? 'rating',
                noteCount: Number.isFinite(Number(entry?.noteCount))
                    ? Number(entry.noteCount)
                    : undefined,
                coverUrl: typeof entry?.coverUrl === 'string' ? entry.coverUrl : undefined,
            } satisfies SheetChart
        })
        .filter((c): c is SheetChart => c !== null)

    if (!candidates.length) return null

    const filtered = candidates.filter(
        (c) => !excluded.has(`${c.address}::${c.name}`) && !excluded.has(c.id),
    )
    const pool = filtered.length > 0 ? filtered : candidates
    const pickIdx = Math.floor(Math.random() * pool.length)
    return pool[pickIdx] ?? null
}

export async function refreshDailyAssets(
    _env: Env,
    _task:
        | { type: 'prepare' }
        | { type: 'custom' }
        | { type: 'official'; tier: RankedTier },
): Promise<{ updated: number; errors: string[] }> {
    return { updated: 0, errors: [] }
}