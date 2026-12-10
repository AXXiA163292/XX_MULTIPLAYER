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
    getAvailableEditions,
    getEditionData,
    getCurrentEdition,
    getLiveEdition,
    type SheetChart,
    type RankedTier,
} from './sheets.ts'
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
import { DEFAULT_REGISTERED_USERS, handleForDiscordId, isRegistered, normalizeRegisteredUsers, seasonById } from './ranking.ts'
import { readChampionshipStore, writeChampionshipStore, normalizeChampionshipStore, editionCodeFromName } from './championship.ts'
import { readUserDirectory, writeUserDirectory, normalizeUserDirectory, isDirectoryRankedUser, readUserDirectorySettings, writeUserDirectorySettings } from './users.ts'
import { calculatePP } from './pp.ts'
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

const REGISTERED_USERS_KEY = 'ranking/registered-users.json'

async function readRegisteredUsers(env: WorkerEnv) {
    const bucket = communityBucket(env)
    if (!bucket) return DEFAULT_REGISTERED_USERS.filter(user => user.discordId).map(user => ({ ...user }))

    const object = await bucket.get(REGISTERED_USERS_KEY)
    if (!object) return DEFAULT_REGISTERED_USERS.filter(user => user.discordId).map(user => ({ ...user }))

    try {
        return normalizeRegisteredUsers(await object.json()).filter(user => Boolean(user.discordId))
    } catch {
        return DEFAULT_REGISTERED_USERS.filter(user => user.discordId).map(user => ({ ...user }))
    }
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

async function cachedUserProfile(
    env: WorkerEnv,
    id: string,
): Promise<UserProfile | null> {
    const object = await getBucketObject(assetsBucket(env), [
        `users/${encodeURIComponent(id)}.json`,
    ])

    if (!object) return null

    try {
        const profile = JSON.parse(await object.text()) as UserProfile

        if (
            profile.id !== id ||
            typeof profile.handle !== 'string' ||
            typeof profile.name !== 'string'
        ) {
            return null
        }

        return profile
    } catch {
        return null
    }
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


async function buildSiteOverview(env: WorkerEnv) {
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

    return { settings, rooms, posts }
}

function renderDebugPage(report: any): string {
    const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    } as Record<string, string>)[char]!)

    const labels: Record<string, string> = {
        siteConfig: 'Site configuration',
        siteIcon: 'Site icon',
        posts: 'Posts storage',
        roomIndex: 'Lobby room index',
        homepageData: 'Homepage data endpoint logic',
    }

    const serverRows = Object.entries(report.checks as Record<string, any>).map(([key, check]) => {
        const label = labels[key] ?? key
        const status = check.ok ? 'PASS' : 'FAIL'
        const detail = String(check.ms) + ' ms' + (check.error ? ' · ' + check.error : '')
        return '<div class="check-row"><div class="check-main"><strong>' + escapeHtml(label) +
            '</strong><span>' + escapeHtml(detail) + '</span></div><span class="state ' +
            (check.ok ? 'good' : 'bad') + '">' + status + '</span></div>'
    }).join('')

    const bindingRows = Object.entries(report.bindings as Record<string, boolean>).map(([key, value]) =>
        '<span class="binding ' + (value ? 'good' : 'bad') + '">' +
        escapeHtml(key.replace(/([A-Z])/g, ' $1')) + ' · ' + (value ? 'Available' : 'Missing') +
        '</span>',
    ).join('')

    const serverOk = Boolean(report.ok)
    const generatedAt = escapeHtml(report.generatedAt || new Date().toISOString())

    return [
        '<!doctype html><html lang="en" data-theme="light"><head>',
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
        '<title>XX! · Diagnostics</title><meta name="theme-color" content="#a34e79">',
        '<style>',
        ':root{color-scheme:light;--bg:#f7f8fa;--surface:#fff;--surface2:#f0f2f5;--ink:#242832;--muted:#737b89;--line:#dfe3e9;--accent:#a34e79;--success:#238b5b;--danger:#c94c58;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink);background:var(--bg)}',
        '*{box-sizing:border-box}body{margin:0;min-height:100vh;background:var(--bg)}a{color:inherit;text-decoration:none}.topbar{height:68px;padding:0 24px;background:#a34e79;color:#fff}.topbar-inner{width:min(1120px,100%);height:100%;margin:auto;display:flex;align-items:center;justify-content:space-between;gap:14px}.brand{font-size:20px;font-weight:800;letter-spacing:-.5px}.top-actions{display:flex;gap:8px}.top-link{padding:9px 12px;border-radius:5px;background:#ffffff20;font-size:12px;font-weight:700}.shell{width:min(920px,calc(100% - 32px));margin:0 auto}.page{padding:30px 0 56px}.heading{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;margin-bottom:20px}.heading h1{margin:0;font-size:27px;letter-spacing:-.7px}.heading p{margin:6px 0 0;color:var(--muted);font-size:13px}.panel{padding:20px;margin-top:14px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}.panel h2{margin:0 0 13px;font-size:16px}.check-list{display:grid;gap:0}.check-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line)}.check-row:last-child{border-bottom:0}.check-main{min-width:0;display:grid;gap:4px}.check-main strong{font-size:13px}.check-main span{color:var(--muted);font-size:11px;overflow-wrap:anywhere}.state{flex:0 0 auto;min-width:50px;text-align:center;padding:5px 8px;border-radius:5px;font-size:10px;font-weight:800}.good{color:var(--success);background:#238b5b14}.bad{color:var(--danger);background:#c94c5814}.pending{color:var(--muted);background:var(--surface2)}.bindings{display:flex;flex-wrap:wrap;gap:8px}.binding{padding:8px 10px;border-radius:5px;font-size:11px;font-weight:700}.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:17px}.button{min-height:36px;padding:0 13px;border:1px solid var(--line);border-radius:5px;background:var(--surface2);color:var(--ink);font:inherit;font-size:11px;font-weight:700;cursor:pointer}.button.primary{border-color:var(--accent);background:var(--accent);color:#fff}.foot{margin-top:14px;color:var(--muted);font-size:10px}.summary{margin-top:18px;padding:13px 15px;border:1px solid var(--line);border-radius:7px;background:var(--surface);font-size:12px;font-weight:700}.summary.good{color:var(--success)}.summary.bad{color:var(--danger)}@media(max-width:560px){.topbar{padding:0 16px}.page{padding-top:23px}.heading{align-items:flex-start;flex-direction:column}.panel{padding:15px}.check-row{gap:9px}.top-link{padding:8px 9px}}',
        '</style></head>',
        '<body data-server-ok="' + String(serverOk) + '">',
        '<header class="topbar"><div class="topbar-inner"><a class="brand" href="/">XX!</a><div class="top-actions"><a class="top-link" href="/">Open site</a><a class="top-link" href="/sonolus/">Sonolus</a></div></div></header>',
        '<main class="shell page"><div class="heading"><div><h1>System diagnostics</h1><p>Checks for the XX! website and its Worker.</p></div><button class="button" id="refreshChecks" type="button">Refresh checks</button></div>',
        '<section class="panel"><h2>Worker bindings</h2><div class="bindings">' + bindingRows + '</div></section>',
        '<section class="panel"><h2>Server checks</h2><div class="check-list">' + serverRows + '</div></section>',
        '<section class="panel"><h2>Browser checks</h2><div class="check-list" id="browserChecks">',
        '<div class="check-row" id="browser-home"><div class="check-main"><strong>Homepage HTML</strong><span>Waiting for test...</span></div><span class="state pending">WAIT</span></div>',
        '<div class="check-row" id="browser-script"><div class="check-main"><strong>Homepage JavaScript syntax</strong><span>Waiting for test...</span></div><span class="state pending">WAIT</span></div>',
        '<div class="check-row" id="browser-api"><div class="check-main"><strong>Homepage API request</strong><span>Waiting for test...</span></div><span class="state pending">WAIT</span></div>',
        '<div class="check-row" id="browser-boot"><div class="check-main"><strong>Homepage startup</strong><span>Waiting for test...</span></div><span class="state pending">WAIT</span></div>',
        '</div><div class="summary pending" id="summary">Running browser checks...</div></section>',
        '<p class="foot">Generated ' + generatedAt + ' · Refresh this page to repeat all server and browser checks.</p></main>',
        '<script>',
        'const serverOk=document.body.getAttribute("data-server-ok")==="true";',
        'const updateRow=(id,ok,detail)=>{const row=document.getElementById(id);row.querySelector(".check-main span").textContent=detail;const badge=row.querySelector(".state");badge.textContent=ok?"PASS":"FAIL";badge.className="state "+(ok?"good":"bad");};',
        'let homePromise;',
        'async function readWithTimeout(path){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),10000);try{const response=await fetch(path,{cache:"no-store",signal:controller.signal});const text=await response.text();return {response,text};}finally{clearTimeout(timer);}}',
        'function getHome(){if(!homePromise)homePromise=readWithTimeout("/");return homePromise;}',
        'async function runCheck(id,fn){const start=performance.now();try{const detail=await fn();updateRow(id,true,Math.round(performance.now()-start)+" ms · "+detail);}catch(error){updateRow(id,false,Math.round(performance.now()-start)+" ms · "+(error&&error.message?error.message:String(error)));}}',
        'async function browserChecks(){',
        'await Promise.all([',
        'runCheck("browser-home",async()=>{const result=await getHome();if(!result.response.ok)throw new Error("HTTP "+result.response.status);const doc=new DOMParser().parseFromString(result.text,"text/html");const required=["homePage","postList","postFilters","rankedPage","championshipPage","settingsPage"];const missing=required.filter(id=>!doc.getElementById(id));if(missing.length)throw new Error("Missing page elements: "+missing.join(", "));return "HTTP "+result.response.status+" · "+result.text.length+" bytes · core elements found";}),',
        'runCheck("browser-script",async()=>{const result=await getHome();const match=result.text.match(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/i);if(!match)throw new Error("Inline page script not found");new Function(match[1]);return "Inline script parsed successfully";}),',
        'runCheck("browser-api",async()=>{const result=await readWithTimeout("/api/site");if(!result.response.ok)throw new Error("HTTP "+result.response.status+" · "+result.text.slice(0,160));let data;try{data=JSON.parse(result.text);}catch(e){throw new Error("Response is not valid JSON");}if(!Array.isArray(data.posts)||!Array.isArray(data.rooms)||!data.settings)throw new Error("Response is missing posts, rooms or settings");return "HTTP "+result.response.status+" · "+data.posts.length+" posts · "+data.rooms.length+" rooms";}),',
        'runCheck("browser-boot",async()=>new Promise((resolve,reject)=>{const frame=document.createElement("iframe");frame.style.cssText="position:fixed;left:-20px;top:-20px;width:1px;height:1px;opacity:0;border:0;";let done=false,poll=null;const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);if(poll)clearInterval(poll);frame.remove();error?reject(error):resolve(value);};const timer=setTimeout(()=>finish(new Error("Timed out after 10s; homepage stayed on its loading state")),10000);frame.onload=()=>{const doc=frame.contentDocument,list=doc&&doc.getElementById("postList");if(!list){finish(new Error("Homepage loaded without #postList"));return;}const check=()=>{const text=(list.textContent||"").trim();if(text.indexOf("Loading updates")<0){if(text.indexOf("Could not load updates")>=0)finish(new Error(text.slice(0,120)));else finish("Homepage script ran and updated #postList");}};check();poll=setInterval(check,200);};frame.onerror=()=>finish(new Error("Homepage iframe failed to load"));frame.src="/?__debug_boot="+Date.now();document.body.appendChild(frame);} ))',
        ']);',
        'const rows=Array.from(document.querySelectorAll("#browserChecks .check-row"));const passed=rows.filter(row=>row.querySelector(".state").classList.contains("good")).length;const summary=document.getElementById("summary");const allOk=serverOk&&passed===rows.length;summary.className="summary "+(allOk?"good":"bad");summary.textContent="Server checks: "+(serverOk?"passed":"one or more failed")+" · Browser checks: "+passed+"/"+rows.length+" passed";',
        '}',
        'document.getElementById("refreshChecks").addEventListener("click",()=>location.reload());',
        'browserChecks();',
        '</script></body></html>',
    ].join('')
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

function playlistSlug(name: string): string {
    return name
        .replace(/[^A-Za-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
}

const samePlaylist = (a: string, b: string) =>
    a.toLowerCase() === b.toLowerCase()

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

const UNCH_HOST = 'untitledcharts.com'

const isUnch = (chart: SheetChart) => {
    try {
        const host = new URL(chart.address).hostname
        return host === UNCH_HOST || host.endsWith(`.${UNCH_HOST}`)
    } catch {
        return false
    }
}

async function findChart(name: string, env: WorkerEnv): Promise<SheetChart | null> {
    const [customCharts, playlists] = await Promise.all([
        getCustomLevels(env),
        getPlaylists(env),
    ])

    return [
        ...customCharts,
        ...playlists.flatMap((playlist) => playlist.charts),
    ].find((entry) => entry.name === name || entry.id === name) ?? null
}

async function proxyToUnch(
    req: Request,
    url: URL,
    chart: SheetChart,
    rest: string,
): Promise<Response> {
    const target = `${chart.address.replace(/\/+$/, '')}/sonolus/levels/${encodeURIComponent(chart.name)}/${rest}${url.search}`

    const headers = new Headers()
    headers.set('Accept', req.headers.get('Accept') ?? 'application/json')

    const contentType = req.headers.get('Content-Type')
    if (contentType) headers.set('Content-Type', contentType)

    const upload = req.headers.get('Sonolus-Upload-Key')
    if (upload) headers.set('Sonolus-Upload-Key', upload)

    try {
        const response = await fetch(target, {
            method: req.method,
            headers,
            body: req.method === 'GET' || req.method === 'HEAD'
                ? undefined
                : await req.arrayBuffer(),
            signal: AbortSignal.timeout(15000),
        })

        const type = response.headers.get('Content-Type') ?? 'application/json'

        if (type.includes('json')) {
            const text = (await response.text()).replace(
                /"url":"\/(?!\/)/g,
                `"url":"${chart.address.replace(/\/+$/, '')}/`,
            )

            return new Response(text, {
                status: response.status,
                headers: {
                    'Content-Type': type,
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'no-store',
                },
            })
        }

        return new Response(response.body, {
            status: response.status,
            headers: {
                'Content-Type': type,
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-store',
            },
        })
    } catch (error) {
        console.error('Could not proxy community request:', target, error)
        return message(502, 'Could not reach the level server.')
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
                    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
                },
            })
        }

        if (path === '/__debug' && req.method === 'GET') {
            const probe = async (task: () => Promise<unknown>, timeoutMs = 3000) => {
                const started = Date.now()
                let timer: ReturnType<typeof setTimeout> | undefined

                try {
                    await Promise.race([
                        Promise.resolve().then(task),
                        new Promise<never>((_, reject) => {
                            timer = setTimeout(() => reject(new Error('Timed out after ' + timeoutMs + 'ms')), timeoutMs)
                        }),
                    ])

                    return { ok: true, ms: Date.now() - started }
                } catch (error) {
                    return {
                        ok: false,
                        ms: Date.now() - started,
                        error: error instanceof Error ? error.message : String(error),
                    }
                } finally {
                    if (timer !== undefined) clearTimeout(timer)
                }
            }

            const [siteConfig, siteIcon, posts, roomIndex, homepageData] = await Promise.all([
                probe(() => readSiteConfig(env)),
                probe(async () => {
                    const object = await getBucketObject(assetsBucket(env), ['server/XX!.png'])
                    if (!object) throw new Error('server/XX!.png was not found')
                }),
                probe(() => lobby(env).listPosts()),
                probe(() => lobby(env).list()),
                probe(() => buildSiteOverview(env), 8000),
            ])

            const bindings = {
                communityBucket: Boolean(env.COMMUNITY_BUCKET),
                sonolusAssetsBucket: Boolean(env.SONOLUS_ASSETS_BUCKET),
                lobby: Boolean(env.LOBBY),
            }
            const checks = { siteConfig, siteIcon, posts, roomIndex, homepageData }
            const ok = Object.values(bindings).every(Boolean) &&
                Object.values(checks).every((check) => check.ok)

            return new Response(renderDebugPage({
                ok,
                generatedAt: new Date().toISOString(),
                bindings,
                checks,
            }), {
                headers: {
                    'Content-Type': 'text/html; charset=UTF-8',
                    'Cache-Control': 'no-store',
                },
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

        if (path === '/api/admin/registered-users' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            return json({
                users: await readRegisteredUsers(env),
            })
        }

        if (path === '/api/admin/registered-users' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            return message(410, 'Manage users from the user directory. Only users with a Discord ID are included in Rankma.')
        }

        if (path === '/api/championship' && req.method === 'GET') {
            const store = await readChampionshipStore(env)
            return json({ updatedAt: store.updatedAt, editions: store.editions.filter(edition => edition.active) })
        }

        if (path === '/api/admin/championship' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            return json(await readChampionshipStore(env))
        }

        if (path === '/api/admin/championship' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid Championship data.') }
            if (!Array.isArray(body?.editions)) return message(400, 'An editions array is required.')
            const store = normalizeChampionshipStore(body)
            if (store.editions.length !== body.editions.length) return message(400, 'Some editions have invalid or duplicate codes.')
            try { return json({ ok: true, ...(await writeChampionshipStore(env, store)) }) }
            catch (error) { return message(503, error instanceof Error ? error.message : 'Could not save Championship data.') }
        }

        if (path === '/api/admin/users' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            const stored = await readUserDirectory(env)
            const settings = await readUserDirectorySettings(env)
            const users = stored.users.length ? stored.users : DEFAULT_REGISTERED_USERS.map(user => ({ handle: user.handle, displayName: '', discordId: user.discordId, active: true, createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString() }))
            return json({ users, rankmaRequiresDiscord: settings.rankmaRequiresDiscord })
        }

        if (path === '/api/admin/users/settings' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            try { const body = await req.json(); const settings = await writeUserDirectorySettings(env, body); const directory = await readUserDirectory(env); const registered = directory.users.filter(user => isDirectoryRankedUser(user, settings)).map(user => ({ handle: user.handle, discordId: user.discordId })); const bucket = communityBucket(env); if (bucket) await bucket.put(REGISTERED_USERS_KEY, JSON.stringify(registered), { httpMetadata: { contentType: 'application/json' } }); return json(settings); } catch (error) { return message(503, error instanceof Error ? error.message : 'Could not save Rankma registration setting.') }
        }
        if (path === '/api/admin/users' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid user directory data.') }
            if (!Array.isArray(body?.users)) return message(400, 'A users array is required.')
            const directory = normalizeUserDirectory({ users: body.users })
            if (directory.users.length !== body.users.length) return message(400, 'Some users have invalid or duplicate handles or Discord IDs.')
            try {
                const saved = await writeUserDirectory(env, directory)
                const settings = await readUserDirectorySettings(env)
                const registered = saved.users.filter(user => isDirectoryRankedUser(user, settings)).map(user => ({ handle: user.handle, discordId: user.discordId }))
                const bucket = communityBucket(env)
                if (bucket) await bucket.put(REGISTERED_USERS_KEY, JSON.stringify(registered), { httpMetadata: { contentType: 'application/json' } })
                return json({ ok: true, users: saved.users, registeredUsers: registered })
            } catch (error) { return message(503, error instanceof Error ? error.message : 'Could not save user directory.') }
        }

        if (path === '/api/pp/calculate' && req.method === 'POST') {
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid PP input.') }
            const keys = ['rating', 'noteCount', 'great', 'good', 'bad', 'miss', 'combo']
            if (keys.some(key => !Number.isFinite(Number(body?.[key])))) return message(400, 'All numeric fields are required.')
            const result = calculatePP({ rating: Number(body.rating), noteCount: Number(body.noteCount), perfect: 0, great: Number(body.great), good: Number(body.good), bad: Number(body.bad), miss: Number(body.miss), combo: Number(body.combo), difficulty: String(body.difficulty ?? 'MASTER'), speed: Number(body.speed ?? 1) })
            if (!result.pp && (Number(body.noteCount) <= 0 || Number(body.combo) > Number(body.noteCount))) return message(400, 'Check note count and max combo.')
            return json(result)
        }

        if (path === '/api/admin/championship/migrate-legacy' && req.method === 'POST') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            const store = await readChampionshipStore(env)
            const existing = new Set(store.editions.map(edition => edition.code))
            let names: string[]
            try {
                names = (await getAvailableEditions()).filter(name => /^(WINTER|SPRING|SUMMER|FALL)\\s+20\\d{2}$/i.test(name))
            } catch (error) {
                return message(502, error instanceof Error ? error.message : 'Could not read the legacy edition sheet.')
            }
            const imported: string[] = []
            for (const name of names) {
                const code = editionCodeFromName(name)
                if (!code || existing.has(code)) continue
                try {
                    const legacy = await getEditionData(name)
                    const groupsByName = new Map<string, string>()
                    for (const groupName of Object.values(legacy.divisions)) {
                        const clean = String(groupName || '').trim()
                        if (clean && !groupsByName.has(clean)) groupsByName.set(clean, 'group-' + (groupsByName.size + 1))
                    }
                    const groups = Array.from(groupsByName, ([groupName, id]) => ({
                        id, name: groupName, set: 'A' as const, period: { startsAt: '', endsAt: '' },
                    }))
                    const participants = Object.entries(legacy.divisions).map(([handle, groupName]) => ({
                        handle, displayName: '', groupId: groupsByName.get(String(groupName)) || '', skill: null, results: [],
                    }))
                    const mapCharts = (charts: SheetChart[]) => charts.map(chart => ({
                        id: chart.id, url: chart.url, title: chart.displayTitle || chart.name, jacketUrl: chart.coverUrl || '',
                    }))
                    store.editions.push({
                        code, name, theme: '', active: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
                        periods: { spotlight: { startsAt: '', endsAt: '' }, qualification: { startsAt: '', endsAt: '' }, groups: {}, finals: { startsAt: '', endsAt: '' } },
                        qualification: { enabled: false, A: [], B: [] },
                        groupStage: { enabled: false, A: mapCharts(legacy.groupStage), B: [] },
                        finalsCharts: { separateBrackets: false, standard: mapCharts(legacy.final), upper: [], lower: [] },
                        groups, participants,
                    })
                    existing.add(code)
                    imported.push(code)
                } catch (error) {
                    console.error('[Championship] Legacy edition import failed:', name, error)
                }
            }
            try {
                const saved = await writeChampionshipStore(env, store)
                return json({ ok: true, imported, editions: saved.editions })
            } catch (error) {
                return message(503, error instanceof Error ? error.message : 'Could not save imported editions.')
            }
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
            return json(await buildSiteOverview(env))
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
    return json({ seasons: await rankingStub(env).availableSeasons() });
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
        
        // Browser entry point: use /ranked/refresh#YOUR_KEY or open it and enter the key.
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
                const summary = await refreshDailyAssets(env, {
                    type: 'prepare',
                })

                return json({
                    ok: summary.errors.length === 0,
                    part,
                    ...summary,
                })
            }

            if (part === 'custom') {
                const summary = await refreshDailyAssets(env, {
                    type: 'custom',
                })

                return json({
                    ok: summary.errors.length === 0,
                    part,
                    ...summary,
                })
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

                const summary = await refreshDailyAssets(env, {
                    type: 'official',
                    tier,
                })

                return json({
                    ok: summary.errors.length === 0,
                    part,
                    ...summary,
                })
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
                        (await lobby(env).listPosts(kind).catch(() => [])).filter(
                            (p) => p.category === kind,
                        ),
                    )
                    return {
                        title: POST_LABELS[kind].section,
                        itemType: 'post',
                        items: posts.slice(0, 20).map(buildPostItemWithBadges),
                        ...(posts.length > 20 ? { searchValues: 'type=' + kind } : {}),
                    }
                }),
            )

            return json({
                title: explicit ? POST_LABELS[explicit].section : 'Posts',
                creates: canManagePosts(session) && explicit
                    ? [postForm(explicit)]
                    : [],
                searches: [],
                sections,
            })
        }

        if (path === '/sonolus/posts/list' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const page = Math.max(0, Number(url.searchParams.get('page') ?? '0') || 0)
            const pageSize = 10

            if (isChatCategory(url)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ title: 'Chat', pageCount: 1, items: [], searches: [] })
                }

                const [messages, pinnedId] = await Promise.all([
                    chatStub(env).listMessages().catch(() => []),
                    chatStub(env).getPinnedId().catch(() => null),
                ])

                return json({
                    title: 'Chat',
                    pageCount: 1,
                    items: page === 0 ? [buildChatPostItem(messages, pinnedId)] : [],
                    searches: [],
                })
            }

            const kind = resolveCategory(url, req)
            if (!kind) return json({ title: 'Browse', pageCount: 1, items: [], searches: [] })
            const keywords = resolveKeywords(url)

            const allCategoryPosts = sortPostsPinnedFirst(
                (await lobby(env).listPosts(kind).catch(() => [])).filter(
                    (p) => p.category === kind,
                ),
            )

            const posts = keywords
                ? allCategoryPosts.filter((p) => {
                    const hay = [
                        String(p.item?.title ?? ''),
                        String(p.item?.author ?? ''),
                        String(p.description ?? ''),
                    ].join(' ').toLowerCase()
                    return keywords
                        .split(/\s+/)
                        .filter(Boolean)
                        .every((term) => hay.includes(term))
                })
                : allCategoryPosts

            const pageCount = Math.max(1, Math.ceil(posts.length / pageSize))
            const slice = posts.slice(page * pageSize, page * pageSize + pageSize)

            return json({
                title: POST_LABELS[kind].section,
                pageCount,
                items: slice.map(buildPostItemWithBadges),
                searches: [],
            })
        }

        if (path === '/sonolus/posts/create' && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            if (!canManagePosts(session)) {
                return message(403, 'Only handle 163292 can publish posts.')
            }

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid post data.')
            }

            const values = new URLSearchParams(String(body.values ?? ''))
            const category = resolveCategory(url, req, body, values)
            if (!category) {
                return message(400, 'Invalid or missing post category.')
            }

            return createCategoryPost(env, session, category, values, false)
        }

        const postCommunityInfo = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/info$/)

        if (postCommunityInfo && req.method === 'GET') {
            const itemName = postCommunityInfo[1]!
            const session = await sessionOf(req, env, url)

            if (isChatItemName(itemName)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ creates: [], actions: [], topComments: [] })
                }

                await chatStub(env).markRead(session.user.handle)

                const messages = await chatStub(env).listMessages().catch(() => [])
                return json({
                    creates: [],
                    actions: [chatActionForm],
                    topComments: formatChatCommunityComments(messages, session, 0).comments.slice(0, 3),
                })
            }

            const post = await lobby(env).getPost(itemName).catch(() => null)
            if (!post) {
                return json({ creates: [], actions: [], topComments: [] })
            }

            return json({
                creates: [],
                actions: [postCommentForm],
                topComments: formatPostComments(post, session, 0).comments.slice(0, 3),
            })
        }

        const postCommunitySubmit = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/submit$/)

        if (postCommunitySubmit && req.method === 'POST') {
            const itemName = postCommunitySubmit[1]!
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid community action.')
            }

            const values = new URLSearchParams(String(body.values ?? ''))
            const actionType = values.get('type')

            if (isChatItemName(itemName)) {
                if (!isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Chat is restricted.')
                }

                const text = extractCommentText(values)
                if (!text) {
                    return message(400, 'Message cannot be empty.')
                }

                await chatStub(env).addMessage({
                    handle: session.user.handle,
                    author: session.user.name || session.user.handle,
                    text: text.slice(0, 500),
                })

                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateCommunity: true,
                    shouldUpdateComments: true,
                })
            }

            const post = await lobby(env).getPost(itemName).catch(() => null)
            if (!post) return new Response(null, { status: 404 })

            if (actionType === 'likePost') {
                await lobby(env).togglePostLike(itemName, session.user.handle)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateCommunity: true,
                    shouldUpdateComments: true,
                })
            }

            if (actionType === 'pinPost') {
                if (!canManagePosts(session)) {
                    return message(403, 'Only handle 163292 can pin posts.')
                }
                await lobby(env).togglePostPin(itemName)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateCommunity: true,
                    shouldUpdateComments: true,
                })
            }

            const text = extractCommentText(values)
            if (!text) {
                return message(400, 'Comment cannot be empty.')
            }

            await lobby(env).addPostComment(itemName, {
                handle: session.user.handle,
                author: session.user.name || session.user.handle,
                text: text.slice(0, 500),
            })

            return json({
                key: '',
                hashes: [],
                shouldUpdateCommunity: true,
                shouldUpdateComments: true,
            })
        }

        const postCommentsList = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/comments\/list$/)

        if (postCommentsList && req.method === 'GET') {
            const itemName = postCommentsList[1]!
            const session = await sessionOf(req, env, url)
            const page = Math.max(0, Number(url.searchParams.get('page') ?? '0') || 0)

            if (isChatItemName(itemName)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ pageCount: 1, comments: [] })
                }

                const messages = await chatStub(env).listMessages().catch(() => [])
                return json(formatChatCommunityComments(messages, session, page))
            }

            const post = await lobby(env).getPost(itemName).catch(() => null)
            if (!post) {
                return json({ pageCount: 1, comments: [] })
            }

            return json(formatPostComments(post, session, page))
        }

        const postCommentSubmit = path.match(
            /^\/sonolus\/posts\/([\w-]+)\/community\/comments\/([^/]+)\/submit$/,
        )

        if (postCommentSubmit && req.method === 'POST') {
            const itemName = postCommentSubmit[1]!
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            const commentName = decodeURIComponent(postCommentSubmit[2]!)

            if (isChatItemName(itemName)) {
                if (!isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Chat is restricted.')
                }

                const messages = await chatStub(env).listMessages().catch(() => [])
                const target = messages.find((m) => m.id === commentName)
                if (!target || !canDeleteComment(session, target.handle)) {
                    return message(403, 'You cannot delete this comment.')
                }

                await chatStub(env).deleteMessage(commentName)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateCommunity: true,
                    shouldUpdateComments: true,
                })
            }

            const post = await lobby(env).getPost(itemName).catch(() => null)
            if (!post) return new Response(null, { status: 404 })

            const target = (post.comments ?? []).find((c) => c.id === commentName)
            if (!target || !canDeleteComment(session, target.handle)) {
                return message(403, 'You cannot delete this comment.')
            }

            await lobby(env).deletePostComment(itemName, commentName)
            return json({
                key: '',
                hashes: [],
                shouldUpdateCommunity: true,
                shouldUpdateComments: true,
            })
        }

        const postSubmitPath = path.match(/^\/sonolus\/posts\/([\w-]+)\/submit$/)

        if (postSubmitPath && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            const postName = postSubmitPath[1]!

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid post action.')
            }

            const values = new URLSearchParams(String(body.values ?? ''))
            const actionType = values.get('type')
            const hub = hubCategory(postName)
            if (hub) {
                if (!canManagePosts(session)) return message(403, 'Administrator only.')
                if (actionType !== hub) return message(400, 'Unknown category action.')
                return createCategoryPost(env, session, hub, values, true)
            }

            if (isChatItemName(postName)) {
                if (!isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Chat is restricted.')
                }

                const text = extractCommentText(values)
                if (!text) {
                    return message(400, 'Message cannot be empty.')
                }

                await chatStub(env).addMessage({
                    handle: session.user.handle,
                    author: session.user.name || session.user.handle,
                    text: text.slice(0, 500),
                })

                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateItem: true,
                })
            }

            const post = await lobby(env).getPost(postName).catch(() => null)
            if (!post) return new Response(null, { status: 404 })

            if (actionType === 'likePost') {
                await lobby(env).togglePostLike(postName, session.user.handle)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateItem: true,
                })
            }

            if (actionType === 'editPost') {
                if (!canManagePosts(session)) {
                    return message(403, 'Only handle 163292 can edit posts.')
                }

                const nextTitle = (values.get('title') ?? String(post.item?.title ?? '')).trim()
                const nextDescription = (values.get('description') ?? String(post.description ?? '')).trim()
                const nextThumbHash = (values.get('thumbnail') ?? '').trim().toLowerCase()
                if (nextThumbHash && !/^[a-f0-9]{40}$/.test(nextThumbHash)) return message(400, 'Invalid thumbnail hash.')

                if (!nextTitle || !nextDescription) {
                    return message(400, 'A title and content are required.')
                }

                if (nextTitle.length > 100 || nextDescription.length > 2000) {
                    return message(400, 'Post title or description exceeds maximum length.')
                }

                const needsUpload = Boolean(nextThumbHash && nextThumbHash !== post.item.thumbnail?.hash)
                const uploadKey = needsUpload ? randomId(24) : post.uploadKey

                await lobby(env).createPost({
                    ...post,
                    item: {
                        ...post.item,
                        title: nextTitle,
                    },
                    description: nextDescription,
                    uploadKey,
                    ...(needsUpload ? { thumbnailHash: nextThumbHash } : {}),
                })

                return json({
                    key: needsUpload ? uploadKey : '',
                    hashes: needsUpload ? [nextThumbHash] : [],
                    shouldUpdateItem: true,
                })
            }

            if (actionType === 'pinPost') {
                if (!canManagePosts(session)) {
                    return message(403, 'Only handle 163292 can pin posts.')
                }
                await lobby(env).togglePostPin(postName)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateItem: true,
                })
            }

            if (!canManagePosts(session)) {
                return message(403, 'Only handle 163292 can delete posts.')
            }

            if (actionType !== 'deletePost') {
                return message(400, 'Unknown post action.')
            }

            await Promise.all([
                ...bucketsForRead(env).map(async b => {
                    for (const prefix of new Set([`${post.category}/${postName}/thumbnail`, `posts/${postName}/thumbnail`])) {
                        await b.delete(prefix).catch(() => {})
                        let cursor: string | undefined
                        do {
                            const listed = await b.list({ prefix: prefix + '/', cursor })
                            if (listed.objects.length) await b.delete(listed.objects.map(o => o.key))
                            cursor = listed.truncated ? listed.cursor : undefined
                        } while (cursor)
                    }
                }).map(p => p.catch(console.warn)),
                lobby(env).removePost(postName),
            ])

            return json({
                key: '',
                hashes: [],
                shouldRemoveItem: true,
            })
        }

        const postItemUpload = path.match(/^\/sonolus\/posts\/([\w-]+)\/upload$/)
        if ((path === '/sonolus/posts/upload' || postItemUpload) && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            if (!canManagePosts(session)) {
                return message(403, 'Only handle 163292 can upload post images.')
            }

            const key = req.headers.get('Sonolus-Upload-Key')
            if (!key) return message(400, 'Missing upload key.')

            const post = await lobby(env).findPostByUploadKey(key)
            if (!post || !post.thumbnailHash || (postItemUpload && postItemUpload[1] !== post.item.name && hubCategory(postItemUpload[1]!) !== post.category)) {
                return message(403, 'Invalid upload key.')
            }

            let form: FormData
            try {
                form = await req.formData()
            } catch {
                return message(400, 'Invalid image upload.')
            }

            const file = form
                .getAll('files')
                .find((value): value is File => value instanceof File)

            if (!file) return message(400, 'No image was uploaded.')
            if (file.size > 5 * 1024 * 1024) return message(400, 'Image is too large.')

            const bytes = await file.arrayBuffer()
            const image = new Uint8Array(bytes)

            const isPng =
                image.length >= 8 &&
                image[0] === 0x89 &&
                image[1] === 0x50 &&
                image[2] === 0x4e &&
                image[3] === 0x47 &&
                image[4] === 0x0d &&
                image[5] === 0x0a &&
                image[6] === 0x1a &&
                image[7] === 0x0a

            const isJpeg =
                image.length >= 3 &&
                image[0] === 0xff &&
                image[1] === 0xd8 &&
                image[2] === 0xff

            const isWebp =
                image.length >= 12 &&
                String.fromCharCode(...image.slice(0, 4)) === 'RIFF' &&
                String.fromCharCode(...image.slice(8, 12)) === 'WEBP'

            const contentType = isPng
                ? 'image/png'
                : isJpeg
                    ? 'image/jpeg'
                    : isWebp
                        ? 'image/webp'
                        : null

            if (!contentType) {
                return message(400, 'Unsupported image format. Use PNG, JPEG, or WebP.')
            }

            const dims = getImageDimensions(image, contentType)
            if (!dims || dims.width < 1 || dims.height < 1 || dims.width > 2048 || dims.height > 2048) {
                return message(400, 'Image dimensions must be between 1×1 and 2048×2048 px.')
            }

            const digest = await crypto.subtle.digest('SHA-1', bytes)
            const hash = Array.from(
                new Uint8Array(digest),
                (byte) => byte.toString(16).padStart(2, '0'),
            ).join('')

            if (hash.toLowerCase() !== post.thumbnailHash.toLowerCase()) {
                return message(400, 'Image hash does not match.')
            }

            const targetBucket = communityBucket(env)
            if (!targetBucket) return message(503, 'Community storage is unavailable.')
            const objectKey = `${post.category}/${post.item.name}/thumbnail/${hash}`
            await targetBucket.put(objectKey, bytes, { httpMetadata: { contentType } })
            const updated = await lobby(env).setPostThumbnail(post.item.name, hash, `/sonolus/posts/${post.item.name}/thumbnail/${hash}`, key)
            if (!updated) return message(409, 'Upload was superseded by another edit.')
            if (postItemUpload) return json({ shouldUpdateItem: true, ...(hubCategory(postItemUpload[1]!) ? { shouldNavigateToItem: post.item.name } : {}) })
            return json({ shouldUpdateInfo: true, shouldNavigateToItem: post.item.name })
        }

        const thumbnailPath = path.match(/^\/sonolus\/posts\/([\w-]+)\/thumbnail(?:\/([a-f0-9]{40}))?$/i)

        if (thumbnailPath && req.method === 'GET') {
            const name = thumbnailPath[1]!
            const post = await lobby(env).getPost(name).catch(() => null)
            if (!post) return new Response(null, { status: 404 })
            const cat = post.category
            const requestedHash = thumbnailPath[2]?.toLowerCase()
            const currentHash = post.item.thumbnail?.hash
            const version = requestedHash ?? currentHash
            const legacy = !requestedHash || requestedHash === currentHash
            const object = await getBucketObject(communityBucket(env), [
                ...(version ? [`${cat}/${name}/thumbnail/${version}`] : []),
                ...(legacy ? [`${cat}/${name}/thumbnail`, `posts/${name}/thumbnail`, `announcements/${name}/thumbnail`, `results/${name}/thumbnail`] : []),
            ])

            if (!object) return new Response(null, { status: 404 })

            return new Response(object.body, {
                headers: {
                    'Content-Type': object.httpMetadata?.contentType ?? 'image/png',
                    'Cache-Control': requestedHash ? 'public, max-age=31536000, immutable' : 'no-cache',
                },
            })
        }

        const postPath = path.match(/^\/sonolus\/posts\/([\w-]+)$/)

        if (postPath && req.method === 'GET') {
            const session = await sessionOf(req, env, url)

            const hub = hubCategory(postPath[1]!)
            if (hub) {
                const posts = sortPostsPinnedFirst(await lobby(env).listPosts(hub))
                return json({
                    item: { name: postPath[1], version: 1, title: POST_LABELS[hub].section, time: posts[0]?.item.time ?? Date.now(), author: SERVER_TITLE, tags: [] },
                    description: '', actions: canManagePosts(session) ? [postForm(hub)] : [], hasCommunity: false, leaderboards: [],
                    sections: [{ title: POST_LABELS[hub].section, itemType: 'post', items: posts.slice(0, 20).map(buildPostItemWithBadges), ...(posts.length > 20 ? { searchValues: 'type=' + hub } : {}) }],
                })
            }
            if (isChatItemName(postPath[1]!)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Chat is restricted.')
                }

                await chatStub(env).markRead(session.user.handle)

                const [messages, pinnedId] = await Promise.all([
                    chatStub(env).listMessages().catch(() => []),
                    chatStub(env).getPinnedId().catch(() => null),
                ])

                return json({
                    item: buildChatPostItem(messages, pinnedId),
                    description: '',
                    actions: [],
                    hasCommunity: true,
                    leaderboards: [],
                    sections: [],
                })
            }

            const postId = postPath[1]!
            const post = await lobby(env).getPost(postId).catch(() => null)
            if (!post) return new Response(null, { status: 404 })

            return json({
                item: buildPostItemWithBadges(post),
                description: post.description,
                actions: postActionsFor(post, session),
                hasCommunity: true,
                leaderboards: [],
                sections: [],
            })
        }

        if (path === '/sonolus/levels/info' && req.method === 'GET') {
            try {
                const { charts, pageCount } = await getCustomLevelPage(0, env)
                const cached = await getCachedLevelItemsForCharts(env, charts)
                const items = cached ?? (await loadLevelItems(charts)).map((entry) => entry.item)

                console.log(
                    `[Levels] Info page 0: ${items.length}/${charts.length} levels loaded (${cached ? 'R2 cache' : 'live'}). ${pageCount} pages total.`,
                )

                return json({
                    creates: [],
                    searches: [],
                    sections: [
                        {
                            title: 'Custom Levels',
                            itemType: 'level',
                            items,
                        },
                    ],
                })
            } catch (error) {
                console.error('Could not read custom levels sheet:', error)
                return message(502, 'Could not read the custom levels sheet.')
            }
        }

        if (path === '/sonolus/levels/list' && req.method === 'GET') {
            try {
                const requestedPage = Number(url.searchParams.get('page') ?? '0')
                const page = Number.isInteger(requestedPage) && requestedPage >= 0
                    ? requestedPage
                    : 0

                const { charts, pageCount } = await getCustomLevelPage(page, env)

                if (page >= pageCount) {
                    return json({
                        pageCount,
                        items: [],
                        searches: [],
                    })
                }

                const cached = await getCachedLevelItemsForCharts(env, charts)
                const items = cached ?? (await loadLevelItems(charts)).map((entry) => entry.item)

                return json({
                    pageCount,
                    items,
                    searches: [],
                })
            } catch (error) {
                console.error('Could not read custom levels sheet:', error)
                return message(502, 'Could not read the custom levels sheet.')
            }
        }

        const levelSub = path.match(
            /^\/sonolus\/levels\/([^/]+)\/((?:community|leaderboards|submit|upload)(?:\/.*)?)$/,
        )

        if (levelSub) {
            const chart = await findChart(decodeURIComponent(levelSub[1]!), env).catch(() => null)
            if (!chart || !isUnch(chart)) return new Response(null, { status: 404 })
            return proxyToUnch(req, url, chart, levelSub[2]!)
        }

        const levelPath = path.match(/^\/sonolus\/levels\/([^/]+)$/)

        if (levelPath && req.method === 'GET') {
            const requestedName = decodeURIComponent(levelPath[1]!)

            try {
                const [customCharts, playlists] = await Promise.all([
                    getCustomLevels(env),
                    getPlaylists(env),
                ])

                const allCharts = [
                    ...customCharts,
                    ...playlists.flatMap((playlist) => playlist.charts),
                ]

                const chart = allCharts.find(
                    (entry) =>
                        entry.name === requestedName ||
                        entry.id === requestedName,
                )

                if (!chart) return new Response(null, { status: 404 })

                const details = await remoteLevelDetails(chart)
                if (!details) return new Response(null, { status: 502 })

                return json({
                    ...details,
                    item: details.item,
                    description: details.description ?? details.item.description ?? '',
                    actions: isUnch(chart) && Array.isArray(details.actions) ? details.actions : [],
                    hasCommunity: isUnch(chart) ? details.hasCommunity ?? false : false,
                    leaderboards: isUnch(chart) && Array.isArray(details.leaderboards)
                        ? details.leaderboards
                        : [],
                    sections: Array.isArray(details.sections) ? details.sections : [],
                })
            } catch (error) {
                console.error('Could not load level details:', error)
                return message(502, 'Could not load level details.')
            }
        }

        const makePlaylistItems = async () => {
            const [playlists, cachedPlaylistsRaw] = await Promise.all([
                getPlaylists(env),
                getCachedJsonFromAssets<any>(env, ['server/playlists/index.json']),
            ])

            const cachedList: any[] = Array.isArray(cachedPlaylistsRaw)
                ? cachedPlaylistsRaw
                : Array.isArray(cachedPlaylistsRaw?.items)
                    ? cachedPlaylistsRaw.items
                    : []

            const cachedBySlug = new Map<string, any>()
            for (const entry of cachedList) {
                const item = entry?.item ?? entry
                if (item && typeof item.name === 'string') {
                    cachedBySlug.set(item.name.toLowerCase(), item)
                }
            }

            return Promise.all(
                playlists.map(async (playlist) => {
                    const slug = playlistSlug(playlist.name)
                    const cachedItem = cachedBySlug.get(slug.toLowerCase())
                    if (cachedItem && Array.isArray(cachedItem.levels)) {
                        return {
                            ...cachedItem,
                            name: slug,
                            title: playlist.name,
                            subtitle: `${cachedItem.levels.length} levels`,
                        }
                    }

                    const loaded = await loadLevelItems(playlist.charts)

                    return {
                        name: slug,
                        version: 1 as const,
                        title: playlist.name,
                        subtitle: `${loaded.length} levels`,
                        author: 'XX!',
                        tags: [],
                        levels: loaded.map((entry) => entry.item),
                    }
                }),
            )
        }

        if (path === '/sonolus/playlists/info' && req.method === 'GET') {
            try {
                const items = await makePlaylistItems()

                return json({
                    creates: [],
                    searches: [],
                    sections: [
                        {
                            title: 'Playlists',
                            itemType: 'playlist',
                            items,
                        },
                    ],
                })
            } catch (error) {
                console.error('Could not read playlists sheet:', error)
                return message(502, 'Could not read the playlists sheet.')
            }
        }

        if (path === '/sonolus/playlists/list' && req.method === 'GET') {
            try {
                const items = await makePlaylistItems()

                return json({
                    pageCount: 1,
                    items,
                    searches: [],
                })
            } catch (error) {
                console.error('Could not read playlists sheet:', error)
                return message(502, 'Could not read the playlists sheet.')
            }
        }

        const playlistPath = path.match(/^\/sonolus\/playlists\/([\w-]+)$/)

        if (playlistPath && req.method === 'GET') {
            const requestedName = decodeURIComponent(playlistPath[1]!)

            try {
                const playlists = await getPlaylists(env)
                const playlist = playlists.find(
                    (entry) => samePlaylist(playlistSlug(entry.name), requestedName),
                )

                if (!playlist) return new Response(null, { status: 404 })

                const allItems = await makePlaylistItems()
                const item = allItems.find((entry) => samePlaylist(entry.name, playlistSlug(playlist.name)))

                return json({
                    item,
                    description: '',
                    actions: [],
                    hasCommunity: false,
                    leaderboards: [],
                    sections: [],
                })
            } catch (error) {
                console.error('Could not load playlist details:', error)
                return message(502, 'Could not load playlist details.')
            }
        }

        const userPath = path.match(/^\/sonolus\/users\/([^/]+)$/)

        if (userPath && req.method === 'GET') {
            let userId: string

            try {
                userId = decodeURIComponent(userPath[1]!)
            } catch {
                return message(400, 'Invalid user ID.')
            }

            const profile = await cachedUserProfile(env, userId)

            if (!profile) {
                return new Response(null, { status: 404 })
            }

            return json({
                item: {
                    name: profile.id,
                    title: profile.name || profile.handle,
                    handle: profile.handle,
                    tags: [],
                },
                description: profile.aboutMe ?? '',
                actions: [],
                hasCommunity: false,
                leaderboards: [],
                sections: [],
            })
        }

        if (path === '/sonolus/rooms/info' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const isHost = session?.user.handle === TOURNAMENT_HOST_HANDLE

            let availableEditions: string[]

            try {
                availableEditions = await getAvailableEditions()
            } catch (error) {
                console.error('[ROOMS] Could not load editions:', error)
                availableEditions = []
            }

            let title: string | undefined

            if (session && isRegistered(session.user.handle, await readRegisteredUsers(env))) {
                const position = await rankingStub(env)
                    .playerPosition(session.user.handle)
                    .catch((error) => {
                        console.error('[ROOMS] Could not load player ranking:', error)
                        return { rank: null, index: 0 }
                    })

                const username = (
                    session.user.name.trim() || session.user.handle
                ).replace(/[\r\n]+/g, ' ')

                                title = [
                    `Hi ${username}!`,
                    `Ranking ${position.rank ?? 'N/A'} • !NDEX ${position.index}`,
                ].join('\n')
            }

            return json({
                ...(title ? { title } : {}),
                creates: session
                    ? roomForms(isHost, availableEditions, getLiveEdition())
                    : [],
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
            if (!session) return new Response(null, { status: 401 })

            const name = randomId(8)
            const key = randomId(24)

            const reservation = {
                key,
                hostId: session.user.id,
                hostName: session.user.name,
                hostHandle: session.user.handle,
            }

            await env.LOBBY
                .get(env.LOBBY.idFromName('main'))
                .reserveHostRoom(session.user.id, name, reservation)

            return json({ name, key })
        }

        const roomPath = path.match(/^\/sonolus\/rooms\/([\w-]+)$/)

        if (roomPath && req.method === 'GET') {
            const current = await roomStub(env, roomPath[1]!).summary()
            if (!current) return new Response(null, { status: 404 })

            const cover = await resolveRoomCover(env, current)

            return json({
                item: {
                    name: current.name,
                    title: current.title,
                    subtitle: current.subtitle,
                    master: current.master,
                    ...(cover ? { cover } : {}),
                    tags: [],
                },
                actions: [],
                hasCommunity: false,
                leaderboards: [],
                sections: [],
            })
        }

        if (roomPath && req.method === 'POST') {
            const name = roomPath[1]!
            const raw = new Uint8Array(await req.arrayBuffer())

            const body = await verifySigned(
                req,
                env,
                raw,
                'authenticateMultiplayer',
            )

            if (!body || body.room !== name) {
                return new Response(null, { status: 400 })
            }

            const user = profileOf(body.userProfile)
            await cacheUserProfile(env, body.userProfile)
            const stub = roomStub(env, name)
            const key = req.headers.get('Sonolus-Room-Key')
            const authSession = await sessionOf(req, env, url)
            console.log('[ROOM CONFIG AUTH]', {
                signedHandle: user.handle,
                sessionHandle: authSession?.user.handle ?? null,
                sessionIdMatches: authSession?.user.id === user.id,
                type: url.searchParams.get('type'),
                hasRoomKey: !!key,
            })

            if (key) {
                const params = new URLSearchParams(url.searchParams)
                const rawSettings = parseSettings(params, undefined, user.name || user.handle)
                if (!rawSettings) {
                    return new Response(null, { status: 400 })
                }

                const existingSummary = await stub.summary().catch(() => null)
                const isAlreadyOpened = Boolean(existingSummary)
                const settings = rawSettings.type === 'rankedRoom' && isAlreadyOpened
                    ? {
                        ...rawSettings,
                        title: existingSummary?.title || rawSettings.title,
                    }
                    : rawSettings

                if (!(await stub.configure(key, settings, user))) {
                    return new Response(null, { status: 400 })
                }
            } else {
                if (!(await stub.isOpen())) {
                    return new Response(null, { status: 404 })
                }

                const denied = await stub.canJoin(user)
                if (denied) return message(403, denied)
            }

            const session = await signToken(env.SESSION_SECRET, {
                room: name,
                user,
                roomUser: {
                    authentication: b64encode(raw),
                    signature: req.headers.get('Sonolus-Signature') ?? '',
                },
                exp: Date.now() + 2 * 60_000,
            } satisfies JoinSession)

            const wsUrl =
                addressOf(req, env).replace(/^http/, 'ws') + `/ws/${name}`

            return json({
                url: wsUrl,
                type: 'round',
                session,
            })
        }

        return new Response('Not found', { status: 404 })
    },
} satisfies ExportedHandler<WorkerEnv>