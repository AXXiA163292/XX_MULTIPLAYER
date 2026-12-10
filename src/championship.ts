import type { Env } from './types.ts'
import type { EditionData, SheetChart } from './sheets.ts'
import { stripTrailingSlash } from './sheets.ts'

export type ChampionshipStatus = 'draft' | 'active' | 'completed'
export type ChampionshipPhase = 'spotlight' | 'qualification' | 'group' | 'final'
export type ChampionshipSet = 'A' | 'B' | ''

export type ChampionshipGroup = {
    id: string
    name: string
    set: ChampionshipSet
}

export type ChampionshipPeriod = {
    start: number | null
    end: number | null
}

export type ChampionshipGroupPeriod = {
    group: string
    start: number | null
    end: number | null
}

export type ChampionshipResult = {
    phase: ChampionshipPhase
    chartUrl: string
    score: number | null
    placement: number | null
    note: string
    updatedAt: number
}

export type ChampionshipParticipant = {
    handle: string
    displayName: string
    group: string
    set: ChampionshipSet
    skill: number | null
    results: ChampionshipResult[]
}

export type ChampionshipEdition = {
    id: string
    code: string
    name: string
    theme: string
    createdAt: number
    updatedAt: number
    status: ChampionshipStatus
    phaseOverride?: ChampionshipPhase | ''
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

const EDITIONS_KEY = 'championship/editions.json'
const resultsKey = (code: string) =>
    `championship/results/${code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_')}.json`

function bucketOf(env?: Env): R2Bucket | null {
    return env?.COMMUNITY_BUCKET ?? null
}

function normalizeUrl(rawInput: string): string {
    const raw = stripTrailingSlash(String(rawInput ?? '').trim())
    if (!raw) return ''
    try {
        const candidate = raw.startsWith('sonolus://')
            ? raw.replace(/^sonolus:\/\//i, 'https://')
            : /^https?:\/\//i.test(raw)
                ? raw
                : `https://${raw}`
        const url = new URL(candidate)
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return ''
        return raw
    } catch {
        return ''
    }
}

export function chartFromChampionshipUrl(id: string, rawInput: string): SheetChart | null {
    const raw = stripTrailingSlash(String(rawInput ?? '').trim())
    if (!raw || raw === '-') return null
    try {
        const candidate = raw.startsWith('sonolus://')
            ? raw.replace(/^sonolus:\/\//i, 'https://')
            : /^https?:\/\//i.test(raw)
                ? raw
                : `https://${raw}`
        const url = new URL(candidate)
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
        const match = url.pathname.match(/\/levels\/([^/]+)\/?$/i)
        if (!match) return null
        const name = decodeURIComponent(match[1]!)
        if (!name) return null
        return {
            id,
            url: raw,
            address: stripTrailingSlash(url.origin),
            name,
        }
    } catch {
        return null
    }
}

function normalizeStringArray(value: unknown, count: number): string[] {
    const arr = Array.isArray(value) ? value : []
    return Array.from({ length: count }, (_, i) => String(arr[i] ?? '').trim())
}

function normalizePeriod(value: unknown): ChampionshipPeriod {
    const obj = value && typeof value === 'object' ? value as Record<string, unknown> : {}
    const start = typeof obj.start === 'number' && Number.isFinite(obj.start) ? obj.start : null
    const end = typeof obj.end === 'number' && Number.isFinite(obj.end) ? obj.end : null
    return { start, end }
}

function normalizeGroupPeriod(value: unknown): ChampionshipGroupPeriod {
    const obj = value && typeof value === 'object' ? value as Record<string, unknown> : {}
    const base = normalizePeriod(obj)
    return {
        group: String(obj.group ?? '').trim(),
        ...base,
    }
}

function normalizeSet(value: unknown, setsEnabled: boolean): ChampionshipSet {
    if (!setsEnabled) return ''
    const v = String(value ?? '').trim().toUpperCase()
    return v === 'A' || v === 'B' ? v : ''
}

function normalizePhase(value: unknown): ChampionshipPhase | '' {
    const v = String(value ?? '').trim().toLowerCase()
    if (v === 'spotlight' || v === 'qualification' || v === 'group' || v === 'final') {
        return v
    }
    return ''
}

function normalizeResults(value: unknown): ChampionshipResult[] {
    if (!Array.isArray(value)) return []
    const out: ChampionshipResult[] = []
    for (const entry of value) {
        if (!entry || typeof entry !== 'object') continue
        const r = entry as Record<string, unknown>
        const phase = normalizePhase(r.phase)
        if (!phase) continue
        const scoreNum = r.score === null || r.score === undefined || r.score === '' ? null : Number(r.score)
        const placeNum = r.placement === null || r.placement === undefined || r.placement === '' ? null : Number(r.placement)
        out.push({
            phase,
            chartUrl: String(r.chartUrl ?? '').trim(),
            score: scoreNum !== null && Number.isFinite(scoreNum) ? scoreNum : null,
            placement: placeNum !== null && Number.isFinite(placeNum) ? Math.trunc(placeNum) : null,
            note: String(r.note ?? '').trim().slice(0, 500),
            updatedAt: typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : Date.now(),
        })
    }
    return out
}

export function normalizeChampionshipEdition(
    rawInput: unknown,
    existing?: ChampionshipEdition,
): ChampionshipEdition {
    const raw = rawInput && typeof rawInput === 'object' ? rawInput as Record<string, unknown> : {}
    const now = Date.now()
    const setsEnabled = Boolean((raw.settings as any)?.setsEnabled ?? existing?.settings.setsEnabled ?? false)
    const bracketEnabled = Boolean((raw.settings as any)?.bracketEnabled ?? existing?.settings.bracketEnabled ?? false)

    const code = String(raw.code ?? existing?.code ?? 'W27').trim().toUpperCase().slice(0, 16) || 'W27'
    const name = String(raw.name ?? existing?.name ?? code).trim().slice(0, 100) || code
    const theme = String(raw.theme ?? existing?.theme ?? '').trim().slice(0, 200)

    const statusRaw = String(raw.status ?? existing?.status ?? 'draft').toLowerCase()
    const status: ChampionshipStatus =
        statusRaw === 'active' || statusRaw === 'completed' || statusRaw === 'draft'
            ? statusRaw
            : 'draft'

    const rawCharts = raw.charts && typeof raw.charts === 'object' ? raw.charts as Record<string, any> : {}
    const qualRaw = rawCharts.qualification && typeof rawCharts.qualification === 'object' ? rawCharts.qualification : {}
    const groupRaw = rawCharts.group && typeof rawCharts.group === 'object' ? rawCharts.group : {}
    const finalRaw = rawCharts.final && typeof rawCharts.final === 'object' ? rawCharts.final : {}

    const groupsRaw = Array.isArray(raw.groups) ? raw.groups : (existing?.groups ?? [])
    const groups: ChampionshipGroup[] = groupsRaw
        .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
        .map((g, idx) => {
            const id = String(g.id ?? `G${idx + 1}`).trim().slice(0, 24) || `G${idx + 1}`
            const gName = String(g.name ?? `Group ${idx + 1}`).trim().slice(0, 60) || `Group ${idx + 1}`
            return {
                id,
                name: gName,
                set: normalizeSet(g.set, setsEnabled),
            }
        })

    const periodsRaw = raw.periods && typeof raw.periods === 'object' ? raw.periods as Record<string, unknown> : {}
    const groupPeriodsRaw = Array.isArray(periodsRaw.groups) ? periodsRaw.groups : (existing?.periods.groups ?? [])

    const participantsRaw = Array.isArray(raw.participants) ? raw.participants : (existing?.participants ?? [])
    const seenHandles = new Set<string>()
    const participants: ChampionshipParticipant[] = []
    for (const entry of participantsRaw) {
        if (!entry || typeof entry !== 'object') continue
        const p = entry as Record<string, unknown>
        const handle = String(p.handle ?? '').trim()
        if (!handle || !/^[0-9]+$/.test(handle) || seenHandles.has(handle)) continue
        seenHandles.add(handle)
        const skillVal = p.skill === null || p.skill === undefined || p.skill === '' ? null : Number(p.skill)
        participants.push({
            handle,
            displayName: String(p.displayName ?? '').trim().slice(0, 80),
            group: String(p.group ?? '').trim().slice(0, 24),
            set: normalizeSet(p.set, setsEnabled),
            skill: skillVal !== null && Number.isFinite(skillVal) ? skillVal : null,
            results: normalizeResults(p.results),
        })
    }

    return {
        id: String(raw.id ?? existing?.id ?? crypto.randomUUID()),
        code,
        name,
        theme,
        createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : (existing?.createdAt ?? now),
        updatedAt: now,
        status,
        phaseOverride: normalizePhase(raw.phaseOverride ?? existing?.phaseOverride),
        settings: {
            setsEnabled,
            bracketEnabled,
        },
        charts: {
            qualification: {
                A: normalizeStringArray(qualRaw.A ?? (setsEnabled ? [] : rawCharts.qualification), 6),
                B: normalizeStringArray(qualRaw.B, 6),
            },
            group: {
                A: normalizeStringArray(groupRaw.A ?? (setsEnabled ? [] : rawCharts.group), 6),
                B: normalizeStringArray(groupRaw.B, 6),
            },
            final: {
                standard: normalizeStringArray(finalRaw.standard ?? rawCharts.final, 4),
                upper: normalizeStringArray(finalRaw.upper, 4),
                lower: normalizeStringArray(finalRaw.lower, 4),
            },
        },
        groups,
        periods: {
            spotlight: normalizePeriod(periodsRaw.spotlight ?? existing?.periods.spotlight),
            qualification: normalizePeriod(periodsRaw.qualification ?? existing?.periods.qualification),
            groups: groupPeriodsRaw.map(normalizeGroupPeriod),
            finals: normalizePeriod(periodsRaw.finals ?? existing?.periods.finals),
        },
        participants,
    }
}

export function validateChampionshipEdition(edition: ChampionshipEdition): string | null {
    if (!edition.code || !/^[A-Za-z0-9_-]{1,16}$/.test(edition.code)) {
        return 'Edition code must be 1-16 alphanumeric characters.'
    }
    if (!edition.name.trim()) {
        return 'Edition name is required.'
    }

    const checkUrls = (urls: string[], label: string) => {
        for (const u of urls) {
            if (!u) continue
            if (!normalizeUrl(u)) return `Invalid URL in ${label}: ${u}`
        }
        return null
    }

    if (edition.settings.setsEnabled) {
        if (edition.charts.qualification.A.length !== 6 || edition.charts.qualification.B.length !== 6) {
            return 'Qualification with sets enabled requires 6 charts for Set A and 6 for Set B.'
        }
        if (edition.charts.group.A.length !== 6 || edition.charts.group.B.length !== 6) {
            return 'Group phase with sets enabled requires 6 charts for Set A and 6 for Set B.'
        }
        const e1 = checkUrls(edition.charts.qualification.A, 'Qualification Set A') ?? checkUrls(edition.charts.qualification.B, 'Qualification Set B')
        if (e1) return e1
        const e2 = checkUrls(edition.charts.group.A, 'Group Set A') ?? checkUrls(edition.charts.group.B, 'Group Set B')
        if (e2) return e2
        for (const g of edition.groups) {
            if (g.set !== 'A' && g.set !== 'B') {
                return `Group "${g.name}" must be assigned Set A or B when sets are enabled.`
            }
        }
    } else {
        if (edition.charts.qualification.A.length !== 6) {
            return 'Qualification without sets requires 6 charts.'
        }
        if (edition.charts.group.A.length !== 6) {
            return 'Group phase without sets requires 6 charts.'
        }
        const e1 = checkUrls(edition.charts.qualification.A, 'Qualification') ?? checkUrls(edition.charts.group.A, 'Group')
        if (e1) return e1
    }

    if (edition.settings.bracketEnabled) {
        if (edition.charts.final.upper.length !== 4 || edition.charts.final.lower.length !== 4) {
            return 'Finals with brackets enabled require 4 Upper Bracket and 4 Lower Bracket charts.'
        }
        const ef = checkUrls(edition.charts.final.upper, 'Finals Upper Bracket') ?? checkUrls(edition.charts.final.lower, 'Finals Lower Bracket')
        if (ef) return ef
    } else {
        if (edition.charts.final.standard.length !== 4) {
            return 'Finals require 4 charts.'
        }
        const ef = checkUrls(edition.charts.final.standard, 'Finals')
        if (ef) return ef
    }

    return null
}

async function readEditionResults(env: Env | undefined, code: string): Promise<Record<string, ChampionshipResult[]>> {
    const bucket = bucketOf(env)
    if (!bucket) return {}
    const obj = await bucket.get(resultsKey(code)).catch(() => null)
    if (!obj) return {}
    try {
        const parsed = await obj.json() as Record<string, unknown>
        if (!parsed || typeof parsed !== 'object') return {}
        const out: Record<string, ChampionshipResult[]> = {}
        for (const [handle, list] of Object.entries(parsed)) {
            out[handle] = normalizeResults(list)
        }
        return out
    } catch {
        return {}
    }
}

async function writeEditionResults(
    env: Env | undefined,
    code: string,
    byHandle: Record<string, ChampionshipResult[]>,
): Promise<void> {
    const bucket = bucketOf(env)
    if (!bucket) throw new Error('COMMUNITY_BUCKET R2 binding is missing.')
    await bucket.put(resultsKey(code), JSON.stringify(byHandle), {
        httpMetadata: { contentType: 'application/json' },
    })
}

async function readRawEditions(env?: Env): Promise<ChampionshipEdition[]> {
    const bucket = bucketOf(env)
    if (!bucket) return []
    const obj = await bucket.get(EDITIONS_KEY).catch(() => null)
    if (!obj) return []
    try {
        const parsed = await obj.json()
        if (!Array.isArray(parsed)) return []
        return parsed.map((item) => normalizeChampionshipEdition(item))
    } catch {
        return []
    }
}

export async function listChampionshipEditions(env?: Env): Promise<ChampionshipEdition[]> {
    const editions = await readRawEditions(env)
    const hydrated = await Promise.all(
        editions.map(async (ed) => {
            const storedResults = await readEditionResults(env, ed.code)
            const participants = ed.participants.map((p) => ({
                ...p,
                results: storedResults[p.handle] ?? p.results,
            }))
            return { ...ed, participants }
        }),
    )
    return hydrated
}

export async function getChampionshipEditionByCode(
    env: Env | undefined,
    code: string,
): Promise<ChampionshipEdition | null> {
    const target = String(code ?? '').trim().toUpperCase()
    if (!target) return null
    const all = await listChampionshipEditions(env)
    return all.find((e) => e.code.toUpperCase() === target || e.id === code) ?? null
}

export async function saveChampionshipEdition(
    env: Env | undefined,
    input: unknown,
    existingCode?: string,
): Promise<ChampionshipEdition> {
    const bucket = bucketOf(env)
    if (!bucket) throw new Error('COMMUNITY_BUCKET R2 binding is missing.')

    const currentList = await listChampionshipEditions(env)
    const targetCode = String(existingCode ?? (input as any)?.code ?? '').trim().toUpperCase()
    const existing = currentList.find((e) => e.code.toUpperCase() === targetCode)

    const normalized = normalizeChampionshipEdition(input, existing)
    const validationError = validateChampionshipEdition(normalized)
    if (validationError) {
        throw new Error(validationError)
    }

    const resultsByHandle: Record<string, ChampionshipResult[]> = {}
    for (const p of normalized.participants) {
        resultsByHandle[p.handle] = p.results
    }
    await writeEditionResults(env, normalized.code, resultsByHandle)

    // Store lightweight participant entries in editions.json without duplicating full result histories.
    const metadataEdition: ChampionshipEdition = {
        ...normalized,
        participants: normalized.participants.map((p) => ({
            ...p,
            results: [],
        })),
    }

    const nextList = existing
        ? currentList.map((e) => (e.code.toUpperCase() === existing.code.toUpperCase() ? metadataEdition : e))
        : [...currentList.filter((e) => e.code.toUpperCase() !== metadataEdition.code.toUpperCase()), metadataEdition]

    await bucket.put(EDITIONS_KEY, JSON.stringify(nextList), {
        httpMetadata: { contentType: 'application/json' },
    })

    return normalized
}

export async function deleteChampionshipEdition(
    env: Env | undefined,
    code: string,
): Promise<boolean> {
    const bucket = bucketOf(env)
    if (!bucket) throw new Error('COMMUNITY_BUCKET R2 binding is missing.')

    const target = String(code ?? '').trim().toUpperCase()
    const current = await readRawEditions(env)
    const filtered = current.filter((e) => e.code.toUpperCase() !== target)
    if (filtered.length === current.length) return false

    await bucket.put(EDITIONS_KEY, JSON.stringify(filtered), {
        httpMetadata: { contentType: 'application/json' },
    })
    await bucket.delete(resultsKey(target)).catch(() => {})
    return true
}

export async function updateEditionParticipants(
    env: Env | undefined,
    code: string,
    participantsInput: unknown,
): Promise<ChampionshipEdition | null> {
    const existing = await getChampionshipEditionByCode(env, code)
    if (!existing) return null
    if (!Array.isArray(participantsInput)) {
        throw new Error('Participants must be an array.')
    }

    const updated = normalizeChampionshipEdition(
        {
            ...existing,
            participants: participantsInput,
        },
        existing,
    )
    return saveChampionshipEdition(env, updated, existing.code)
}

export async function updateParticipantResults(
    env: Env | undefined,
    code: string,
    handle: string,
    resultsInput: unknown,
): Promise<ChampionshipEdition | null> {
    const existing = await getChampionshipEditionByCode(env, code)
    if (!existing) return null

    const cleanHandle = String(handle ?? '').trim()
    const normalizedResults = normalizeResults(resultsInput)
    const resultsByHandle = await readEditionResults(env, existing.code)
    resultsByHandle[cleanHandle] = normalizedResults
    await writeEditionResults(env, existing.code, resultsByHandle)

    return getChampionshipEditionByCode(env, existing.code)
}

export function computeCurrentPhase(edition: ChampionshipEdition, now = Date.now()): ChampionshipPhase {
    if (edition.phaseOverride) return edition.phaseOverride

    const inRange = (p: ChampionshipPeriod) =>
        p.start !== null && p.end !== null && now >= p.start && now <= p.end

    if (inRange(edition.periods.spotlight)) return 'spotlight'
    if (inRange(edition.periods.qualification)) return 'qualification'
    if (edition.periods.groups.some((g) => inRange(g))) return 'group'
    if (inRange(edition.periods.finals)) return 'final'

    if (edition.periods.finals.end !== null && now > edition.periods.finals.end) return 'final'
    if (edition.periods.groups.some((g) => g.end !== null && now > g.end)) return 'group'
    if (edition.periods.qualification.end !== null && now > edition.periods.qualification.end) return 'qualification'
    return 'spotlight'
}

export async function getAvailableChampionshipEditions(env?: Env): Promise<string[]> {
    const list = await listChampionshipEditions(env)
    return list.map((e) => e.name.toUpperCase())
}

export async function getChampionshipEditionData(
    requestedEdition: string,
    group = '',
    env?: Env,
): Promise<EditionData> {
    const target = String(requestedEdition ?? '').trim().toUpperCase()
    const list = await listChampionshipEditions(env)
    const edition = list.find(
        (e) => e.name.toUpperCase() === target || e.code.toUpperCase() === target,
    )

    const groupStage: SheetChart[] = []
    const final: SheetChart[] = []
    const divisions: Record<string, string> = {}

    if (!edition) {
        return {
            edition: target,
            groupStage,
            final,
            divisions,
            ultimateParticipants: [],
        }
    }

    for (const p of edition.participants) {
        if (p.group) {
            divisions[p.handle] = p.group.startsWith('Group ') ? p.group : `Group ${p.group}`
        }
    }

    const cleanGroup = group.trim()
    const matchedGroup = edition.groups.find(
        (g) => g.id.toLowerCase() === cleanGroup.toLowerCase() || g.name.toLowerCase() === cleanGroup.toLowerCase(),
    )

    const groupUrls = edition.settings.setsEnabled
        ? (matchedGroup?.set === 'B' ? edition.charts.group.B : edition.charts.group.A)
        : edition.charts.group.A

    groupUrls.forEach((u, idx) => {
        const c = chartFromChampionshipUrl(`G${idx + 1}`, u)
        if (c) groupStage.push(c)
    })

    const finalUrls = edition.settings.bracketEnabled
        ? edition.charts.final.upper
        : edition.charts.final.standard

    finalUrls.forEach((u, idx) => {
        const c = chartFromChampionshipUrl(`F${idx + 1}`, u)
        if (c) final.push(c)
    })

    return {
        edition: edition.name.toUpperCase(),
        groupStage,
        final,
        divisions,
        ultimateParticipants: [],
    }
}