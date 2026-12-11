import type { Env } from './types.ts'

export type ChampionshipPhase = 'spotlight' | 'qualification' | 'group' | 'finals'

export type PhasePeriod = {
    startsAt: string
    endsAt: string
}

export type ChampionshipChart = {
    id: string
    url: string
    title: string
    jacketUrl: string
    alternateUrls?: string[]
}

export type ChampionshipChartSets = {
    enabled: boolean
    A: ChampionshipChart[]
    B: ChampionshipChart[]
}

export type ChampionshipGroup = {
    id: string
    name: string
    set: 'A' | 'B'
    period: PhasePeriod
}

export type ChampionshipResult = {
    id: string
    phase: ChampionshipPhase
    label: string
    value: string
    note: string
    updatedAt: string
}

export type ChampionshipParticipant = {
    handle: string
    displayName: string
    groupId: string
    skill: number | null
    results: ChampionshipResult[]
    qualificationScores: { chartId: string; performance: number; great: number; good: number; miss: number; combo: number }[]
    finalsBracket: 'upper' | 'lower' | ''
}

export type ChampionshipEdition = {
    code: string
    name: string
    theme: string
    active: boolean
    createdAt: string
    updatedAt: string
    periods: {
        spotlight: PhasePeriod
        qualification: PhasePeriod
        groupPhase: PhasePeriod
        groups: Record<string, PhasePeriod>
        finals: PhasePeriod
    }
    qualification: ChampionshipChartSets
    groupStage: ChampionshipChartSets
    finalsCharts: {
        separateBrackets: boolean
        standard: ChampionshipChart[]
        upper: ChampionshipChart[]
        lower: ChampionshipChart[]
    }
    groups: ChampionshipGroup[]
    participants: ChampionshipParticipant[]
}

export type ChampionshipStore = {
    version: 1
    updatedAt: string
    editions: ChampionshipEdition[]
}

export const CHAMPIONSHIP_STORE_KEY = 'championship/editions.json'

const EMPTY_PERIOD = (): PhasePeriod => ({ startsAt: '', endsAt: '' })
const EMPTY_SETS = (): ChampionshipChartSets => ({
    enabled: false,
    A: [],
    B: [],
})

const cleanText = (value: unknown, max = 160): string =>
    String(value ?? '').trim().slice(0, max)

const cleanPeriod = (value: unknown): PhasePeriod => {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}

    return {
        startsAt: cleanText(raw.startsAt, 40),
        endsAt: cleanText(raw.endsAt, 40),
    }
}

const cleanChart = (value: unknown, index: number, maxAlternateUrls = 0): ChampionshipChart | null => {
    if (!value || typeof value !== 'object') return null
    const raw = value as Record<string, unknown>
    const url = cleanText(raw.url, 1000)
    if (url) {
        try {
            const parsed = new URL(url.replace(/^sonolus:\/\//i, 'https://'))
            if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
        } catch { return null }
    }
    const alternateUrls = Array.isArray(raw.alternateUrls) ? raw.alternateUrls.slice(0, maxAlternateUrls).map(value => cleanText(value, 1000)) : []
    return { id: cleanText(raw.id, 48) || `chart-${index + 1}`, url, title: cleanText(raw.title, 120), jacketUrl: cleanText(raw.jacketUrl, 1000), ...(alternateUrls.some(Boolean) ? { alternateUrls } : {}) }
}
const cleanCharts = (value: unknown, max = 12, maxAlternateUrls = 0): ChampionshipChart[] =>
    Array.isArray(value)
        ? Array.from({ length: Math.min(value.length, max) }, (_, index) =>
            cleanChart(value[index], index, maxAlternateUrls) ?? {
                id: `chart-${index + 1}`,
                url: '',
                title: '',
                jacketUrl: '',
            },
        )
        : []
const cleanSets = (value: unknown, maxCharts = 6, maxAlternateUrls = 0): ChampionshipChartSets => {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}

    return {
        enabled: raw.enabled === true,
        A: cleanCharts(raw.A, maxCharts, maxAlternateUrls),
        B: cleanCharts(raw.B, maxCharts, maxAlternateUrls),
    }
}

const cleanResults = (value: unknown): ChampionshipResult[] => {
    if (!Array.isArray(value)) return []

    return value.flatMap((entry, index) => {
        if (!entry || typeof entry !== 'object') return []
        const raw = entry as Record<string, unknown>
        const phase = String(raw.phase ?? '')
        if (!['spotlight', 'qualification', 'group', 'finals'].includes(phase)) return []

        return [{
            id: cleanText(raw.id, 48) || `result-${index + 1}`,
            phase: phase as ChampionshipPhase,
            label: cleanText(raw.label, 80),
            value: cleanText(raw.value, 500),
            note: cleanText(raw.note, 500),
            updatedAt: cleanText(raw.updatedAt, 40),
        }]
    }).slice(0, 200)
}

const cleanParticipant = (value: unknown): ChampionshipParticipant | null => {
    if (!value || typeof value !== 'object') return null

    const raw = value as Record<string, unknown>
    const handle = cleanText(raw.handle, 24)
    if (!/^[0-9]{1,24}$/.test(handle)) return null

    const skillValue = raw.skill
    const skill = skillValue === null || skillValue === undefined || skillValue === ''
        ? null
        : Number(skillValue)

    return {
        handle,
        displayName: cleanText(raw.displayName, 48),
        groupId: cleanText(raw.groupId, 32),
        finalsBracket: raw.finalsBracket === 'upper' || raw.finalsBracket === 'lower' ? raw.finalsBracket : '',
        skill: skill !== null && Number.isFinite(skill) && skill >= 0
            ? Math.min(skill, 100000)
            : null,
        results: cleanResults(raw.results),
        qualificationScores: Array.isArray(raw.qualificationScores) ? raw.qualificationScores.flatMap((entry) => { if (!entry || typeof entry !== 'object') return []; const score = entry as Record<string, unknown>; const count = (key: string) => { const n = Number(score[key] ?? 0); return Number.isFinite(n) ? Math.max(0, Math.min(1000000, Math.floor(n))) : 0 }; const performance = Number(score.performance ?? 0); return [{ chartId: cleanText(score.chartId, 1000), performance: Number.isFinite(performance) ? Math.max(0, Math.min(100000, performance)) : 0, great: count('great'), good: count('good'), miss: count('miss'), combo: count('combo') }]; }).slice(0, 24) : [],
    }
}

const cleanGroup = (value: unknown, index: number): ChampionshipGroup | null => {
    if (!value || typeof value !== 'object') return null

    const raw = value as Record<string, unknown>
    const id = cleanText(raw.id, 32) || `group-${index + 1}`

    return {
        id,
        name: cleanText(raw.name, 48) || id,
        set: raw.set === 'B' ? 'B' : 'A',
        period: cleanPeriod(raw.period),
    }
}

export function normalizeChampionshipEdition(value: unknown): ChampionshipEdition | null {
    if (!value || typeof value !== 'object') return null

    const raw = value as Record<string, unknown>
    const code = cleanText(raw.code, 8).toUpperCase()
    const name = cleanText(raw.name, 80)

    if (!/^[A-Z][A-Z0-9]{1,7}$/.test(code) || !name) return null

    const periodsRaw = raw.periods && typeof raw.periods === 'object'
        ? raw.periods as Record<string, unknown>
        : {}
    const groupPeriodsRaw = periodsRaw.groups && typeof periodsRaw.groups === 'object'
        ? periodsRaw.groups as Record<string, unknown>
        : {}
    const groupsRaw = Array.isArray(raw.groups) ? raw.groups : []
    const participantsRaw = Array.isArray(raw.participants) ? raw.participants : []
    const finalsRaw = raw.finalsCharts && typeof raw.finalsCharts === 'object'
        ? raw.finalsCharts as Record<string, unknown>
        : {}

    const groups = groupsRaw
        .map(cleanGroup)
        .filter((group): group is ChampionshipGroup => group !== null)
        .slice(0, 64)

    const groupPeriods: Record<string, PhasePeriod> = {}
    for (const [key, period] of Object.entries(groupPeriodsRaw)) {
        const cleanKey = cleanText(key, 32)
        if (cleanKey) groupPeriods[cleanKey] = cleanPeriod(period)
    }
    for (const group of groups) {
        if (!groupPeriods[group.id]) groupPeriods[group.id] = group.period
    }

    const participants = participantsRaw
        .map(cleanParticipant)
        .filter((participant): participant is ChampionshipParticipant => participant !== null)
        .slice(0, 1000)

    const createdAt = cleanText(raw.createdAt, 40) || new Date().toISOString()
    const updatedAt = cleanText(raw.updatedAt, 40) || createdAt

    return {
        code,
        name,
        theme: cleanText(raw.theme, 120),
        active: raw.active !== false,
        createdAt,
        updatedAt,
        periods: {
            spotlight: cleanPeriod(periodsRaw.spotlight),
            qualification: cleanPeriod(periodsRaw.qualification),
            groupPhase: cleanPeriod(periodsRaw.groupPhase),
            groups: groupPeriods,
            finals: (() => { const period = cleanPeriod(periodsRaw.finals); if (!period.endsAt && period.startsAt) { const start = Date.parse(period.startsAt); if (Number.isFinite(start)) period.endsAt = new Date(start + 30 * 60_000).toISOString() } return period })(),
        },
        qualification: cleanSets(raw.qualification, 6, 2),
        groupStage: cleanSets(raw.groupStage, 6, 0),
        finalsCharts: {
            separateBrackets: finalsRaw.separateBrackets === true,
            standard: cleanCharts(finalsRaw.standard, 4),
            upper: cleanCharts(finalsRaw.upper, 4),
            lower: cleanCharts(finalsRaw.lower, 4),
        },
        groups,
        participants,
    }
}

export function normalizeChampionshipStore(value: unknown): ChampionshipStore {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}
    const editionsRaw = Array.isArray(raw.editions) ? raw.editions : []
    const editions: ChampionshipEdition[] = []
    const codes = new Set<string>()

    for (const entry of editionsRaw) {
        const edition = normalizeChampionshipEdition(entry)
        if (!edition || codes.has(edition.code)) continue
        codes.add(edition.code)
        editions.push(edition)
    }

    return {
        version: 1,
        updatedAt: cleanText(raw.updatedAt, 40) || new Date(0).toISOString(),
        editions: editions.slice(0, 100),
    }
}

export function editionCodeFromName(name: string): string | null {
    const match = /^(WINTER|SPRING|SUMMER|FALL|AUTUMN)\s+(20\d{2})$/i.exec(name.trim())
    if (!match) return null

    const prefix: Record<string, string> = {
        WINTER: 'W',
        SPRING: 'S',
        SUMMER: 'U',
        FALL: 'F',
        AUTUMN: 'F',
    }

    return `${prefix[match[1]!.toUpperCase()]}${match[2]!.slice(-2)}`
}

export function editionNameFromCode(code: string): string {
    const match = /^([WSUF])(\d{2})$/i.exec(code.trim())
    if (!match) return code.trim().toUpperCase()

    const name: Record<string, string> = {
        W: 'WINTER',
        S: 'SPRING',
        U: 'SUMMER',
        F: 'FALL',
    }

    return `${name[match[1]!.toUpperCase()]} 20${match[2]}`
}

export async function readChampionshipStore(env: Env): Promise<ChampionshipStore> {
    const bucket = env.COMMUNITY_BUCKET
    if (!bucket) return normalizeChampionshipStore(null)

    const object = await bucket.get(CHAMPIONSHIP_STORE_KEY)
    if (!object) return normalizeChampionshipStore(null)

    try {
        return normalizeChampionshipStore(await object.json<unknown>())
    } catch (error) {
        console.error('[Championship] Could not read edition store:', error)
        return normalizeChampionshipStore(null)
    }
}

export async function writeChampionshipStore(
    env: Env,
    value: unknown,
): Promise<ChampionshipStore> {
    const bucket = env.COMMUNITY_BUCKET
    if (!bucket) throw new Error('COMMUNITY_BUCKET is not configured.')

    const store = normalizeChampionshipStore(value)
    store.updatedAt = new Date().toISOString()

    await bucket.put(CHAMPIONSHIP_STORE_KEY, JSON.stringify(store), {
        httpMetadata: { contentType: 'application/json' },
    })

    return store
}

export async function readChampionshipEditions(env: Env): Promise<ChampionshipEdition[]> {
    return (await readChampionshipStore(env)).editions
}
