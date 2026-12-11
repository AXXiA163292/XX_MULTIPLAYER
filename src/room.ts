import { DurableObject } from 'cloudflare:workers'
import { isRankedTier, isRegistered, seasonAt, type ConstantSource, type RankMatch, type RankParticipant, type RankReceipt } from './ranking.ts'
import {
    EMPTY_ROOM_TTL_MS,
    MAX_ROOM_LIFESPAN_MS,
    RESERVED_ROOM_TTL_MS,
    SCORING_MODES,
    TOURNAMENT_EMPTY_ROOM_TTL_MS,
    TOURNAMENT_HOST_HANDLE,
} from './config.ts'
import {
    closeRoomForm,
    defaultCustomRoomTitle,
    isOpenType,
    isUltimateEdition,
    normalizeCustomSongsMode,
    normalizeRoundMode,
    parseSettings,
    roomFormsForType,
    resolvePreselectedEdition,
    serializeSettings,
    type RoomSettings,
} from './forms.ts'
import {
    compareResults,
    fmtDetail,
    fmtScore,
    isPlayerX,
    roundPoints,
    songKeyOf,
    totals,
    unresolvedXUsersForSong,
    type RoundKind,
    type RoundRecord,
} from './scoring.ts'
import { readChampionshipEditions } from './championship.ts'
import {
    getLiveEdition,
    getUltimateEditionData,
    getSavedUltimatePicks,
    saveUltimatePicks,
    pickRankedLevel,
    type EditionData,
    type RankedTier,
    type SheetChart,
    type UltimatePicks,
} from './sheets.ts'
import type {
    Env,
    GameplayResult,
    JoinSession,
    RoomStatus,
    Sil,
    UserStatus,
} from './types.ts'

type RoomUser = {
    authentication: string
    signature: string
}
type Member = {
    id: string
    name: string
    handle: string
    roomUser: RoomUser
}

type Reservation = {
    key: string
    hostId: string
    hostName: string
    hostHandle: string
}

type LevelInfo = {
    title: string
    firstTag: string
    rating: number | null
    constant: number | null
    constantSource?: ConstantSource
    noteCount: number | null
    judgment?: string | null
    difficulty: string
    coverUrl?: string | null
}

type RoomState = {
    name: string
    createdAt: number
    edition: string
    editionOptions: string[]
    divisions: Record<string, string>
    poolCharts: SheetChart[]
    reserved: Reservation | null
    configured: boolean
    hostId: string
    masterId: string
    leadId: string
    hostName: string
    settings: RoomSettings
    hostHandle: string
    status: RoomStatus
    level: Sil | null
    levelInfo: LevelInfo | null
    levelOptions: { name: string; value: number }[]
    suggestions: { userId: string; level: Sil }[]
    members: Member[]
    ultimateParticipants: string[]
    ultimateRoundIndex: number
    ultimatePicksSaved: boolean
    statuses: Record<string, UserStatus>
    round: { state: string; seed: number; kind: RoundKind; label: string; rankingStartedAt?: number; rankingParticipants?: RankParticipant[] } | null
    rankingPending: RankMatch[]
    rankingLast: RankReceipt | null
    rankingClosing: boolean
    results: Record<string, GameplayResult>
    resultsByRound: Record<number, Record<string, GameplayResult>>
    history: RoundRecord[]
}

const fresh = (): RoomState => ({
    name: '',
    createdAt: 0,
    edition: '',
    editionOptions: [],
    divisions: {},
    poolCharts: [],
    reserved: null,
    configured: false,
    hostId: '',
    masterId: '',
    leadId: '',
    hostName: '',
    hostHandle: '',
    settings: {
        type: 'tournament',
        edition: '',
        scoring: 'pp',
        roundMode: 'tournament',
        group: '',
        title: '',
        visibility: 'locked',
        random: false,
        autoStart: false,
        tier: 'master',
        customSongs: 'off',
        vocalType: 'sekai',
    },
    status: 'selecting',
    level: null,
    levelInfo: null,
    levelOptions: [],
    suggestions: [],
    members: [],
    ultimateParticipants: [],
    ultimateRoundIndex: 0,
    ultimatePicksSaved: false,
    statuses: {},
    round: null,
    results: {},
    resultsByRound: {},
    history: [],
    rankingPending: [],
    rankingLast: null,
    rankingClosing: false,
})

const ROUND_SLOT_ID_RE = /^(?:G[1-6]|F[1-4])$/i

const isUltimateTournament = (settings: RoomSettings, edition = ''): boolean =>
    settings.type === 'tournament' &&
    isUltimateEdition(edition || settings.edition)

const isGroupTournament = (settings: RoomSettings, edition = ''): boolean =>
    settings.type === 'tournament' &&
    !isUltimateTournament(settings, edition) &&
    Boolean((settings.group ?? '').trim())

const getRoomTitle = (settings: RoomSettings, edition = '', hostName = '') => {
    const selectedEdition = (edition || settings.edition || getLiveEdition()).trim().toUpperCase()
    const year = selectedEdition.match(/\d{4}/)?.[0] ?? String(new Date().getFullYear())

    if (settings.type === 'rankedRoom') {
        return 'Ranked Match'
    }

    if (settings.type === 'tournament') {
        if (isUltimateEdition(selectedEdition)) {
            return `XX! Ultimate Championship ${year}`
        }

        const cleanGroup = (settings.group ?? '').trim()
        if (cleanGroup) {
            return `XX! Championship ${selectedEdition} • Group ${cleanGroup}`
        }

        return `XX! Championship ${selectedEdition} • Final`
    }

    if (settings.type === 'casualRoom') {
        return settings.title || defaultCustomRoomTitle(hostName)
    }

    return 'XX! Championship'
}

function buildRoundLabel(
    level: Sil | null | undefined,
    kind: RoundKind,
    priorHistory: RoundRecord[],
    isOpen: boolean,
    ultimateRounds: SheetChart[] = [],
): string {
    if (isOpen) {
        return `Round ${priorHistory.length + 1}`
    }

    if (kind === 'warmup') {
        const warmupCount = priorHistory.filter((r) => (r.roundKind ?? 'tournament') === 'warmup').length + 1
        return `Warmup ${warmupCount}`
    }

    if (kind === 'freeplay') {
        const freeplayCount = priorHistory.filter((r) => (r.roundKind ?? 'tournament') === 'freeplay').length + 1
        return `Freeplay ${freeplayCount}`
    }

    const ultimateIndex = ultimateRounds.findIndex((chart) => sameLevel(level, chart))

    if (ultimateIndex >= 0) {
        const chartId = ultimateRounds[ultimateIndex]!.id.toUpperCase()

        const name = chartId.startsWith('WINTER-')
            ? 'Winter'
            : chartId.startsWith('SPRING-')
                ? 'Spring'
                : chartId.startsWith('SUMMER-')
                    ? 'Summer'
                    : chartId.startsWith('FALL-')
                        ? 'Fall'
                        : chartId === 'F1'
                            ? 'Contest Winner'
                            : 'XX! Ultimate'

        const base = `Round ${ultimateIndex + 1} · ${name}`

        if (kind === 'tournament') return base

        const rewindCount = priorHistory.filter(
            (record) => (record.roundKind ?? 'tournament') === 'rewind' && sameLevel(record.level, level),
        ).length + 1

        return rewindCount === 1 ? `${base} • Rewind` : `${base} • Rewind ${rewindCount}`
    }

    const targetKey = songKeyOf(level)
    const tournamentRounds = priorHistory.filter((r) => (r.roundKind ?? 'tournament') === 'tournament')

    if (kind === 'tournament') {
        return `Round ${tournamentRounds.length + 1}`
    }

    let baseRoundIndex = -1
    for (let i = 0; i < priorHistory.length; i++) {
        const rec = priorHistory[i]!
        if ((rec.roundKind ?? 'tournament') === 'tournament' && songKeyOf(rec.level) === targetKey) {
            baseRoundIndex = priorHistory.slice(0, i + 1).filter(
                (r) => (r.roundKind ?? 'tournament') === 'tournament',
            ).length
            break
        }
    }

    const baseLabel = baseRoundIndex > 0 ? `Round ${baseRoundIndex}` : `Round ${Math.max(1, tournamentRounds.length)}`
    const priorRewindCount = priorHistory.filter(
        (r) => (r.roundKind ?? 'tournament') === 'rewind' && songKeyOf(r.level) === targetKey,
    ).length
    const rewindIndex = priorRewindCount + 1

    return rewindIndex === 1
        ? `${baseLabel} • Rewind`
        : `${baseLabel} • Rewind ${rewindIndex}`
}

function sanitizeWireResult(result: GameplayResult): GameplayResult {
    const wireGrade: GameplayResult['grade'] =
        result.grade === 'allPerfect' ||
        result.grade === 'fullCombo' ||
        result.grade === 'pass' ||
        result.grade === 'fail'
            ? result.grade
            : 'fail'

    return {
        grade: wireGrade,
        ...(result.disqualified ? { disqualified: true } : {}),
        arcadeScore: Number(result.arcadeScore) || 0,
        accuracyScore: Number(result.accuracyScore) || 0,
        combo: Number(result.combo) || 0,
        perfect: Number(result.perfect) || 0,
        great: Number(result.great) || 0,
        good: Number(result.good) || 0,
        miss: Number(result.miss) || 0,
        totalCount: Number(result.totalCount) || 0,
    }
}

function chartsForTournament(edition: EditionData, group: string): SheetChart[] {
    return group.trim() ? edition.groupStage : edition.final
}

function suggestionsFromCharts(
    charts: SheetChart[],
    userId: string,
) {
    return charts.map((chart) => ({
        userId,
        level: {
            address: chart.address,
            name: chart.name,
        },
    }))
}

function randomChart(charts: SheetChart[]): SheetChart {
    if (!charts.length) throw new Error('Ultimate seasonal pool is empty.')
    return charts[Math.floor(Math.random() * charts.length)]!
}

function sameLevel(
    a: Sil | null | undefined,
    b: { address?: string; name?: string } | null | undefined,
): boolean {
    if (!a || !b || !a.address || !a.name || !b.address || !b.name) return false
    return (
        a.address.replace(/\/+$/, '').toLowerCase() === b.address.replace(/\/+$/, '').toLowerCase() &&
        a.name.trim().toLowerCase() === b.name.trim().toLowerCase()
    )
}

const localize = (value: any): string => {
    if (typeof value === 'string') return value

    if (value && typeof value === 'object') {
        if (typeof value.en === 'string') return value.en

        const first = Object.values(value).find((v) => typeof v === 'string')
        return typeof first === 'string' ? first : ''
    }

    return ''
}

function descriptionText(value: any): string {
    if (typeof value === 'string') return value

    if (Array.isArray(value)) {
        return value.map(descriptionText).join('\n')
    }

    if (value && typeof value === 'object') {
        if (typeof value.en === 'string') return value.en

        return Object.values(value)
            .filter((v) => typeof v === 'string')
            .join('\n')
    }

    return ''
}

function extractDescriptionNumber(
    description: string,
    label: string,
): number | null {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const match = description.match(
        new RegExp(`${escaped}\\s*(?:•|:)\\s*(\\d+(?:\\.\\d+)?)`, 'i'),
    )

    if (!match) return null
    const value = Number(match[1])
    return Number.isFinite(value) ? value : null
}

function extractDifficulty(description: string): string {
    const match = description.match(
        /(?:^|\n)\s*Difficulty\s*(?:•|:)\s*(EASY|NORMAL|HARD|EXPERT|MASTER|APPEND)\b/i,
    )
    return match?.[1]?.toUpperCase() ?? ''
}

function extractComboCount(description: string): number | null {
    const match = description.match(
        /(?:^|\n)\s*(?:#COMBO\s*:\s*#SEPARATOR_COLON\s*:\s*|#COMBO\s*:\s*|Combo\s*(?:•|:)\s*)([\d,]+)/i,
    )
    if (!match) return null

    const value = Number(match[1].replace(/,/g, ''))
    return Number.isSafeInteger(value) && value > 0 ? value : null
}

async function fetchLevelInfo(
    level: Sil,
    sheetConstant?: number | null,
    displayTitle?: string | null,
): Promise<LevelInfo | null> {
    try {
        const base = new URL(level.address)

        if (
            (base.protocol !== 'https:' && base.protocol !== 'http:') ||
            base.username ||
            base.password
        ) {
            return null
        }

        const encodedName = encodeURIComponent(level.name)
        const root = base.toString().replace(/\/+$/, '')

        const paths = root.endsWith('/sonolus')
            ? [
                `${root}/levels/${encodedName}`,
                `${root}/sonolus/levels/${encodedName}`,
            ]
            : [
                `${root}/sonolus/levels/${encodedName}`,
                `${root}/levels/${encodedName}`,
            ]

        for (const path of paths) {
            try {
                const response = await fetch(path, {
                    headers: {
                        Accept: 'application/json',
                        'Cache-Control': 'no-cache',
                    },
                    cache: 'no-store',
                    signal: AbortSignal.timeout(8000),
                })

                if (!response.ok) continue

                const data: any = await response.json()
                const item = data.item ?? data
                if (!item || typeof item !== 'object') continue

                const description = descriptionText(data.description ?? item.description)

                const difficultyTags = Array.isArray(item.tags)
                    ? item.tags
                        .map((tag: any) => localize(tag?.title).trim())
                        .filter((tag: string) =>
                            /^(EASY|NORMAL|HARD|EXPERT|MASTER|APPEND)\b/i.test(tag),
                        )
                    : []

                const taggedDifficulty = difficultyTags[0] ?? ''
                const difficulty =
                    extractDifficulty(description) ||
                    taggedDifficulty.toUpperCase().match(
                        /EASY|NORMAL|HARD|EXPERT|MASTER|APPEND/,
                    )?.[0] ||
                    ''

                const firstTag = difficulty || taggedDifficulty
                const noteCount = extractComboCount(description)

                const rawRating = item.rating
                const parsedRating = typeof rawRating === 'number'
                    ? rawRating
                    : typeof rawRating === 'string'
                        ? Number(rawRating)
                        : NaN

                const rating = Number.isFinite(parsedRating) && parsedRating > 0
                    ? Math.round(parsedRating * 10) / 10
                    : null

                const descriptionConstant = extractDescriptionNumber(description, 'Constant')
                const constant = sheetConstant ?? descriptionConstant ?? rating

                const rawCoverUrl = typeof item?.cover?.url === 'string' && item.cover.url
                    ? (item.cover.url.startsWith('/')
                        ? `${root.replace(/\/sonolus$/, '')}${item.cover.url}`
                        : item.cover.url)
                    : null

                return {
                    title: displayTitle?.trim() || localize(item.title) || level.name,
                    firstTag: difficulty || firstTag,
                    rating,
                    constant,
                    noteCount,
                    difficulty,
                    coverUrl: rawCoverUrl,
                }
            } catch (error) {
                console.warn('Could not fetch level metadata:', path, error)
            }
        }
    } catch (error) {
        console.warn('Invalid level address:', level.address, error)
    }

    return null
}

type Ev = Record<string, unknown>
type Cmd = Record<string, any>

const isSil = (x: any): x is Sil =>
    !!x &&
    typeof x.address === 'string' &&
    typeof x.name === 'string'

const isNum = (x: unknown): x is number =>
    typeof x === 'number' &&
    Number.isFinite(x) &&
    x >= 0

const isResult = (r: any): r is GameplayResult =>
    !!r &&
    ['allPerfect', 'fullCombo', 'pass', 'fail', 'X'].includes(r.grade) &&
    [
        r.arcadeScore,
        r.accuracyScore,
        r.combo,
        r.perfect,
        r.great,
        r.good,
        r.miss,
        r.totalCount,
    ].every(isNum)

function isRoomStatus(value: unknown): value is RoomStatus {
    return ['selecting', 'preparing', 'playing'].includes(String(value))
}

function isUserStatus(value: unknown): value is UserStatus {
    return ['waiting', 'ready', 'skipped', 'playing'].includes(String(value))
}

function cleanDivisions(value: unknown): Record<string, string> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return {}
    }

    const result: Record<string, string> = {}

    for (const [handle, division] of Object.entries(value)) {
        if (
            typeof handle === 'string' &&
            typeof division === 'string' &&
            division.trim()
        ) {
            result[handle.trim()] = division.trim()
        }
    }

    return result
}

function cleanPoolCharts(value: unknown): SheetChart[] {
    if (!Array.isArray(value)) return []
    return value.filter(
        (entry): entry is SheetChart =>
            !!entry &&
            typeof entry === 'object' &&
            typeof (entry as SheetChart).address === 'string' &&
            typeof (entry as SheetChart).name === 'string',
    )
}

export class Room extends DurableObject<Env> {
    st: RoomState = fresh()

    constructor(ctx: DurableObjectState, env: Env) {
        super(ctx, env)

        this.ctx.setWebSocketAutoResponse(
            new WebSocketRequestResponsePair('ping', 'pong'),
        )

        ctx.blockConcurrencyWhile(async () => {
            const saved = await ctx.storage.get<Partial<RoomState>>('st')
            const base = fresh()

            this.st = {
                ...base,
                ...(saved ?? {}),
                createdAt: typeof saved?.createdAt === 'number' && saved.createdAt > 0
                    ? saved.createdAt
                    : Date.now(),
                settings: {
                    ...base.settings,
                    ...(saved?.settings ?? {}),
                },
                edition: typeof saved?.edition === 'string' ? saved.edition : '',
                editionOptions: Array.isArray(saved?.editionOptions)
                    ? saved.editionOptions.filter((value): value is string => typeof value === 'string')
                    : [],
                divisions: cleanDivisions(saved?.divisions),
                poolCharts: cleanPoolCharts(saved?.poolCharts),
                ultimateParticipants: Array.isArray(saved?.ultimateParticipants)
                    ? saved.ultimateParticipants.filter((x): x is string => typeof x === 'string')
                    : [],
                ultimateRoundIndex: Number.isInteger(saved?.ultimateRoundIndex)
                    ? Math.max(0, Math.min(6, saved!.ultimateRoundIndex as number))
                    : 0,
                ultimatePicksSaved: saved?.ultimatePicksSaved === true,
                reserved: saved?.reserved ?? null,
                configured: saved?.configured === true,
                hostId: typeof saved?.hostId === 'string' ? saved.hostId : '',
                masterId: typeof saved?.masterId === 'string'
                    ? saved.masterId
                    : (typeof saved?.hostId === 'string' ? saved.hostId : ''),
                leadId: typeof saved?.leadId === 'string'
                    ? saved.leadId
                    : (typeof saved?.hostId === 'string' ? saved.hostId : ''),
                hostName: typeof saved?.hostName === 'string' ? saved.hostName : '',
                hostHandle: typeof saved?.hostHandle === 'string' ? saved.hostHandle : '',
                status: isRoomStatus(saved?.status) ? saved.status : 'selecting',
                level: saved?.level && isSil(saved.level) ? saved.level : null,
                levelInfo: saved?.levelInfo ?? null,
                levelOptions: Array.isArray(saved?.levelOptions)
                    ? saved.levelOptions.filter(
                        (x) =>
                            x &&
                            typeof x.name === 'string' &&
                            typeof x.value === 'number' &&
                            Number.isFinite(x.value),
                    )
                    : [],
                suggestions: Array.isArray(saved?.suggestions)
                    ? saved.suggestions.filter(
                        (x) =>
                            x &&
                            typeof x.userId === 'string' &&
                            isSil(x.level),
                    )
                    : [],
                members: Array.isArray(saved?.members)
                    ? saved.members.filter(
                        (x) =>
                            x &&
                            typeof x.id === 'string' &&
                            typeof x.name === 'string' &&
                            typeof x.handle === 'string' &&
                            x.roomUser &&
                            typeof x.roomUser.authentication === 'string' &&
                            typeof x.roomUser.signature === 'string',
                    )
                    : [],
                statuses: saved?.statuses && typeof saved.statuses === 'object'
                    ? Object.fromEntries(
                        Object.entries(saved.statuses).filter(
                            ([, value]) => isUserStatus(value),
                        ),
                    ) as Record<string, UserStatus>
                    : {},
                results: saved?.results && typeof saved.results === 'object'
                    ? Object.fromEntries(
                        Object.entries(saved.results).filter(
                            ([, value]) => isResult(value),
                        ),
                    )
                    : {},
                resultsByRound: saved?.resultsByRound && typeof saved.resultsByRound === 'object'
                    ? saved.resultsByRound
                    : {},
                history: Array.isArray(saved?.history) ? saved.history : [],
                rankingPending: Array.isArray(saved?.rankingPending) ? saved.rankingPending : [],
                rankingLast: saved?.rankingLast ?? null,
                rankingClosing: saved?.rankingClosing === true,
                round: saved?.round &&
                    typeof saved.round.state === 'string' &&
                    typeof saved.round.seed === 'number'
                    ? {
                        state: saved.round.state,
                        seed: saved.round.seed,
                        kind: normalizeRoundMode(saved.round.kind),
                        label: typeof saved.round.label === 'string' ? saved.round.label : '',
                        rankingStartedAt: saved.round.rankingStartedAt,
                        rankingParticipants: saved.round.rankingParticipants,
                    }
                    : null,
            }

            const storedRoomType = String(this.st.settings.type)
            if (
                storedRoomType === 'groupStage' ||
                storedRoomType === 'final' ||
                storedRoomType === 'ultimateEdition'
            ) {
                this.st.settings.type = 'tournament'
            }

            if (!['tournament', 'casualRoom', 'rankedRoom'].includes(this.st.settings.type)) {
                this.st.settings.type = 'casualRoom'
            }

            this.st.settings.group = isOpenType(this.st.settings.type)
                ? ''
                : String(this.st.settings.group ?? '').trim()
            this.st.settings.edition ||= this.st.edition || getLiveEdition()
            this.st.settings.title ??= ''
            this.st.settings.random = this.st.settings.random === true
            this.st.settings.autoStart = this.st.settings.autoStart === true
            if (!['public', 'private', 'locked'].includes(this.st.settings.visibility)) {
                this.st.settings.visibility =
                    this.st.settings.type === 'casualRoom' ? 'public' : 'locked'
            }

            if (!['master', 'diamond', 'platinum', 'gold', 'silver', 'bronze', 'beginner'].includes(this.st.settings.tier)) {
                this.st.settings.tier = 'master'
            }

            this.st.settings.customSongs = normalizeCustomSongsMode(this.st.settings.customSongs)

            if (this.st.settings.type === 'rankedRoom') {
                this.st.settings.scoring = 'rankedMatch'
                this.st.settings.visibility = 'public'
                this.st.settings.random = false
            }

            if (!['pp', 'rankedMatch'].includes(this.st.settings.scoring)) {
                this.st.settings.scoring = 'pp'
            }

            const uniqueMembers = new Map<string, Member>()
            for (const member of this.st.members) {
                uniqueMembers.set(member.id, member)
            }
            this.st.members = [...uniqueMembers.values()]

            for (const member of this.st.members) {
                this.st.statuses[member.id] ??= 'waiting'
            }

            const memberIds = new Set(this.st.members.map((member) => member.id))
            for (const id of Object.keys(this.st.statuses)) {
                if (!memberIds.has(id)) delete this.st.statuses[id]
            }
            for (const id of Object.keys(this.st.results)) {
                if (!memberIds.has(id)) delete this.st.results[id]
            }

            if (this.st.status === 'playing' && !this.st.round) {
                this.st.status = 'selecting'
                for (const member of this.st.members) {
                    this.st.statuses[member.id] = 'waiting'
                }
            }

            if (this.st.status === 'playing') {
                for (const member of this.st.members) {
                    if (this.st.statuses[member.id] === 'skipped') {
                        this.st.statuses[member.id] = 'waiting'
                    }
                }
            }

            await ctx.storage.put('st', this.st)
        })
    }

    private isPoolSong(
        level: Sil | null | undefined,
        pool: SheetChart[] = this.st.poolCharts,
    ): boolean {
        if (!level) return false
        return pool.some(
            (chart) =>
                ROUND_SLOT_ID_RE.test(chart.id) &&
                sameLevel(level, chart),
        )
    }

    private computeRoundKind(
        level: Sil | null | undefined,
        priorHistory: RoundRecord[],
        pool: SheetChart[] = this.st.poolCharts,
    ): RoundKind {
        const editionHistory = priorHistory.filter(
            (record) => !record.edition || record.edition === this.st.edition,
        )

        if (isUltimateTournament(this.st.settings, this.st.edition)) {
            const index = pool.findIndex((chart) => sameLevel(level, chart))
            if (index < 0) return 'freeplay'

            const alreadyPlayed = editionHistory.some(
                (record) => sameLevel(record.level, level),
            )

            if (alreadyPlayed) return 'rewind'
            return index === this.st.ultimateRoundIndex ? 'tournament' : 'freeplay'
        }

        if (isOpenType(this.st.settings.type)) {
            return 'tournament'
        }

        if (pool.length === 0) return 'freeplay'

        const inPool = this.isPoolSong(level, pool)
        const hasPlayedPoolSongBefore = editionHistory.some((record) =>
            this.isPoolSong(record.level, pool),
        )

        if (inPool) {
            const alreadyPlayedThisSong = editionHistory.some((record) =>
                sameLevel(record.level, level),
            )

            return alreadyPlayedThisSong ? 'rewind' : 'tournament'
        }

        return hasPlayedPoolSongBefore ? 'freeplay' : 'warmup'
    }

    private activeSocketCount(): number {
        return this.ctx.getWebSockets().filter((ws) => !this.closing.has(ws)).length
    }

    private hasInfiniteLifespan(): boolean {
        return this.st.hostHandle === TOURNAMENT_HOST_HANDLE
    }

    private roomLifespanMs(): number {
        return this.st.settings.type === 'tournament'
            ? TOURNAMENT_EMPTY_ROOM_TTL_MS
            : MAX_ROOM_LIFESPAN_MS
    }

    private remainingLifespanMs(now = Date.now()): number {
        if (this.hasInfiniteLifespan()) return Infinity
        const lifespan = this.roomLifespanMs()
        if (!this.st.createdAt) return lifespan
        return Math.max(0, this.st.createdAt + lifespan - now)
    }

    private isExpired(now = Date.now()): boolean {
        if (this.hasInfiniteLifespan()) return false
        return this.st.createdAt > 0 &&
            now >= this.st.createdAt + this.roomLifespanMs()
    }

    private async scheduleNextAlarm(delayMs?: number): Promise<void> {
        const now = Date.now()

        if (this.st.rankingClosing) {
            await this.ctx.storage.setAlarm(now + 60000)
            return
        }

        if (this.st.rankingPending.length) {
            delayMs = Math.min(delayMs ?? 30000, 30000)
        }

        if (this.hasInfiniteLifespan()) {
            if (this.st.rankingPending.length) {
                await this.ctx.storage.setAlarm(now + (delayMs ?? 30000))
            } else {
                await this.ctx.storage.deleteAlarm()
            }
            return
        }

        const maxRemaining = this.remainingLifespanMs(now)

        if (maxRemaining <= 0) {
            await this.expireAndDestroy('room max lifespan reached')
            return
        }

        const connected = this.activeSocketCount()
        const defaultIdleDelay = connected === 0
            ? this.st.settings.type === 'tournament'
                ? maxRemaining
                : EMPTY_ROOM_TTL_MS
            : maxRemaining

        const targetDelay = delayMs === undefined
            ? defaultIdleDelay
            : Math.min(Math.max(1000, delayMs), maxRemaining)

        await this.ctx.storage.setAlarm(now + targetDelay)
    }

    private async expireAndDestroy(reason = 'room closed'): Promise<void> {
        const roomName = this.st.name
        const sockets = this.ctx.getWebSockets()

        await this.flushRanking()
        if (this.st.rankingPending.length) {
            this.st.rankingClosing = true
            await this.save()
            await this.ctx.storage.setAlarm(Date.now() + 60000)
        } else {
            this.st = fresh()
            await this.ctx.storage.deleteAll()
        }

        if (roomName) {
            await this.env.LOBBY
                .get(this.env.LOBBY.idFromName('main'))
                .remove(roomName)
                .catch(() => {})
        }

        for (const socket of sockets) {
            try {
                socket.close(4002, reason)
            } catch {
                // Socket may already be closed.
            }
        }
    }

    private diag(event: string, extra?: Record<string, unknown>) {
        const connectedIds = this.st.members
            .filter((m) => this.socketsOf(m.id).length > 0)
            .map((m) => m.id)

        console.log(`[Room:${this.st.name || 'init'}] ${event}`, {
            type: this.st.settings.type,
            edition: this.st.edition,
            group: this.st.settings.group,
            scoring: this.st.settings.scoring,
            status: this.st.status,
            round: this.st.round?.state ?? null,
            roundKind: this.st.round?.kind ?? null,
            historyLen: this.st.history.length,
            resultsKeys: Object.keys(this.st.results),
            connectedIds,
            statuses: this.st.statuses,
            ...extra,
        })
    }

    async closeForOwner(ownerId: string): Promise<void> {
        const currentOwner = this.st.configured
            ? this.st.hostId
            : this.st.reserved?.hostId

        if (!currentOwner || currentOwner !== ownerId) return

        await this.expireAndDestroy('replaced by a newer room')
    }

    async reserve(name: string, reservation: Reservation): Promise<void> {
        this.st = {
            ...fresh(),
            name,
            createdAt: Date.now(),
            reserved: reservation,
        }

        await this.save()
        await this.scheduleNextAlarm(RESERVED_ROOM_TTL_MS)
    }

    async configure(
        key: string,
        settings: RoomSettings,
        host: { id: string; name: string; handle: string },
    ): Promise<boolean> {
        if (this.isExpired()) {
            await this.expireAndDestroy('room expired')
            return false
        }

        const reservation = this.st.reserved

        if (
            !reservation ||
            reservation.key !== key ||
            reservation.hostId !== host.id ||
            reservation.hostHandle !== host.handle
        ) {
            console.error('[ROOM CONFIG] Reservation rejected:', {
                hasReservation: !!reservation,
                keyMatches: reservation?.key === key,
                hostIdMatches: reservation?.hostId === host.id,
                hostHandleMatches: reservation?.hostHandle === host.handle,
                expired: this.isExpired(),
            })
            return false
        }

        if (
            !isOpenType(settings.type) &&
            host.handle !== TOURNAMENT_HOST_HANDLE
        ) {
            console.error('[ROOM CONFIG] Tournament room creation denied:', {
                handle: host.handle,
                type: settings.type,
            })
            return false
        }

        if (settings.type === 'casualRoom' && !settings.title) {
            settings.title = defaultCustomRoomTitle(host.name)
        }

        const championshipEditions = (await readChampionshipEditions(this.env).catch((error) => {
            console.error('[ROOM CONFIG] Could not load Championship editions:', error)
            return []
        })).filter(edition => edition.active)
        const requestedName = (settings.edition || getLiveEdition()).trim().toUpperCase()
        const requestedStoredEdition = championshipEditions.find(edition => edition.name.toUpperCase() === requestedName || edition.code.toUpperCase() === requestedName)
        const editionOptions = championshipEditions.map(edition => edition.name)

        this.st.editionOptions = editionOptions

        if (!isOpenType(settings.type)) {
            const requestedEdition = (
                settings.edition || getLiveEdition()
            ).trim().toUpperCase()

            settings.edition = resolvePreselectedEdition(
                editionOptions,
                requestedEdition,
            )

            settings.group = (settings.group ?? '').trim()

            if (!settings.edition) {
                console.error('[ROOM CONFIG] No active Championship edition is available in the R2 edition store.')
                return false
            }

            if (isUltimateEdition(settings.edition) && settings.group.length > 0) {
                console.error('[ROOM CONFIG] Ultimate edition cannot have a group phase:', {
                    edition: settings.edition,
                    group: settings.group,
                })
                return false
            }
        }

        let editionData: EditionData | null = null
        let ultimateData: Awaited<ReturnType<typeof getUltimateEditionData>> | null = null
        let hadSavedUltimatePicks = false
        let poolCharts: SheetChart[] = []

        try {
            if (isUltimateTournament(settings, settings.edition)) {
                ultimateData = await getUltimateEditionData(settings.edition)

                const savedPicks = await getSavedUltimatePicks(
                    this.env,
                    ultimateData.edition,
                )

                hadSavedUltimatePicks = !!savedPicks

                const seasonalPicks: Partial<UltimatePicks> = {}

                for (const season of ['winter', 'spring', 'summer', 'fall'] as const) {
                    const saved = savedPicks?.[season]
                    const available = ultimateData.seasons[season]

                    if (saved) {
                        seasonalPicks[season] = saved
                    } else if (available.length > 0) {
                        seasonalPicks[season] = randomChart(available)
                    }
                }

                poolCharts = [
                    ...(['winter', 'spring', 'summer', 'fall'] as const)
                        .flatMap((season) =>
                            seasonalPicks[season] ? [seasonalPicks[season]!] : [],
                        ),
                    ...(ultimateData.contestWinner ? [ultimateData.contestWinner] : []),
                    ...(ultimateData.ultimate ? [ultimateData.ultimate] : []),
                ]
            } else if (settings.type === 'tournament') {
                const storedEdition = championshipEditions.find(edition => edition.name.toUpperCase() === settings.edition.toUpperCase() || edition.code.toUpperCase() === settings.edition.toUpperCase())
                if (storedEdition) {
                    const toSheetCharts = (items: typeof storedEdition.groupStage.A): SheetChart[] => items.flatMap(chart => {
                        const rawUrl = String(chart.url ?? '').trim()
                        if (!rawUrl) return []
                        try {
                            const parsed = new URL(rawUrl.replace(/^sonolus:\/\//i, 'https://'))
                            const match = parsed.pathname.match(/\/levels\/([^/]+)\/?$/i)
                            const name = match ? decodeURIComponent(match[1]!) : ''
                            if (!name) return []
                            return [{
                                id: chart.id,
                                url: rawUrl,
                                address: parsed.origin,
                                name,
                                displayTitle: chart.title || name,
                                coverUrl: chart.jacketUrl || null,
                            }]
                        } catch (error) {
                            console.warn('[ROOM CONFIG] Skipping invalid Championship chart URL:', chart.id, rawUrl, error)
                            return []
                        }
                    })
                    const group = storedEdition.groups.find(item => item.id === settings.group || item.name.toLowerCase() === settings.group.toLowerCase())
                    const set = group?.set ?? 'A'
                    const groupCharts = storedEdition.groupStage.enabled ? storedEdition.groupStage[set] : storedEdition.groupStage.A
                    const bracket = settings.group.trim().toLowerCase()
                    const standardFinalCharts = storedEdition.finalsCharts.standard || []
                    const legacyLowerFinalCharts = storedEdition.finalsCharts.lower || []
                    const standardWithLegacyFallback = Array.from(
                        { length: Math.max(standardFinalCharts.length, legacyLowerFinalCharts.length) },
                        (_, index) => {
                            const standard = standardFinalCharts[index]
                            const legacy = legacyLowerFinalCharts[index]
                            return standard && String(standard.url || '').trim() ? standard : legacy || standard
                        },
                    ).filter((chart): chart is NonNullable<typeof chart> => Boolean(chart))
                    const finalCharts = storedEdition.finalsCharts.separateBrackets
                        ? bracket === 'upper' ? storedEdition.finalsCharts.upper : standardWithLegacyFallback
                        : standardWithLegacyFallback
                    const groupPool = toSheetCharts(groupCharts)
                    const finalPool = toSheetCharts(finalCharts)
                    poolCharts = bracket === 'upper' || bracket === 'lower' ? finalPool : settings.group ? groupPool : finalPool
                    editionData = {
                        edition: storedEdition.name,
                        groupStage: groupPool,
                        final: finalPool,
                        divisions: Object.fromEntries(storedEdition.participants.map(participant => [participant.handle, storedEdition.groups.find(item => item.id === participant.groupId)?.name ?? ''])),
                        ultimateParticipants: [],
                    }
                } else {
                    console.error('[ROOM CONFIG] Selected tournament edition is not present in the active Championship store:', settings.edition)
                    return false
                }
            }
        } catch (error) {
            console.error(
                '[ROOM CONFIG] Edition sheet failure. Opening room without edition data:',
                error instanceof Error ? error.message : String(error),
                error instanceof Error ? error.stack : '',
            )

            editionData = null
            ultimateData = null
            hadSavedUltimatePicks = false
            poolCharts = []
        }

        this.st.edition = isOpenType(settings.type) ? '' : settings.edition
        this.st.divisions = editionData
            ? cleanDivisions(editionData.divisions)
            : {}
        this.st.ultimateParticipants = ultimateData?.participants ?? []
        this.st.ultimateRoundIndex = 0
        this.st.ultimatePicksSaved = hadSavedUltimatePicks
        this.st.poolCharts = poolCharts
        this.st.suggestions = suggestionsFromCharts(poolCharts, host.id)

        this.st.createdAt = Date.now()
        this.st.configured = true
        this.st.hostId = host.id
        this.st.masterId = host.id
        this.st.leadId = host.id
        this.st.hostName = host.name
        this.st.hostHandle = host.handle
        this.st.settings = {
            ...settings,
            roundMode: 'tournament',
        }
        this.st.reserved = null
        this.st.status = 'selecting'
        this.st.level = null
        this.st.levelInfo = null
        this.st.levelOptions = []
        this.st.round = null
        this.st.results = {}
        this.st.resultsByRound = {}
        this.st.history = []

        await this.save()
        await this.syncLobby()
        await this.scheduleNextAlarm()
        this.diag('configured', { poolCount: poolCharts.length })

        return true
    }

    async isOpen(): Promise<boolean> {
        if (this.isExpired()) {
            await this.expireAndDestroy('room expired')
            return false
        }
        return this.st.configured
    }

    async summary() {
        if (this.isExpired()) {
            await this.expireAndDestroy('room expired')
            return null
        }

        if (!this.st.configured) return null

        return {
            name: this.st.name,
            title: getRoomTitle(this.st.settings, this.st.edition, this.st.hostName),
            subtitle: this.subtitle(),
            master: this.st.members.find(
                (member) => member.id === this.effectiveMasterId(),
            )?.name ?? this.st.hostName,
            hostId: this.st.hostId,
            hostHandle: this.st.hostHandle || this.st.members.find((member) => member.id === this.st.hostId)?.handle || '',
            visibility: this.st.settings.visibility,
            type: this.st.settings.type,
            tier: this.st.settings.tier,
            edition: this.st.edition,
            level: this.st.level,
            coverUrl: this.st.levelInfo?.coverUrl ?? null,
        }
    }

    async canJoin(user: { id: string; handle: string }): Promise<string | null> {
        if (this.isExpired()) {
            await this.expireAndDestroy('room expired')
            return 'This room has expired.'
        }

        if (!this.st.configured) return 'This room does not exist.'

        const s = this.st.settings
        if (user.id === this.st.hostId || user.handle === TOURNAMENT_HOST_HANDLE) return null
        if (s.visibility === 'locked') return 'This room is locked.'

        return null
    }

    private subtitle(): string {
        const s = this.st.settings
        const access = s.visibility === 'locked' ? 'Locked' : s.visibility === 'private' ? 'Private' : 'Public'

        if (s.type === 'rankedRoom') return (s.tier || 'master').toUpperCase()
        if (s.type === 'casualRoom') return access

        return `${SCORING_MODES[s.scoring]} · ${access}${s.random ? ' · Random' : ''}${s.autoStart ? ' · Auto Start' : ''}`
    }

    async fetch(request: Request): Promise<Response> {
        if (this.st.rankingClosing) return new Response('Room closed', { status: 404 })
        if (this.isExpired()) {
            await this.expireAndDestroy('room expired')
            return new Response('Room expired', { status: 404 })
        }

        if (request.headers.get('Upgrade') !== 'websocket') {
            return new Response('Expected WebSocket', { status: 426 })
        }

        let join: JoinSession | null
        try {
            join = JSON.parse(
                decodeURIComponent(request.headers.get('x-join') ?? 'null'),
            ) as JoinSession | null
        } catch {
            return new Response('Invalid join session', { status: 400 })
        }

        if (
            !join ||
            !this.st.configured ||
            join.room !== this.st.name ||
            !join.user ||
            typeof join.user.id !== 'string' ||
            !join.roomUser ||
            typeof join.roomUser.authentication !== 'string' ||
            typeof join.roomUser.signature === 'string' === false
        ) {
            return new Response('No such room', { status: 404 })
        }

        const { 0: client, 1: server } = new WebSocketPair()
        const user = join.user

        const oldSockets = this.socketsOf(user.id)
        const wasConnected = oldSockets.length > 0

        const existingMember = this.st.members.find((member) => member.id === user.id)
        const member: Member = existingMember ?? {
            id: user.id,
            name: user.name,
            handle: user.handle,
            roomUser: join.roomUser,
        }

        member.name = user.name
        member.handle = user.handle
        member.roomUser = join.roomUser

        this.st.members = this.st.members.filter((entry) => entry.id !== user.id)
        this.st.members.push(member)
        this.st.statuses[user.id] = wasConnected ? (this.st.statuses[user.id] ?? 'waiting') : 'waiting'

        this.ctx.acceptWebSocket(server)
        server.serializeAttachment({ userId: user.id })

        for (const oldSocket of oldSockets) {
            this.closing.add(oldSocket)
            try {
                oldSocket.close(4000, 'replaced')
            } catch {
                // Previous socket may already be closed.
            }
        }

        await this.save()

        this.send(server, this.view(user.id))

        if (!wasConnected) {
            this.sendExcept(user.id, {
                type: 'addUser',
                user: member.roomUser,
            })
        }

        this.syncLeadership()

        this.pushScoreboard()
        await this.maybeSaveUltimatePicks()

        this.send(server, {
            type: 'updateTitle',
            title: getRoomTitle(this.st.settings, this.st.edition, this.st.hostName),
        })

        this.diag('ws-join', { userId: user.id, wasConnected })
        await this.maybeFinishRound(true)
        await this.save()
        await this.scheduleNextAlarm()

        return new Response(null, {
            status: 101,
            webSocket: client,
        })
    }

    async webSocketMessage(
        ws: WebSocket,
        raw: string | ArrayBuffer,
    ): Promise<void> {
        if (this.isExpired()) {
            await this.expireAndDestroy('room expired')
            return
        }

        const attachment = ws.deserializeAttachment() as { userId: string } | null
        if (!attachment || typeof raw !== 'string') return

        let command: Cmd
        try {
            command = JSON.parse(raw)
        } catch {
            return
        }

        if (!this.st.members.some((member) => member.id === attachment.userId)) {
            return
        }

        try {
            await this.handle(attachment.userId, command)
        } catch (error) {
            console.error('Room command failed:', command?.type, error)
            this.diag('command-error', {
                userId: attachment.userId,
                cmdType: command?.type,
                error: error instanceof Error ? error.message : String(error),
            })
            this.resync(attachment.userId)
        }

        await this.save()
        await this.scheduleNextAlarm()
    }

        async webSocketClose(
        ws: WebSocket,
        code?: number,
        reason?: string,
        wasClean?: boolean,
    ): Promise<void> {
        const attachment = ws.deserializeAttachment() as { userId: string } | null
        if (!attachment) return

        this.closing.add(ws)

        if (this.socketsOf(attachment.userId).some((socket) => socket !== ws)) {
            return
        }

        this.diag('ws-close', {
            userId: attachment.userId,
            code: code ?? null,
            reason: reason ?? '',
            wasClean: wasClean ?? null,
        })

        await this.dropMember(attachment.userId, true, true)
    }

    async webSocketError(ws: WebSocket, error: unknown): Promise<void> {
        const attachment = ws.deserializeAttachment() as { userId: string } | null

        this.diag('ws-error', {
            userId: attachment?.userId ?? null,
            error: error instanceof Error ? error.message : String(error),
        })

        await this.webSocketClose(ws)
    }

    async alarm(): Promise<void> {
        this.diag('alarm-fired')
        await this.flushRanking()
        if (this.st.rankingClosing) {
            await this.expireAndDestroy('room closed')
            return
        }

        if (this.isExpired()) {
            await this.expireAndDestroy('room max lifespan reached')
            return
        }

        await this.maybeFinishRound(true)
        await this.save()

                if (
            this.activeSocketCount() === 0 &&
            !this.hasInfiniteLifespan()
        ) {
            await this.expireAndDestroy('empty room expired')
            return
        }

        await this.scheduleNextAlarm()
    }

    private async closeRoom(uid: string): Promise<void> {
        if (uid !== this.st.hostId) {
            return this.resync(uid)
        }

        await this.expireAndDestroy('room closed by host')
    }

    private async handle(uid: string, cmd: Cmd): Promise<void> {
        const state = this.st
        if (state.rankingClosing) return
        const isMaster = uid === this.effectiveMasterId()
        const isLead = uid === this.effectiveLeadId()

        switch (cmd.type) {
            case 'updateLevel': {
                if (
                    !isLead ||
                    state.status !== 'selecting' ||
                    !isSil(cmd.level)
                ) {
                    return this.resync(uid)
                }

                if (
                    state.settings.type === 'rankedRoom' ||
                    (state.settings.type === 'casualRoom' && state.settings.random) ||
                    (isUltimateTournament(state.settings, state.edition) && state.hostHandle !== TOURNAMENT_HOST_HANDLE)
                ) {
                    return this.resync(uid)
                }

                if (state.levelOptions.length > 0) {
                    state.levelOptions = []
                    this.sendAll({ type: 'updateLevelOptions', levelOptions: [] })
                }

                state.level = {
                    address: cmd.level.address,
                    name: cmd.level.name,
                }
                state.levelInfo = null

                this.sendLevel()
                this.pushScoreboard()

                const selectedChart = state.poolCharts.find(
                    (chart) => sameLevel(cmd.level, chart),
                )
                state.levelInfo = await fetchLevelInfo(
    state.level,
    selectedChart?.constant,
    selectedChart?.displayTitle,
)
                this.pushScoreboard()
                return
            }

            case 'updateOptionValues': {
                if (
                    typeof cmd.optionValues === 'string' &&
                    new URLSearchParams(cmd.optionValues).get('type') === 'closeRoom'
                ) {
                    return this.closeRoom(uid)
                }

                const parsed =
                    typeof cmd.optionValues === 'string'
                        ? parseSettings(cmd.optionValues, state.settings, state.hostName)
                        : null

                const member = state.members.find((entry) => entry.id === uid)
                const tournamentHost = member?.handle === TOURNAMENT_HOST_HANDLE

                if (
                    !isMaster ||
                    !parsed ||
                    parsed.type !== state.settings.type ||
                    (!tournamentHost && !isOpenType(parsed.type)) ||
                    state.status !== 'selecting'
                ) {
                    return this.resync(uid)
                }

                const previousRandom = state.settings.random

                const nextSettings: RoomSettings = {
                    ...state.settings,
                    roundMode: 'tournament',
                }

                if (state.settings.type === 'tournament') {
                    nextSettings.visibility =
                        parsed.visibility === 'public' ? 'public' : 'locked'
                }

                if (state.settings.type === 'casualRoom') {
                    nextSettings.visibility =
                        parsed.visibility === 'private' ? 'private' : 'public'

                    nextSettings.random = parsed.random
                    nextSettings.autoStart = parsed.autoStart
                }

                if (state.settings.type === 'rankedRoom') {
                    nextSettings.autoStart = parsed.autoStart
                    nextSettings.vocalType = parsed.vocalType
                }

                state.settings = nextSettings

                this.sendTo(uid, {
                    type: 'updateOptionValues',
                    optionValues: serializeSettings(state.settings),
                })

                this.sendAll({
                    type: 'updateTitle',
                    title: getRoomTitle(state.settings, state.edition, state.hostName),
                })

                await this.syncLobby()

                if (
                    state.settings.type === 'casualRoom' &&
                    !previousRandom &&
                    state.settings.random
                ) {
                    await this.applyRandomLevel(true)
                }

                return
            }

            case 'updateStatus': {
                this.diag('updateStatus-command', {
                    userId: uid,
                    requested: cmd.status,
                    current: state.status,
                    isMaster,
                })
                return isMaster
                    ? this.changeStatus(uid, cmd.status)
                    : this.resync(uid)
            }

            case 'removeUser': {
                if (
                    !isMaster ||
                    cmd.userId === uid ||
                    !state.members.some((member) => member.id === cmd.userId)
                ) {
                    return this.resync(uid)
                }

                const target = cmd.userId as string

                for (const socket of this.socketsOf(target)) {
                    this.closing.add(socket)
                    try {
                        socket.close(4001, 'kicked')
                    } catch {
                        // Socket may already be closed.
                    }
                }

                await this.dropMember(target, true, true)
                return
            }

            case 'resetScoreboard': {
                if (!isMaster || (this.rankingEnabled() && state.status === 'playing')) return this.resync(uid)

                state.history = []
                state.results = {}
                state.resultsByRound = {}
                this.pushScoreboard()
                return
            }

            case 'addSuggestion': {
                if (
                    state.settings.type === 'rankedRoom' ||
                    (!isMaster && state.settings.type !== 'casualRoom') ||
                    !isSil(cmd.level)
                ) {
                    return this.resync(uid)
                }

                const alreadyExists = state.suggestions.some(
                    (entry) =>
                        entry.level.address === cmd.level.address &&
                        entry.level.name === cmd.level.name,
                )

                if (!alreadyExists) {
                    const suggestion = {
                        userId: uid,
                        level: {
                            address: cmd.level.address,
                            name: cmd.level.name,
                        },
                    }

                    state.suggestions.push(suggestion)

                    const event = {
                        type: 'addSuggestion',
                        suggestion,
                    }

                    if (state.settings.type === 'casualRoom') {
                        this.sendAll(event)
                    } else {
                        this.sendHost(event)
                    }
                }

                await this.applyRandomLevel(false)
                return
            }

            case 'removeSuggestion': {
                const index = state.suggestions.findIndex(
                    (entry) =>
                        entry.userId === cmd.suggestion?.userId &&
                        entry.level.address === cmd.suggestion?.level?.address &&
                        entry.level.name === cmd.suggestion?.level?.name,
                )

                if (!isMaster || index < 0) {
                    return this.resync(uid)
                }

                const [removed] = state.suggestions.splice(index, 1)

                this.sendHost({
                    type: 'removeSuggestion',
                    suggestion: removed,
                })

                return
            }

            case 'clearSuggestions': {
                if (!isMaster) return this.resync(uid)

                state.suggestions = []
                this.sendHost({ type: 'clearSuggestions' })
                return
            }

            case 'swapSuggestions': {
                const find = (suggestion: any) =>
                    state.suggestions.findIndex(
                        (entry) =>
                            entry.userId === suggestion?.userId &&
                            entry.level.address === suggestion?.level?.address &&
                            entry.level.name === suggestion?.level?.name,
                    )

                const a = find(cmd.suggestionA)
                const b = find(cmd.suggestionB)

                if (!isMaster || a < 0 || b < 0 || a === b) {
                    return this.resync(uid)
                }

                ;[state.suggestions[a], state.suggestions[b]] = [
                    state.suggestions[b]!,
                    state.suggestions[a]!,
                ]

                this.sendHost({
                    type: 'swapSuggestions',
                    suggestionA: cmd.suggestionA,
                    suggestionB: cmd.suggestionB,
                })

                return
            }

            case 'updateLead': {
                const target = typeof cmd.lead === 'string' ? cmd.lead : ''

                if (
                    !isMaster ||
                    !target ||
                    !state.members.some(
                        (member) =>
                            member.id === target &&
                            this.socketsOf(member.id).length > 0,
                    )
                ) {
                    return this.resync(uid)
                }

                state.leadId = target
                this.syncLeadership()
                await this.save()
                return
            }

            case 'updateMaster': {
                const target = typeof cmd.master === 'string' ? cmd.master : ''

                if (
                    !isMaster ||
                    !target ||
                    !state.members.some(
                        (member) =>
                            member.id === target &&
                            this.socketsOf(member.id).length > 0,
                    )
                ) {
                    return this.resync(uid)
                }

                state.masterId = target
                this.syncLeadership()
                await this.save()
                return
            }

            case 'updateAutoExit':
            case 'updateIsSuggestionsLocked':
                return this.resync(uid)

            case 'updateLevelOption': {
                const entry = cmd.levelOption

                if (
                    !isLead ||
                    state.settings.type !== 'casualRoom' ||
                    state.status !== 'selecting' ||
                    !entry ||
                    typeof entry.name !== 'string' ||
                    typeof entry.value !== 'number' ||
                    !Number.isFinite(entry.value)
                ) {
                    return this.resync(uid)
                }

                const next = { name: entry.name, value: entry.value }
                const at = state.levelOptions.findIndex((x) => x.name === next.name)

                if (at >= 0) state.levelOptions[at] = next
                else state.levelOptions.push(next)

                this.sendAll({ type: 'updateLevelOption', levelOption: next })
                return
            }

            case 'updateUserStatus': {
    const wanted = cmd.status as UserStatus
    const allowed: UserStatus[] =
        isMaster ||
        state.settings.type === 'rankedRoom' ||
        state.settings.autoStart
            ? ['waiting', 'ready', 'skipped']
            : ['waiting', 'ready']

                if (
                    state.status !== 'preparing' ||
                    !allowed.includes(wanted)
                ) {
                    return this.resync(uid)
                }

                                state.statuses[uid] = wanted

                this.sendAll({
                    type: 'updateUserStatus',
                    userStatus: {
                        userId: uid,
                        status: wanted,
                    },
                })

                const activeMembers = state.members.filter(
                    (member) => this.socketsOf(member.id).length > 0,
                )

                const allSkipped =
                    activeMembers.length > 0 &&
                    activeMembers.every(
                        (member) => state.statuses[member.id] === 'skipped',
                    )

                                                
                if (allSkipped && state.settings.type === 'rankedRoom') {
                    const previousLevel = state.level

                    state.status = 'selecting'
                    state.level = null
                    state.levelInfo = null
                    state.levelOptions = []

                    for (const member of state.members) {
                        state.statuses[member.id] = 'waiting'
                    }

                    let nextPick: SheetChart | null = null

                    try {
                        nextPick = await pickRankedLevel(
                            state.settings.tier as RankedTier,
                            state.settings.customSongs,
                            state.settings.vocalType ?? 'virtualSinger',
                            this.env,
                            previousLevel ?? undefined,
                        )
                    } catch (error) {
                        console.error('Could not pick the next ranked level after skipping:', error)
                    }

                    if (!nextPick) {
                        this.sendAll({
                            type: 'updateStatus',
                            status: 'selecting',
                        })

                        for (const member of activeMembers) {
                            this.resync(member.id)
                        }

                        await this.save()
                        this.diag('all-players-skipped-no-level')
                        return
                    }

                    state.level = {
                        address: nextPick.address,
                        name: nextPick.name,
                    }

                    const info = await fetchLevelInfo(
    state.level,
    nextPick.constant ?? nextPick.playLevel,
    nextPick.displayTitle,
)

                                        state.levelInfo = {
                        title: nextPick.displayTitle ?? info?.title ?? nextPick.name,
                        firstTag: nextPick.difficulty ?? info?.firstTag ?? '',
                        rating: nextPick.playLevel ?? info?.rating ?? null,
                        constant: nextPick.constant ?? nextPick.playLevel ?? info?.constant ?? null,
                        constantSource: nextPick.constantSource ?? 'rating',
                        noteCount: nextPick.noteCount ?? info?.noteCount ?? null,
                        judgment: nextPick.judgment ?? null,
                        difficulty: nextPick.difficulty ?? info?.difficulty ?? '',
                        coverUrl: nextPick.coverUrl ?? info?.coverUrl ?? null,
                    }

                    // Clients must return to selecting before receiving the new level.
                    this.sendAll({
                        type: 'updateStatus',
                        status: 'selecting',
                    })

                    this.sendAll({
                        type: 'updateLevel',
                        level: state.level,
                    })

                    this.sendAll({
                        type: 'updateLevelOptions',
                        levelOptions: [],
                    })

                    // Move directly to preparing without picking another song.
                    state.status = 'preparing'

                    this.sendAll({
                        type: 'updateStatus',
                        status: 'preparing',
                    })

                    await this.save()
                    this.diag('all-players-skipped')
                }

                const allPlayersReadyOrSkipped =
                    activeMembers.length > 0 &&
                    activeMembers.every(
                        (member) =>
                            state.statuses[member.id] === 'ready' ||
                            state.statuses[member.id] === 'skipped',
                    )

                const atLeastOneReady = activeMembers.some(
                    (member) => state.statuses[member.id] === 'ready',
                )

                if (
                    state.settings.autoStart &&
                    state.status === 'preparing' &&
                    allPlayersReadyOrSkipped &&
                    atLeastOneReady
                ) {
                    const masterId = this.effectiveMasterId()

                    if (masterId) {
                        await this.changeStatus(masterId, 'playing')
                    }
                }

                return
            }

            case 'startGameplay': {
                if (
                    state.status !== 'playing' ||
                    !state.round ||
                    cmd.state !== state.round.state ||
                    state.statuses[uid] !== 'ready'
                ) {
                    return this.resync(uid)
                }

                state.statuses[uid] = 'playing'
                const rankedParticipant = state.round.rankingParticipants?.find(p => p.id === uid)
                if (rankedParticipant) rankedParticipant.started = true

                this.sendAll({
                    type: 'updateUserStatus',
                    userStatus: {
                        userId: uid,
                        status: 'playing',
                    },
                })

                return
            }

            case 'finishGameplay': {
                const valid =
                    state.status === 'playing' &&
                    state.round &&
                    cmd.state === state.round.state &&
                    isResult(cmd.result) &&
                    (!state.round.rankingParticipants || state.round.rankingParticipants.some(p => p.id === uid && p.started)) &&
                    !state.results[uid]

                if (!valid) {
                    this.diag('finishGameplay-rejected', { userId: uid })
                    return this.resync(uid)
                }

                const expectedCount = state.levelInfo?.noteCount ?? null
                const judgedCount =
                    (Number(cmd.result.perfect) || 0) +
                    (Number(cmd.result.great) || 0) +
                    (Number(cmd.result.good) || 0) +
                    (Number(cmd.result.miss) || 0)

                const incomplete =
                    expectedCount !== null && (judgedCount < expectedCount || (this.rankingEnabled() && judgedCount !== expectedCount))

                const result: GameplayResult = {
                    ...cmd.result,
                    grade: cmd.result.grade === 'X' ? 'fail' : cmd.result.grade,
                    disqualified:
                        incomplete ||
                        cmd.result.disqualified === true ||
                        cmd.result.grade === 'X',
                }

                state.results[uid] = result
                state.statuses[uid] = 'waiting'

                this.sendAll({
                    type: 'updateUserStatus',
                    userStatus: {
                        userId: uid,
                        status: 'waiting',
                    },
                })

                this.sendResult(uid, result)
                this.pushScoreboard()
                this.diag('finishGameplay-accepted', {
                    userId: uid,
                    grade: result.grade,
                    disqualified: result.disqualified === true,
                })

                await this.maybeFinishRound(true)
                return
            }

            case 'addChatMessage': {
                const incoming = cmd.message
                let message: Ev | null = null

                if (
                    incoming?.type === 'quick' &&
                    ['hello', 'glhf', 'gg', 'ns', 'ty'].includes(incoming.value)
                ) {
                    message = {
                        userId: uid,
                        type: 'quick',
                        value: incoming.value,
                    }
                } else if (
                    incoming?.type === 'text' &&
                    typeof incoming.value === 'string' &&
                    incoming.value.trim()
                ) {
                    message = {
                        userId: uid,
                        type: 'text',
                        value: incoming.value.slice(0, 200),
                    }
                }

                if (!message) return

                for (const member of state.members) {
                    const event: Ev = {
                        type: 'addChatMessage',
                        message,
                    }

                    if (member.id === uid && typeof cmd.nonce === 'number') {
                        event.nonce = cmd.nonce
                    }

                    this.sendTo(member.id, event)
                }

                return
            }

            case 'reportUser':
            default:
                return
        }
    }

    private async changeStatus(
        uid: string,
        next: RoomStatus,
    ): Promise<void> {
        const state = this.st
        const current = state.status

        const waitAll = () => {
            for (const member of state.members) {
                state.statuses[member.id] = 'waiting'
            }
        }

        if (current === 'selecting' && next === 'preparing') {
            if (state.settings.type === 'rankedRoom') {
                let pick: SheetChart | null = null

                try {
                    pick = await pickRankedLevel(
    state.settings.tier as RankedTier,
    state.settings.customSongs,
    state.settings.vocalType ?? 'virtualSinger',
    this.env,
    state.level ?? undefined,
)
                } catch (error) {
                    console.error('Could not pick a ranked level:', error)
                }

                if (state.status !== 'selecting' || !pick) {
                    return this.resync(uid)
                }

                state.level = { address: pick.address, name: pick.name }
                const info = await fetchLevelInfo(state.level, pick.constant ?? pick.playLevel, pick.displayTitle)
                                state.levelInfo = {
                    title: pick.displayTitle ?? info?.title ?? pick.name,
                    firstTag: pick.difficulty ?? info?.firstTag ?? '',
                    rating: pick.playLevel ?? info?.rating ?? null,
                    constant: pick.constant ?? pick.playLevel ?? info?.constant ?? null,
                    constantSource: pick.constantSource ?? 'rating',
                    noteCount: pick.noteCount ?? info?.noteCount ?? null,
                    judgment: pick.judgment ?? null,
                    difficulty: pick.difficulty ?? info?.difficulty ?? '',
                    coverUrl: pick.coverUrl ?? info?.coverUrl ?? null,
                }
                state.levelOptions = []

                this.sendAll({ type: 'updateLevel', level: state.level })
                this.sendAll({ type: 'updateLevelOptions', levelOptions: [] })
            } else if (
                state.settings.type === 'casualRoom' &&
                state.settings.random
            ) {
                await this.applyRandomLevel(true)
                if (state.status !== 'selecting') return this.resync(uid)
            }
        }

        if (current === 'selecting' && next === 'preparing' && state.level) {
            state.status = 'preparing'
            waitAll()

            if (!isOpenType(state.settings.type)) {
                for (const member of state.members) {
                    if (member.id !== state.hostId) {
                        this.sendTo(member.id, {
                            type: 'updateLevel',
                            level: state.level,
                        })
                    }
                }
            }

            this.sendAll({
                type: 'updateStatus',
                status: 'preparing',
            })
            this.diag('status-preparing', { level: state.level.name })
                } else if (current === 'preparing' && next === 'selecting') {
            if (state.settings.type === 'rankedRoom') {
                return this.resync(uid)
            }

            state.status = 'selecting'
            waitAll()

            this.sendAll({
                type: 'updateStatus',
                status: 'selecting',
            })
            this.diag('status-selecting-from-preparing')
        } else if (current === 'preparing' && next === 'playing') {
                const activeMembers = state.members.filter(
        member => this.socketsOf(member.id).length > 0,
    )
    const allSkipped = activeMembers.length > 0 &&
        activeMembers.every(member => state.statuses[member.id] === 'skipped')

    if (state.settings.type === 'rankedRoom' && allSkipped) {
        state.status = 'selecting'
        waitAll()

        this.sendAll({
            type: 'updateStatus',
            status: 'selecting',
        })

        this.diag('ranked-song-skipped')
        await this.changeStatus(uid, 'preparing')
        return
    }
            const readyMembers = state.members.filter(
                (member) =>
                    this.socketsOf(member.id).length > 0 &&
                    state.statuses[member.id] === 'ready',
            )

            if (!state.level || readyMembers.length === 0) {
                return this.resync(uid)
            }

            const editionHistory = state.history.filter(
                (record) => !record.edition || record.edition === this.st.edition,
            )

            const ultimate = isUltimateTournament(state.settings, state.edition)
            const kind = this.computeRoundKind(state.level, editionHistory)
                        const label = buildRoundLabel(
                state.level,
                kind,
                editionHistory,
                isOpenType(state.settings.type),
                ultimate ? state.poolCharts : [],
            )

            state.settings.roundMode = kind
            state.status = 'playing'
            state.results = {}

            const skippedMembers = state.members.filter(
                (member) =>
                    this.socketsOf(member.id).length > 0 &&
                    state.statuses[member.id] === 'skipped',
            )

            for (const member of skippedMembers) {
                state.results[member.id] = {
                    grade: 'fail',
                    disqualified: true,
                    arcadeScore: 0,
                    accuracyScore: 0,
                    combo: 0,
                    perfect: 0,
                    great: 0,
                    good: 0,
                    miss: 0,
                    totalCount: 0,
                }
            }

            state.round = {
                state: crypto.randomUUID(),
                seed: Math.random(),
                kind,
                label,
                ...(this.rankingEnabled() ? {
                    rankingStartedAt: Date.now(),
                    rankingParticipants: readyMembers.map(m => ({ id: m.id, handle: m.handle, name: m.name, started: false })),
                } : {}),
            }

            this.sendAll({
                type: 'updateStatus',
                status: 'playing',
            })

            for (const member of skippedMembers) {
                this.sendResult(member.id, state.results[member.id]!)
            }

            const start = {
                type: 'startRound',
                state: state.round.state,
                seed: state.round.seed,
            }

            for (const member of readyMembers) {
                this.sendTo(member.id, start)
            }

            this.pushScoreboard()
            this.diag('status-playing', { readyCount: readyMembers.length, kind, label })
        } else if (current === 'playing' && next === 'selecting') {
            let completedRound: RoundRecord | null = null
            const rankMatch = this.roundBusy() ? null : this.makeRankMatch()

            if (Object.keys(state.results).length > 0) {
                const roundIdx = state.history.length
                state.resultsByRound[roundIdx] = Object.fromEntries(
                    Object.entries(state.results).map(([k, v]) => [k, sanitizeWireResult(v)]),
                )
                completedRound = this.makeRoundRecord(state.history)
                state.history.push(completedRound)
            }

            state.round = null
            state.status = 'selecting'
            waitAll()

            if (state.settings.type === 'rankedRoom') {
                state.level = null
                state.levelInfo = null
                this.sendAll({ type: 'updateLevel', level: null })
            }

            if (
                isUltimateTournament(state.settings, state.edition) &&
                completedRound?.roundKind === 'tournament'
            ) {
                const completedIndex = state.poolCharts.findIndex(
                    (chart) => sameLevel(completedRound!.level, chart),
                )

                if (completedIndex === state.ultimateRoundIndex) {
                    state.ultimateRoundIndex++

                    if (state.ultimateRoundIndex < state.poolCharts.length) {
                        const nextChart = state.poolCharts[state.ultimateRoundIndex]!
                        state.level = { address: nextChart.address, name: nextChart.name }
                        state.levelInfo = await fetchLevelInfo(
    state.level,
    nextChart.constant,
    nextChart.displayTitle,
)
                        state.levelOptions = []
                        this.sendLevel()
                    } else {
                        await this.maybeSaveUltimatePicks()
                    }
                }
            }

            if (rankMatch) state.rankingPending.push(rankMatch)
            // Persist before the cross-object call; the ranking DO deduplicates the round UUID.
            await this.save()
            this.sendAll({ type: 'updateStatus', status: 'selecting' })
            await this.flushRanking()
            this.pushScoreboard()
            await this.applyRandomLevel(true)

            for (const member of state.members) {
                if (this.socketsOf(member.id).length > 0) this.resync(member.id)
            }

            this.diag('status-selecting-from-playing')
        }
    }

    private rankingEnabled(): boolean {
        return this.st.settings.type === 'rankedRoom' && isRankedTier(this.st.settings.tier)
    }

    private makeRankMatch(): RankMatch | null {
        const s = this.st
        const round = s.round
        const info = s.levelInfo
        if (!this.rankingEnabled() || !round?.rankingParticipants?.length || !round.rankingStartedAt || !s.level || !info) return null
        if (!Object.keys(s.results).length || !round.rankingParticipants.some(p => isRegistered(p.handle) && p.started)) return null
        return {
            id: round.state, startedAt: round.rankingStartedAt, endedAt: Date.now(), tier: s.settings.tier,
                                                chart: {
                key: songKeyOf(s.level),
                title: info.title,
                difficulty: info.difficulty,
                rating: info.rating,
                constant: info.constant,
                constantSource: info.constantSource,
                noteCount: info.noteCount,
                judgment: info.judgment ?? null,
                coverUrl: info.coverUrl ?? null,
            },
            participants: round.rankingParticipants.map(p => ({ ...p, result: s.results[p.id] })),
        }
    }

    private rankingFlush?: Promise<void>
    private async flushRanking(): Promise<void> {
        if (this.rankingFlush) return this.rankingFlush
        if (!this.st.rankingPending.length) return
        const run = async () => {
            const ranking = this.env.RANKING.get(this.env.RANKING.idFromName('main'))
            while (this.st.rankingPending.length) {
                const match = this.st.rankingPending[0]!
                const receipt = await ranking.recordMatch(match)
                if (this.st.rankingPending[0]?.id === match.id) this.st.rankingPending.shift()
                if (!this.st.rankingLast || receipt.playedAt >= this.st.rankingLast.playedAt) this.st.rankingLast = receipt
                await this.save()
            }
        }
        this.rankingFlush = run().catch(error => console.error('[Ranking] Pending match will retry:', error)).finally(() => { this.rankingFlush = undefined })
        await this.rankingFlush
        this.pushScoreboard()
    }

    private makeRoundRecord(priorHistory: RoundRecord[] = this.st.history): RoundRecord {
        const info = this.st.levelInfo
        const editionHistory = priorHistory.filter(
            (record) => !record.edition || record.edition === this.st.edition,
        )
        const ultimate = isUltimateTournament(this.st.settings, this.st.edition)
        const kind: RoundKind =
            this.st.round?.kind ?? this.computeRoundKind(this.st.level, editionHistory)
        const label =
            this.st.round?.label ||
            buildRoundLabel(
                this.st.level,
                kind,
                editionHistory,
                isOpenType(this.st.settings.type),
                ultimate ? this.st.poolCharts : [],
            )
        const rewindEligibleUserIds =
            kind === 'rewind'
                ? [...unresolvedXUsersForSong(this.st.level, editionHistory)]
                : []

        return {
            level: this.st.level,
            edition: this.st.edition,
            levelTitle: info?.title,
            levelTag: info?.firstTag,
            levelRating: info?.rating ?? undefined,
            levelConstant: info?.constant ?? undefined,
            constantSource: info?.constantSource,
            noteCount: info?.noteCount ?? undefined,
            difficulty: info?.difficulty || info?.firstTag || undefined,
            roundKind: kind,
            roundLabel: label,
            countsTowardScore: kind === 'tournament' || kind === 'rewind',
            rewindEligibleUserIds,
            results: { ...this.st.results },
        }
    }

    private canSee(_uid: string): boolean {
        return true
    }

    private async maybeSaveUltimatePicks(): Promise<void> {
        const state = this.st

        if (
            !isUltimateTournament(state.settings, state.edition) ||
            state.ultimateRoundIndex < state.poolCharts.length ||
            state.ultimatePicksSaved
        ) return

        const assignedPresent = state.members.some(
            (member) =>
                state.ultimateParticipants.includes(member.handle) &&
                this.socketsOf(member.id).length > 0,
        )

        if (!assignedPresent) return

        const findSeason = (season: 'winter' | 'spring' | 'summer' | 'fall') =>
            state.poolCharts.find((chart) =>
                chart.id.toUpperCase().startsWith(`${season.toUpperCase()}-`),
            )

        const winter = findSeason('winter')
        const spring = findSeason('spring')
        const summer = findSeason('summer')
        const fall = findSeason('fall')

        if (!winter || !spring || !summer || !fall) return

        const picks: UltimatePicks = {
            winter,
            spring,
            summer,
            fall,
        }

        try {
            await saveUltimatePicks(this.env, state.edition, picks)
            state.ultimatePicksSaved = true
            await this.save()
        } catch (error) {
            console.error('[Ultimate] Could not save completed picks:', error)
        }
    }

    private sendLevel(): void {
        if (!this.st.level) return

        const event = { type: 'updateLevel', level: this.st.level }
        if (isOpenType(this.st.settings.type)) this.sendAll(event)
        else this.sendHost(event)
    }

    private sendResult(uid: string, result: GameplayResult): void {
        const activeIds = new Set(
            this.st.members
                .filter((member) => this.socketsOf(member.id).length > 0)
                .map((member) => member.id),
        )
        if (!activeIds.has(uid)) return

        const wireResult = sanitizeWireResult(result)

        for (const member of this.st.members) {
            if (activeIds.has(member.id) && this.canSee(member.id)) {
                this.sendTo(member.id, {
                    type: 'addResult',
                    result: { userId: uid, result: wireResult },
                })
            }
        }
    }

    private async applyRandomLevel(force: boolean): Promise<void> {
        const s = this.st

        if (
            s.settings.type !== 'casualRoom' ||
            !s.settings.random ||
            s.status !== 'selecting' ||
            s.suggestions.length === 0
        ) return

        if (s.level && !force) return

        const pool = s.suggestions.filter(
            (x) =>
                !(
                    s.level &&
                    x.level.address === s.level.address &&
                    x.level.name === s.level.name
                ),
        )

        const list = pool.length > 0 ? pool : s.suggestions
        const pick = list[Math.floor(Math.random() * list.length)]!.level

        s.level = { address: pick.address, name: pick.name }
        s.levelInfo = null

        if (s.levelOptions.length > 0) {
            s.levelOptions = []
            this.sendAll({ type: 'updateLevelOptions', levelOptions: [] })
        }

        this.sendLevel()
        this.pushScoreboard()

        s.levelInfo = await fetchLevelInfo(s.level)
        this.pushScoreboard()
    }

    private hostIsTournament(): boolean {
        const host = this.st.members.find((m) => m.id === this.st.hostId)
        return (host?.handle ?? '') === TOURNAMENT_HOST_HANDLE
    }

    private roundBusy(): boolean {
        const s = this.st

        return s.members.some(
            (member) =>
                this.socketsOf(member.id).length > 0 &&
                (s.statuses[member.id] === 'ready' ||
                    s.statuses[member.id] === 'playing'),
        )
    }

    private async maybeFinishRound(immediate: boolean): Promise<void> {
        const s = this.st

        if (s.rankingClosing || s.status !== 'playing' || !s.round || this.roundBusy()) return

        if (!immediate) {
            if (this.activeSocketCount() > 0) {
                await this.scheduleNextAlarm(8000)
            }
            return
        }

        await this.changeStatus(s.hostId, 'selecting')
    }

    private hostPresent = () =>
        this.socketsOf(this.st.hostId).length > 0

    private effectiveMasterId(): string | null {
        const active = this.st.members.filter(
            (member) => this.socketsOf(member.id).length > 0,
        )

        if (
            this.st.masterId &&
            active.some((member) => member.id === this.st.masterId)
        ) {
            return this.st.masterId
        }

        if (this.hostPresent()) {
            return this.st.hostId
        }

        return active.length === 1 ? active[0]!.id : null
    }

    private effectiveLeadId(): string | null {
        const active = this.st.members.filter(
            (member) => this.socketsOf(member.id).length > 0,
        )

        if (
            this.st.leadId &&
            active.some((member) => member.id === this.st.leadId)
        ) {
            return this.st.leadId
        }

        return this.effectiveMasterId()
    }

    private syncLeadership(): void {
        const master = this.effectiveMasterId()
        const lead = this.effectiveLeadId()

        if (master) this.st.masterId = master
        if (lead) this.st.leadId = lead

        this.sendAll({
            type: 'updateMaster',
            master,
        })

        this.sendAll({
            type: 'updateLead',
            lead,
        })
    }

    private view(uid: string): Ev {
        const state = this.st
        const isOwner = uid === state.hostId
        const master = this.effectiveMasterId()
        const lead = this.effectiveLeadId()
        const isMaster = uid === master
        const isLead = uid === lead

        const activeMembers = state.members.filter(
            (member) => this.socketsOf(member.id).length > 0,
        )
        const canEditLevelOptions =
            isLead &&
            state.settings.type === 'casualRoom' &&
            state.status === 'selecting'

        return {
            type: 'update',
            allowOtherServers: true,
            reportUserOptions: [],
            title: getRoomTitle(state.settings, state.edition, state.hostName),
            status: state.status,
            master,
            lead,
            options: [
                ...(isMaster
                    ? roomFormsForType(
                        state.settings.type,
                        this.hostIsTournament(),
                        state.editionOptions,
                    )
                    : [{
                        type: state.settings.type,
                        title: 'Room',
                        requireConfirmation: false,
                        options: [],
                    }]),
                ...(isOwner ? [closeRoomForm] : []),
            ],
            optionValues: isMaster
                ? serializeSettings(state.settings)
                : isOwner
                    ? 'type=closeRoom'
                    : '',
            level: isLead ||
                isOpenType(state.settings.type) ||
                state.status !== 'selecting'
                ? state.level
                : null,
            levelOptions: canEditLevelOptions
                ? state.levelOptions
                : [],
            autoExit: 'off',
            isSuggestionsLocked: state.settings.type === 'rankedRoom' ||
                (state.settings.type !== 'casualRoom' && !isMaster),
            suggestions: isMaster || state.settings.type === 'casualRoom'
                ? state.suggestions
                : [],
            scoreboardDescription: '',
            scoreboardSections: this.canSee(uid) ? this.sections(uid) : [],
            results: Object.entries(state.results)
                .filter(([id]) => activeMembers.some((member) => member.id === id))
                .filter(([id]) => this.canSee(uid) || id === uid)
                .map(([userId, result]) => ({
                    userId,
                    result: sanitizeWireResult(result),
                })),
            users: activeMembers.map((member) => member.roomUser),
            userStatuses: activeMembers.map((member) => ({
                userId: member.id,
                status: state.statuses[member.id] ?? 'waiting',
            })),
        }
    }

    private effectiveRoundScore(
        userId: string,
        result: GameplayResult,
        round: RoundRecord,
        priorHistory: RoundRecord[],
        mode: RoomSettings['scoring'],
    ): number {
        if (isOpenType(this.st.settings.type)) {
            return roundPoints(result, mode, round)
        }

        const kind = round.roundKind ?? 'tournament'
        if (kind === 'warmup' || kind === 'freeplay') {
            return 0
        }

        if (kind === 'rewind') {
            const eligible = unresolvedXUsersForSong(round.level, priorHistory)
            if (!eligible.has(userId) || isPlayerX(result)) {
                return 0
            }
        }

        return roundPoints(result, mode, round)
    }

    private sections(viewerId?: string) {
        try {
            const state = this.st
            const mode = state.settings.scoring
            const open = isOpenType(state.settings.type)
            const ultimate = isUltimateTournament(state.settings, state.edition)

            const presentMembers = state.members.filter(
                (member) => this.socketsOf(member.id).length > 0,
            )
            const present = new Set(presentMembers.map((member) => member.id))

            const live: RoundRecord | null =
                state.status === 'playing' &&
                Object.keys(state.results).length > 0
                    ? this.makeRoundRecord(state.history)
                    : null

            const history = live ? [...state.history, live] : state.history
            const allTotals = open ? totals(history, mode) : (() => {
                const map = new Map<string, number>()
                for (const member of state.members) {
                    map.set(member.id, 0)
                }

                for (let idx = 0; idx < history.length; idx++) {
                    const rec = history[idx]!
                    const prior = history.slice(0, idx)
                    for (const [userId, res] of Object.entries(rec.results ?? {})) {
                        const gained = this.effectiveRoundScore(userId, res, rec, prior, mode)
                        map.set(userId, (map.get(userId) ?? 0) + gained)
                    }
                }

                return [...map.entries()]
                    .map(([userId, score]) => ({ userId, score }))
                    .sort((a, b) => b.score - a.score)
            })()

            const output: {
                title: string
                scores: {
                    userId: string
                    value: string
                }[]
            }[] = []

            const divisions = this.getDivisions(presentMembers)
const hasRegisteredRankedPlayer =
    this.rankingEnabled() &&
    state.members.some(member => isRegistered(member.handle))

if (!hasRegisteredRankedPlayer) {
    for (const division of divisions) {
        const divisionIds = new Set(division.members.map((member) => member.id))
        const divisionTotals = allTotals
            .filter((total) => divisionIds.has(total.userId) && present.has(total.userId))

        output.push({
            title: division.title
                ? `Standings · ${division.title}`
                : 'Standings',
            scores: divisionTotals.map((total) => ({
                userId: total.userId,
                value: fmtScore(total.score, mode),
            })),
        })
    }
}

            if (state.settings.type !== 'casualRoom') {
                for (const member of state.members) {
                    if (present.has(member.id)) continue

                    const total = allTotals.find((t) => t.userId === member.id)
                    if (!total) continue

                    output.push({
                        title: `Left · ${member.name || member.handle} · ${fmtScore(total.score, mode)}`,
                        scores: [],
                    })
                }
            }

            const roundSection = (
                round: RoundRecord,
                priorHistory: RoundRecord[],
                isLive = false,
            ) => {
                const kind = round.roundKind ?? 'tournament'
                const baseLabel =
                    round.roundLabel ||
                    buildRoundLabel(round.level, kind, priorHistory, open, ultimate ? state.poolCharts : [])
                const label = isLive ? `${baseLabel} (live)` : baseLabel
                const song = round.levelTitle || round.level?.name
                const title = song
                    ? `${label} · ${song}${round.levelTag ? ` ${round.levelTag}` : ''}${round.levelRating != null ? ` Lvl.${round.levelRating}` : ''}`
                    : label

                const scores = Object.entries(round.results)
                    .filter(([userId]) => present.has(userId))
                    .sort(([, a], [, b]) => compareResults(a, b, mode, round))
                    .map(([userId, result]) => ({
                        userId,
                        value: fmtDetail(result, mode, round),
                    }))

                output.push({ title, scores })
            }

            if (live) {
                roundSection(live, state.history, true)
            }

            for (let index = state.history.length - 1; index >= 0; index--) {
                const rec = state.history[index]!
                roundSection(rec, state.history.slice(0, index), false)
            }

            const receipt = state.rankingLast
if (this.rankingEnabled() && receipt?.season.id === seasonAt().id) {
    const scores = Object.entries(receipt.players)
                .filter(([userId, rank]) => present.has(userId) && isRegistered(rank.handle))
        .map(([userId, rank]) => {
            const delta = rank.delta > 0 ? '+' + rank.delta : String(rank.delta)
            const battle = rank.outcome === 'win' ? ' · WIN' : rank.outcome === 'loss' ? ' · LOSS' : rank.outcome === 'draw' ? ' · DRAW' : ''
return {
    userId,
    value: rank.index + ' (' + delta + ') · ' + (rank.completed ? rank.pp.toFixed(1) + 'pp' : 'X') + battle,
}
        })
    if (scores.length) {
        output.unshift({ title: '!NDEX · ' + receipt.season.label, scores })
    }
}
            return output
        } catch (error) {
            console.error('[Room] Failed building scoreboard sections:', error)
            return []
        }
    }

    private getDivisions(members: Member[]) {
        const type = this.st.settings.type

        if (isOpenType(type)) {
            return [{ title: '', members }]
        }

        if (isUltimateTournament(this.st.settings, this.st.edition)) {
            const assigned = members.filter(
                (member) => this.st.ultimateParticipants.includes(member.handle),
            )
            const unassigned = members.filter(
                (member) => !this.st.ultimateParticipants.includes(member.handle),
            )

            return [
                ...(assigned.length ? [{ title: '', members: assigned }] : []),
                ...(unassigned.length ? [{ title: 'Unassigned', members: unassigned }] : []),
            ]
        }

        if (isGroupTournament(this.st.settings, this.st.edition)) {
            const groupNames = [
                ...new Set(
                    Object.values(this.st.divisions)
                        .filter((division) => /^Group\s+/i.test(division))
                        .map((division) => division.replace(/^Group\s+/i, '').trim()),
                ),
            ].sort((a, b) => a.localeCompare(b, undefined, {
                numeric: true,
                sensitivity: 'base',
            }))

            const groups = groupNames.map((group) => ({
                title: `Group ${group}`,
                members: members.filter(
                    (member) => this.st.divisions[member.handle] === `Group ${group}`,
                ),
            })).filter((division) => division.members.length > 0)

            const assigned = new Set(
                groups.flatMap((division) => division.members.map((member) => member.id)),
            )

            const unassigned = members.filter((member) => !assigned.has(member.id))
            if (unassigned.length > 0) {
                groups.push({ title: 'Unassigned', members: unassigned })
            }

            return groups
        }

        const brackets = [
            {
                title: 'Upper Bracket',
                members: members.filter(
                    (member) => this.st.divisions[member.handle] === 'Upper Bracket',
                ),
            },
            {
                title: 'Lower Bracket',
                members: members.filter(
                    (member) => this.st.divisions[member.handle] === 'Lower Bracket',
                ),
            },
        ].filter((division) => division.members.length > 0)

        const assigned = new Set(
            brackets.flatMap((division) => division.members.map((member) => member.id)),
        )

        const unassigned = members.filter((member) => !assigned.has(member.id))
        if (unassigned.length > 0) {
            brackets.push({ title: 'Unassigned', members: unassigned })
        }

        return brackets
    }

    private pushScoreboard(): void {
        for (const member of this.st.members) {
            if (this.canSee(member.id)) {
                this.sendTo(member.id, {
                    type: 'updateScoreboardSections',
                    scoreboardSections: this.sections(member.id),
                })
            }
        }
    }

    private async dropMember(
        uid: string,
        announce: boolean,
        retain = false,
    ): Promise<void> {
        const state = this.st
        const member = state.members.find((entry) => entry.id === uid)
        if (!member) return

        if (retain) {
            if (
                state.status === 'playing' &&
                (state.statuses[uid] === 'playing' || state.statuses[uid] === 'ready') &&
                !state.results[uid]
            ) {
                const result: GameplayResult = {
                    grade: 'fail',
                    disqualified: true,
                    arcadeScore: 0,
                    accuracyScore: 0,
                    combo: 0,
                    perfect: 0,
                    great: 0,
                    good: 0,
                    miss: 0,
                    totalCount: 0,
                }

                state.results[uid] = result
                if (announce) this.sendResult(uid, result)
            }

            state.statuses[uid] = 'waiting'

            if (announce) {
                this.sendAll({
                    type: 'removeUser',
                    user: member.roomUser,
                })
            }
        } else {
            state.members = state.members.filter((entry) => entry.id !== uid)
            delete state.statuses[uid]
            delete state.results[uid]

            if (announce) {
                this.sendAll({
                    type: 'removeUser',
                    user: member.roomUser,
                })
            }
        }

        if (announce) this.pushScoreboard()

        this.syncLeadership()

        await this.save()
        await this.maybeFinishRound(true)
        await this.save()

        if (this.activeSocketCount() === 0) {
            await this.scheduleNextAlarm(EMPTY_ROOM_TTL_MS)
        } else {
            await this.scheduleNextAlarm()
        }
    }

    private closing = new WeakSet<WebSocket>()

    private socketsOf = (uid: string) =>
        this.ctx.getWebSockets().filter(
            (socket) =>
                !this.closing.has(socket) &&
                (socket.deserializeAttachment() as { userId?: string } | null)?.userId === uid,
        )

    private send(ws: WebSocket, event: Ev) {
        try {
            ws.send(JSON.stringify(event))
        } catch {
            // Socket already closed.
        }
    }

    private sendTo(uid: string, event: Ev) {
        for (const socket of this.socketsOf(uid)) {
            this.send(socket, event)
        }
    }

    private sendAll(event: Ev) {
        for (const member of this.st.members) {
            this.sendTo(member.id, event)
        }
    }

    private sendExcept(uid: string, event: Ev) {
        for (const member of this.st.members) {
            if (member.id !== uid) {
                this.sendTo(member.id, event)
            }
        }
    }

    private sendHost(event: Ev) {
        this.sendTo(this.effectiveMasterId() ?? this.st.hostId, event)
    }

    private resync(uid: string) {
        this.sendTo(uid, this.view(uid))
    }

    private async save(): Promise<void> {
        await this.ctx.storage.put('st', this.st)
    }

    private async syncLobby(): Promise<void> {
        const lobby = this.env.LOBBY.get(this.env.LOBBY.idFromName('main'))

        await lobby.upsert({
            name: this.st.name,
            title: getRoomTitle(this.st.settings, this.st.edition, this.st.hostName),
            subtitle: this.subtitle(),
            master: this.st.members.find(
                (member) => member.id === this.effectiveMasterId(),
            )?.name ?? this.st.hostName,
            hostId: this.st.hostId,
            visibility: this.st.settings.visibility,
        })
    }
}