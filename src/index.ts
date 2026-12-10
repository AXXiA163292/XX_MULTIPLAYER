import {
    SERVER_TITLE,
    STAFF_CHAT_HANDLES,
    TOURNAMENT_HOST_HANDLE,
} from './config.ts'
import {
    getCustomLevelPage,
    getCustomLevels,
    getPlaylists,
    refreshDailyAssets,
    type SheetChart,
    type RankedTier,
} from './sheets.ts'
import {
    computeCurrentPhase,
    deleteChampionshipEdition,
    getChampionshipEditionByCode,
    listChampionshipEditions,
    saveChampionshipEdition,
    updateEditionParticipants,
    updateParticipantResults,
} from './championship.ts'
import { calculatePP, formatPP, roundPP } from './pp.ts'
import { b64encode, randomId, signToken, verifySonolusSignature, verifyToken } from './crypto.ts'
import { parseSettings, roomForms } from './forms.ts'
import type { AuthSession, ChatMessage, Env, JoinSession, RoomCover, UserProfile } from './types.ts'
import type { PostCategory, PostComment, StoredPost } from './lobby.ts'
import {
    DEFAULT_SITE_CONFIG,
    normalizeSiteConfig,
    handleSiteRoute,
} from './frontend.ts'

export { Room } from './room.ts'
export { Lobby } from './lobby.ts'
export { Chat } from './chat.ts'
export { Ranking } from './rankma-index.ts'
import {
    DEFAULT_REGISTERED_USERS,
    handleForDiscordId,
    isRegistered,
    normalizeDirectoryUsers,
    seasonById,
} from './ranking.ts'

type WorkerEnv = Env & {
    COMMUNITY_BUCKET?: R2Bucket
    SONOLUS_ASSETS_BUCKET?: R2Bucket
}

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
        },
    })

const message = (status: number, text: string) =>
    json({ message: text }, status)

const addressOf = (req: Request, env: WorkerEnv) =>
    (env.PUBLIC_ADDRESS ?? new URL(req.url).origin).replace(/\/+$/, '')

const isDevSkipSignature = (env: WorkerEnv): boolean =>
    String(env.DEV_SKIP_SIGNATURE ?? '').trim().toLowerCase() === 'true'

const isStaffChatHandle = (handle?: string | null): boolean =>
    Boolean(
        handle &&
        (STAFF_CHAT_HANDLES as readonly string[]).includes(String(handle).trim()),
    )

function formatAuthorTag(author: string | undefined, handle: string | undefined): string {
    const cleanHandle = String(handle ?? '').trim()
    const cleanAuthor = String(author ?? '').trim() || cleanHandle
    if (!cleanHandle) return cleanAuthor
    return `${cleanAuthor}#${cleanHandle}`
}

function communityBucket(env: WorkerEnv): R2Bucket | null {
    return env.COMMUNITY_BUCKET ?? null
}

const DIRECTORY_USERS_KEY = 'championship/users.json'
const LEGACY_REGISTERED_USERS_KEY = 'ranking/registered-users.json'

async function readDirectoryUsers(env: WorkerEnv) {
    const bucket = communityBucket(env)
    if (!bucket) return normalizeDirectoryUsers(DEFAULT_REGISTERED_USERS)

    const dirObj = await bucket.get(DIRECTORY_USERS_KEY).catch(() => null)
    if (dirObj) {
        try {
            const parsed = await dirObj.json()
            const normalized = normalizeDirectoryUsers(parsed)
            if (normalized.length > 0 || (Array.isArray(parsed) && parsed.length === 0)) {
                return normalized
            }
        } catch {
            // Fall through to legacy migration check.
        }
    }

    const legacyObj = await bucket.get(LEGACY_REGISTERED_USERS_KEY).catch(() => null)
    if (legacyObj) {
        try {
            const migrated = normalizeDirectoryUsers(await legacyObj.json())
            if (migrated.length > 0) {
                await bucket.put(DIRECTORY_USERS_KEY, JSON.stringify(migrated), {
                    httpMetadata: { contentType: 'application/json' },
                }).catch(() => {})
                return migrated
            }
        } catch {
            // Fall through to defaults.
        }
    }

    return normalizeDirectoryUsers(DEFAULT_REGISTERED_USERS)
}

async function writeDirectoryUsers(env: WorkerEnv, users: unknown) {
    const bucket = communityBucket(env)
    if (!bucket) throw new Error('Community storage is unavailable.')
    if (!Array.isArray(users)) throw new Error('A users array is required.')
    const normalized = normalizeDirectoryUsers(users)
    if (normalized.length !== users.length) {
        throw new Error('Some entries are invalid or duplicated.')
    }
    await bucket.put(DIRECTORY_USERS_KEY, JSON.stringify(normalized), {
        httpMetadata: { contentType: 'application/json' },
    })
    return normalized
}

async function readRegisteredUsers(env: WorkerEnv) {
    return readDirectoryUsers(env)
}

function assetsBucket(env: WorkerEnv): R2Bucket | null {
    return env.SONOLUS_ASSETS_BUCKET ?? null
}

function bucketsForRead(env: WorkerEnv): R2Bucket[] {
    return [env.SONOLUS_ASSETS_BUCKET, env.COMMUNITY_BUCKET].filter(
        (b): b is R2Bucket => Boolean(b),
    )
}

async function getBucketObject(
    bucket: R2Bucket | null,
    keys: string[],
): Promise<R2ObjectBody | null> {
    if (!bucket) return null
    for (const key of keys) {
        const obj = await bucket.get(key).catch(() => null)
        if (obj) return obj
    }
    return null
}

async function getCachedJsonFromAssets<T>(
    env: WorkerEnv,
    keys: string[],
): Promise<T | null> {
    const obj = await getBucketObject(assetsBucket(env), keys)
    if (!obj) return null
    try {
        return await obj.json() as T
    } catch {
        return null
    }
}

async function verifySigned(
    req: Request,
    env: WorkerEnv,
    raw: Uint8Array,
    expectType: string,
) {
    let body: any

    try {
        body = JSON.parse(new TextDecoder().decode(raw))
    } catch {
        return null
    }

    if (body?.type !== expectType) return null

    if (
        typeof body.address !== 'string' ||
        body.address.replace(/\/+$/, '') !== addressOf(req, env)
    ) return null

    const now = Date.now()
    if (
        typeof body.time !== 'number' ||
        !Number.isFinite(body.time) ||
        body.time + 60_000 < now ||
        body.time - 60_000 > now
    ) {
        return null
    }

    const p = body.userProfile
    if (typeof p?.id !== 'string' || typeof p?.handle !== 'string') {
        return null
    }

    if (!isDevSkipSignature(env)) {
        const sig = req.headers.get('Sonolus-Signature')
        if (!sig || !(await verifySonolusSignature(raw, sig))) {
            return null
        }
    }

    return body
}

const profileOf = (p: any): UserProfile => ({
    id: String(p.id),
    handle: String(p.handle),
    name: String(p.name ?? ''),
    avatarType: String(p.avatarType ?? ''),
    avatarForegroundType: String(p.avatarForegroundType ?? ''),
    avatarForegroundColor: String(p.avatarForegroundColor ?? ''),
    avatarBackgroundType: String(p.avatarBackgroundType ?? ''),
    avatarBackgroundColor: String(p.avatarBackgroundColor ?? ''),
    bannerType: String(p.bannerType ?? ''),
    aboutMe: String(p.aboutMe ?? ''),
    favorites: Array.isArray(p.favorites) ? p.favorites.map(String) : [],
})

async function cacheUserProfile(env: WorkerEnv, raw: any): Promise<void> {
    const bucket = assetsBucket(env)
    if (!bucket || typeof raw?.id !== 'string') return

    const profile = profileOf(raw)

    await bucket.put(
        `users/${encodeURIComponent(profile.id)}.json`,
        JSON.stringify(profile),
        {
            httpMetadata: {
                contentType: 'application/json',
            },
        },
    ).catch((error) => {
        console.warn('[Users] Could not cache profile:', error)
    })
}

async function readSiteConfig(env: WorkerEnv) {
    const object = await getBucketObject(communityBucket(env), [
        'site/config.json',
    ])

    if (!object) return DEFAULT_SITE_CONFIG

    try {
        return normalizeSiteConfig(JSON.parse(await object.text()))
    } catch {
        return DEFAULT_SITE_CONFIG
    }
}

type WebsiteAdminSession = {
    kind: 'website-admin'
    handle: string
    exp: number
}

async function websiteAdminSession(
    req: Request,
    env: WorkerEnv,
): Promise<WebsiteAdminSession | null> {
    const authorization = req.headers.get('Authorization') ?? ''
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''

    if (!token) return null

    const session = await verifyToken<WebsiteAdminSession>(env.SESSION_SECRET, token)

    if (
        !session ||
        session.kind !== 'website-admin' ||
        session.handle !== TOURNAMENT_HOST_HANDLE
    ) {
        return null
    }

    return session
}

async function isWebsiteAdmin(req: Request, env: WorkerEnv): Promise<boolean> {
    return Boolean(await websiteAdminSession(req, env))
}

function extractSessionToken(req: Request, url?: URL): string | null {
    return (
        req.headers.get('Sonolus-Session') ??
        url?.searchParams.get('session') ??
        null
    )
}

async function sessionOf(
    req: Request,
    env: WorkerEnv,
    url?: URL,
): Promise<AuthSession | null> {
    const token = extractSessionToken(req, url)
    return token ? verifyToken<AuthSession>(env.SESSION_SECRET, token) : null
}

const roomStub = (env: WorkerEnv, name: string) =>
    env.ROOM.get(env.ROOM.idFromName(name))

const lobby = (env: WorkerEnv) =>
    env.LOBBY.get(env.LOBBY.idFromName('main'))

const chatStub = (env: WorkerEnv) =>
    env.CHAT.get(env.CHAT.idFromName('staff'))

const rankingStub = (env: WorkerEnv) => env.RANKING.get(env.RANKING.idFromName('main'))

const POST_LABELS: Record<PostCategory, {
    section: string
    create: string
    titlePlaceholder: string
    bodyPlaceholder: string
}> = {
    announcements: {
        section: 'Announcements',
        create: 'Create Announcement',
        titlePlaceholder: 'Announcement title',
        bodyPlaceholder: 'Write your announcement...',
    },
    posts: {
        section: 'Posts',
        create: 'Create Post',
        titlePlaceholder: 'Post title',
        bodyPlaceholder: 'Write your post...',
    },
    results: {
        section: 'Results',
        create: 'Publish Results',
        titlePlaceholder: 'Result title',
        bodyPlaceholder: 'Write the results...',
    },
}

const hubCategory = (name: string): PostCategory | null => {
    if (name === 'xx-announcements') return 'announcements'
    if (name === 'xx-posts') return 'posts'
    if (name === 'xx-results') return 'results'
    return null
}

function parseCategoryString(raw: string | null | undefined): PostCategory | null {
    if (!raw) return null
    const clean = raw.trim().toLowerCase()
    if (clean === 'announcements' || clean === 'announcement') return 'announcements'
    if (clean === 'results' || clean === 'result') return 'results'
    if (clean === 'posts' || clean === 'post') return 'posts'
    return null
}

function parseEncodedParams(raw: string | null | undefined): URLSearchParams | null {
    if (!raw) return null
    try {
        return new URLSearchParams(String(raw))
    } catch {
        return null
    }
}

function resolveCategory(
    url: URL,
    _req?: Request,
    body?: any,
    values?: URLSearchParams,
): PostCategory | null {
    const bodySearchParams = parseEncodedParams(body?.searchValues)
    const bodyValueParams = parseEncodedParams(body?.values)
    const urlSearchParams = parseEncodedParams(url.searchParams.get('searchValues'))

    const candidates: (string | null | undefined)[] = [
        values?.get('type'),
        values?.get('infoType'),
        values?.get('postType'),
        values?.get('section'),
        values?.get('category'),
        bodyValueParams?.get('type'),
        bodyValueParams?.get('infoType'),
        bodyValueParams?.get('postType'),
        bodyValueParams?.get('section'),
        bodyValueParams?.get('category'),
        body?.type,
        body?.infoType,
        body?.postType,
        body?.section,
        body?.category,
        url.searchParams.get('type'),
        url.searchParams.get('infoType'),
        url.searchParams.get('postType'),
        url.searchParams.get('section'),
        url.searchParams.get('category'),
        urlSearchParams?.get('category'),
        urlSearchParams?.get('infoType'),
        urlSearchParams?.get('type'),
        urlSearchParams?.get('section'),
        bodySearchParams?.get('category'),
        bodySearchParams?.get('infoType'),
        bodySearchParams?.get('type'),
        bodySearchParams?.get('section'),
    ]

    const parsed = candidates.map(parseCategoryString).filter((x): x is PostCategory => x !== null)
    return parsed.find(x => x !== 'posts') ?? parsed[0] ?? null
}

function resolveKeywords(url: URL): string {
    const urlSearchParams = parseEncodedParams(url.searchParams.get('searchValues'))
    const direct =
        url.searchParams.get('keywords') ??
        url.searchParams.get('query') ??
        urlSearchParams?.get('keywords') ??
        urlSearchParams?.get('query') ??
        ''
    return direct.trim().toLowerCase()
}

function sortPostsPinnedFirst(posts: StoredPost[]): StoredPost[] {
    return [...posts].sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
        if (pinDiff !== 0) return pinDiff
        return Number(b.item?.time ?? 0) - Number(a.item?.time ?? 0)
    })
}

function buildPostItemWithBadges(post: StoredPost) {
    const likesCount = (post.likes ?? []).length
    const commentsCount = (post.comments ?? []).length
    const tags: { title: string; icon?: string }[] = []

    if (post.pinned) {
        tags.push({ title: 'Pinned', icon: 'pin' })
    }
    tags.push({ title: String(likesCount), icon: 'heart' })
    if (commentsCount > 0) {
        tags.push({ title: String(commentsCount), icon: 'comment' })
    }

    return {
        ...post.item,
        tags,
    }
}

const chatActionForm = {
    name: 'Chat',
    type: 'chatComment',
    title: 'Chat',
    icon: 'comment',
    requireConfirmation: false,
    options: [
        {
            name: 'Chat',
            query: 'text',
            required: false,
            type: 'text',
            def: '',
            placeholder: 'Write a message...',
            limit: 500,
            shortcuts: [],
        },
    ],
}

const postCommentForm = {
    name: 'Comment',
    type: 'postComment',
    title: 'Comment',
    icon: 'comment',
    requireConfirmation: false,
    options: [
        {
            name: 'Comment',
            query: 'text',
            required: false,
            type: 'text',
            def: '',
            placeholder: 'Write a comment...',
            limit: 500,
            shortcuts: [],
        },
    ],
}

function makeDeleteCommentForm() {
    return {
        name: 'Delete',
        type: 'deleteComment',
        title: 'Delete',
        icon: 'delete',
        requireConfirmation: true,
        options: [],
    }
}

function canDeleteComment(session: AuthSession | null, authorHandle: string): boolean {
    if (!session) return false
    return session.user.handle === authorHandle || session.user.handle === TOURNAMENT_HOST_HANDLE
}

function buildChatPostItem(messages: ChatMessage[], pinnedId: string | null) {
    const latest = messages[messages.length - 1] ?? null
    const pinnedMsg = pinnedId ? messages.find((m) => m.id === pinnedId) ?? null : null
    const count = messages.length
    const countLabel = `${count} ${count === 1 ? 'comment' : 'comments'}`

    const subtitle = pinnedMsg
        ? `${formatAuthorTag(pinnedMsg.author, pinnedMsg.handle)}: ${pinnedMsg.text} · ${countLabel}`
        : latest
            ? `${formatAuthorTag(latest.author, latest.handle)}: ${latest.text} · ${countLabel}`
            : countLabel

    return {
        name: 'chat',
        version: 1 as const,
        title: 'Chat',
        subtitle,
        time: latest?.time ?? 0,
        author: SERVER_TITLE,
        tags: [{ title: String(count), icon: 'comment' }],
    }
}

function formatChatCommunityComments(
    messages: ChatMessage[],
    session: AuthSession | null,
    page = 0,
) {
    const ordered = [...messages].reverse()
    const pageSize = 10
    const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize))
    const slice = ordered.slice(page * pageSize, page * pageSize + pageSize)

    return {
        pageCount,
        comments: slice.map((m) => ({
            name: m.id,
            author: formatAuthorTag(m.author, m.handle),
            time: m.time,
            content: m.text,
            message: m.text,
            actions: canDeleteComment(session, m.handle) ? [makeDeleteCommentForm()] : [],
        })),
    }
}

function extractCommentText(values: URLSearchParams): string {
    const direct =
        values.get('text') ??
        values.get('Chat') ??
        values.get('Comment') ??
        values.get('comment') ??
        values.get('content') ??
        values.get('message') ??
        ''
    if (direct.trim()) return direct.trim()

    for (const [key, val] of values.entries()) {
        if (key !== 'type' && val.trim()) return val.trim()
    }
    return ''
}

const VALID_POST_CATEGORIES = new Set([
    'announcements',
    'announcement',
    'posts',
    'post',
    'results',
    'result',
    'chat',
    'staff-chat',
])

function rawPostCategory(url: URL): string | null {
    const searchParams = parseEncodedParams(url.searchParams.get('searchValues'))

    const candidates = [
        url.searchParams.get('type'),
        url.searchParams.get('infoType'),
        url.searchParams.get('postType'),
        url.searchParams.get('section'),
        url.searchParams.get('category'),
        searchParams?.get('category'),
        searchParams?.get('infoType'),
        searchParams?.get('type'),
        searchParams?.get('section'),
    ]

    const valid = candidates.map(x => String(x ?? '').trim().toLowerCase()).filter(x => VALID_POST_CATEGORIES.has(x))
    return valid.find(x => x !== 'post' && x !== 'posts') ?? valid[0] ?? null
}

const isChatCategory = (url: URL) => {
    const raw = rawPostCategory(url)
    return raw === 'chat' || raw === 'staff-chat'
}

const isChatItemName = (name: string) =>
    name === 'chat' || name === 'staff-chat'

function getImageDimensions(
    bytes: Uint8Array,
    contentType: string,
): { width: number; height: number } | null {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

    if (contentType === 'image/png' && bytes.length >= 24) {
        return {
            width: view.getUint32(16, false),
            height: view.getUint32(20, false),
        }
    }

    if (contentType === 'image/jpeg') {
        let offset = 2
        while (offset + 9 < bytes.length) {
            if (bytes[offset] !== 0xff) {
                offset++
                continue
            }
            const marker = bytes[offset + 1]!
            if (marker === 0xd8 || marker === 0xd9) {
                offset += 2
                continue
            }
            const segLen = view.getUint16(offset + 2, false)
            if (segLen < 2 || offset + 2 + segLen > bytes.length) break
            if (
                (marker >= 0xc0 && marker <= 0xc3) ||
                (marker >= 0xc5 && marker <= 0xc7) ||
                (marker >= 0xc9 && marker <= 0xcb) ||
                (marker >= 0xcd && marker <= 0xcf)
            ) {
                return {
                    height: view.getUint16(offset + 5, false),
                    width: view.getUint16(offset + 7, false),
                }
            }
            offset += 2 + segLen
        }
    }

    if (contentType === 'image/webp' && bytes.length >= 30) {
        const chunk = String.fromCharCode(...bytes.slice(12, 16))
        if (chunk === 'VP8X' && bytes.length >= 30) {
            const w = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16))
            const h = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16))
            return { width: w, height: h }
        }
        if (chunk === 'VP8 ' && bytes.length >= 30) {
            const w = view.getUint16(26, true) & 0x3fff
            const h = view.getUint16(28, true) & 0x3fff
            return { width: w, height: h }
        }
        if (chunk === 'VP8L' && bytes.length >= 25) {
            const b0 = bytes[21]!
            const b1 = bytes[22]!
            const b2 = bytes[23]!
            const b3 = bytes[24]!
            const w = 1 + (((b1 & 0x3f) << 8) | b0)
            const h = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6))
            return { width: w, height: h }
        }
    }

    return null
}

const RANKED_TIERS_UPPER = new Set([
    'BEGINNER',
    'BRONZE',
    'SILVER',
    'GOLD',
    'PLATINUM',
    'DIAMOND',
    'MASTER',
])

const EDITION_COVER_PREFIX: Record<string, string> = {
    WINTER: 'W',
    SPRING: 'P',
    SUMMER: 'S',
    FALL: 'F',
    ULTIMATE: 'U',
}

function editionCoverCode(edition?: string): string | null {
    const match = String(edition ?? '')
        .trim()
        .toUpperCase()
        .match(/^(WINTER|SPRING|SUMMER|FALL|ULTIMATE)\s+(\d{4})$/)

    if (!match) return null

    const prefix = EDITION_COVER_PREFIX[match[1]!]
    return prefix ? `${prefix}${match[2]!.slice(-2)}` : null
}

async function resolveRoomCover(
    env: WorkerEnv,
    summary: {
        type?: string
        tier?: string
        hostHandle?: string
        edition?: string
        level?: { address: string; name: string } | null
        coverUrl?: string | null
    },
): Promise<RoomCover | undefined> {
    const type = summary.type

    if (type === 'casualRoom') {
        if (summary.coverUrl) {
            return { url: summary.coverUrl }
        }
        if (summary.level?.address && summary.level?.name) {
            const base = summary.level.address.replace(/\/+$/, '')
            const endpoint = `${base}/sonolus/levels/${encodeURIComponent(summary.level.name)}`
            try {
                const res = await fetch(endpoint, {
                    headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
                    signal: AbortSignal.timeout(5000),
                })
                if (res.ok) {
                    const data: any = await res.json()
                    const item = data?.item ?? data
                    const coverObj = item?.cover
                    if (coverObj && typeof coverObj.url === 'string' && coverObj.url) {
                        const fullUrl = coverObj.url.startsWith('/')
                            ? `${base}${coverObj.url}`
                            : coverObj.url
                        return {
                            url: fullUrl,
                            ...(typeof coverObj.hash === 'string' && coverObj.hash
                                ? { hash: coverObj.hash }
                                : {}),
                        }
                    }
                }
            } catch {
                // fallback to undefined if song jacket unavailable
            }
        }
        return undefined
    }

    if (type === 'rankedRoom') {
        const tierUpper = String(summary.tier ?? 'master').toUpperCase()
        const safeTier = RANKED_TIERS_UPPER.has(tierUpper) ? tierUpper : 'MASTER'
        return {
            url: `/sonolus/rooms/cover/ranked/${safeTier}`,
        }
    }

    if (type === 'tournament') {
        const editionCode = editionCoverCode(summary.edition)

        return {
            url: editionCode
                ? `/sonolus/rooms/cover/${editionCode}`
                : '/sonolus/rooms/cover/xx',
        }
    }

    void env
    return undefined
}

async function roomItems(env: WorkerEnv, _session: AuthSession | null) {
    const rooms = await lobby(env).list()

    const items = await Promise.all(
        rooms.map(async (room) => {
            const current = await roomStub(env, room.name).summary()

            if (!current) {
                await lobby(env).remove(room.name)
                return null
            }

            if (current.visibility === 'private') return null

            const cover = await resolveRoomCover(env, current)

            return {
                name: current.name,
                title: current.title,
                subtitle: current.subtitle,
                master: current.master,
                ...(cover ? { cover } : {}),
                tags: [],
            }
        }),
    )

    return items.filter((item) => item !== null)
}

const canManagePosts = (session: AuthSession | null) =>
    session?.user.handle === TOURNAMENT_HOST_HANDLE

function postForm(category: PostCategory) {
    const label = POST_LABELS[category]

    return {
        name: category,
        type: category,
        title: label.create,
        icon: 'plus',
        requireConfirmation: false,
        options: [
            {
                name: 'Title',
                query: 'title',
                required: false,
                type: 'text',
                def: '',
                placeholder: label.titlePlaceholder,
                limit: 100,
                shortcuts: [],
            },
            {
                name: 'Description',
                query: 'description',
                required: false,
                type: 'textArea',
                def: '',
                placeholder: label.bodyPlaceholder,
                limit: 2000,
                shortcuts: [],
            },
            {
                name: 'Thumbnail',
                query: 'thumbnail',
                description: 'Optional image.',
                required: false,
                type: 'file',
                def: '',
                validation: {
                    type: 'postThumbnail',
                    maxSize: 5242880,
                    maxWidth: 2048,
                    maxHeight: 2048,
                },
            },
        ],
    }
}

async function createCategoryPost(env: WorkerEnv, session: AuthSession, category: PostCategory, values: URLSearchParams, fromItem: boolean): Promise<Response> {
    const title = (values.get('title') ?? '').trim()
    const description = (values.get('description') ?? '').trim()
    const thumbnailHash = (values.get('thumbnail') ?? '').trim().toLowerCase()
    if (!title || !description) return message(400, 'A title and content are required.')
    if (title.length > 100 || description.length > 2000) return message(400, 'Post title or description exceeds maximum length.')
    if (thumbnailHash && !/^[a-f0-9]{40}$/.test(thumbnailHash)) return message(400, 'Invalid thumbnail hash.')
    const name = randomId(12)
    const key = thumbnailHash ? randomId(24) : ''
    await lobby(env).createPost({ category, item: { name, version: 1, title, time: Date.now(), author: formatAuthorTag(session.user.name, session.user.handle), tags: [] }, description, uploadKey: key, thumbnailHash, likes: [], comments: [], pinned: false })
    return json({ key, hashes: thumbnailHash ? [thumbnailHash] : [], ...(fromItem ? { shouldUpdateItem: true } : { shouldUpdateInfo: true }), shouldNavigateToItem: name })
}

function makeEditPostForm(post: StoredPost) {
    return {
        name: 'Edit',
        type: 'editPost',
        title: 'Edit',
        icon: 'edit',
        requireConfirmation: false,
        options: [
            {
                name: 'Title',
                query: 'title',
                required: false,
                type: 'text',
                def: String(post.item?.title ?? ''),
                placeholder: 'Post title',
                limit: 100,
                shortcuts: [],
            },
            {
                name: 'Description',
                query: 'description',
                required: false,
                type: 'textArea',
                def: String(post.description ?? ''),
                placeholder: 'Post description',
                limit: 2000,
                shortcuts: [],
            },
            {
                name: 'Thumbnail',
                query: 'thumbnail',
                description: 'Optional replacement image.',
                required: false,
                type: 'file',
                def: '',
                validation: {
                    type: 'postThumbnail',
                    maxSize: 5242880,
                    maxWidth: 2048,
                    maxHeight: 2048,
                },
            },
        ],
    }
}

function makeLikePostForm(liked: boolean) {
    return {
        name: liked ? 'Unlike' : 'Like',
        type: 'likePost',
        title: liked ? 'Unlike' : 'Like',
        icon: 'heart',
        requireConfirmation: false,
        options: [],
    }
}

function makePinPostForm(pinned: boolean) {
    return {
        name: pinned ? 'Unpin' : 'Pin',
        type: 'pinPost',
        title: pinned ? 'Unpin' : 'Pin',
        icon: 'pin',
        requireConfirmation: false,
        options: [],
    }
}

const deletePostForm = {
    name: 'Delete',
    type: 'deletePost',
    title: 'Delete',
    icon: 'delete',
    requireConfirmation: true,
    options: [],
}

function postActionsFor(post: StoredPost, session: AuthSession | null) {
    const liked = Boolean(session && (post.likes ?? []).includes(session.user.handle))
    const pinned = Boolean(post.pinned)
    const actions: any[] = [
        makeLikePostForm(liked),
    ]
    if (canManagePosts(session)) {
        actions.push(makeEditPostForm(post), makePinPostForm(pinned), deletePostForm)
    }
    return actions
}

function formatPostComments(
    post: StoredPost,
    session: AuthSession | null,
    page = 0,
) {
    const comments: PostComment[] = post.comments ?? []
    const ordered = [...comments].reverse()
    const pageSize = 10
    const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize))
    const slice = ordered.slice(page * pageSize, page * pageSize + pageSize)

    return {
        pageCount,
        comments: slice.map((c) => ({
            name: c.id,
            author: formatAuthorTag(c.author, c.handle),
            time: c.time,
            content: c.text,
            message: c.text,
            actions: canDeleteComment(session, c.handle) ? [makeDeleteCommentForm()] : [],
        })),
    }
}

type RemoteLevelItem = Record<string, any>
type RemoteLevelDetails = Record<string, any> & {
    item: RemoteLevelItem
}

async function remoteLevelDetails(
    chart: SheetChart,
): Promise<RemoteLevelDetails | null> {
    const base = chart.address.replace(/\/+$/, '')
    const endpoint = `${base}/sonolus/levels/${encodeURIComponent(chart.name)}`

    try {
        const response = await fetch(endpoint, {
            headers: {
                Accept: 'application/json',
                'Cache-Control': 'no-cache',
            },
            cache: 'no-store',
            signal: AbortSignal.timeout(12000),
        })

        if (!response.ok) return null

        const data: any = await response.json()
        const item = data.item ?? data

        if (
            !item ||
            typeof item.name !== 'string' ||
            typeof item.title === 'undefined' ||
            typeof item.engine === 'undefined' ||
            typeof item.data === 'undefined'
        ) {
            return null
        }

        return {
            ...data,
            item: {
                ...item,
                source: chart.address,
            },
        }
    } catch (error) {
        console.error('Could not fetch source level', chart.id, endpoint, error)
        return null
    }
}

async function remoteLevelItem(
    chart: SheetChart,
): Promise<RemoteLevelItem | null> {
    const details = await remoteLevelDetails(chart)
    return details?.item ?? null
}

async function loadLevelItems(charts: SheetChart[], concurrency = 12) {
    const results: ({ chart: SheetChart; item: RemoteLevelItem } | null)[] =
        new Array(charts.length).fill(null)
    let cursor = 0

    const worker = async () => {
        while (cursor < charts.length) {
            const idx = cursor++
            const chart = charts[idx]!
            const item = await remoteLevelItem(chart)
            results[idx] = item ? { chart, item } : null
        }
    }

    const workers = Array.from(
        { length: Math.min(concurrency, charts.length) },
        () => worker(),
    )
    await Promise.all(workers)

    return results.filter(
        (entry): entry is { chart: SheetChart; item: RemoteLevelItem } =>
            entry !== null,
    )
}

async function getCachedLevelItemsForCharts(
    env: WorkerEnv,
    charts: SheetChart[],
): Promise<RemoteLevelItem[] | null> {
    const cachedList = await getCachedJsonFromAssets<any>(env, [
        'server/level-list/index.json',
    ])
    const rawItems: any[] = Array.isArray(cachedList)
        ? cachedList
        : Array.isArray(cachedList?.items)
            ? cachedList.items
            : []

    if (!rawItems.length) return null

    const byKey = new Map<string, RemoteLevelItem>()
    for (const raw of rawItems) {
        const item = raw?.item ?? raw
        if (!item || typeof item.name !== 'string') continue
        byKey.set(item.name, item)
        if (typeof item.id === 'string' && item.id) {
            byKey.set(item.id, item)
        }
    }

    const matched: RemoteLevelItem[] = []
    for (const chart of charts) {
        const hit = byKey.get(chart.name) ?? byKey.get(chart.id)
        if (!hit) return null
        matched.push(hit)
    }
    return matched
}

function sanitizePublicEdition(ed: Awaited<ReturnType<typeof listChampionshipEditions>>[number]) {
    return {
        id: ed.id,
        code: ed.code,
        name: ed.name,
        theme: ed.theme,
        status: ed.status,
        currentPhase: computeCurrentPhase(ed),
        settings: ed.settings,
        charts: ed.charts,
        groups: ed.groups,
        periods: ed.periods,
        participants: ed.participants.map((p) => ({
            handle: p.handle,
            displayName: p.displayName,
            group: p.group,
            set: p.set,
            skill: p.skill,
            results: p.results,
        })),
    }
}

export default {
    async fetch(req: Request, env: WorkerEnv): Promise<Response> {
        const url = new URL(req.url)
        const path = url.pathname.replace(/\/+$/, '') || '/'

        if (req.method === 'OPTIONS') {
            return new Response(null, {
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': '*',
                    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
                },
            })
        }

        // Public & Admin Championship routes
        if (path === '/api/championship' && req.method === 'GET') {
            const editions = await listChampionshipEditions(env)
            return json({
                editions: editions.map(sanitizePublicEdition),
            })
        }

        const champEditionMatch = path.match(/^\/api\/championship\/([^/]+)$/)
        if (champEditionMatch && req.method === 'GET') {
            const ed = await getChampionshipEditionByCode(env, decodeURIComponent(champEditionMatch[1]!))
            if (!ed) return message(404, 'Edition not found.')
            return json({ edition: sanitizePublicEdition(ed) })
        }

        const champParticipantMatch = path.match(/^\/api\/championship\/([^/]+)\/participants\/([^/]+)$/)
        if (champParticipantMatch && req.method === 'GET') {
            const ed = await getChampionshipEditionByCode(env, decodeURIComponent(champParticipantMatch[1]!))
            if (!ed) return message(404, 'Edition not found.')
            const handle = decodeURIComponent(champParticipantMatch[2]!)
            const participant = ed.participants.find((p) => p.handle === handle)
            if (!participant) return message(404, 'Participant not found.')
            return json({
                edition: sanitizePublicEdition(ed),
                participant,
            })
        }

        if (path === '/api/admin/championship' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            return json({ editions: await listChampionshipEditions(env) })
        }

        if (path === '/api/admin/championship' && req.method === 'POST') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid JSON.') }
            try {
                const created = await saveChampionshipEdition(env, body)
                return json({ ok: true, edition: created }, 201)
            } catch (err) {
                return message(400, err instanceof Error ? err.message : 'Invalid edition.')
            }
        }

        const adminChampCodeMatch = path.match(/^\/api\/admin\/championship\/([^/]+)$/)
        if (adminChampCodeMatch && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            const code = decodeURIComponent(adminChampCodeMatch[1]!)
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid JSON.') }
            try {
                const updated = await saveChampionshipEdition(env, { ...body, code }, code)
                return json({ ok: true, edition: updated })
            } catch (err) {
                return message(400, err instanceof Error ? err.message : 'Invalid edition.')
            }
        }

        if (adminChampCodeMatch && req.method === 'DELETE') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            const code = decodeURIComponent(adminChampCodeMatch[1]!)
            try {
                const deleted = await deleteChampionshipEdition(env, code)
                if (!deleted) return message(404, 'Edition not found.')
                return json({ ok: true })
            } catch (err) {
                return message(400, err instanceof Error ? err.message : 'Could not delete edition.')
            }
        }

        const adminChampParticipantsMatch = path.match(/^\/api\/admin\/championship\/([^/]+)\/participants$/)
        if (adminChampParticipantsMatch && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            const code = decodeURIComponent(adminChampParticipantsMatch[1]!)
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid JSON.') }
            try {
                const updated = await updateEditionParticipants(env, code, body?.participants)
                if (!updated) return message(404, 'Edition not found.')
                return json({ ok: true, edition: updated })
            } catch (err) {
                return message(400, err instanceof Error ? err.message : 'Invalid participants.')
            }
        }

        const adminChampResultsMatch = path.match(/^\/api\/admin\/championship\/([^/]+)\/results$/)
        if (adminChampResultsMatch && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            const code = decodeURIComponent(adminChampResultsMatch[1]!)
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid JSON.') }
            const handle = String(body?.handle ?? '').trim()
            if (!handle) return message(400, 'Participant handle is required.')
            try {
                const updated = await updateParticipantResults(env, code, handle, body?.results)
                if (!updated) return message(404, 'Edition not found.')
                return json({ ok: true, edition: updated })
            } catch (err) {
                return message(400, err instanceof Error ? err.message : 'Invalid results.')
            }
        }

        // Shared user directory & legacy registered-users routes
        if (path === '/api/admin/users' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            return json({ users: await readDirectoryUsers(env) })
        }

        if (path === '/api/admin/users' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid user directory data.') }
            try {
                const users = await writeDirectoryUsers(env, body?.users)
                return json({ ok: true, users })
            } catch (err) {
                return message(400, err instanceof Error ? err.message : 'Could not save users.')
            }
        }

        if (path === '/api/admin/registered-users' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const allUsers = await readRegisteredUsers(env)
            return json({
                users: allUsers.filter(u => Boolean(String(u.discordId ?? '').trim())),
                directoryUsers: allUsers,
            })
        }

        if (path === '/api/admin/registered-users' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid registered-player data.')
            }

            try {
                const users = await writeDirectoryUsers(env, body?.users)
                return json({
                    ok: true,
                    users: users.filter(u => Boolean(String(u.discordId ?? '').trim())),
                    directoryUsers: users,
                })
            } catch (err) {
                return message(400, err instanceof Error ? err.message : 'Invalid users.')
            }
        }

        // PP calculation route
        if (path === '/api/pp/calculate' && req.method === 'POST') {
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid JSON.') }
            const rating = Number(body?.rating)
            const noteCount = Number(body?.noteCount)
            const perfect = Number(body?.perfect ?? 0)
            const great = Number(body?.great ?? 0)
            const good = Number(body?.good ?? 0)
            const bad = Number(body?.bad ?? 0)
            const miss = Number(body?.miss ?? 0)
            const combo = Number(body?.combo ?? 0)
            const speed = body?.speed === undefined ? 1 : Number(body.speed)
            const difficulty = typeof body?.difficulty === 'string' ? body.difficulty : 'MASTER'

            if (!Number.isFinite(rating) || rating <= 0 || !Number.isInteger(noteCount) || noteCount <= 0) {
                return message(400, 'Valid constant/rating and noteCount are required.')
            }
            if ([perfect, great, good, bad, miss, combo, speed].some(n => !Number.isFinite(n) || n < 0)) {
                return message(400, 'Counts and speed must be non-negative numbers.')
            }
            if (perfect + great + good + bad + miss > noteCount) {
                return message(400, 'Judgment counts cannot exceed total note count.')
            }
            if (combo > noteCount) {
                return message(400, 'Max combo cannot exceed total note count.')
            }

            const result = calculatePP({
                rating,
                noteCount,
                perfect,
                great,
                good,
                bad,
                miss,
                combo,
                difficulty,
                speed,
            })

            return json({
                ok: true,
                result,
                rounded: roundPP(result.pp),
                formatted: formatPP(result.pp),
            })
        }

        const tournamentCoverMatch = path.match(
            /^\/sonolus\/rooms\/cover\/([WPSFU]\d{2}|XX)$/i,
        )

        if (tournamentCoverMatch && req.method === 'GET') {
            const editionCode = tournamentCoverMatch[1]!.toUpperCase()

            const keys = editionCode === 'XX'
                ? ['server/XX!.png']
                : [
                    `server/${editionCode}.png`,
                    'server/XX!.png',
                ]

            const obj = await getBucketObject(assetsBucket(env), keys)

            if (!obj) return new Response(null, { status: 404 })
            return new Response(obj.body, {
                headers: {
                    'Content-Type': obj.httpMetadata?.contentType ?? 'image/png',
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'public, max-age=3600',
                },
            })
        }

        const rankedCoverMatch = path.match(/^\/sonolus\/rooms\/cover\/ranked\/([A-Z]+)$/)
        if (rankedCoverMatch && req.method === 'GET') {
            const tierUpper = rankedCoverMatch[1]!
            if (!RANKED_TIERS_UPPER.has(tierUpper)) {
                return new Response(null, { status: 404 })
            }
            const obj = await getBucketObject(assetsBucket(env), [
                `ranked-match/${tierUpper}/${tierUpper}.png`,
            ])
            if (!obj) return new Response(null, { status: 404 })
            return new Response(obj.body, {
                headers: {
                    'Content-Type': obj.httpMetadata?.contentType ?? 'image/png',
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'public, max-age=3600',
                },
            })
        }

        if (path === '/api/admin/login' && req.method === 'POST') {
            if (!env.RANKING_ADMIN_KEY) {
                return message(503, 'Admin authentication is unavailable.')
            }

            let body: any

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid login data.')
            }

            const handle = String(body?.handle ?? '').trim()
            const password = String(body?.password ?? '')

            if (
                handle !== TOURNAMENT_HOST_HANDLE ||
                password !== env.RANKING_ADMIN_KEY
            ) {
                return message(403, 'Invalid handle or password.')
            }

            const token = await signToken(env.SESSION_SECRET, {
                kind: 'website-admin',
                handle,
                exp: Date.now() + 12 * 60 * 60 * 1000,
            } satisfies WebsiteAdminSession)

            return json({ ok: true, token, handle })
        }

        if (path === '/api/admin/session' && req.method === 'GET') {
            const session = await websiteAdminSession(req, env)

            if (!session) return message(401, 'Not authenticated.')

            return json({ ok: true, handle: session.handle })
        }

        if (path === '/api/admin/logout' && req.method === 'POST') {
            return json({ ok: true })
        }

        if (path === '/api/site' && req.method === 'GET') {
            const settings = await readSiteConfig(env)

            const [rooms, allPosts] = await Promise.all([
                roomItems(env, null).catch(() => []),
                lobby(env).listPosts().catch(() => []),
            ])

            const posts = sortPostsPinnedFirst(allPosts)
                .slice(0, 100)
                .map((post) => ({
                    id: post.item.name,
                    title: post.item.title,
                    author: post.item.author,
                    time: post.item.time,
                    category: post.category,
                    description: post.description,
                    pinned: post.pinned,
                    image: post.webImage?.url ?? null,
                }))

            return json({
                settings,
                rooms,
                posts,
            })
        }

        if (path === '/api/site' && req.method === 'POST') {
            const expectedKey = env.RANKING_ADMIN_KEY
            const receivedKey = req.headers.get('Authorization') ?? ''
            const authenticated = await isWebsiteAdmin(req, env)

            if (!authenticated && (
                !expectedKey ||
                receivedKey !== `Bearer ${expectedKey}`
            )) {
                return message(403, 'Invalid or missing admin key.')
            }

            let body: unknown

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid site settings.')
            }

            const settings = normalizeSiteConfig(body)
            const bucket = communityBucket(env)

            if (!bucket) {
                return message(503, 'The community storage bucket is unavailable.')
            }

            await bucket.put(
                'site/config.json',
                JSON.stringify(settings),
                {
                    httpMetadata: {
                        contentType: 'application/json',
                    },
                },
            )

            return json({
                ok: true,
                settings,
            })
        }

        if (path === '/api/posts' && req.method === 'GET') {
            const posts = sortPostsPinnedFirst(await lobby(env).listPosts())

            return json({
                posts: posts.map((post) => ({
                    id: post.item.name,
                    title: post.item.title,
                    author: post.item.author,
                    time: post.item.time,
                    category: post.category,
                    description: post.description,
                    pinned: post.pinned,
                    image: post.webImage?.url ?? null,
                })),
            })
        }

        if (path === '/api/posts' && req.method === 'POST') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            let body: any

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid post data.')
            }

            const category = parseCategoryString(body?.category)
            const title = String(body?.title ?? '').trim()
            const description = String(body?.description ?? '').trim()

            if (!category) return message(400, 'Invalid category.')
            if (!title || !description) {
                return message(400, 'A title and description are required.')
            }
            if (title.length > 100 || description.length > 2000) {
                return message(400, 'Post content is too long.')
            }

            const name = randomId(12)

            const post = await lobby(env).createPost({
                category,
                item: {
                    name,
                    version: 1,
                    title,
                    time: Date.now(),
                    author: 'XX! Championship',
                    tags: [],
                },
                description,
                uploadKey: '',
                thumbnailHash: '',
                likes: [],
                comments: [],
                pinned: false,
            })

            return json({
                ok: true,
                post: {
                    id: post.item.name,
                    title: post.item.title,
                    category: post.category,
                    description: post.description,
                    time: post.item.time,
                    image: post.webImage?.url ?? null,
                },
            })
        }

        const websitePostPath = path.match(/^\/api\/posts\/([\w-]+)$/)

        if (websitePostPath && req.method === 'PATCH') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const name = websitePostPath[1]!
            const post = await lobby(env).getPost(name)

            if (!post) return message(404, 'Post not found.')

            let body: any

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid post data.')
            }

            const title = String(body?.title ?? post.item.title).trim()
            const description = String(body?.description ?? post.description).trim()
            const category = body?.category === undefined
                ? post.category
                : parseCategoryString(body.category)

            if (!category) return message(400, 'Invalid category.')
            if (!title || !description) {
                return message(400, 'A title and description are required.')
            }
            if (title.length > 100 || description.length > 2000) {
                return message(400, 'Post content is too long.')
            }

            const updated = await lobby(env).createPost({
                ...post,
                category,
                item: {
                    ...post.item,
                    title,
                },
                description,
            })

            return json({
                ok: true,
                post: {
                    id: updated.item.name,
                    title: updated.item.title,
                    category: updated.category,
                    description: updated.description,
                    time: updated.item.time,
                    image: updated.webImage?.url ?? null,
                },
            })
        }

        if (websitePostPath && req.method === 'DELETE') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const removed = await lobby(env).removePost(websitePostPath[1]!)

            if (!removed) return message(404, 'Post not found.')

            return json({ ok: true })
        }

        const websitePostImagePath = path.match(/^\/api\/posts\/([\w-]+)\/image$/)

        if (websitePostImagePath && req.method === 'GET') {
            const post = await lobby(env).getPost(websitePostImagePath[1]!)

            if (!post?.webImage?.key) return new Response(null, { status: 404 })

            const bucket = communityBucket(env)

            if (!bucket) return message(503, 'Community storage is unavailable.')

            const object = await bucket.get(post.webImage.key)

            if (!object) return new Response(null, { status: 404 })

            return new Response(object.body, {
                headers: {
                    'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
                    'Cache-Control': 'public, max-age=3600',
                    'X-Content-Type-Options': 'nosniff',
                },
            })
        }

        if (websitePostImagePath && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const contentType = (req.headers.get('Content-Type') ?? '')
                .split(';')[0]!
                .trim()
                .toLowerCase()

            if (!['image/png', 'image/jpeg', 'image/webp'].includes(contentType)) {
                return message(400, 'Only PNG, JPEG and WebP images are supported.')
            }

            const bytes = await req.arrayBuffer()

            try {
                const image = await lobby(env).setPostWebImage(
                    websitePostImagePath[1]!,
                    bytes,
                    contentType,
                )

                if (!image) return message(404, 'Post not found.')

                return json({ ok: true, image: image.url })
            } catch (error) {
                return message(
                    400,
                    error instanceof Error ? error.message : 'Image upload failed.',
                )
            }
        }

        if (websitePostImagePath && req.method === 'DELETE') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const deleted = await lobby(env).deletePostWebImage(websitePostImagePath[1]!)

            if (!deleted) return message(404, 'Image not found.')

            return json({ ok: true })
        }

        if (path === '/api/best-performances' && req.method === 'GET') {
            const season = url.searchParams.get('season') || undefined

            if (season && !seasonById(season)) {
                return message(400, 'Invalid season; example: 2027-WINTER.')
            }

            const requestedHandle = url.searchParams.get('handle')?.trim() || ''
            const discordId = url.searchParams.get('discordId')?.trim() || ''

            if (requestedHandle && !/^\d+$/.test(requestedHandle)) {
                return message(400, 'Invalid handle.')
            }

            const handle = requestedHandle ||
                (discordId ? handleForDiscordId(discordId, await readRegisteredUsers(env)) : null)

            if (!handle) {
                return message(
                    404,
                    'No handle is linked to this discord account. Register on https://discord.com/channels/1434551827017371720/1569643287567015967/1576194473782681630',
                )
            }

            try {
                const result = await rankingStub(env).bestPerformances(handle, season)

                if (!result) {
                    return message(404, 'No ranked performances found for this user.')
                }

                return json(result)
            } catch (error) {
                console.error('[Ranking] Best performances read failed:', error)
                return message(503, 'Best performances temporarily unavailable.')
            }
        }

        if (path === '/api/ranked/seasons' && req.method === 'GET') {
            return json({ seasons: await rankingStub(env).availableSeasons() })
        }

        if ((path === '/api/ranked' || path === '/api/top-performance') && req.method === 'GET') {
            const season = url.searchParams.get('season') || undefined
            if (season && !seasonById(season)) return message(400, 'Invalid season; example: 2027-WINTER.')
            const page = Math.max(1, Math.min(10000, Math.trunc(Number(url.searchParams.get('page'))) || 1))
            const handle = url.searchParams.get('handle')?.trim() || undefined
            if (handle && !/^\d+$/.test(handle)) return message(400, 'Invalid handle.')
            const generationValue = url.searchParams.get('generation')
            const generation = generationValue === null ? undefined : Number(generationValue)
            if (generation !== undefined && (!Number.isSafeInteger(generation) || generation < 0)) return message(400, 'Invalid generation.')
            try {
                return json(path === '/api/ranked'
                    ? await rankingStub(env).leaderboard(season, page, generation)
                    : await rankingStub(env).topPerformances(season, page, handle, generation))
            } catch (error) {
                console.error('[Ranking] Read failed:', error)
                return message(503, 'Ranking temporarily unavailable.')
            }
        }

        if ((path === '/ranked/refresh' || path === '/api/ranked/reset') && req.method === 'GET') {
            return new Response(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>XX! Ranked reset</title><body style="background:#111;color:#eee;font:16px system-ui;padding:24px">
<h1>XX! Ranked reset</h1><p id="status">Preparing reset...</p><script>
(async () => {
    const status = document.getElementById('status');
    try {
        const fragment = location.hash.slice(1);
        history.replaceState(null, '', location.pathname);
        const key = fragment ? decodeURIComponent(fragment) : prompt('Enter RANKING_ADMIN_KEY');
        if (!key) { status.textContent = 'Cancelled.'; return; }
        if (!fragment && !confirm('Reset the current season? Existing scores will be archived.')) {
            status.textContent = 'Cancelled.'; return;
        }
        const response = await fetch('/api/ranked/reset', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirm: 'RESET' })
        });
        const data = await response.json();
        status.textContent = response.ok
            ? 'Reset complete: ' + data.season.label + ' | Archive generation ' + data.previousGeneration + ' | New generation ' + data.generation
            : 'Error ' + response.status + ': ' + (data.message || 'Reset failed.');
    } catch (error) { status.textContent = 'Reset failed: ' + error.message; }
})();
</script></body></html>`, {
                headers: { 'Content-Type': 'text/html;charset=UTF-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'" },
            })
        }

        if ((path === '/ranked/refresh' || path === '/api/ranked/reset') && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            const authorized = session?.user.handle === TOURNAMENT_HOST_HANDLE || Boolean(env.RANKING_ADMIN_KEY && req.headers.get('Authorization') === 'Bearer ' + env.RANKING_ADMIN_KEY)
            if (!authorized) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid JSON.') }
            if (body?.confirm !== 'RESET') return message(400, 'Set confirm to RESET.')
            return json(await rankingStub(env).resetCurrentSeason())
        }

        if (path === '/refresh' || path === '/admin/refresh') {
            if (
                !env.RANKING_ADMIN_KEY ||
                req.headers.get('Authorization') !== `Bearer ${env.RANKING_ADMIN_KEY}`
            ) {
                return message(403, 'Administrator only.')
            }

            const part = url.searchParams.get('part')

            if (part === 'prepare') {
                const summary = await refreshDailyAssets(env, { type: 'prepare' })
                return json({ ok: summary.errors.length === 0, part, ...summary })
            }

            if (part === 'custom') {
                const summary = await refreshDailyAssets(env, { type: 'custom' })
                return json({ ok: summary.errors.length === 0, part, ...summary })
            }

            if (part === 'official') {
                const tier = url.searchParams.get('tier') as RankedTier | null
                const validTiers: RankedTier[] = [
                    'master',
                    'diamond',
                    'platinum',
                    'gold',
                    'silver',
                    'bronze',
                    'beginner',
                ]
                if (!tier || !validTiers.includes(tier)) {
                    return message(400, 'Invalid or missing ranked tier.')
                }
                const summary = await refreshDailyAssets(env, { type: 'official', tier })
                return json({ ok: summary.errors.length === 0, part, ...summary })
            }

            if (part === 'lobby') {
                try {
                    await lobby(env).syncAllToR2()
                    return json({ ok: true, part })
                } catch (error) {
                    console.error('[Refresh] Lobby sync failed:', error)
                    return message(500, 'Lobby synchronization failed.')
                }
            }

            return message(
                400,
                'Specify part=prepare, part=custom, part=official&tier=..., or part=lobby.',
            )
        }

        const ws = path.match(/^\/ws\/([\w-]+)$/)

        if (ws) {
            const token =
                req.headers.get('Sonolus-Room-Session') ??
                (isDevSkipSignature(env)
                    ? url.searchParams.get('session')
                    : null)

            const join = token
                ? await verifyToken<JoinSession>(env.SESSION_SECRET, token)
                : null

            if (!join || join.room !== ws[1]) {
                return new Response('Unauthorized', { status: 401 })
            }

            const headers = new Headers(req.headers)
            headers.set('x-join', encodeURIComponent(JSON.stringify(join)))

            return roomStub(env, ws[1]!).fetch(
                new Request(req, { headers }),
            )
        }

        if (path === '/sonolus') {
            return new Response('AXX! Sonolus multiplayer server')
        }

        const siteResponse = await handleSiteRoute(path, req.method, {
            base: addressOf(req, env),
            readConfig: () => readSiteConfig(env),
            getImage: (keys) => getBucketObject(assetsBucket(env), keys),
        })

        if (siteResponse) return siteResponse

        if (path === '/sonolus/info' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const canChat = Boolean(session && isStaffChatHandle(session.user.handle))
            const siteConfig = await readSiteConfig(env)

            const chatUnread = canChat && session
                ? await chatStub(env).hasUnread(session.user.handle).catch(() => false)
                : false

            const bannerObject = await getBucketObject(assetsBucket(env), [
                'server/banner.png',
            ])
            let banner: { hash: string; url: string } | undefined

            if (bannerObject) {
                const bytes = await bannerObject.arrayBuffer()
                const digest = await crypto.subtle.digest('SHA-1', bytes)
                const hash = Array.from(
                    new Uint8Array(digest),
                    (byte) => byte.toString(16).padStart(2, '0'),
                ).join('')

                banner = {
                    hash,
                    url: '/sonolus/server/banner',
                }
            }

            return json({
                title: siteConfig.title,
                description: siteConfig.description,
                ...(banner ? { banner } : {}),
                buttons: [
                    { type: 'authentication' },
                    { type: 'room' },
                    {
                        type: 'post',
                        title: 'Announcements',
                        icon: 'announcement',
                        itemName: 'xx-announcements',
                    },
                    {
                        type: 'post',
                        title: 'Posts',
                        icon: 'post',
                        itemName: 'xx-posts',
                    },
                    {
                        type: 'post',
                        title: 'Results',
                        icon: 'medal',
                        itemName: 'xx-results',
                    },
                    ...(canChat
                        ? [
                            {
                                type: 'post',
                                title: 'Chat',
                                icon: 'comment',
                                itemName: 'chat',
                                infoType: 'chat',
                                ...(chatUnread ? { badgeCount: 1 } : {}),
                            },
                        ]
                        : []),
                    { type: 'level' },
                    { type: 'playlist' },
                    { type: 'configuration' },
                ],
                configuration: {
                    options: [],
                },
            })
        }

        if (path === '/sonolus/authenticate' && req.method === 'POST') {
            const body = await verifySigned(
                req,
                env,
                new Uint8Array(await req.arrayBuffer()),
                'authenticateServer',
            )

            if (!body) return new Response(null, { status: 401 })

            const expiration = Date.now() + 24 * 60 * 60_000
            const user = profileOf(body.userProfile)

            await cacheUserProfile(env, body.userProfile)

            const session = await signToken(env.SESSION_SECRET, {
                user,
                exp: expiration,
            } satisfies AuthSession)

            return json({ session, expiration })
        }

        if (path === '/sonolus/server/banner' && req.method === 'GET') {
            const object = await getBucketObject(assetsBucket(env), [
                'server/banner.png',
            ])
            if (!object) return new Response(null, { status: 404 })

            return new Response(object.body, {
                headers: {
                    'Content-Type': object.httpMetadata?.contentType ?? 'image/png',
                    'Cache-Control': 'public, max-age=31536000, immutable',
                },
            })
        }

        if (path === '/sonolus/posts/info' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)

            if (isChatCategory(url)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ title: 'Chat', creates: [], searches: [], sections: [] })
                }

                await chatStub(env).markRead(session.user.handle)

                const [messages, pinnedId] = await Promise.all([
                    chatStub(env).listMessages().catch(() => []),
                    chatStub(env).getPinnedId().catch(() => null),
                ])

                return json({
                    title: 'Chat',
                    creates: [],
                    searches: [],
                    sections: [
                        {
                            title: 'Chat',
                            itemType: 'post',
                            items: [buildChatPostItem(messages, pinnedId)],
                        },
                    ],
                })
            }

            const explicit = resolveCategory(url, req)
            const kinds: PostCategory[] = explicit
                ? [explicit]
                : ['announcements', 'posts', 'results']

            const sections = await Promise.all(
                kinds.map(async (kind) => {
                    const posts = sortPostsPinnedFirst(
                        (await lobby(env).listPosts(kind)).filter((p) => !p.removed),
                    )
                    return {
                        title: POST_LABELS[kind].section,
                        itemType: 'post' as const,
                        items: posts.map(buildPostItemWithBadges),
                    }
                }),
            )

            const formCategory: PostCategory = explicit ?? 'posts'

            return json({
                title: explicit ? POST_LABELS[explicit].section : 'Posts',
                creates: canManagePosts(session) ? [postForm(formCategory)] : [],
                searches: [],
                sections,
            })
        }

        if (path === '/sonolus/posts/create' && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session || !canManagePosts(session)) return message(403, 'Host only.')

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid request body.')
            }

            const values = new URLSearchParams(String(body?.values ?? ''))
            const category =
                resolveCategory(url, req, body, values) ??
                parseCategoryString(body?.name) ??
                'posts'

            return createCategoryPost(env, session, category, values, false)
        }

        if (path === '/sonolus/posts/list' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const keywords = resolveKeywords(url)
            const explicit = resolveCategory(url, req)
            const kinds: PostCategory[] = explicit
                ? [explicit]
                : ['announcements', 'posts', 'results']

            const all = (
                await Promise.all(kinds.map((kind) => lobby(env).listPosts(kind)))
            ).flat()

            const matching = sortPostsPinnedFirst(
                all.filter((p) => {
                    if (p.removed) return false
                    if (!keywords) return true
                    const title = String(p.item?.title ?? '').toLowerCase()
                    const desc = String(p.description ?? '').toLowerCase()
                    const author = String(p.item?.author ?? '').toLowerCase()
                    return title.includes(keywords) || desc.includes(keywords) || author.includes(keywords)
                }),
            )

            return json({
                pageCount: 1,
                items: matching.map(buildPostItemWithBadges),
                creates: canManagePosts(session) ? [postForm(explicit ?? 'posts')] : [],
                searches: [],
            })
        }

        const postItemMatch = path.match(/^\/sonolus\/posts\/([\w-]+)$/)
        if (postItemMatch && req.method === 'GET') {
            const name = decodeURIComponent(postItemMatch[1]!)
            const session = await sessionOf(req, env, url)

            if (isChatItemName(name)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Staff chat access only.')
                }

                await chatStub(env).markRead(session.user.handle)

                const [messages, pinnedId] = await Promise.all([
                    chatStub(env).listMessages().catch(() => []),
                    chatStub(env).getPinnedId().catch(() => null),
                ])

                return json({
                    item: buildChatPostItem(messages, pinnedId),
                    description: 'Staff chat channel',
                    hasCommunity: true,
                    leaderboards: [],
                    sections: [],
                    actions: [chatActionForm],
                })
            }

            const post = await lobby(env).getPost(name)
            if (!post || post.removed) return message(404, 'Post not found.')

            const comments = formatPostComments(post, session, 0)

            return json({
                item: buildPostItemWithBadges(post),
                description: post.description ?? '',
                hasCommunity: true,
                leaderboards: [],
                sections: [],
                actions: postActionsFor(post, session),
                comments: comments.comments,
                pageCount: comments.pageCount,
            })
        }

        const postCreateFromItemMatch = path.match(/^\/sonolus\/posts\/([\w-]+)\/create$/)
        if (postCreateFromItemMatch && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session || !canManagePosts(session)) return message(403, 'Host only.')

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid request body.')
            }

            const values = new URLSearchParams(String(body?.values ?? ''))
            const category =
                parseCategoryString(postCreateFromItemMatch[1]) ??
                resolveCategory(url, req, body, values) ??
                'posts'

            return createCategoryPost(env, session, category, values, true)
        }

        const postUploadMatch = path.match(/^\/sonolus\/posts\/([\w-]+)\/upload$/)
        if (postUploadMatch && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session || !canManagePosts(session)) return message(403, 'Host only.')

            const post = await lobby(env).getPost(decodeURIComponent(postUploadMatch[1]!))
            if (!post) return message(404, 'Post not found.')

            const uploadKey = req.headers.get('Sonolus-Upload-Key') ?? ''
            if (!post.uploadKey || uploadKey !== post.uploadKey) {
                return message(403, 'Invalid upload key.')
            }

            const raw = new Uint8Array(await req.arrayBuffer())
            if (raw.byteLength === 0 || raw.byteLength > 5 * 1024 * 1024) {
                return message(400, 'Invalid thumbnail size.')
            }

            const digest = await crypto.subtle.digest('SHA-1', raw)
            const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')

            if (post.thumbnailHash && hash !== post.thumbnailHash) {
                return message(400, 'Thumbnail hash mismatch.')
            }

            await assetsBucket(env)?.put(`posts/thumbnails/${hash}`, raw, {
                httpMetadata: { contentType: 'image/png' },
            })

            await lobby(env).finalizePostThumbnail(post.item.name, hash)
            return json({})
        }

        const postActionMatch = path.match(/^\/sonolus\/posts\/([\w-]+)\/action$/)
        if (postActionMatch && req.method === 'POST') {
            const name = decodeURIComponent(postActionMatch[1]!)
            const session = await sessionOf(req, env, url)
            if (!session) return message(401, 'Authentication required.')

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid action body.')
            }

            const type = String(body?.type ?? '').trim()
            const values = new URLSearchParams(String(body?.values ?? ''))

            if (isChatItemName(name) || type === 'chatComment') {
                if (!isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Staff chat access only.')
                }
                const text = extractCommentText(values)
                if (!text) return message(400, 'Message cannot be empty.')
                await chatStub(env).postMessage(
                    session.user.handle,
                    session.user.name || session.user.handle,
                    text,
                )
                return json({ shouldUpdateItem: true })
            }

            const post = await lobby(env).getPost(name)
            if (!post || post.removed) return message(404, 'Post not found.')

            if (type === 'likePost') {
                await lobby(env).toggleLike(name, session.user.handle)
                return json({ shouldUpdateItem: true })
            }

            if (type === 'postComment') {
                const text = extractCommentText(values)
                if (!text) return message(400, 'Comment cannot be empty.')
                await lobby(env).addComment(
                    name,
                    session.user.handle,
                    session.user.name || session.user.handle,
                    text,
                )
                return json({ shouldUpdateItem: true })
            }

            if (!canManagePosts(session)) return message(403, 'Host only.')

            if (type === 'editPost') {
                const title = (values.get('title') ?? String(post.item.title)).trim()
                const description = (values.get('description') ?? post.description ?? '').trim()
                const thumbnailHash = (values.get('thumbnail') ?? '').trim().toLowerCase()
                if (!title || !description) return message(400, 'Title and description are required.')
                if (thumbnailHash && !/^[a-f0-9]{40}$/.test(thumbnailHash)) {
                    return message(400, 'Invalid thumbnail hash.')
                }
                await lobby(env).editPost(name, title, description, thumbnailHash || undefined)
                return json({
                    key: thumbnailHash ? randomId(24) : '',
                    hashes: thumbnailHash ? [thumbnailHash] : [],
                    shouldUpdateItem: true,
                })
            }

            if (type === 'pinPost') {
                await lobby(env).setPinned(name, !post.pinned)
                return json({ shouldUpdateItem: true })
            }

            if (type === 'deletePost') {
                await lobby(env).removePost(name)
                return json({ shouldNavigateBack: true })
            }

            return message(400, 'Unsupported action.')
        }

        const postCommentsListMatch = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/comments\/list$/)
        if (postCommentsListMatch && req.method === 'GET') {
            const name = decodeURIComponent(postCommentsListMatch[1]!)
            const session = await sessionOf(req, env, url)
            const page = Math.max(0, Number(url.searchParams.get('page') ?? 0) || 0)

            if (isChatItemName(name)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ pageCount: 1, comments: [] })
                }
                const messages = await chatStub(env).listMessages().catch(() => [])
                return json(formatChatCommunityComments(messages, session, page))
            }

            const post = await lobby(env).getPost(name)
            if (!post || post.removed) return json({ pageCount: 1, comments: [] })
            return json(formatPostComments(post, session, page))
        }

        const postCommentSubmitMatch = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/comments\/submit$/)
        if (postCommentSubmitMatch && req.method === 'POST') {
            const name = decodeURIComponent(postCommentSubmitMatch[1]!)
            const session = await sessionOf(req, env, url)
            if (!session) return message(401, 'Authentication required.')

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid comment.')
            }

            const values = new URLSearchParams(String(body?.values ?? ''))
            const text = extractCommentText(values) || String(body?.content ?? body?.message ?? '').trim()
            if (!text) return message(400, 'Comment cannot be empty.')

            if (isChatItemName(name)) {
                if (!isStaffChatHandle(session.user.handle)) return message(403, 'Staff chat access only.')
                await chatStub(env).postMessage(
                    session.user.handle,
                    session.user.name || session.user.handle,
                    text,
                )
                return json({})
            }

            const post = await lobby(env).getPost(name)
            if (!post || post.removed) return message(404, 'Post not found.')
            await lobby(env).addComment(
                name,
                session.user.handle,
                session.user.name || session.user.handle,
                text,
            )
            return json({})
        }

        const postCommentDeleteMatch = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/comments\/([\w-]+)\/delete$/)
        if (postCommentDeleteMatch && req.method === 'POST') {
            const name = decodeURIComponent(postCommentDeleteMatch[1]!)
            const commentId = decodeURIComponent(postCommentDeleteMatch[2]!)
            const session = await sessionOf(req, env, url)
            if (!session) return message(401, 'Authentication required.')

            if (isChatItemName(name)) {
                if (!isStaffChatHandle(session.user.handle)) return message(403, 'Staff chat access only.')
                await chatStub(env).deleteMessage(commentId, session.user.handle)
                return json({})
            }

            const post = await lobby(env).getPost(name)
            if (!post || post.removed) return message(404, 'Post not found.')
            await lobby(env).deleteComment(name, commentId, session.user.handle)
            return json({})
        }

        if (path === '/sonolus/rooms/info' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const isTournamentHost = session?.user.handle === TOURNAMENT_HOST_HANDLE
            const editions = (await listChampionshipEditions(env)).map((e) => e.name.toUpperCase())

            return json({
                title: 'Rooms',
                creates: roomForms(Boolean(isTournamentHost), editions),
                searches: [],
                sections: [
                    {
                        title: 'Rooms',
                        itemType: 'room',
                        items: await roomItems(env, session),
                    },
                ],
            })
        }

        if (path === '/sonolus/rooms/list' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            return json({
                pageCount: 1,
                items: await roomItems(env, session),
                searches: [],
            })
        }

        if (path === '/sonolus/rooms/create' && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session) return message(401, 'Authentication required.')

            let body: any

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid room settings.')
            }

            const isTournamentHost = session.user.handle === TOURNAMENT_HOST_HANDLE
            const editions = (await listChampionshipEditions(env)).map((e) => e.name.toUpperCase())
            const settings = parseSettings(body?.values ?? '', undefined, session.user.name)

            if (!settings) return message(400, 'Invalid room settings.')
            if (settings.type === 'tournament' && !isTournamentHost) {
                return message(403, 'Tournament host only.')
            }

            const name = randomId(12)
            const key = randomId(24)

            await lobby(env).closeOwnedRooms(session.user.id, name)

            const stub = roomStub(env, name)
            await stub.reserve(name, {
                key,
                hostId: session.user.id,
                hostName: session.user.name,
                hostHandle: session.user.handle,
            })

            const configured = await stub.configure(key, settings, {
                id: session.user.id,
                name: session.user.name,
                handle: session.user.handle,
            })

            if (!configured) {
                await stub.closeForOwner(session.user.id).catch(() => {})
                return message(400, 'Could not configure room.')
            }

            void editions
            return json({
                name,
                address: addressOf(req, env),
                key,
                hashes: [],
            })
        }

        const roomMatch = path.match(/^\/sonolus\/rooms\/([\w-]+)$/)

        if (roomMatch && req.method === 'GET') {
            const name = decodeURIComponent(roomMatch[1]!)
            const session = await sessionOf(req, env, url)
            const summary = await roomStub(env, name).summary()

            if (!summary) return message(404, 'Room not found.')

            const cover = await resolveRoomCover(env, summary)
            const isTournamentHost = session?.user.handle === TOURNAMENT_HOST_HANDLE
            const editions = (await listChampionshipEditions(env)).map((e) => e.name.toUpperCase())

            return json({
                item: {
                    name: summary.name,
                    title: summary.title,
                    subtitle: summary.subtitle,
                    master: summary.master,
                    ...(cover ? { cover } : {}),
                    tags: [],
                },
                description: summary.subtitle,
                hasCommunity: false,
                leaderboards: [],
                sections: [],
                actions: session?.user.id === summary.hostId || isTournamentHost
                    ? roomForms(Boolean(isTournamentHost), editions, summary.edition)
                    : [],
            })
        }

        if (roomMatch && req.method === 'POST') {
            const name = decodeURIComponent(roomMatch[1]!)
            const body = await verifySigned(
                req,
                env,
                new Uint8Array(await req.arrayBuffer()),
                'createRoom',
            )

            if (!body) return new Response(null, { status: 401 })

            await cacheUserProfile(env, body.userProfile)

            const stub = roomStub(env, name)
            const user = profileOf(body.userProfile)
            const denial = await stub.canJoin(user)

            if (denial) return message(403, denial)

            const joinSession = await signToken(env.SESSION_SECRET, {
                room: name,
                user,
                roomUser: {
                    authentication: b64encode(randomId(16)),
                    signature: b64encode(randomId(32)),
                },
                exp: Date.now() + 24 * 60 * 60_000,
            } satisfies JoinSession)

            return json({
                address: addressOf(req, env).replace(/^http/, 'ws'),
                path: `/ws/${name}`,
                session: joinSession,
            })
        }

        if (path === '/sonolus/levels/info' && req.method === 'GET') {
            return json({
                title: 'Levels',
                creates: [],
                searches: [],
                sections: [],
            })
        }

        if (path === '/sonolus/levels/list' && req.method === 'GET') {
            const page = Math.max(0, Number(url.searchParams.get('page') ?? 0) || 0)
            const data = await getCustomLevelPage(page, env)
            const items = await loadLevelItems(data.charts)

            return json({
                pageCount: data.pageCount,
                items: items.map(({ item }) => item),
                searches: [],
            })
        }

        const levelMatch = path.match(/^\/sonolus\/levels\/([^/]+)$/)
        if (levelMatch && req.method === 'GET') {
            const levelName = decodeURIComponent(levelMatch[1]!)
            const charts = await getCustomLevels(env)
            const chart = charts.find((c) => c.name === levelName)

            if (!chart) return message(404, 'Level not found.')

            const details = await remoteLevelDetails(chart)
            if (!details) return message(404, 'Level details unavailable.')

            return json(details)
        }

        if (path === '/sonolus/playlists/info' && req.method === 'GET') {
            const playlists = await getPlaylists(env)

            return json({
                title: 'Playlists',
                creates: [],
                searches: [],
                sections: playlists.map((pl) => ({
                    title: pl.name,
                    itemType: 'playlist' as const,
                    items: [],
                })),
            })
        }

        const playlistMatch = path.match(/^\/sonolus\/playlists\/([^/]+)$/)
        if (playlistMatch && req.method === 'GET') {
            const title = decodeURIComponent(playlistMatch[1]!)
            const playlists = await getPlaylists(env)
            const pl = playlists.find((p) => p.name === title)

            if (!pl) return message(404, 'Playlist not found.')

            const cached = await getCachedLevelItemsForCharts(env, pl.charts)
            const levels = cached ?? (await loadLevelItems(pl.charts)).map((x) => x.item)

            return json({
                item: {
                    name: pl.name,
                    version: 1,
                    title: pl.name,
                    subtitle: `${levels.length} charts`,
                    author: SERVER_TITLE,
                    tags: [],
                    levels,
                },
                description: pl.name,
                hasCommunity: false,
                leaderboards: [],
                sections: [],
            })
        }

        void bucketsForRead
        void getImageDimensions
        void isRegistered
        return message(404, 'Not found.')
    },
}