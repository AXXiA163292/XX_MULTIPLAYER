import { getChampionshipEditionByCode } from './championship.ts'
import type { CustomSongsMode, RankedVocalType } from './forms.ts'
import type { Env, LevelItem } from './types.ts'

const CUSTOM_SHEET_ID = '1Fpp_sJbGjuKxUAcWhZOM1YqHJJrUHTWE56lO4dthhak'
const INDEX_SHEET_ID = '1mBDbWoTsZlg-tgdnX7DBCSX1bx6EdEFIaKW6Gb4SkC8'
const INDEX_SHEET_TAB = 'index'
const METADATA_TAB = 'METADATA_RAW'

const R2_LEVEL_LIST_KEY = 'server/level-list/index.json'
const R2_PLAYLISTS_KEY = 'server/playlists/index.json'
const R2_CONSTANTS_KEY = 'server/constants/index.json'
const R2_METADATA_ROWS_KEY = 'ranked-match/metadata-raw.json'
const REFRESH_CACHE_MS = 2 * 60 * 60 * 1000
const rankedTierKey = (tier: RankedTier) =>
    `ranked-match/${tier.toUpperCase()}/pool.json`

const R2_RANKED_CUSTOM_KEY = 'ranked-match/CUSTOM/pool.json'
const R2_CUSTOM_JACKETS_KEY = 'ranked-match/custom-jackets.json'
const DAY_MS = 24 * 60 * 60 * 1000
const SHEET_FETCH_TIMEOUT_MS = 90000

export const DEFAULT_LEVEL: LevelItem = {
    name: 'default',
    version: 1,
    title: 'Default Level',
    artists: 'XX!',
    author: 'XX!',
    rating: 25,
    engine: 'pjsekai',
    cover: { hash: '', url: '' },
    bgm: { hash: '', url: '' },
    data: { hash: '', url: '' },
    tags: [],
}

type Row = {
    id: string
    input: string
    serverId: string
    privacy: string
    ranked: string
    playLevel: string
    difficulty: string
    constant: string
}

export type RankedCustomChart = SheetChart & {
    playLevel: number
    isAppend: boolean
}
export type SheetChart = {
    id: string
    url: string
    address: string
    name: string
    displayTitle?: string
    playLevel?: number
    constant?: number
    constantSource?: '39s' | 'custom' | 'rating' | 'judgment' | 'sheet'
    judgment?: string | null
    difficulty?: string
    noteCount?: number
    coverUrl?: string | null
    musicVocalIds?: number[]
    sekaiVocalVersion?: number
    metadataVersion?: 4
}

export type EditionData = {
    edition: string
    groupStage: SheetChart[]
    groupStageBySet?: {
        A: SheetChart[]
        B: SheetChart[]
    }
    final: SheetChart[]
    finalByBracket?: {
        upper: SheetChart[]
        lower: SheetChart[]
    }
    divisions: Record<string, string>
    groupSets?: Record<string, 'A' | 'B'>
    ultimateParticipants: string[]
}

export type UltimateSeason =
    'winter' | 'spring' | 'summer' | 'fall'

export type UltimatePicks =
    Record<UltimateSeason, SheetChart>

export type UltimateEditionData = {
    edition: string
    seasons: Record<UltimateSeason, SheetChart[]>
    contestWinner: SheetChart | null
    ultimate: SheetChart | null
    participants: string[]
}

export type PlaylistData = {
    name: string
    charts: SheetChart[]
}

type StoredSnapshot<T> = {
    updatedAt: number
    data: T
}

export const stripTrailingSlash = (value: string) =>
    value.trim().replace(/\/+$/, '')

function parseCSV(input: string): string[][] {
    const rows: string[][] = []
    let row: string[] = []
    let value = ''
    let quoted = false

    for (let i = 0; i < input.length; i++) {
        const char = input[i]!

        if (quoted) {
            if (char === '"' && input[i + 1] === '"') {
                value += '"'
                i++
            } else if (char === '"') {
                quoted = false
            } else {
                value += char
            }
        } else if (char === '"') {
            quoted = true
        } else if (char === ',') {
            row.push(value)
            value = ''
        } else if (char === '\n') {
            row.push(value.replace(/\r$/, ''))
            if (row.some(cell => cell.trim())) rows.push(row)
            row = []
            value = ''
        } else {
            value += char
        }
    }

    row.push(value.replace(/\r$/, ''))
    if (row.some(cell => cell.trim())) rows.push(row)

    return rows
}

async function fetchSheet(
    id: string,
    tab: string,
): Promise<string[][]> {
    const url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}&t=${Date.now()}`

    try {
        console.log(`[Sheets] Requesting spreadsheet ${id}, tab "${tab}".`)

        const response = await fetch(url, {
            headers: {
                Accept: 'text/csv,text/plain,*/*',
                'Cache-Control': 'no-cache',
            },
            signal: AbortSignal.timeout(SHEET_FETCH_TIMEOUT_MS),
            cache: 'no-store',
        })

        if (!response.ok) {
            throw new Error(
                `Google Sheets HTTP ${response.status} for tab "${tab}".`,
            )
        }

        const content =
            (await response.text()).replace(/^\uFEFF/, '')

        const trimmed = content.trimStart()

        if (
            !trimmed ||
            trimmed.startsWith('<!DOCTYPE') ||
            trimmed.startsWith('<html') ||
            trimmed.startsWith('google.visualization')
        ) {
            throw new Error(
                `Google Sheets did not return CSV for tab "${tab}".`,
            )
        }

        const parsed = parseCSV(content)

        if (!parsed.length) {
            throw new Error(`The "${tab}" tab is empty.`)
        }

        return parsed
    } catch (error) {
        console.error(
            `[Sheets] Failed to read spreadsheet ${id}, tab "${tab}".`,
            error,
        )

        throw error instanceof Error
            ? error
            : new Error(`Could not read Google Sheet tab "${tab}".`)
    }
}

function normalizeId(value: unknown): string {
    return String(value ?? '')
        .replace(/^\uFEFF/, '')
        .replace(/[\u200B-\u200D\u2060]/g, '')
        .trim()
        .replace(/^'/, '')
        .trim()
}

function normalizeEditionLabel(value: unknown): string {
    return normalizeId(value)
        .replace(/\s+/g, ' ')
        .toUpperCase()
}

function chartFromUrl(
    id: string,
    rawInput: string,
): SheetChart | null {
    const raw = stripTrailingSlash(rawInput)

    if (!raw || raw === '-') return null

    try {
        let candidate = raw

        if (candidate.startsWith('sonolus://')) {
            candidate = candidate.replace(/^sonolus:\/\//i, 'https://')
        } else if (!/^https?:\/\//i.test(candidate)) {
            candidate = `https://${candidate}`
        }

        const url = new URL(candidate)

        if (
            url.protocol !== 'https:' &&
            url.protocol !== 'http:'
        ) return null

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
    } catch (error) {
        console.warn('[Sheets] Invalid level URL:', id, raw, error)
        return null
    }
}

function compareIdDescending(
    a: SheetChart,
    b: SheetChart,
): number {
    return b.id.localeCompare(a.id, undefined, {
        numeric: true,
        sensitivity: 'base',
    })
}

function findConstantColumn(headers: string[]): number {
    const exact = headers.indexOf('constant')

    if (exact >= 0) return exact

    return headers.findIndex(h =>
        ['constant', 'const', 'song constant', 'chart constant', 'cc']
            .includes(h),
    )
}

function parseConstantValue(raw: string): number | null {
    const cleaned = normalizeId(raw).replace(',', '.')

    if (!cleaned) return null

    const num = Number(cleaned)

    if (!Number.isFinite(num) || num <= 0) return null

    return Math.round(num * 10) / 10
}

function parseCustomRows(values: string[][]): Row[] {
    const headerIndex = values.findIndex(row => {
        const headers = row.map(
            cell => normalizeId(cell).toLowerCase(),
        )

        return (
            headers.includes('id') &&
            headers.includes('input') &&
            headers.includes('serverid') &&
            headers.includes('privacy')
        )
    })

    if (headerIndex < 0) {
        throw new Error(
            'The custom tab must contain id, input, serverId and privacy headers.',
        )
    }

    const headers = values[headerIndex]!.map(
        cell => normalizeId(cell).toLowerCase(),
    )

    const col = (name: string) => headers.indexOf(name)

    const idIndex = col('id')
    const inputIndex = col('input')
    const serverIdIndex = col('serverid')
    const privacyIndex = col('privacy')
    const rankedIndex = col('ranked')
    const playLevelIndex = col('playlevel')
    const difficultyIndex = col('difficulty')
    const constantIndex = findConstantColumn(headers)

    return values
        .slice(headerIndex + 1)
        .map(cells => ({
            id: normalizeId(cells[idIndex]),
            input: stripTrailingSlash(normalizeId(cells[inputIndex])),
            serverId: normalizeId(cells[serverIdIndex]),
            privacy: normalizeId(cells[privacyIndex]),
            ranked: rankedIndex >= 0
                ? normalizeId(cells[rankedIndex]) : '',
            playLevel: playLevelIndex >= 0
                ? normalizeId(cells[playLevelIndex]) : '',
            difficulty: difficultyIndex >= 0
                ? normalizeId(cells[difficultyIndex]) : '',
            constant: constantIndex >= 0
                ? normalizeId(cells[constantIndex]) : '',
        }))
        .filter(row => row.id && row.input)
}

async function customRows(): Promise<Row[]> {
    return parseCustomRows(
        await fetchSheet(CUSTOM_SHEET_ID, 'custom'),
    )
}

function isCustomLevelId(id: string): boolean {
    const normalized = normalizeId(id).toUpperCase()

    return normalized.startsWith('60') ||
        normalized.startsWith('X')
}

function isPublicLevel(
    row: Pick<Row, 'privacy' | 'serverId'>,
): boolean {
    const privacy = normalizeId(row.privacy).toLowerCase()
    const serverId = normalizeId(row.serverId)

    return privacy !== 'unlisted' &&
        serverId !== '-'
}

export const CUSTOM_LEVEL_PAGE_SIZE = 10

async function readBucketJson<T>(
    env: Env | undefined,
    key: string,
    maxAgeMs = DAY_MS,
): Promise<T | null> {
    const bucket = env?.SONOLUS_ASSETS_BUCKET

    if (!bucket) return null

    try {
        const obj = await bucket.get(key)

        if (!obj) return null

        const parsed =
            (await obj.json()) as StoredSnapshot<T>

        if (
            !parsed ||
            typeof parsed.updatedAt !== 'number' ||
            !('data' in parsed)
        ) return null

        if (Date.now() - parsed.updatedAt > maxAgeMs) {
            return null
        }

        return parsed.data
    } catch (error) {
        console.warn(`[R2] Failed reading ${key}:`, error)
        return null
    }
}

async function writeBucketJson<T>(
    env: Env | undefined,
    key: string,
    data: T,
): Promise<void> {
    const bucket = env?.SONOLUS_ASSETS_BUCKET

    if (!bucket) {
        throw new Error('SONOLUS_ASSETS_BUCKET R2 binding is missing.')
    }

    const payload: StoredSnapshot<T> = {
        updatedAt: Date.now(),
        data,
    }

    await bucket.put(key, JSON.stringify(payload), {
        httpMetadata: {
            contentType: 'application/json',
        },
    })
}

function projectMetadataRows(rows: string[][]): string[][] {
    const headerIndex = rows.findIndex(row =>
        row.some(cell => rankingCompactHeader(cell) === 'id') &&
        row.some(cell => rankingCompactHeader(cell) === 'musicvocalids'),
    )

    if (headerIndex < 0) throw new Error('METADATA_RAW header not found.')

    const headers = rows[headerIndex]!
    const keys = headers.map(rankingCompactHeader)

    const required = new Set([
        'id',
        'displaytitle',
        'jacketurl',
        'musicvocalids',
        ...Array.from({ length: 12 }, (_, i) => `v${i + 2}musicvocaltype`),
        ...OFFICIAL_DIFFS.flatMap(diff => [
            `${diff}playlevel`,
            `${diff}levellinksbuga`,
            `${diff}totalnotecount`,
            `${diff}judgment`,
            `${diff}judgmenten`,
            `${diff}constant`,
        ]),
    ])

    const selected = keys
        .map((key, index) => required.has(key) ? index : -1)
        .filter(index => index >= 0)

    return rows.map(row => selected.map(index => row[index] ?? ''))
}

async function getMetadataRows(
    env?: Env,
    forceRefresh = false,
): Promise<string[][]> {
    if (!forceRefresh) {
        const cached = await readBucketJson<string[][]>(
            env,
            R2_METADATA_ROWS_KEY,
            REFRESH_CACHE_MS,
        )

        if (
            cached &&
            cached.some(row =>
                row.some(cell => rankingCompactHeader(cell) === 'displaytitle'),
            ) &&
            cached.some(row =>
                row.some(cell => rankingCompactHeader(cell) === 'jacketurl'),
            )
        ) {
            try {
                const compact = projectMetadataRows(cached)

                if (compact[0]?.length !== cached[0]?.length && env) {
                    await writeBucketJson(
                        env,
                        R2_METADATA_ROWS_KEY,
                        compact,
                    ).catch(console.warn)
                }

                return compact
            } catch {
                console.warn('[Ranking] Invalid cached metadata. Fetching METADATA_RAW again.')
            }
        }
    }

    const rows = projectMetadataRows(
        await fetchSheet(CUSTOM_SHEET_ID, METADATA_TAB),
    )

    if (env) {
        await writeBucketJson(env, R2_METADATA_ROWS_KEY, rows)
    }

    return rows
}

function buildCustomLevels(rows: Row[]): SheetChart[] {
    return rows
        .filter(row =>
            isCustomLevelId(row.id) &&
            isPublicLevel(row),
        )
        .map(row => chartFromUrl(row.id, row.input))
        .filter((chart): chart is SheetChart => chart !== null)
        .sort(compareIdDescending)
}

function buildConstantsMap(
    rows: Row[],
): Record<string, number> {
    const map: Record<string, number> = {}

    for (const row of rows) {
        const cleanInput = stripTrailingSlash(row.input)
        const val = parseConstantValue(row.constant)

        if (cleanInput && val !== null) {
            map[cleanInput] = val
        }
    }

    return map
}

export async function getConstantForAddress(
    address: string,
    env?: Env,
): Promise<number | null> {
    const cleanAddr = stripTrailingSlash(address)

    if (!cleanAddr) return null

    const cached =
        await readBucketJson<Record<string, number>>(
            env,
            R2_CONSTANTS_KEY,
        )

    if (
        cached &&
        typeof cached[cleanAddr] === 'number'
    ) return cached[cleanAddr]!

    const rows = await customRows()
    const map = buildConstantsMap(rows)

    await writeBucketJson(
        env,
        R2_CONSTANTS_KEY,
        map,
    ).catch(() => {})

    return map[cleanAddr] ?? null
}

export async function getCustomLevels(
    env?: Env,
): Promise<SheetChart[]> {
    const cached = await readBucketJson<SheetChart[]>(
        env,
        R2_LEVEL_LIST_KEY,
    )

    if (cached) return [...cached].sort(compareIdDescending)

    const charts = buildCustomLevels(await customRows())

    await writeBucketJson(
        env,
        R2_LEVEL_LIST_KEY,
        charts,
    ).catch(e =>
        console.warn('[R2] Could not cache level list:', e),
    )

    return charts
}

export async function loadLevelsByNames(
    names: string[],
    env?: Env,
): Promise<LevelItem[]> {
    if (!names.length) return []

    const charts = await getCustomLevels(env)

    const byName = new Map(
        charts.map(c => [c.name, c]),
    )

    const loaded: LevelItem[] = []

    for (const name of names) {
        const chart = byName.get(name)

        if (!chart) continue

        try {
            const endpoint =
                `${stripTrailingSlash(chart.address)}/sonolus/levels/${encodeURIComponent(chart.name)}`

            const res = await fetch(endpoint, {
                headers: {
                    Accept: 'application/json',
                    'Cache-Control': 'no-cache',
                },
                signal: AbortSignal.timeout(10000),
            })

            if (!res.ok) continue

            const data: any = await res.json()
            const item = data?.item ?? data

            if (item && typeof item.name === 'string') {
                loaded.push({
                    ...DEFAULT_LEVEL,
                    ...item,
                    source: chart.address,
                })
            }
        } catch {
            // Skip unavailable levels.
        }
    }

    return loaded
}

export async function getCustomLevelPage(
    page: number,
    env?: Env,
): Promise<{
    charts: SheetChart[]
    pageCount: number
}> {
    const all = await getCustomLevels(env)

    const safePage =
        Number.isInteger(page) && page >= 0
            ? page : 0

    const pageCount = Math.max(
        1,
        Math.ceil(all.length / CUSTOM_LEVEL_PAGE_SIZE),
    )

    const start = safePage * CUSTOM_LEVEL_PAGE_SIZE

    return {
        charts: all.slice(
            start,
            start + CUSTOM_LEVEL_PAGE_SIZE,
        ),
        pageCount,
    }
}

function suduPlaylistName(id: string): string | null {
    const match =
        normalizeId(id).toUpperCase().match(/^D(\d{2})/)

    if (!match) return null

    return `SUDU-${match[1]!.padStart(3, '0')}`
}

function buildPlaylists(rows: Row[]): PlaylistData[] {
    const charts = rows
        .filter(row => {
            const id = normalizeId(row.id).toUpperCase()

            return id.startsWith('X') ||
                id.startsWith('D')
        })
        .map(row => chartFromUrl(row.id, row.input))
        .filter((chart): chart is SheetChart => chart !== null)

    const groups = new Map<string, SheetChart[]>()

    for (const chart of charts) {
        const id = normalizeId(chart.id).toUpperCase()

        let title: string | null = null

        if (id.startsWith('D')) {
            title = suduPlaylistName(id)
        } else {
            const xMatch = id.match(/^X(\d+)/)

            if (xMatch) {
                title = `XX! Championship 20${xMatch[1]}`
            }
        }

        if (!title) continue

        const list = groups.get(title) ?? []

        list.push(chart)
        groups.set(title, list)
    }

    return [...groups.entries()]
        .map(([name, items]) => ({
            name,
            charts: items.sort(compareIdDescending),
        }))
        .sort((a, b) => {
            const aSudu = a.name.match(/^SUDU-(\d+)$/)
            const bSudu = b.name.match(/^SUDU-(\d+)$/)

            if (aSudu && bSudu) {
                return Number(aSudu[1]) - Number(bSudu[1])
            }

            if (aSudu) return -1
            if (bSudu) return 1

            return a.name.localeCompare(
                b.name,
                undefined,
                { numeric: true },
            )
        })
}

export async function getPlaylists(
    env?: Env,
): Promise<PlaylistData[]> {
    const cached = await readBucketJson<PlaylistData[]>(
        env,
        R2_PLAYLISTS_KEY,
    )

    if (cached) return cached

    const playlists = buildPlaylists(await customRows())

    await writeBucketJson(
        env,
        R2_PLAYLISTS_KEY,
        playlists,
    ).catch(e =>
        console.warn('[R2] Could not cache playlists:', e),
    )

    return playlists
}

function splitHandles(value: string): string[] {
    return value
        .split(',')
        .map(handle => handle.trim())
        .filter(Boolean)
}

function isGroupHeader(header: string): boolean {
    return /^[A-Z]$/i.test(header)
}

function compactHeaderKey(value: string): string {
    return normalizeEditionLabel(value)
        .replace(/[^A-Z0-9]/g, '')
}

function parseIndexSheet(rows: string[][]): {
    headers: string[]
    normalized: string[]
    compact: string[]
    editionCol: number
    dataRows: string[][]
} {
    const headerRowIndex = rows.findIndex(row =>
        row.some(cell => {
            const c = compactHeaderKey(cell)
            return c === 'G1' ||
                c === 'F1' ||
                c === 'EDITION'
        }),
    )

    const idx = headerRowIndex >= 0 ? headerRowIndex : 0
    const headerRow = rows[idx] ?? []

    const headers = headerRow.map(cell => normalizeId(cell))

    const normalized =
        headers.map(cell => normalizeEditionLabel(cell))

    const compact =
        headers.map(cell => compactHeaderKey(cell))

    const editionColFound = compact.indexOf('EDITION')
    const editionCol = editionColFound >= 0
        ? editionColFound : 0

    const dataRows = rows.slice(idx + 1)

    return {
        headers,
        normalized,
        compact,
        editionCol,
        dataRows,
    }
}

function findIndexColumn(
    normalized: string[],
    compact: string[],
    key: string,
): number {
    const upper = key.toUpperCase()
    const exact = normalized.indexOf(upper)

    if (exact >= 0) return exact

    const targetCompact = compactHeaderKey(upper)

    return compact.indexOf(targetCompact)
}

export function getLiveEdition(date = new Date()): string {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Paris',
        year: 'numeric',
        month: 'numeric',
    }).formatToParts(date)

    const year = Number(
        parts.find(part => part.type === 'year')?.value,
    )

    const month = Number(
        parts.find(part => part.type === 'month')?.value,
    )

    if (month === 11) return `ULTIMATE ${year}`
    if (month === 12) return `WINTER ${year + 1}`
    if (month <= 2) return `WINTER ${year}`
    if (month <= 5) return `SPRING ${year}`
    if (month <= 8) return `SUMMER ${year}`

    return `FALL ${year}`
}

export async function getAvailableEditions(): Promise<string[]> {
    const rows = await fetchSheet(INDEX_SHEET_ID, INDEX_SHEET_TAB)

    const { editionCol, dataRows } = parseIndexSheet(rows)

    const editions = dataRows
        .map(row => normalizeEditionLabel(row[editionCol]))
        .filter(value =>
            /^(WINTER|SPRING|SUMMER|FALL|ULTIMATE)\s+\d{4}$/
                .test(value),
        )

    return [...new Set(editions)].reverse()
}

function mapChampionshipCharts(
    items: { slot: string; url: string; title?: string; playLevel?: number | null; constant?: number | null }[],
): SheetChart[] {
    const out: SheetChart[] = []
    for (const item of items) {
        const parsed = chartFromUrl(item.slot, item.url)
        if (!parsed) continue
        if (item.title) parsed.displayTitle = item.title
        if (typeof item.playLevel === 'number') parsed.playLevel = item.playLevel
        if (typeof item.constant === 'number') {
            parsed.constant = item.constant
            parsed.constantSource = 'sheet'
        }
        out.push(parsed)
    }
    return out
}

export async function getEditionData(
    requestedEdition = getLiveEdition(),
    env?: Env,
): Promise<EditionData> {
    if (env?.COMMUNITY_BUCKET) {
        const stored = await getChampionshipEditionByCode(env, requestedEdition).catch(() => null)
        if (stored) {
            const groupA = mapChampionshipCharts(stored.charts.group.A)
            const groupB = stored.settings.setsEnabled ? mapChampionshipCharts(stored.charts.group.B) : []
            const finalStandard = mapChampionshipCharts(stored.charts.final.standard)
            const finalUpper = stored.settings.bracketEnabled ? mapChampionshipCharts(stored.charts.final.upper) : []
            const finalLower = stored.settings.bracketEnabled ? mapChampionshipCharts(stored.charts.final.lower) : []

            const divisions: Record<string, string> = {}
            const groupSets: Record<string, 'A' | 'B'> = {}
            for (const g of stored.groups) {
                const cleanGroup = g.name.replace(/^Group\s+/i, '').trim() || g.id
                if (g.set === 'A' || g.set === 'B') {
                    groupSets[cleanGroup] = g.set
                    groupSets[g.id] = g.set
                }
            }
            for (const p of stored.participants) {
                if (p.group) {
                    const label = /^Group\s+/i.test(p.group) || /Bracket$/i.test(p.group)
                        ? p.group
                        : `Group ${p.group}`
                    divisions[p.handle] = label
                }
            }

            return {
                edition: stored.name.toUpperCase(),
                groupStage: groupA,
                groupStageBySet: { A: groupA, B: groupB },
                final: stored.settings.bracketEnabled ? [...finalUpper, ...finalLower] : finalStandard,
                finalByBracket: { upper: finalUpper, lower: finalLower },
                divisions,
                groupSets,
                ultimateParticipants: [],
            }
        }
    }

    const rows = await fetchSheet(INDEX_SHEET_ID, INDEX_SHEET_TAB)

    const {
        normalized,
        compact,
        editionCol,
        dataRows,
    } = parseIndexSheet(rows)

    const edition = normalizeEditionLabel(requestedEdition)

    const activeRow = dataRows.find(
        row => normalizeEditionLabel(row[editionCol]) === edition,
    )

    const groupStage: SheetChart[] = []
    const final: SheetChart[] = []
    const divisions: Record<string, string> = {}
    const ultimateParticipants: string[] = []

    if (!activeRow) {
        console.error(`[INDEX] Edition not found: ${edition}`)

        return {
            edition,
            groupStage,
            final,
            divisions,
            ultimateParticipants,
        }
    }

    const column = (key: string) =>
        findIndexColumn(normalized, compact, key)

    const slots = [
        'G1', 'G2', 'G3', 'G4', 'G5', 'G6',
        'F1', 'F2', 'F3', 'F4',
    ]

    for (const slot of slots) {
        const urlColumn = column(slot)
        const playLevelColumn = column(`${slot}PLAYLEVEL`)
        const constantColumn = column(`${slot}CONSTANT`)

        if (urlColumn < 0) continue

        const rawUrl = normalizeId(activeRow[urlColumn])
        const chart = chartFromUrl(slot, rawUrl)

        if (!chart) continue

        if (playLevelColumn >= 0) {
            const playLevel =
                parseEditionPlayLevel(activeRow[playLevelColumn])

            if (playLevel !== null) {
                chart.playLevel = playLevel
            }
        }

        if (constantColumn >= 0) {
            const constant = parseConstantValue(
                normalizeId(activeRow[constantColumn]),
            )

            if (constant !== null) {
                chart.constant = constant
            }
        }

        if (slot.startsWith('G')) {
            groupStage.push(chart)
        } else {
            final.push(chart)
        }
    }

    for (let i = 0; i < normalized.length; i++) {
        const header = normalized[i] ?? ''
        const value = normalizeId(activeRow[i])

        if (!header || !value) continue

        if (isGroupHeader(header)) {
            for (const handle of splitHandles(value)) {
                divisions[handle] = `Group ${header}`
            }
            continue
        }

        if (header === 'UB' || header === 'LB') {
            const division = header === 'UB'
                ? 'Upper Bracket'
                : 'Lower Bracket'

            for (const handle of splitHandles(value)) {
                divisions[handle] = division
            }
            continue
        }

        if (header === 'UX') {
            ultimateParticipants.push(
                ...splitHandles(value),
            )
        }
    }

    const sortByNumber = (a: SheetChart, b: SheetChart) =>
        Number(a.id.slice(1)) - Number(b.id.slice(1))

    console.log('[INDEX] Loaded edition:', {
        edition,
        groupStage: groupStage.map(chart => ({
            id: chart.id,
            playLevel: chart.playLevel,
            constant: chart.constant,
        })),
        final: final.map(chart => ({
            id: chart.id,
            playLevel: chart.playLevel,
            constant: chart.constant,
        })),
    })

    return {
        edition,
        groupStage: groupStage.sort(sortByNumber),
        final: final.sort(sortByNumber),
        divisions,
        ultimateParticipants,
    }
}

function parseEditionPlayLevel(value: unknown): number | null {
    const raw = normalizeId(value).replace(',', '.')

    if (!raw) return null

    const parsed = Number(raw)

    return Number.isFinite(parsed) ? parsed : null
}

function ultimatePicksKey(edition: string): string {
    return `ultimate-editions/${edition.toLowerCase().replace(/\s+/g, '-')}/picks.json`
}

export async function getUltimateEditionData(
    requestedEdition = getLiveEdition(),
): Promise<UltimateEditionData> {
    const rows = await fetchSheet(INDEX_SHEET_ID, INDEX_SHEET_TAB)

    const {
        normalized,
        compact,
        editionCol,
        dataRows,
    } = parseIndexSheet(rows)

    const edition = normalizeEditionLabel(requestedEdition)

    if (!/^ULTIMATE\s+\d{4}$/.test(edition)) {
        return {
            edition,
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
    }

    const ultimateRow = dataRows.find(
        row => normalizeEditionLabel(row[editionCol]) === edition,
    )

    const year = edition.match(/\d{4}$/)![0]

    const getRow = (name: string) =>
        dataRows.find(
            row => normalizeEditionLabel(row[editionCol]) === name,
        )

    const buildSeasonPool = (
        row: string[] | undefined,
        season: string,
    ): SheetChart[] => {
        if (!row) return []

        const charts: SheetChart[] = []

        for (const slot of [
            'G1', 'G2', 'G3', 'G4', 'G5', 'G6',
            'F1', 'F2', 'F3', 'F4',
        ]) {
            const urlColumn = findIndexColumn(
                normalized,
                compact,
                slot,
            )

            const levelColumn = findIndexColumn(
                normalized,
                compact,
                `${slot}PLAYLEVEL`,
            )

            const constantColumn = findIndexColumn(
                normalized,
                compact,
                `${slot}CONSTANT`,
            )

            if (urlColumn < 0 || levelColumn < 0) continue

            const playLevel =
                parseEditionPlayLevel(row[levelColumn])

            const rawUrl = normalizeId(row[urlColumn])

            if (playLevel === null || playLevel < 32) continue

            const chart = chartFromUrl(slot, rawUrl)

            if (!chart) continue

            chart.id = `${season}-${slot}`
            chart.playLevel = playLevel

            if (constantColumn >= 0) {
                const constant = parseConstantValue(
                    normalizeId(row[constantColumn]),
                )

                if (constant !== null) {
                    chart.constant = constant
                }
            }

            charts.push(chart)
        }

        return charts
    }

    const seasons = {
        winter: buildSeasonPool(getRow(`WINTER ${year}`), 'WINTER'),
        spring: buildSeasonPool(getRow(`SPRING ${year}`), 'SPRING'),
        summer: buildSeasonPool(getRow(`SUMMER ${year}`), 'SUMMER'),
        fall: buildSeasonPool(getRow(`FALL ${year}`), 'FALL'),
    }

    const getFixedChart = (
        slot: 'F1' | 'F2',
    ): SheetChart | null => {
        if (!ultimateRow) return null

        const column = findIndexColumn(normalized, compact, slot)

        if (column < 0) return null

        const chart = chartFromUrl(
            slot,
            normalizeId(ultimateRow[column]),
        )

        if (!chart) return null

        const levelColumn = findIndexColumn(
            normalized,
            compact,
            `${slot}PLAYLEVEL`,
        )

        const constantColumn = findIndexColumn(
            normalized,
            compact,
            `${slot}CONSTANT`,
        )

        if (levelColumn >= 0) {
            const playLevel =
                parseEditionPlayLevel(ultimateRow[levelColumn])

            if (playLevel !== null) {
                chart.playLevel = playLevel
            }
        }

        if (constantColumn >= 0) {
            const constant = parseConstantValue(
                normalizeId(ultimateRow[constantColumn]),
            )

            if (constant !== null) {
                chart.constant = constant
            }
        }

        return chart
    }

    const uxColumn = findIndexColumn(normalized, compact, 'UX')

    return {
        edition,
        seasons,
        contestWinner: getFixedChart('F1'),
        ultimate: getFixedChart('F2'),
        participants: ultimateRow && uxColumn >= 0
            ? splitHandles(normalizeId(ultimateRow[uxColumn]))
            : [],
    }
}

export async function getSavedUltimatePicks(
    env: Env,
    edition: string,
): Promise<UltimatePicks | null> {
    const saved = await readBucketJson<UltimatePicks>(
        env,
        ultimatePicksKey(edition),
        Number.POSITIVE_INFINITY,
    )

    if (!saved) return null

    const seasons: UltimateSeason[] = [
        'winter',
        'spring',
        'summer',
        'fall',
    ]

    if (seasons.some(season => {
        const chart = saved[season]

        return !chart ||
            typeof chart.address !== 'string' ||
            typeof chart.name !== 'string'
    })) return null

    return saved
}

export async function saveUltimatePicks(
    env: Env,
    edition: string,
    picks: UltimatePicks,
): Promise<void> {
    await writeBucketJson(
        env,
        ultimatePicksKey(edition),
        picks,
    )
}

export async function getCurrentEdition(): Promise<string> {
    return getLiveEdition()
}

export function clearSheetCache(): void {
    // R2 acts as the persistent daily cache.
}

export const RANKED_TIERS = {
    master: {
        main: [30, 37] as const,
        append: [28, 39] as const,
    },
    diamond: {
        main: [29, 32] as const,
        append: [27, 30] as const,
    },
    platinum: {
        main: [28, 31] as const,
        append: null,
    },
    gold: {
        main: [26, 30] as const,
        append: null,
    },
    silver: {
        main: [25, 28] as const,
        append: null,
    },
    bronze: {
        main: [23, 27] as const,
        append: null,
    },
    beginner: {
        main: [18, 25] as const,
        append: null,
    },
} as const

export type RankedTier = keyof typeof RANKED_TIERS

const OFFICIAL_DIFFS = ['hr', 'ex', 'ms', 'ap'] as const

type OfficialDiff = typeof OFFICIAL_DIFFS[number]

const OFFICIAL_DIFF_NAMES: Record<OfficialDiff, string> = {
    hr: 'HARD',
    ex: 'EXPERT',
    ms: 'MASTER',
    ap: 'APPEND',
}

const OFFICIAL_DIFF_ALIASES: Record<
    OfficialDiff,
    readonly string[]
> = {
    hr: ['hr', 'hard'],
    ex: ['ex', 'expert'],
    ms: ['ms', 'master'],
    ap: ['ap', 'append'],
}

const rankingCompactHeader = (value: string) =>
    normalizeId(value)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')

function judgmentConstant(level: number, judgment: string): number | null {
    const key = normalizeId(judgment).toLowerCase()
    const offsets: Record<string, number> = {
        'top+': 1.6,
        top: 0.9,
        high: 0.6,
        unclear: 0.5,
        appropriate: 0.3,
        lower: 0,
        'last place': -0.3,
        'lowest-': -1,
    }
    const offset = offsets[key]
    return offset === undefined
        ? null
        : Math.round((level + offset) * 10) / 10
}

function inRange(
    level: number,
    range: readonly [number, number] | null,
): boolean {
    return !!range &&
        level >= Math.max(18, range[0]) &&
        level <= Math.min(39, range[1])
}

function resolveOfficialColumns(
    headers: string[],
): Record<
    OfficialDiff,
    {
        levelCol: number
        linkCol: number
    }
> {
    const resolved = {} as Record<
        OfficialDiff,
        {
            levelCol: number
            linkCol: number
        }
    >

    for (const diff of OFFICIAL_DIFFS) {
        const aliases = OFFICIAL_DIFF_ALIASES[diff]

        const levelCol = headers.findIndex(h =>
            aliases.some(alias =>
                h === `${alias}playlevel` ||
                h === `${alias}_playlevel` ||
                h === `${alias}level` ||
                h === `${alias}_level` ||
                h === `${alias}lvl` ||
                h === `${alias}_lvl`,
            ),
        )

        const linkCol = headers.findIndex(h =>
            aliases.some(alias =>
                h === alias ||
                h === `${alias}levellinksbuga` ||
                h === `${alias}_levellinksbuga` ||
                h === `${alias}link` ||
                h === `${alias}_link` ||
                h === `${alias}url` ||
                h === `${alias}_url`,
            ),
        )

        resolved[diff] = {
            levelCol,
            linkCol,
        }
    }

    return resolved
}

function parseMusicVocalIds(raw: string): number[] {
    return (raw.match(/\d+/g) ?? [])
        .map(Number)
        .filter(value =>
            Number.isSafeInteger(value) &&
            value > 0,
        )
}

function applyRankedVocalType(
    chart: SheetChart,
    vocalType: RankedVocalType,
): SheetChart {
    if (
        vocalType !== 'sekai' ||
        !chart.sekaiVocalVersion ||
        !chart.musicVocalIds
    ) return chart

    const vocalId =
        chart.musicVocalIds[chart.sekaiVocalVersion - 1]

    if (!vocalId) return chart

    const match = chart.name.match(
        /^(.*-\d+)-\d+-(hard|expert|master|append)$/i,
    )

    if (!match) return chart

    return {
        ...chart,
        name: `${match[1]}-${vocalId}-${match[2]}`,
    }
}

function officialRankedPoolFromSheet(
    values: string[][],
    tier: RankedTier,
): SheetChart[] {
    const headerIndex = values.findIndex(row =>
        row.some(cell => rankingCompactHeader(cell) === 'id') &&
        row.some(cell => rankingCompactHeader(cell) === 'musicvocalids'),
    )

    if (headerIndex < 0) {
        throw new Error('METADATA_RAW header row not found.')
    }

    const headers = values[headerIndex]!.map(cell =>
        normalizeId(cell).toLowerCase(),
    )

    const compactHeaders = headers.map(rankingCompactHeader)

    const idCol = compactHeaders.indexOf('id')
    const displayTitleCol = compactHeaders.indexOf('displaytitle')
    const musicVocalIdsCol = compactHeaders.indexOf('musicvocalids')
    const jacketUrlCol = compactHeaders.indexOf('jacketurl')

    const vocalTypeCols = Array.from(
        { length: 12 },
        (_, index) => compactHeaders.indexOf(`v${index + 2}musicvocaltype`),
    )

    const cols = resolveOfficialColumns(headers)

    const noteCols = Object.fromEntries(
        OFFICIAL_DIFFS.map(diff => [
            diff,
            compactHeaders.indexOf(diff + 'totalnotecount'),
        ]),
    ) as Record<OfficialDiff, number>

    const judgmentCols = Object.fromEntries(
        OFFICIAL_DIFFS.map(diff => [
            diff,
            {
                native: compactHeaders.indexOf(`${diff}judgment`),
                english: compactHeaders.indexOf(`${diff}judgmenten`),
            },
        ]),
    ) as Record<OfficialDiff, {
        native: number
        english: number
    }>

    const constantCols = Object.fromEntries(
        OFFICIAL_DIFFS.map(diff => [
            diff,
            compactHeaders.indexOf(`${diff}constant`),
        ]),
    ) as Record<OfficialDiff, number>

    const rules = RANKED_TIERS[tier]
    const pool: SheetChart[] = []

    for (let rowIdx = headerIndex + 1; rowIdx < values.length; rowIdx++) {
        const cells = values[rowIdx]!
        const rawId = idCol >= 0 ? normalizeId(cells[idCol]) : ''
        const rowId = rawId || String(rowIdx)
        const displayTitle = displayTitleCol >= 0
            ? normalizeId(cells[displayTitleCol])
            : ''

        let vocalMetadata: {
            musicVocalIds: number[]
            sekaiVocalVersion?: number
        } | undefined

        for (const diff of OFFICIAL_DIFFS) {
            const { levelCol, linkCol } = cols[diff]

            if (levelCol < 0 || linkCol < 0) continue

            const level = Number(normalizeId(cells[levelCol]))

            if (!Number.isFinite(level)) continue

            const range = diff === 'ap' ? rules.append : rules.main

            if (!inRange(level, range)) continue

            const link = stripTrailingSlash(normalizeId(cells[linkCol]))

            if (!link || link === '-') continue

            const chart = chartFromUrl(`${rowId}-${diff}`, link)

            if (!chart) continue

            if (!vocalMetadata) {
                const musicVocalIds = musicVocalIdsCol >= 0
                    ? parseMusicVocalIds(normalizeId(cells[musicVocalIdsCol]))
                    : []

                const sekaiVocalVersionIndex = vocalTypeCols.findIndex(col =>
                    col >= 0 &&
                    normalizeId(cells[col]).toLowerCase().includes('sekai'),
                )

                const sekaiVocalVersion = sekaiVocalVersionIndex >= 0
                    ? sekaiVocalVersionIndex + 2
                    : undefined

                vocalMetadata = {
                    musicVocalIds,
                    ...(sekaiVocalVersion
                        ? { sekaiVocalVersion }
                        : {}),
                }
            }

            const judgmentColumns = judgmentCols[diff]

            const englishJudgment = judgmentColumns.english >= 0
                ? normalizeId(cells[judgmentColumns.english])
                : ''

            const nativeJudgment = judgmentColumns.native >= 0
                ? normalizeId(cells[judgmentColumns.native])
                : ''

            const judgment = englishJudgment && englishJudgment !== '-'
                ? englishJudgment
                : nativeJudgment

            const judgmentValue = judgmentConstant(level, judgment)

            const constantCol = constantCols[diff]

            const rawConstant = constantCol >= 0
                ? normalizeId(cells[constantCol]).replace(',', '.')
                : ''

            const sheetConstant = rawConstant && rawConstant !== '-'
                ? Number(rawConstant)
                : NaN

            const hasSheetConstant =
                Number.isFinite(sheetConstant) &&
                sheetConstant > 0 &&
                sheetConstant <= 50

            const constant = judgmentValue ?? (
                hasSheetConstant
                    ? sheetConstant
                    : level
            )

            const noteCol = noteCols[diff]

            const sheetNotes = noteCol >= 0
                ? Number(normalizeId(cells[noteCol]))
                : NaN

            const noteCount =
                Number.isSafeInteger(sheetNotes) && sheetNotes > 0
                    ? sheetNotes
                    : undefined

            pool.push({
                ...chart,
                ...(displayTitle ? { displayTitle } : {}),
                playLevel: level,
                constant,
                constantSource: judgmentValue !== null
                    ? 'judgment'
                    : hasSheetConstant
                        ? '39s'
                        : 'rating',
                judgment: judgment || null,
                difficulty: OFFICIAL_DIFF_NAMES[diff],
                noteCount,
                coverUrl: jacketUrlCol >= 0
                    ? normalizeId(cells[jacketUrlCol]) || null
                    : null,
                musicVocalIds: vocalMetadata.musicVocalIds,
                metadataVersion: 4,
                ...(vocalMetadata.sekaiVocalVersion
                    ? { sekaiVocalVersion: vocalMetadata.sekaiVocalVersion }
                    : {}),
            })
        }
    }

    return pool
}

async function getCustomJacketMap(
    env?: Env,
    forceRefresh = false,
): Promise<Map<string, string>> {
    if (!forceRefresh) {
        const cached = await readBucketJson<Record<string, string>>(
            env,
            R2_CUSTOM_JACKETS_KEY,
            REFRESH_CACHE_MS,
        )

        if (cached) {
            return new Map(Object.entries(cached))
        }
    }

    const values = await fetchSheet(
        CUSTOM_SHEET_ID,
        'CUSTOM_METADATA_RAW',
    )

    const headerIndex = values.findIndex(row => {
        const headers = row.map(rankingCompactHeader)

        return headers.includes('jacketurl') &&
            headers.some(key =>
                ['id', 'lvlid', 'levelid'].includes(key),
            )
    })

    if (headerIndex < 0) {
        throw new Error(
            'CUSTOM_METADATA_RAW requires an ID column and jacketUrl column.',
        )
    }

    const headers = values[headerIndex]!.map(rankingCompactHeader)
    const jacketCol = headers.indexOf('jacketurl')

    const idCols = ['id', 'lvlid', 'levelid']
        .map(key => headers.indexOf(key))
        .filter(index => index >= 0)

    const map = new Map<string, string>()

    for (const cells of values.slice(headerIndex + 1)) {
        const jacket = normalizeId(cells[jacketCol])

        if (!jacket || jacket === '-') continue

        for (const col of idCols) {
            const id = normalizeId(cells[col])

            if (id) map.set(id, jacket)
        }
    }

    if (env) {
        await writeBucketJson(
            env,
            R2_CUSTOM_JACKETS_KEY,
            Object.fromEntries(map),
        )
    }

    return map
}

function buildAllCustomRanked(
    rows: Row[],
    jacketById: Map<string, string> = new Map(),
): RankedCustomChart[] {
    const ALLOWED_CUSTOM_DIFFS = new Set([
        'hr', 'hard',
        'ex', 'expert',
        'ms', 'master',
        'ap', 'append',
    ])

    const pool: RankedCustomChart[] = []

    for (const row of rows) {
        if (!isCustomLevelId(row.id)) continue
        if (row.ranked.toLowerCase() !== 'true') continue
        if (!isPublicLevel(row)) continue

        const diffLower =
            row.difficulty.trim().toLowerCase()

        if (
            diffLower &&
            !ALLOWED_CUSTOM_DIFFS.has(diffLower)
        ) continue

        const playLevel = Number(row.playLevel)

        if (
            !Number.isFinite(playLevel) ||
            playLevel < 18 ||
            playLevel > 39
        ) continue

        const chart = chartFromUrl(row.id, row.input)

        if (!chart) continue

        const cc = parseConstantValue(row.constant)

        const difficulty = Object.entries(
            OFFICIAL_DIFF_ALIASES,
        ).find(
            ([, aliases]) => aliases.includes(diffLower),
        )?.[0] as OfficialDiff | undefined

        pool.push({
            ...chart,
            coverUrl: jacketById.get(normalizeId(row.id)) ?? null,
            playLevel,
            constant: cc ?? playLevel,
            constantSource: cc !== null ? 'custom' : 'rating',

            difficulty: difficulty
                ? OFFICIAL_DIFF_NAMES[difficulty]
                : undefined,

            isAppend: diffLower === 'append' ||
                diffLower === 'ap',
        })
    }

    return pool
}

function filterCustomRankedForTier(
    allCustom: RankedCustomChart[],
    tier: RankedTier,
): SheetChart[] {
    const rules = RANKED_TIERS[tier]

    return allCustom.filter(item =>
        inRange(
            item.playLevel,
            item.isAppend ? rules.append : rules.main,
        ),
    )
}

async function getRankedTierOfficialPool(
    tier: RankedTier,
    env?: Env,
): Promise<SheetChart[]> {
    const cached = await readBucketJson<SheetChart[]>(
        env,
        rankedTierKey(tier),
    )

    if (
        cached &&
        cached.every(c =>
            c.metadataVersion === 4 &&
            Object.prototype.hasOwnProperty.call(c, 'judgment') &&
            Object.prototype.hasOwnProperty.call(c, 'coverUrl') &&
            (
                c.constantSource === 'judgment' ||
                c.constantSource === '39s' ||
                c.constantSource === 'rating'
            ),
        )
    ) {
        return cached
    }

    const metaRows = await getMetadataRows(env)

    const charts = officialRankedPoolFromSheet(
        metaRows,
        tier,
    )

    await writeBucketJson(
        env,
        rankedTierKey(tier),
        charts,
    ).catch(e =>
        console.warn(
            `[R2] Could not cache ranked tier ${tier}:`,
            e,
        ),
    )

    return charts
}

async function getRankedCustomPool(
    tier: RankedTier,
    env?: Env,
): Promise<SheetChart[]> {
    let cached = await readBucketJson<RankedCustomChart[]>(
        env,
        R2_RANKED_CUSTOM_KEY,
        Number.POSITIVE_INFINITY,
    )

    if (
        !cached ||
        cached.some(c =>
            !c.constantSource ||
            !Object.prototype.hasOwnProperty.call(c, 'coverUrl'),
        )
    ) {
        const rows = await customRows()
        const jacketById = await getCustomJacketMap(env)
        cached = buildAllCustomRanked(rows, jacketById)

        await writeBucketJson(
            env,
            R2_RANKED_CUSTOM_KEY,
            cached,
        ).catch(console.warn)
    }

    return filterCustomRankedForTier(cached, tier)
}

export async function pickRankedLevel(
    tier: RankedTier,
    customSongs: CustomSongsMode,
    vocalType: RankedVocalType,
    env?: Env,
    exclude?: { address: string; name: string },
): Promise<SheetChart | null> {
    const official = customSongs === 'customOnly'
        ? []
        : await getRankedTierOfficialPool(tier, env)

    const custom = customSongs === 'off'
        ? []
        : await getRankedCustomPool(tier, env)

    const pool = [...official, ...custom]

    if (pool.length === 0) return null

    const alternatives = exclude
        ? pool.filter(chart =>
            chart.address.replace(/\/+$/, '').toLowerCase() !== exclude.address.replace(/\/+$/, '').toLowerCase() ||
            chart.name.trim().toLowerCase() !== exclude.name.trim().toLowerCase()
        )
        : pool

    const choices = alternatives.length > 0 ? alternatives : pool
    const selected = choices[Math.floor(Math.random() * choices.length)]!

    return applyRankedVocalType(selected, vocalType)
}

export type RefreshSummary = {
    levels: number | null
    playlists: number | null
    constants: number | null
    rankedCustom: number | null
    rankedTiers: Partial<Record<RankedTier, number>>
    errors: string[]
}

export type RefreshTask =
    | { type: 'prepare' }
    | { type: 'custom' }
    | { type: 'official'; tier: RankedTier }

export async function refreshDailyAssets(
    env: Env,
    task: RefreshTask,
): Promise<RefreshSummary> {
    console.log(`[Refresh] Starting ${task.type} refresh...`)

    const summary: RefreshSummary = {
        levels: null,
        playlists: null,
        constants: null,
        rankedCustom: null,
        rankedTiers: {},
        errors: [],
    }

    if (task.type === 'prepare') {
        try {
            await getMetadataRows(env)
            console.log('[Refresh] Compact metadata cache prepared.')
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error)
            console.error('[Refresh] Preparation failed:', msg)
            summary.errors.push(`prepare: ${msg}`)
        }

        return summary
    }

    if (task.type === 'custom') {
        try {
            const rows = await customRows()

            const customCharts = buildCustomLevels(rows)
            await writeBucketJson(env, R2_LEVEL_LIST_KEY, customCharts)
            summary.levels = customCharts.length

            const playlists = buildPlaylists(rows)
            await writeBucketJson(env, R2_PLAYLISTS_KEY, playlists)
            summary.playlists = playlists.length

            const constantsMap = buildConstantsMap(rows)
            await writeBucketJson(env, R2_CONSTANTS_KEY, constantsMap)
            summary.constants = Object.keys(constantsMap).length

            const jacketById = await getCustomJacketMap(env, true)
            const allCustomRanked = buildAllCustomRanked(rows, jacketById)
            await writeBucketJson(env, R2_RANKED_CUSTOM_KEY, allCustomRanked)
            summary.rankedCustom = allCustomRanked.length
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error)
            console.error('[Refresh] Failed custom tab step:', msg)
            summary.errors.push(`custom: ${msg}`)
        }

        return summary
    }

    try {
        const metaRows = await getMetadataRows(env)

        const charts = officialRankedPoolFromSheet(
            metaRows,
            task.tier,
        )

        await writeBucketJson(
            env,
            rankedTierKey(task.tier),
            charts,
        )

        summary.rankedTiers[task.tier] = charts.length
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        console.error(`[Refresh] Failed ${task.tier} pool refresh:`, msg)
        summary.errors.push(`${task.tier}: ${msg}`)
    }

    return summary
}
