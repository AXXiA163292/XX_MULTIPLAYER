import { chartFromUrl, stripTrailingSlash, type EditionData, type SheetChart, type UltimateEditionData, type UltimatePicks, type UltimateSeason } from './sheets.ts'
import type { ChampionshipPeriod, ChampionshipResult, DirectoryUser, Env } from './types.ts'

export type ChampionshipGroup = {
    id: string
    name: string
    set: 'A' | 'B' | ''
}

export type ChampionshipGroupPeriod = {
    group: string
    start: number | null
    end: number | null
}

export type ChampionshipParticipant = {
    handle: string
    displayName: string
    group: string
    set: 'A' | 'B' | ''
    skill: number | null
    results: ChampionshipResult[]
}

export type ChampionshipPhaseKey =
    | 'spotlight'
    | 'qualification'
    | 'group'
    | 'final'

export type ChampionshipEdition = {
    id: string
    code: string
    name: string
    theme: string
    createdAt: number
    updatedAt: number
    status: 'draft' | 'active' | 'completed'
    phaseOverride?: ChampionshipPhaseKey | ''

    settings: {
        setsEnabled: boolean
        bracketEnabled: boolean
    }

    charts: {
        qualification: {
            A: string[]
            B: string[]
        }
        group: {
            A: string[]
            B: string[]
        }
        final: {
            standard: string[]
            upper: string[]
            lower: string[]
        }
    }

    groups: ChampionshipGroup[]

    periods: {
        spotlight: ChampionshipPeriod
        qualification: ChampionshipPeriod
        groups: ChampionshipGroupPeriod[]
        finals: ChampionshipPeriod
    }

    participants: ChampionshipParticipant[]
}

export type ChampionshipResultsFile = {
    code: string
    updatedAt: number
    participants: Record<string, {
        handle: string
        displayName: string
        group: string
        set: 'A' | 'B' | ''
        skill: number | null
        results: ChampionshipResult[]
    }>
}

const EDITIONS_KEY = 'championship/editions.json'
const USERS_KEY = 'championship/users.json'
const resultsKey = (code: string) => `championship/results/${code.toUpperCase()}.json`
const ultimatePicksKey = (code: string) =>
    `ultimate-editions/${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}/picks.json`

function bucketOf(env?: Env): R2Bucket | null {
    return env?.COMMUNITY_BUCKET ?? env?.SONOLUS_ASSETS_BUCKET ?? null
}

export function normalizeEditionCode(value: unknown): string {
    const raw = String(value ?? '').trim().toUpperCase()
    if (!raw) return ''

    const seasonalMatch = raw.match(/^(WINTER|SPRING|SUMMER|FALL)\s+(\d{4})$/)
    if (seasonalMatch) {
        const prefix = { WINTER: 'W', SPRING: 'S', SUMMER: 'U', FALL: 'F' }[seasonalMatch[1]!]!
        return `${prefix}${seasonalMatch[2]!.slice(-2)}`
    }

    const ultimateMatch = raw.match(/^ULTIMATE\s+(\d{4})$/)
    if (ultimateMatch) {
        return `U${ultimateMatch[1]!.slice(-2)}`
    }

    return raw.replace(/[^A-Z0-9_-]/g, '').slice(0, 16)
}

export function isValidChartUrl(rawInput: string): boolean {
    const clean = stripTrailingSlash(String(rawInput ?? '').trim())
    if (!clean) return false

    try {
        let candidate = clean
        if (candidate.startsWith('sonolus://')) {
            candidate = candidate.replace(/^sonolus:\/\//i, 'https://')
        } else if (!/^https?:\/\//i.test(candidate)) {
            candidate = `https://${candidate}`
        }

        const parsed = new URL(candidate)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
    } catch {
        return false
    }
}

function normalizeUrlArray(value: unknown, expectedCount: number, requireNonEmpty: boolean): string[] {
    const arr = Array.isArray(value) ? value.map(v => String(v ?? '').trim()) : []
    const out: string[] = []

    for (let i = 0; i < expectedCount; i++) {
        const entry = arr[i] ?? ''
        if (requireNonEmpty && (!entry || !isValidChartUrl(entry))) {
            throw new Error(`Chart #${i + 1} requires a valid URL.`)
        }
        if (entry && !isValidChartUrl(entry)) {
            throw new Error(`Chart #${i + 1} has an invalid URL.`)
        }
        out.push(entry)
    }

    return out
}

function normalizePeriod(value: unknown): ChampionshipPeriod {
    const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {}
    const start = raw.start === null || raw.start === undefined || raw.start === ''
        ? null
        : Number(raw.start)
    const end = raw.end === null || raw.end === undefined || raw.end === ''
        ? null
        : Number(raw.end)

    return {
        start: start !== null && Number.isFinite(start) ? start : null,
        end: end !== null && Number.isFinite(end) ? end : null,
    }
}

export function normalizeChampionshipResult(value: unknown): ChampionshipResult | null {
    if (!value || typeof value !== 'object') return null
    const raw = value as Record<string, unknown>
    const phaseRaw = String(raw.phase ?? 'qualification').trim().toLowerCase()
    const phase: ChampionshipResult['phase'] =
        phaseRaw === 'spotlight' || phaseRaw === 'qualification' || phaseRaw === 'group' || phaseRaw === 'final'
            ? phaseRaw
            : 'qualification'

    const chartUrl = String(raw.chartUrl ?? '').trim().slice(0, 500)
    const score = raw.score === null || raw.score === undefined || raw.score === ''
        ? null
        : Number(raw.score)
    const placement = raw.placement === null || raw.placement === undefined || raw.placement === ''
        ? null
        : Number(raw.placement)
    const note = String(raw.note ?? '').trim().slice(0, 300)
    const updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : Date.now()

    return {
        phase,
        chartUrl,
        score: score !== null && Number.isFinite(score) ? score : null,
        placement: placement !== null && Number.isFinite(placement) ? Math.max(1, Math.round(placement)) : null,
        note,
        updatedAt,
    }
}

export function normalizeChampionshipParticipant(
    value: unknown,
    setsEnabled: boolean,
    groups: ChampionshipGroup[],
): ChampionshipParticipant | null {
    if (!value || typeof value !== 'object') return null
    const raw = value as Record<string, unknown>
    const handle = String(raw.handle ?? '').trim()
    if (!handle || !/^[0-9]+$/.test(handle)) return null

    const groupId = String(raw.group ?? '').trim()
    const matchedGroup = groups.find(g => g.id === groupId || g.name === groupId)
    const resolvedGroup = matchedGroup ? matchedGroup.id : groupId

    const rawSet = String(raw.set ?? '').trim().toUpperCase()
    const set: 'A' | 'B' | '' = !setsEnabled
        ? ''
        : (rawSet === 'A' || rawSet === 'B'
            ? rawSet
            : (matchedGroup?.set === 'A' || matchedGroup?.set === 'B' ? matchedGroup.set : ''))

    const displayName = String(raw.displayName ?? '').trim().slice(0, 64)
    const skillRaw = raw.skill
    const skill = skillRaw === null || skillRaw === undefined || skillRaw === ''
        ? null
        : Number(skillRaw)

    const results = Array.isArray(raw.results)
        ? raw.results.map(normalizeChampionshipResult).filter((r): r is ChampionshipResult => r !== null)
        : []

    return {
        handle,
        displayName,
        group: resolvedGroup,
        set,
        skill: skill !== null && Number.isFinite(skill) ? skill : null,
        results,
    }
}

export function buildDefaultEdition(partial?: Partial<ChampionshipEdition>): ChampionshipEdition {
    const now = Date.now()
    const code = normalizeEditionCode(partial?.code ?? 'W27') || 'W27'
    const setsEnabled = partial?.settings?.setsEnabled === true
    const bracketEnabled = partial?.settings?.bracketEnabled === true

    const groups: ChampionshipGroup[] = Array.isArray(partial?.groups) && partial.groups.length > 0
        ? partial.groups.map((g, i) => ({
            id: String(g.id ?? `G${i + 1}`).trim() || `G${i + 1}`,
            name: String(g.name ?? `Group ${i + 1}`).trim() || `Group ${i + 1}`,
            set: !setsEnabled ? '' : (g.set === 'A' || g.set === 'B' ? g.set : 'A'),
        }))
        : [
            { id: 'G1', name: 'Group 1', set: setsEnabled ? 'A' : '' },
            { id: 'G2', name: 'Group 2', set: setsEnabled ? 'B' : '' },
        ]

    const periods = {
        spotlight: normalizePeriod(partial?.periods?.spotlight),
        qualification: normalizePeriod(partial?.periods?.qualification),
        groups: groups.map(g => {
            const existing = Array.isArray(partial?.periods?.groups)
                ? partial.periods.groups.find(gp => gp.group === g.id || gp.group === g.name)
                : null
            return {
                group: g.id,
                start: existing?.start ?? null,
                end: existing?.end ?? null,
            }
        }),
        finals: normalizePeriod(partial?.periods?.finals),
    }

    const participants = Array.isArray(partial?.participants)
        ? partial.participants
            .map(p => normalizeChampionshipParticipant(p, setsEnabled, groups))
            .filter((p): p is ChampionshipParticipant => p !== null)
        : []

    return {
        id: String(partial?.id ?? `ed_${code.toLowerCase()}_${now}`),
        code,
        name: String(partial?.name ?? 'WINTER 2027').trim() || code,
        theme: String(partial?.theme ?? '').trim(),
        createdAt: Number.isFinite(Number(partial?.createdAt)) ? Number(partial?.createdAt) : now,
        updatedAt: now,
        status: partial?.status === 'active' || partial?.status === 'completed' ? partial.status : 'draft',
        phaseOverride: partial?.phaseOverride === 'spotlight' ||
            partial?.phaseOverride === 'qualification' ||
            partial?.phaseOverride === 'group' ||
            partial?.phaseOverride === 'final'
            ? partial.phaseOverride
            : '',
        settings: {
            setsEnabled,
            bracketEnabled,
        },
        charts: {
            qualification: {
                A: normalizeUrlArray(partial?.charts?.qualification?.A, 6, false),
                B: normalizeUrlArray(partial?.charts?.qualification?.B, 6, false),
            },
            group: {
                A: normalizeUrlArray(partial?.charts?.group?.A, 6, false),
                B: normalizeUrlArray(partial?.charts?.group?.B, 6, false),
            },
            final: {
                standard: normalizeUrlArray(partial?.charts?.final?.standard, 4, false),
                upper: normalizeUrlArray(partial?.charts?.final?.upper, 4, false),
                lower: normalizeUrlArray(partial?.charts?.final?.lower, 4, false),
            },
        },
        groups,
        periods,
        participants,
    }
}

export function validateAndNormalizeEditionPayload(
    input: unknown,
    existing?: ChampionshipEdition,
): ChampionshipEdition {
    if (!input || typeof input !== 'object') {
        throw new Error('Invalid edition payload.')
    }

    const raw = input as Record<string, unknown>
    const code = normalizeEditionCode(raw.code ?? existing?.code)
    if (!code) {
        throw new Error('Edition code is required.')
    }

    const name = String(raw.name ?? existing?.name ?? '').trim()
    if (!name) {
        throw new Error('Edition name is required.')
    }

    const theme = String(raw.theme ?? existing?.theme ?? '').trim()
    const statusRaw = String(raw.status ?? existing?.status ?? 'draft').trim().toLowerCase()
    const status: ChampionshipEdition['status'] =
        statusRaw === 'active' || statusRaw === 'completed' || statusRaw === 'draft'
            ? statusRaw
            : 'draft'

    const phaseOverrideRaw = String(raw.phaseOverride ?? existing?.phaseOverride ?? '').trim().toLowerCase()
    const phaseOverride: ChampionshipPhaseKey | '' =
        phaseOverrideRaw === 'spotlight' || phaseOverrideRaw === 'qualification' || phaseOverrideRaw === 'group' || phaseOverrideRaw === 'final'
            ? phaseOverrideRaw
            : ''

    const settingsRaw = raw.settings && typeof raw.settings === 'object'
        ? raw.settings as Record<string, unknown>
        : {}
    const setsEnabled = typeof settingsRaw.setsEnabled === 'boolean'
        ? settingsRaw.setsEnabled
        : (existing?.settings.setsEnabled ?? false)
    const bracketEnabled = typeof settingsRaw.bracketEnabled === 'boolean'
        ? settingsRaw.bracketEnabled
        : (existing?.settings.bracketEnabled ?? false)

    const requireNonEmpty = status !== 'draft'
    const chartsRaw = raw.charts && typeof raw.charts === 'object'
        ? raw.charts as Record<string, any>
        : {}

    const qualificationA = normalizeUrlArray(
        chartsRaw.qualification?.A ?? existing?.charts.qualification.A,
        6,
        requireNonEmpty,
    )
    const qualificationB = normalizeUrlArray(
        chartsRaw.qualification?.B ?? existing?.charts.qualification.B,
        6,
        requireNonEmpty && setsEnabled,
    )

    const groupA = normalizeUrlArray(
        chartsRaw.group?.A ?? existing?.charts.group.A,
        6,
        requireNonEmpty,
    )
    const groupB = normalizeUrlArray(
        chartsRaw.group?.B ?? existing?.charts.group.B,
        6,
        requireNonEmpty && setsEnabled,
    )

    const finalStandard = normalizeUrlArray(
        chartsRaw.final?.standard ?? existing?.charts.final.standard,
        4,
        requireNonEmpty && !bracketEnabled,
    )
    const finalUpper = normalizeUrlArray(
        chartsRaw.final?.upper ?? existing?.charts.final.upper,
        4,
        requireNonEmpty && bracketEnabled,
    )
    const finalLower = normalizeUrlArray(
        chartsRaw.final?.lower ?? existing?.charts.final.lower,
        4,
        requireNonEmpty && bracketEnabled,
    )

    const rawGroups = Array.isArray(raw.groups) ? raw.groups : existing?.groups ?? []
    if (!Array.isArray(rawGroups) || rawGroups.length === 0) {
        throw new Error('At least one group is required.')
    }

    const groups: ChampionshipGroup[] = rawGroups.map((g, idx) => {
        const item = g && typeof g === 'object' ? g as Record<string, unknown> : {}
        const id = String(item.id ?? `G${idx + 1}`).trim() || `G${idx + 1}`
        const groupName = String(item.name ?? `Group ${idx + 1}`).trim() || `Group ${idx + 1}`
        const groupSetRaw = String(item.set ?? '').trim().toUpperCase()
        if (setsEnabled && groupSetRaw !== 'A' && groupSetRaw !== 'B') {
            throw new Error(`Group "${groupName}" must be assigned Set A or B when sets are enabled.`)
        }
        return {
            id,
            name: groupName,
            set: setsEnabled ? (groupSetRaw as 'A' | 'B') : '',
        }
    })

    const periodsRaw = raw.periods && typeof raw.periods === 'object'
        ? raw.periods as Record<string, any>
        : {}

    const groupPeriods: ChampionshipGroupPeriod[] = groups.map(g => {
        const match = Array.isArray(periodsRaw.groups)
            ? periodsRaw.groups.find((gp: any) => gp && (gp.group === g.id || gp.group === g.name))
            : existing?.periods.groups.find(gp => gp.group === g.id)
        const period = normalizePeriod(match)
        return {
            group: g.id,
            start: period.start,
            end: period.end,
        }
    })

    const participantsRaw = Array.isArray(raw.participants)
        ? raw.participants
        : existing?.participants ?? []

    const participants = participantsRaw
        .map(p => normalizeChampionshipParticipant(p, setsEnabled, groups))
        .filter((p): p is ChampionshipParticipant => p !== null)

    const now = Date.now()
    return {
        id: existing?.id || `ed_${code.toLowerCase()}_${now}`,
        code,
        name,
        theme,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        status,
        phaseOverride,
        settings: {
            setsEnabled,
            bracketEnabled,
        },
        charts: {
            qualification: { A: qualificationA, B: qualificationB },
            group: { A: groupA, B: groupB },
            final: { standard: finalStandard, upper: finalUpper, lower: finalLower },
        },
        groups,
        periods: {
            spotlight: normalizePeriod(periodsRaw.spotlight ?? existing?.periods.spotlight),
            qualification: normalizePeriod(periodsRaw.qualification ?? existing?.periods.qualification),
            groups: groupPeriods,
            finals: normalizePeriod(periodsRaw.finals ?? existing?.periods.finals),
        },
        participants,
    }
}

export function computeCurrentPhase(
    edition: ChampionshipEdition,
    now = Date.now(),
): ChampionshipPhaseKey | 'upcoming' | 'completed' {
    if (edition.phaseOverride) return edition.phaseOverride
    if (edition.status === 'completed') return 'completed'

    const inWindow = (p: ChampionshipPeriod) =>
        p.start !== null &&
        now >= p.start &&
        (p.end === null || now <= p.end)

    if (inWindow(edition.periods.spotlight)) return 'spotlight'
    if (inWindow(edition.periods.qualification)) return 'qualification'
    if (edition.periods.groups.some(gp => inWindow({ start: gp.start, end: gp.end }))) return 'group'
    if (inWindow(edition.periods.finals)) return 'final'

    if (edition.periods.finals.end !== null && now > edition.periods.finals.end) {
        return 'completed'
    }

    return 'upcoming'
}

export async function listEditions(env?: Env): Promise<ChampionshipEdition[]> {
    const bucket = bucketOf(env)
    if (!bucket) return []

    const obj = await bucket.get(EDITIONS_KEY).catch(() => null)
    if (!obj) return []

    try {
        const parsed = await obj.json() as unknown
        if (!Array.isArray(parsed)) return []
        return parsed.map(item => buildDefaultEdition(item as Partial<ChampionshipEdition>))
    } catch {
        return []
    }
}

export async function getEditionByCode(code: string, env?: Env): Promise<ChampionshipEdition | null> {
    const clean = normalizeEditionCode(code)
    if (!clean) return null

    const editions = await listEditions(env)
    const edition = editions.find(e => e.code.toUpperCase() === clean)
    if (!edition) return null

    const resultsFile = await getResultsFile(clean, env)
    if (resultsFile) {
        for (const p of edition.participants) {
            const rec = resultsFile.participants[p.handle]
            if (rec) {
                p.results = rec.results
                if (rec.skill !== null) p.skill = rec.skill
                if (rec.displayName) p.displayName = rec.displayName
            }
        }
    }

    return edition
}

export async function saveEditions(editions: ChampionshipEdition[], env?: Env): Promise<void> {
    const bucket = bucketOf(env)
    if (!bucket) throw new Error('Community storage bucket is unavailable.')

    await bucket.put(EDITIONS_KEY, JSON.stringify(editions), {
        httpMetadata: { contentType: 'application/json' },
    })
}

export async function getResultsFile(code: string, env?: Env): Promise<ChampionshipResultsFile | null> {
    const bucket = bucketOf(env)
    if (!bucket) return null
    const clean = normalizeEditionCode(code)
    if (!clean) return null

    const obj = await bucket.get(resultsKey(clean)).catch(() => null)
    if (!obj) return null

    try {
        return await obj.json() as ChampionshipResultsFile
    } catch {
        return null
    }
}

export async function syncEditionResultsFile(edition: ChampionshipEdition, env?: Env): Promise<void> {
    const bucket = bucketOf(env)
    if (!bucket) return

    const participantsMap: ChampionshipResultsFile['participants'] = {}
    for (const p of edition.participants) {
        participantsMap[p.handle] = {
            handle: p.handle,
            displayName: p.displayName,
            group: p.group,
            set: p.set,
            skill: p.skill,
            results: p.results,
        }
    }

    const payload: ChampionshipResultsFile = {
        code: edition.code,
        updatedAt: Date.now(),
        participants: participantsMap,
    }

    await bucket.put(resultsKey(edition.code), JSON.stringify(payload), {
        httpMetadata: { contentType: 'application/json' },
    })
}

export async function readChampionshipUsers(env?: Env): Promise<DirectoryUser[]> {
    const bucket = bucketOf(env)
    if (!bucket) return []

    const obj = await bucket.get(USERS_KEY).catch(() => null)
    if (!obj) return []

    try {
        const parsed = await obj.json()
        if (!Array.isArray(parsed)) return []
        return parsed.map((u: any) => ({
            handle: String(u?.handle ?? '').trim(),
            discordId: String(u?.discordId ?? '').trim(),
            displayName: String(u?.displayName ?? '').trim(),
            active: u?.active === false ? false : true,
        })).filter(u => /^[0-9]+$/.test(u.handle))
    } catch {
        return []
    }
}

export async function writeChampionshipUsers(users: DirectoryUser[], env?: Env): Promise<void> {
    const bucket = bucketOf(env)
    if (!bucket) throw new Error('Community storage bucket is unavailable.')

    await bucket.put(USERS_KEY, JSON.stringify(users), {
        httpMetadata: { contentType: 'application/json' },
    })
}

function toSheetCharts(urls: string[], prefix: string): SheetChart[] {
    const out: SheetChart[] = []
    urls.forEach((raw, idx) => {
        if (!raw.trim()) return
        const chart = chartFromUrl(`${prefix}${idx + 1}`, raw.trim())
        if (chart) out.push(chart)
    })
    return out
}

function adaptEditionData(edition: ChampionshipEdition, group?: string): EditionData {
    const cleanGroup = String(group ?? '').trim()
    const matchedGroup = edition.groups.find(
        g => g.id.toLowerCase() === cleanGroup.toLowerCase() || g.name.toLowerCase() === cleanGroup.toLowerCase(),
    )

    const setKey: 'A' | 'B' = edition.settings.setsEnabled
        ? (matchedGroup?.set === 'B' ? 'B' : 'A')
        : 'A'

    const groupStage = toSheetCharts(
        edition.settings.setsEnabled ? edition.charts.group[setKey] : edition.charts.group.A,
        'G',
    )

    const finalCharts = edition.settings.bracketEnabled
        ? [
            ...toSheetCharts(edition.charts.final.upper, 'F'),
            ...toSheetCharts(edition.charts.final.lower, 'F'),
        ]
        : toSheetCharts(edition.charts.final.standard, 'F')

    const divisions: Record<string, string> = {}
    for (const p of edition.participants) {
        const grp = edition.groups.find(g => g.id === p.group || g.name === p.group)
        if (grp) {
            divisions[p.handle] = grp.name
        }
    }

    return {
        edition: edition.code,
        groupStage,
        final: finalCharts,
        divisions,
        ultimateParticipants: [],
    }
}

export async function getAvailableEditions(env?: Env): Promise<string[]> {
    const editions = await listEditions(env)
    return editions.map(e => e.code)
}

export async function getEditionData(
    requestedEdition?: string,
    env?: Env,
    group?: string,
): Promise<EditionData> {
    const editions = await listEditions(env)
    const target = requestedEdition
        ? editions.find(
            e =>
                e.code.toUpperCase() === normalizeEditionCode(requestedEdition) ||
                e.name.toUpperCase() === String(requestedEdition).trim().toUpperCase(),
        )
        : editions.find(e => e.status === 'active') ?? editions[0]

    if (!target) {
        return {
            edition: normalizeEditionCode(requestedEdition) || '',
            groupStage: [],
            final: [],
            divisions: {},
            ultimateParticipants: [],
        }
    }

    return adaptEditionData(target, group)
}

export async function getUltimateEditionData(
    requestedEdition?: string,
    env?: Env,
): Promise<UltimateEditionData> {
    const editions = await listEditions(env)
    const clean = normalizeEditionCode(requestedEdition)
    const target = editions.find(e => e.code.toUpperCase() === clean)

    const empty: UltimateEditionData = {
        edition: clean || String(requestedEdition ?? '').trim().toUpperCase(),
        seasons: {
            winter: [],
            spring: [],
            summer: [],
            fall: [],
        },
        contestWinner: null,
        ultimate: null,
        participants: [],
    }

    if (!target) return empty

    const finalPool = target.settings.bracketEnabled
        ? [
            ...toSheetCharts(target.charts.final.upper, 'F'),
            ...toSheetCharts(target.charts.final.lower, 'F'),
        ]
        : toSheetCharts(target.charts.final.standard, 'F')

    return {
        ...empty,
        edition: target.code,
        contestWinner: finalPool[0] ?? null,
        ultimate: finalPool[1] ?? null,
        participants: target.participants.map(p => p.handle),
    }
}

export async function getSavedUltimatePicks(
    env: Env,
    edition: string,
): Promise<UltimatePicks | null> {
    const bucket = bucketOf(env)
    if (!bucket) return null

    const obj = await bucket.get(ultimatePicksKey(edition)).catch(() => null)
    if (!obj) return null

    try {
        const parsed = await obj.json() as Partial<UltimatePicks>
        const seasons: UltimateSeason[] = ['winter', 'spring', 'summer', 'fall']
        if (seasons.some(s => !parsed[s]?.address || !parsed[s]?.name)) return null
        return parsed as UltimatePicks
    } catch {
        return null
    }
}

export async function saveUltimatePicks(
    env: Env,
    edition: string,
    picks: UltimatePicks,
): Promise<void> {
    const bucket = bucketOf(env)
    if (!bucket) return

    await bucket.put(ultimatePicksKey(edition), JSON.stringify(picks), {
        httpMetadata: { contentType: 'application/json' },
    })
}


export async function listChampionshipEditions(env: Env): Promise<ChampionshipEdition[]> {
    return listEditions(env)
}

export async function getChampionshipEditionByCode(
    env: Env,
    code: string,
): Promise<ChampionshipEdition | null> {
    return getEditionByCode(code, env)
}

export async function saveChampionshipEdition(
    env: Env,
    input: unknown,
    existingCode?: string,
): Promise<ChampionshipEdition> {
    const editions = await listEditions(env)
    const cleanExistingCode = existingCode ? normalizeEditionCode(existingCode) : ''
    const existing = cleanExistingCode
        ? editions.find(e => e.code === cleanExistingCode)
        : undefined

    if (cleanExistingCode && !existing) {
        throw new Error('Edition not found.')
    }

    const edition = validateAndNormalizeEditionPayload(input, existing)

    if (editions.some(e => e.code === edition.code && e.code !== existing?.code)) {
        throw new Error('An edition with this code already exists.')
    }

    const next = existing
        ? editions.map(e => e.code === existing.code ? edition : e)
        : [...editions, edition]

    await saveEditions(next, env)
    await syncEditionResultsFile(edition, env)

    return edition
}

export async function deleteChampionshipEdition(
    env: Env,
    code: string,
): Promise<boolean> {
    const clean = normalizeEditionCode(code)
    const editions = await listEditions(env)
    const existing = editions.find(e => e.code === clean)

    if (!existing) return false

    await saveEditions(
        editions.filter(e => e.code !== clean),
        env,
    )

    const bucket = bucketOf(env)
    if (bucket) {
        await bucket.delete(resultsKey(clean))
    }

    return true
}

export async function updateEditionParticipants(
    env: Env,
    code: string,
    rawParticipants: unknown,
): Promise<ChampionshipEdition | null> {
    const edition = await getEditionByCode(code, env)
    if (!edition) return null

    if (!Array.isArray(rawParticipants)) {
        throw new Error('A participants array is required.')
    }

    const participants = rawParticipants
        .map(p => normalizeChampionshipParticipant(
            p,
            edition.settings.setsEnabled,
            edition.groups,
        ))
        .filter((p): p is ChampionshipParticipant => p !== null)

    if (participants.length !== rawParticipants.length) {
        throw new Error('Some participants have invalid data.')
    }

    const handles = participants.map(p => p.handle)
    if (new Set(handles).size !== handles.length) {
        throw new Error('Duplicate participant handles are not allowed.')
    }

    const updated: ChampionshipEdition = {
        ...edition,
        participants,
        updatedAt: Date.now(),
    }

    const editions = await listEditions(env)
    await saveEditions(
        editions.map(e => e.code === edition.code ? updated : e),
        env,
    )
    await syncEditionResultsFile(updated, env)

    return updated
}

export async function updateParticipantResults(
    env: Env,
    code: string,
    handle: string,
    rawResults: unknown,
): Promise<ChampionshipEdition | null> {
    const edition = await getEditionByCode(code, env)
    if (!edition) return null

    const cleanHandle = String(handle).trim()
    const participant = edition.participants.find(p => p.handle === cleanHandle)

    if (!participant) {
        throw new Error('Participant not found.')
    }

    if (!Array.isArray(rawResults)) {
        throw new Error('A results array is required.')
    }

    const results = rawResults
        .map(normalizeChampionshipResult)
        .filter((r): r is ChampionshipResult => r !== null)

    if (results.length !== rawResults.length) {
        throw new Error('Some results have invalid data.')
    }

    const updated: ChampionshipEdition = {
        ...edition,
        participants: edition.participants.map(p =>
            p.handle === cleanHandle
                ? { ...p, results }
                : p,
        ),
        updatedAt: Date.now(),
    }

    const editions = await listEditions(env)
    await saveEditions(
        editions.map(e => e.code === edition.code ? updated : e),
        env,
    )
    await syncEditionResultsFile(updated, env)

    return updated
}
