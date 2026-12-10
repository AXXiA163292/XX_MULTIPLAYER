import type { Env } from './types.ts'

export type DirectoryUser = {
    handle: string
    displayName: string
    discordId: string
    active: boolean
    createdAt: string
    updatedAt: string
}

export type UserDirectoryStore = {
    version: 1
    updatedAt: string
    users: DirectoryUser[]
}

export const USER_DIRECTORY_KEY = 'users/directory.json'
export const USER_DIRECTORY_SETTINGS_KEY = 'users/settings.json'
export type UserDirectorySettings = { rankmaRequiresDiscord: boolean }
export const DEFAULT_USER_DIRECTORY_SETTINGS: UserDirectorySettings = { rankmaRequiresDiscord: true }
export async function readUserDirectorySettings(env: Env): Promise<UserDirectorySettings> { const bucket=env.COMMUNITY_BUCKET;if(!bucket)return DEFAULT_USER_DIRECTORY_SETTINGS;const obj=await bucket.get(USER_DIRECTORY_SETTINGS_KEY);if(!obj)return DEFAULT_USER_DIRECTORY_SETTINGS;try{const raw=await obj.json<Record<string,unknown>>();return {rankmaRequiresDiscord:raw.rankmaRequiresDiscord!==false}}catch{return DEFAULT_USER_DIRECTORY_SETTINGS} }
export async function writeUserDirectorySettings(env: Env,value: unknown): Promise<UserDirectorySettings> {const bucket=env.COMMUNITY_BUCKET;if(!bucket)throw new Error('COMMUNITY_BUCKET is not configured.');const raw=value&&typeof value==='object'?value as Record<string,unknown>:{};const settings={rankmaRequiresDiscord:raw.rankmaRequiresDiscord!==false};await bucket.put(USER_DIRECTORY_SETTINGS_KEY,JSON.stringify(settings),{httpMetadata:{contentType:'application/json'}});return settings}

const cleanText = (value: unknown, max: number): string =>
    String(value ?? '').trim().slice(0, max)

export function normalizeDirectoryUser(value: unknown): DirectoryUser | null {
    if (!value || typeof value !== 'object') return null

    const raw = value as Record<string, unknown>
    const handle = cleanText(raw.handle, 24)
    const discordId = cleanText(raw.discordId, 32)

    if (!/^[0-9]{1,24}$/.test(handle)) return null
    if (discordId && !/^[0-9]{1,32}$/.test(discordId)) return null

    const createdAt = cleanText(raw.createdAt, 40) || new Date().toISOString()

    return {
        handle,
        displayName: cleanText(raw.displayName, 48),
        discordId,
        active: raw.active !== false,
        createdAt,
        updatedAt: cleanText(raw.updatedAt, 40) || createdAt,
    }
}

export function normalizeUserDirectory(value: unknown): UserDirectoryStore {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}
    const usersRaw = Array.isArray(raw.users) ? raw.users : []
    const users: DirectoryUser[] = []
    const handles = new Set<string>()
    const discordIds = new Set<string>()

    for (const entry of usersRaw) {
        const user = normalizeDirectoryUser(entry)
        if (!user || handles.has(user.handle)) continue
        if (user.discordId && discordIds.has(user.discordId)) continue

        handles.add(user.handle)
        if (user.discordId) discordIds.add(user.discordId)
        users.push(user)
    }

    return {
        version: 1,
        updatedAt: cleanText(raw.updatedAt, 40) || new Date(0).toISOString(),
        users: users.slice(0, 5000),
    }
}

export async function readUserDirectory(env: Env): Promise<UserDirectoryStore> {
    const bucket = env.COMMUNITY_BUCKET
    if (!bucket) return normalizeUserDirectory(null)

    const object = await bucket.get(USER_DIRECTORY_KEY)
    if (!object) return normalizeUserDirectory(null)

    try {
        return normalizeUserDirectory(await object.json<unknown>())
    } catch (error) {
        console.error('[Users] Could not read user directory:', error)
        return normalizeUserDirectory(null)
    }
}

export async function writeUserDirectory(
    env: Env,
    value: unknown,
): Promise<UserDirectoryStore> {
    const bucket = env.COMMUNITY_BUCKET
    if (!bucket) throw new Error('COMMUNITY_BUCKET is not configured.')

    const store = normalizeUserDirectory(value)
    store.updatedAt = new Date().toISOString()

    await bucket.put(USER_DIRECTORY_KEY, JSON.stringify(store), {
        httpMetadata: { contentType: 'application/json' },
    })

    return store
}

export async function readDirectoryUsers(env: Env): Promise<DirectoryUser[]> {
    return (await readUserDirectory(env)).users
}

export function isDirectoryRankedUser(user: DirectoryUser, settings: UserDirectorySettings = DEFAULT_USER_DIRECTORY_SETTINGS): boolean {
    return user.active && (!settings.rankmaRequiresDiscord || /^[0-9]{1,32}$/.test(user.discordId))
}
