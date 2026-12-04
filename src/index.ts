import {
    SERVER_DESCRIPTION,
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
    getCurrentEdition,
    getLiveEdition,
    type SheetChart,
    type RankedTier,
} from './sheets.ts'
import { b64encode, randomId, signToken, verifySonolusSignature, verifyToken } from './crypto.ts'
import { parseSettings, roomForms } from './forms.ts'
import type { AuthSession, ChatMessage, Env, JoinSession, RoomCover, UserProfile } from './types.ts'
import type { PostCategory, PostComment, StoredPost } from './lobby.ts'

export { Room } from './room.ts'
export { Lobby } from './lobby.ts'
export { Chat } from './chat.ts'
export { Ranking } from './rankma-index.ts'
import { handleForDiscordId, isRegistered, seasonById } from './ranking.ts'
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
})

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

async function resolveRoomCover(
    env: WorkerEnv,
    summary: {
        type?: string
        tier?: string
        hostHandle?: string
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
        return {
            url: '/sonolus/rooms/cover/xx',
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

        if (path === '/sonolus/rooms/cover/xx' && req.method === 'GET') {
            const obj = await getBucketObject(communityBucket(env), [
                'chat/XX!.png',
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
        (discordId ? handleForDiscordId(discordId) : null)

    if (!handle) {
        return message(404, 'No Sonolus handle is linked to this Discord account. Provide a handle instead.')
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
        
        if (path === '/ranked/adjust' && req.method === 'GET') {
            return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>XX! Ranked PP Adjustment</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:20px;background:#111318;color:#eee;font:14px system-ui,sans-serif}
main{max-width:1200px;margin:auto}
h1{font-size:24px;margin:0 0 8px}
p{color:#aaa;line-height:1.5}
.panel{background:#1b1e26;border:1px solid #343946;border-radius:12px;padding:16px;margin:14px 0}
input,textarea,button{font:inherit;border-radius:7px;padding:10px;border:1px solid #454c5c;background:#11141b;color:#eee}
input,textarea{width:100%;min-width:0}
button{cursor:pointer;background:#343c50;border:0;padding:11px 15px}
button:disabled{opacity:.5;cursor:default}
.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
label{display:block;color:#aaa;margin-bottom:6px}
#status{white-space:pre-wrap;color:#b9c9ff}
#tableWrap{overflow:auto;max-height:65vh}
table{width:100%;border-collapse:collapse;white-space:nowrap}
th,td{text-align:left;padding:9px;border-bottom:1px solid #343946}
th{position:sticky;top:0;background:#222631}
td input{width:100px}
.small{font-size:12px;color:#999}
textarea{min-height:110px;resize:vertical}
@media(max-width:600px){body{padding:10px}.panel{padding:12px}h1{font-size:21px}}
</style>
</head>
<body>
<main>
<h1>XX! Ranked PP Adjustment</h1>
<p>Load stored performances, import corrected PP values from a CSV or copied spreadsheet range, review the changes, then apply them without resetting the season.</p>

<div class="panel">
<div class="fields">
<div>
<label for="season">Season</label>
<input id="season" placeholder="2027-WINTER">
</div>
<div>
<label for="adminKey">Ranking admin key</label>
<input id="adminKey" type="password" autocomplete="off" placeholder="RANKING_ADMIN_KEY">
</div>
</div>
<div class="actions">
<button id="load">Load performances</button>
<button id="export" disabled>Download CSV template</button>
</div>
<p id="status">Loading current season...</p>
</div>

<div class="panel">
<h2>Import corrected PP values</h2>
<p>Paste two columns from Google Sheets: performance ID and corrected PP. A header row is optional. CSV, semicolon-separated and tab-separated data are supported.</p>
<textarea id="paste" placeholder="id&#9;pp&#10;MATCH_ID:163292&#9;51.6"></textarea>
<div class="actions">
<button id="importPaste" disabled>Import pasted values</button>
<label style="display:inline-flex;align-items:center;gap:8px;margin:0">
<span>Import CSV</span>
<input id="csvFile" type="file" accept=".csv,.txt,text/csv,text/plain" style="max-width:220px">
</label>
</div>
<p id="importStatus" class="small"></p>
</div>

<div class="panel">
<div class="fields">
<div>
<label for="search">Search performances</label>
<input id="search" placeholder="Handle, song or difficulty">
</div>
<div>
<label>Loaded performances</label>
<p id="count">0</p>
</div>
<div>
<label>Changed PP values</label>
<p id="changed">0</p>
</div>
</div>
<div id="tableWrap">
<table>
<thead>
<tr>
<th>ID</th>
<th>Player</th>
<th>Song</th>
<th>Difficulty</th>
<th>Rating</th>
<th>Old PP</th>
<th>New PP</th>
<th>Grade</th>
<th>Date</th>
</tr>
</thead>
<tbody id="rows"></tbody>
</table>
</div>
<div class="actions">
<button id="apply" disabled>Apply corrections</button>
</div>
</div>
</main>

<script>
const el=id=>document.getElementById(id);
let records=[];
let loading=false;
let applying=false;

function status(text){el('status').textContent=text}
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function csvCell(value){return '"'+String(value??'').replace(/"/g,'""')+'"'}
function changedRecords(){
    return records.filter(r=>{
        if(r.newPP===undefined||String(r.newPP).trim()==='')return false;
        const n=Number(String(r.newPP).trim().replace(',','.'));
        return Number.isFinite(n)&&n>=0&&Math.abs(n-Number(r.pp))>1e-8;
    });
}
function updateButtons(){
    el('count').textContent=String(records.length);
    el('changed').textContent=String(changedRecords().length);
    el('export').disabled=!records.length||loading||applying;
    el('importPaste').disabled=!records.length||loading||applying;
    el('apply').disabled=!changedRecords().length||loading||applying;
}
function render(){
    const query=el('search').value.trim().toLowerCase();
    const filtered=records.filter(r=>[
        r.id,r.handle,r.name,r.title,r.difficulty,r.grade
    ].join(' ').toLowerCase().includes(query));
    el('rows').innerHTML=filtered.map(r=>{
        const date=r.playedAt?new Date(Number(r.playedAt)).toLocaleString():'';
        return '<tr>'+
            '<td>'+escapeHTML(r.id)+'</td>'+
            '<td>'+escapeHTML(r.handle)+'</td>'+
            '<td>'+escapeHTML(r.title)+'</td>'+
            '<td>'+escapeHTML(r.difficulty)+'</td>'+
            '<td>'+escapeHTML(r.rating)+'</td>'+
            '<td>'+Number(r.pp).toFixed(2)+'</td>'+
            '<td><input inputmode="decimal" data-id="'+escapeHTML(r.id)+'" value="'+escapeHTML(r.newPP??'')+'" placeholder="New PP"></td>'+
            '<td>'+escapeHTML(r.grade)+'</td>'+
            '<td>'+escapeHTML(date)+'</td>'+
        '</tr>';
    }).join('');
    el('rows').querySelectorAll('input[data-id]').forEach(input=>{
        input.addEventListener('input',()=>{
            const record=records.find(r=>r.id===input.dataset.id);
            if(record)record.newPP=input.value;
            updateButtons();
        });
    });
    updateButtons();
}
async function fetchJSON(url,options){
    const response=await fetch(url,options);
    const data=await response.json().catch(()=>({message:'Invalid server response'}));
    if(!response.ok)throw new Error(data.message||('HTTP '+response.status));
    return data;
}
async function loadAll(){
    if(loading||applying)return;
    loading=true;
    updateButtons();
    el('load').disabled=true;
    status('Loading performances...');
    try{
        const requestedSeason=el('season').value.trim();
        const firstURL='/api/top-performance?page=1'+(requestedSeason?'&season='+encodeURIComponent(requestedSeason):'');
        const first=await fetchJSON(firstURL,{cache:'no-store'});
        const seasonId=first.season?.id||requestedSeason;
        if(!seasonId)throw new Error('The server did not return a season ID.');
        el('season').value=seasonId;
        const pageCount=Math.max(1,Number(first.pageCount)||1);
        records=Array.isArray(first.performances)?first.performances.map(r=>({...r,newPP:''})):[];
        for(let page=2;page<=pageCount;page++){
            status('Loading page '+page+' of '+pageCount+'...');
            const next=await fetchJSON('/api/top-performance?season='+encodeURIComponent(seasonId)+'&page='+page,{cache:'no-store'});
            if(!Array.isArray(next.performances))throw new Error('Invalid performance page '+page);
            records.push(...next.performances.map(r=>({...r,newPP:''})));
        }
        render();
        status('Loaded '+records.length+' performances from '+seasonId+'.');
    }catch(error){
        status('Load failed: '+error.message);
    }finally{
        loading=false;
        el('load').disabled=false;
        updateButtons();
    }
}
function parseDelimited(input){
    const firstLine=input.split(/\\r?\\n/,1)[0]||'';
    const delimiters=['\\t',';',','];
    delimiters.sort((a,b)=>firstLine.split(b).length-firstLine.split(a).length);
    const delimiter=delimiters[0];
    const output=[];
    let row=[],cell='',quoted=false;
    for(let i=0;i<input.length;i++){
        const c=input[i];
        if(quoted){
            if(c==='"'&&input[i+1]==='"'){cell+='"';i++}
            else if(c==='"')quoted=false;
            else cell+=c;
        }else if(c==='"'&&cell.length===0){
            quoted=true;
        }else if(c===delimiter){
            row.push(cell);cell='';
        }else if(c==='\\n'){
            row.push(cell.replace(/\\r$/,''));
            if(row.some(v=>v.trim()!==''))output.push(row);
            row=[];cell='';
        }else{
            cell+=c;
        }
    }
    row.push(cell.replace(/\\r$/,''));
    if(row.some(v=>v.trim()!==''))output.push(row);
    return output;
}
function importText(input){
    const parsed=parseDelimited(input);
    if(!parsed.length)throw new Error('No data found.');
    const first=parsed[0].map(v=>v.trim().replace(/^\\uFEFF/,'').toLowerCase());
    let start=0;
    let idIndex=first.indexOf('id');
    let ppIndex=first.indexOf('newpp');
    if(ppIndex<0)ppIndex=first.indexOf('pp');
    if(idIndex>=0&&ppIndex>=0){
        start=1;
    }else{
        idIndex=0;
        ppIndex=1;
    }
    if(idIndex<0||ppIndex<0)throw new Error('Expected an ID column and a PP or newPP column.');
    const byId=new Map(records.map(r=>[String(r.id),r]));
    let imported=0,unmatched=0,invalid=0;
    for(let i=start;i<parsed.length;i++){
        const line=parsed[i];
        const id=String(line[idIndex]??'').trim();
        const raw=String(line[ppIndex]??'').trim().replace(',','.');
        if(!id||!raw)continue;
        const pp=Number(raw);
        if(!Number.isFinite(pp)||pp<0){invalid++;continue}
        const record=byId.get(id);
        if(!record){unmatched++;continue}
        record.newPP=String(pp);
        imported++;
    }
    render();
    el('importStatus').textContent='Imported '+imported+' values. Unmatched IDs: '+unmatched+'. Invalid PP values: '+invalid+'.';
}
el('load').addEventListener('click',loadAll);
el('search').addEventListener('input',render);
el('importPaste').addEventListener('click',()=>{
    try{importText(el('paste').value)}
    catch(error){el('importStatus').textContent='Import failed: '+error.message}
});
el('csvFile').addEventListener('change',async event=>{
    const file=event.target.files?.[0];
    if(!file)return;
    try{importText(await file.text())}
    catch(error){el('importStatus').textContent='Import failed: '+error.message}
    event.target.value='';
});
el('export').addEventListener('click',()=>{
    const columns=['id','handle','name','title','difficulty','rating','currentPP','newPP','grade','playedAt'];
    const lines=[columns.map(csvCell).join(',')];
    for(const r of records){
        lines.push([
            r.id,r.handle,r.name,r.title,r.difficulty,r.rating,
            r.pp,r.newPP??'',r.grade,r.playedAt
        ].map(csvCell).join(','));
    }
    const blob=new Blob(['\\ufeff'+lines.join('\\r\\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download='ranked-pp-'+el('season').value+'.csv';
    a.click();
    URL.revokeObjectURL(url);
});
el('apply').addEventListener('click',async()=>{
    if(applying||loading)return;
    const key=el('adminKey').value.trim();
    if(!key){status('Enter your Ranking admin key first.');return}
    const updates=changedRecords().map(r=>({
        id:String(r.id),
        pp:Number(String(r.newPP).trim().replace(',','.'))
    }));
    if(!updates.length){status('No changed PP values.');return}
    if(!confirm('Apply '+updates.length+' PP corrections to '+el('season').value+'? The leaderboard will be recalculated without resetting the season.'))return;
    applying=true;
    updateButtons();
    el('apply').disabled=true;
    let applied=0;
    try{
        for(let i=0;i<updates.length;i+=5000){
            const batch=updates.slice(i,i+5000);
            status('Applying batch '+(Math.floor(i/5000)+1)+'... '+applied+'/'+updates.length);
            await fetchJSON('/api/ranked/adjust',{
                method:'POST',
                headers:{
                    'Authorization':'Bearer '+key,
                    'Content-Type':'application/json'
                },
                body:JSON.stringify({
                    confirm:'ADJUST',
                    season:el('season').value.trim(),
                    updates:batch
                })
            });
            applied+=batch.length;
        }
        status('Applied '+applied+' corrections. Reloading the updated leaderboard...');
        await loadAll();
        status('Finished. '+applied+' performances corrected. The season was not reset.');
        el('paste').value='';
        el('importStatus').textContent='';
    }catch(error){
        status('Adjustment stopped after '+applied+' corrections. '+error.message);
    }finally{
        applying=false;
        updateButtons();
    }
});
const initialSeason=new URLSearchParams(location.search).get('season');
if(initialSeason)el('season').value=initialSeason;
loadAll();
</script>
</body>
</html>`, {
                headers: {
                    'Content-Type': 'text/html;charset=UTF-8',
                    'Cache-Control': 'no-store',
                    'Referrer-Policy': 'no-referrer',
                    'X-Content-Type-Options': 'nosniff',
                    'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
                },
            })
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

        if (path === '/api/ranked/adjust' && req.method === 'POST') {
            const session = await sessionOf(req, env, url)

            const authorized =
                session?.user.handle === TOURNAMENT_HOST_HANDLE ||
                Boolean(
                    env.RANKING_ADMIN_KEY &&
                    req.headers.get('Authorization') ===
                        'Bearer ' + env.RANKING_ADMIN_KEY,
                )

            if (!authorized) {
                return message(403, 'Administrator only.')
            }

            let body: any

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid JSON.')
            }

            if (body?.confirm !== 'ADJUST') {
                return message(400, 'Set confirm to ADJUST.')
            }

            const season =
                typeof body.season === 'string' && body.season.trim()
                    ? body.season.trim()
                    : undefined

            if (season && !seasonById(season)) {
                return message(400, 'Invalid season.')
            }

            if (
                !Array.isArray(body.updates) ||
                body.updates.length === 0 ||
                body.updates.length > 5000
            ) {
                return message(400, 'Provide between 1 and 5000 updates.')
            }

            try {
                return json(
                    await rankingStub(env).adjustPerformances(
                        season,
                        body.updates,
                    ),
                )
            } catch (error) {
                console.error('[Ranking] PP adjustment failed:', error)

                return message(
                    400,
                    error instanceof Error
                        ? error.message
                        : 'PP adjustment failed.',
                )
            }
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

        if (path === '/' || path === '/sonolus') {
            return new Response('AXX! Sonolus multiplayer server')
        }

        if (path === '/sonolus/info' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const canChat = Boolean(session && isStaffChatHandle(session.user.handle))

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
                title: SERVER_TITLE,
                description: SERVER_DESCRIPTION,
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
            const session = await signToken(env.SESSION_SECRET, {
                user: profileOf(body.userProfile),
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

            if (session && isRegistered(session.user.handle)) {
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
