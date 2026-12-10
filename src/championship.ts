import type { ChampionshipPeriod, ChampionshipResult, Env } from './types.ts'

export type ChampionshipChart = {
    slot: string
    url: string
    title?: string
    playLevel?: number | null
    constant?: number | null
}

export type ChampionshipGroup = {
    id: string
    name: string
    set?: 'A' | 'B' | ''
}

export type ChampionshipParticipant = {
    handle: string
    displayName: string
    group: string
    set: 'A' | 'B' | ''
    skill: number | null
    results: ChampionshipResult[]
}

export type ChampionshipSettings = {
    setsEnabled: boolean
    bracketEnabled: boolean
}

export type ChampionshipPeriods = {
    spotlight: ChampionshipPeriod
    qualification: ChampionshipPeriod
    groups: ({ groupId: string } & ChampionshipPeriod)[]
    finals: ChampionshipPeriod
}

export type ChampionshipCharts = {
    qualification: {
        A: ChampionshipChart[]
        B: ChampionshipChart[]
    }
    group: {
        A: ChampionshipChart[]
        B: ChampionshipChart[]
    }
    final: {
        standard: ChampionshipChart[]
        upper: ChampionshipChart[]
        lower: ChampionshipChart[]
    }
}

export type ChampionshipEdition = {
    id: string
    code: string
    name: string
    theme: string
    status: 'upcoming' | 'active' | 'completed'
    settings: ChampionshipSettings
    charts: ChampionshipCharts
    groups: ChampionshipGroup[]
    periods: ChampionshipPeriods
    participants: ChampionshipParticipant[]
    updatedAt: number
}

const EDITIONS_KEY = 'championship/editions.json'

function bucketOf(env: Pick<Env, 'COMMUNITY_BUCKET'>): R2Bucket | null {
    return env.COMMUNITY_BUCKET ?? null
}

function cleanStr(v: unknown, max = 200): string {
    return String(v ?? '').trim().slice(0, max)
}

function cleanNum(v: unknown): number | null {
    if (v === null || v === undefined || v === '') return null
    const n = Number(v)
    return Number.isFinite(n) ? n : null
}

function normalizePeriod(raw: any): ChampionshipPeriod {
    const start = cleanNum(raw?.start)
    const end = cleanNum(raw?.end)
    return {
        start: start !== null && start > 0 ? Math.trunc(start) : null,
        end: end !== null && end > 0 ? Math.trunc(end) : null,
    }
}

function normalizeChartList(raw: unknown, slots: string[]): ChampionshipChart[] {
    const arr = Array.isArray(raw) ? raw : []
    return slots.map((slot, idx) => {
        const found =
            arr.find((c: any) => cleanStr(c?.slot, 16).toUpperCase() === slot.toUpperCase()) ??
            arr[idx] ??
            {}
        return {
            slot,
            url: cleanStr(found?.url, 400),
            title: cleanStr(found?.title, 140),
            playLevel: cleanNum(found?.playLevel),
            constant: cleanNum(found?.constant),
        }
    })
}

function buildDefaultCharts(settings: ChampionshipSettings, existing?: any): ChampionshipCharts {
    const qualSlots = ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6']
    const groupSlots = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6']
    const finalSlots = ['F1', 'F2', 'F3', 'F4']

    return {
        qualification: {
            A: normalizeChartList(existing?.qualification?.A, qualSlots),
            B: settings.setsEnabled ? normalizeChartList(existing?.qualification?.B, qualSlots) : [],
        },
        group: {
            A: normalizeChartList(existing?.group?.A, groupSlots),
            B: settings.setsEnabled ? normalizeChartList(existing?.group?.B, groupSlots) : [],
        },
        final: {
            standard: !settings.bracketEnabled
                ? normalizeChartList(existing?.final?.standard, finalSlots)
                : [],
            upper: settings.bracketEnabled
                ? normalizeChartList(existing?.final?.upper, finalSlots)
                : [],
            lower: settings.bracketEnabled
                ? normalizeChartList(existing?.final?.lower, finalSlots)
                : [],
        },
    }
}

function normalizeResults(raw: unknown): ChampionshipResult[] {
    if (!Array.isArray(raw)) return []
    const validPhases = new Set(['spotlight', 'qualification', 'group', 'final'])
    return raw
        .filter((r) => r && typeof r === 'object')
        .map((r: any) => {
            const phaseRaw = cleanStr(r.phase, 24).toLowerCase()
            const phase = (validPhases.has(phaseRaw) ? phaseRaw : 'qualification') as ChampionshipResult['phase']
            return {
                phase,
                chartUrl: cleanStr(r.chartUrl, 400),
                score: cleanNum(r.score),
                placement: cleanNum(r.placement),
                note: cleanStr(r.note, 240),
                updatedAt: cleanNum(r.updatedAt) ?? Date.now(),
            }
        })
}

export function normalizeParticipants(
    raw: unknown,
    setsEnabled: boolean,
): ChampionshipParticipant[] {
    if (!Array.isArray(raw)) return []
    const seen = new Set<string>()
    const out: ChampionshipParticipant[] = []

    for (const item of raw) {
        if (!item || typeof item !== 'object') continue
        const obj = item as Record<string, unknown>
        const handle = cleanStr(obj.handle, 24)
        if (!handle || !/^\d+$/.test(handle) || seen.has(handle)) continue
        seen.add(handle)

        const rawSet = cleanStr(obj.set, 4).toUpperCase()
        const set: 'A' | 'B' | '' = setsEnabled
            ? rawSet === 'B'
                ? 'B'
                : 'A'
            : ''

        out.push({
            handle,
            displayName: cleanStr(obj.displayName, 80),
            group: cleanStr(obj.group, 32),
            set,
            skill: cleanNum(obj.skill),
            results: normalizeResults(obj.results),
        })
    }

    return out
}

export function normalizeEdition(raw: any, fallbackCode?: string): ChampionshipEdition {
    const code = cleanStr(raw?.code || fallbackCode, 16).toUpperCase()
    if (!code || !/^[A-Z0-9_-]+$/.test(code)) {
        throw new Error('Edition code is required (letters/numbers only, e.g. W27).')
    }

    const name = cleanStr(raw?.name, 80) || code
    const theme = cleanStr(raw?.theme, 160)
    const statusRaw = cleanStr(raw?.status, 20).toLowerCase()
    const status: ChampionshipEdition['status'] =
        statusRaw === 'upcoming' || statusRaw === 'completed' ? statusRaw : 'active'

    const settings: ChampionshipSettings = {
        setsEnabled: Boolean(raw?.settings?.setsEnabled),
        bracketEnabled: Boolean(raw?.settings?.bracketEnabled),
    }

    const groupsRaw = Array.isArray(raw?.groups) ? raw.groups : []
    const groups: ChampionshipGroup[] = groupsRaw
        .filter((g: any) => g && typeof g === 'object')
        .map((g: any, i: number) => {
            const id = cleanStr(g.id || `G${i + 1}`, 16).toUpperCase()
            const gName = cleanStr(g.name || `Group ${i + 1}`, 48)
            const rawSet = cleanStr(g.set, 4).toUpperCase()
            const set: 'A' | 'B' | '' = settings.setsEnabled
                ? rawSet === 'B'
                    ? 'B'
                    : 'A'
                : ''
            return { id, name: gName, set }
        })

    const groupPeriodsRaw = Array.isArray(raw?.periods?.groups) ? raw.periods.groups : []
    const periods: ChampionshipPeriods = {
        spotlight: normalizePeriod(raw?.periods?.spotlight),
        qualification: normalizePeriod(raw?.periods?.qualification),
        groups: groups.map((g) => {
            const found = groupPeriodsRaw.find(
                (gp: any) => cleanStr(gp?.groupId, 16).toUpperCase() === g.id,
            )
            return {
                groupId: g.id,
                ...normalizePeriod(found),
            }
        }),
        finals: normalizePeriod(raw?.periods?.finals),
    }

    return {
        id: cleanStr(raw?.id, 32) || code.toLowerCase(),
        code,
        name,
        theme,
        status,
        settings,
        charts: buildDefaultCharts(settings, raw?.charts),
        groups,
        periods,
        participants: normalizeParticipants(raw?.participants, settings.setsEnabled),
        updatedAt: Date.now(),
    }
}

export function computeCurrentPhase(
    ed: ChampionshipEdition,
    now = Date.now(),
): 'upcoming' | 'spotlight' | 'qualification' | 'group' | 'final' | 'completed' {
    if (ed.status === 'completed') return 'completed'

    const inPeriod = (p?: ChampionshipPeriod | null) => {
        if (!p) return false
        if (p.start && p.end) return now >= p.start && now <= p.end
        if (p.start && !p.end) return now >= p.start
        if (!p.start && p.end) return now <= p.end
        return false
    }

    if (inPeriod(ed.periods.finals)) return 'final'
    if (ed.periods.groups.some((g) => inPeriod(g))) return 'group'
    if (inPeriod(ed.periods.qualification)) return 'qualification'
    if (inPeriod(ed.periods.spotlight)) return 'spotlight'

    if (ed.status === 'upcoming') return 'upcoming'
    return 'qualification'
}

export async function listChampionshipEditions(
    env: Pick<Env, 'COMMUNITY_BUCKET'>,
): Promise<ChampionshipEdition[]> {
    const bucket = bucketOf(env)
    if (!bucket) return []

    const obj = await bucket.get(EDITIONS_KEY).catch(() => null)
    if (!obj) return []

    try {
        const parsed = await obj.json()
        if (!Array.isArray(parsed)) return []
        return parsed.map((item) => normalizeEdition(item))
    } catch {
        return []
    }
}

async function writeEditions(
    env: Pick<Env, 'COMMUNITY_BUCKET'>,
    editions: ChampionshipEdition[],
): Promise<void> {
    const bucket = bucketOf(env)
    if (!bucket) throw new Error('Community storage is unavailable.')
    await bucket.put(EDITIONS_KEY, JSON.stringify(editions), {
        httpMetadata: { contentType: 'application/json' },
    })
}

export async function getChampionshipEditionByCode(
    env: Pick<Env, 'COMMUNITY_BUCKET'>,
    codeOrName: string,
): Promise<ChampionshipEdition | null> {
    const query = cleanStr(codeOrName, 80).toUpperCase()
    if (!query) return null
    const editions = await listChampionshipEditions(env)
    return (
        editions.find(
            (e) =>
                e.code.toUpperCase() === query ||
                e.name.toUpperCase() === query ||
                e.id.toUpperCase() === query,
        ) ?? null
    )
}

export async function saveChampionshipEdition(
    env: Pick<Env, 'COMMUNITY_BUCKET'>,
    raw: any,
    existingCode?: string,
): Promise<ChampionshipEdition> {
    const editions = await listChampionshipEditions(env)
    const normalized = normalizeEdition(raw, existingCode)
    const targetCode = (existingCode || normalized.code).toUpperCase()

    const dup = editions.find(
        (e) => e.code.toUpperCase() === normalized.code && e.code.toUpperCase() !== targetCode,
    )
    if (dup) {
        throw new Error(`An edition with code ${normalized.code} already exists.`)
    }

    const idx = editions.findIndex((e) => e.code.toUpperCase() === targetCode)
    if (idx >= 0) {
        const prev = editions[idx]!
        const merged: ChampionshipEdition = {
            ...normalized,
            participants:
                Array.isArray(raw?.participants)
                    ? normalized.participants
                    : normalizeParticipants(prev.participants, normalized.settings.setsEnabled),
        }
        editions[idx] = merged
        await writeEditions(env, editions)
        return merged
    }

    editions.unshift(normalized)
    await writeEditions(env, editions)
    return normalized
}

export async function deleteChampionshipEdition(
    env: Pick<Env, 'COMMUNITY_BUCKET'>,
    code: string,
): Promise<boolean> {
    const target = cleanStr(code, 16).toUpperCase()
    if (!target) return false
    const editions = await listChampionshipEditions(env)
    const next = editions.filter((e) => e.code.toUpperCase() !== target)
    if (next.length === editions.length) return false
    await writeEditions(env, next)
    return true
}

export async function updateEditionParticipants(
    env: Pick<Env, 'COMMUNITY_BUCKET'>,
    code: string,
    participantsRaw: unknown,
): Promise<ChampionshipEdition | null> {
    const target = cleanStr(code, 16).toUpperCase()
    const editions = await listChampionshipEditions(env)
    const idx = editions.findIndex((e) => e.code.toUpperCase() === target)
    if (idx < 0) return null

    const ed = editions[idx]!
    ed.participants = normalizeParticipants(participantsRaw, ed.settings.setsEnabled)
    ed.updatedAt = Date.now()
    editions[idx] = ed
    await writeEditions(env, editions)
    return ed
}

export async function updateParticipantResults(
    env: Pick<Env, 'COMMUNITY_BUCKET'>,
    code: string,
    handle: string,
    resultsRaw: unknown,
): Promise<ChampionshipEdition | null> {
    const target = cleanStr(code, 16).toUpperCase()
    const cleanHandle = cleanStr(handle, 24)
    const editions = await listChampionshipEditions(env)
    const idx = editions.findIndex((e) => e.code.toUpperCase() === target)
    if (idx < 0) return null

    const ed = editions[idx]!
    const pIdx = ed.participants.findIndex((p) => p.handle === cleanHandle)
    if (pIdx < 0) {
        throw new Error('Participant not found in this edition.')
    }

    ed.participants[pIdx]!.results = normalizeResults(resultsRaw)
    ed.updatedAt = Date.now()
    editions[idx] = ed
    await writeEditions(env, editions)
    return ed
}