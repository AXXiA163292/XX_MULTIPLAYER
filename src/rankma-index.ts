import { DurableObject } from 'cloudflare:workers'
import type { Env } from './types.ts'

import {
    RANKING_SETTINGS,
    isRankedTier,
    seasonAt,
    seasonById,
    matchAwards,
    topScores,
    weightedPP,
    rebuildRankingStates,
    type RankMatch,
    type RankReceipt,
} from './ranking.ts'

export class Ranking extends DurableObject<Env> {
    constructor(ctx: DurableObjectState, env: Env) {
        super(ctx, env)

        const sql = ctx.storage.sql

        sql.exec(`
            CREATE TABLE IF NOT EXISTS seasons (
                season TEXT PRIMARY KEY,
                generation INTEGER NOT NULL,
                reset_at INTEGER NOT NULL
            )
        `)

        sql.exec(`
            CREATE TABLE IF NOT EXISTS receipts (
                id TEXT PRIMARY KEY,
                receipt TEXT NOT NULL
            )
        `)

        sql.exec(`
            CREATE TABLE IF NOT EXISTS players (
                season TEXT NOT NULL,
                generation INTEGER NOT NULL,
                handle TEXT NOT NULL,
                name TEXT NOT NULL,
                plays INTEGER NOT NULL,
                wins INTEGER NOT NULL,
                losses INTEGER NOT NULL,
                scores TEXT NOT NULL,
                weighted REAL NOT NULL,
                idx INTEGER NOT NULL,
                PRIMARY KEY(season,generation,handle)
            )
        `)

        sql.exec(`
            CREATE INDEX IF NOT EXISTS player_rank
            ON players(
                season,
                generation,
                idx DESC,
                weighted DESC
            )
        `)

        sql.exec(`
            CREATE TABLE IF NOT EXISTS performances (
                id TEXT PRIMARY KEY,
                season TEXT NOT NULL,
                generation INTEGER NOT NULL,
                handle TEXT NOT NULL,
                name TEXT NOT NULL,
                title TEXT NOT NULL,
                chart_key TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                rating REAL NOT NULL,
                base_constant REAL NOT NULL,
                source TEXT NOT NULL,
                pp REAL NOT NULL,
                grade TEXT NOT NULL,
                tier TEXT NOT NULL,
                played_at INTEGER NOT NULL,
                won INTEGER NOT NULL
            )
        `)

        sql.exec(`
            CREATE INDEX IF NOT EXISTS performance_rank
            ON performances(
                season,
                generation,
                pp DESC,
                played_at,
                id
            )
        `)

        sql.exec(`
            CREATE INDEX IF NOT EXISTS performance_player
            ON performances(
                season,
                generation,
                handle,
                pp DESC
            )
        `)
    }

    private generation(season: string) {
        const row = this.ctx.storage.sql.exec(
            'SELECT generation,reset_at FROM seasons WHERE season=?',
            season,
        ).toArray()[0]

        return {
            generation: Number(row?.generation ?? 0),
            resetAt: Number(row?.reset_at ?? 0),
        }
    }

    async playerPosition(handle: string): Promise<{ rank: number | null; index: number }> {
        const normalizedHandle = String(handle).trim()

        if (!normalizedHandle) {
            return { rank: null, index: 0 }
        }

        const season = seasonAt()
        const generation = this.generation(season.id).generation
        const sql = this.ctx.storage.sql

        const player = sql.exec(
            `SELECT handle,idx,weighted,wins
            FROM players
            WHERE season=? AND generation=? AND handle=?`,
            season.id,
            generation,
            normalizedHandle,
        ).toArray()[0]

        if (!player) {
            return { rank: null, index: 0 }
        }

        const ahead = Number(sql.exec(
            `SELECT COUNT(*) AS n
            FROM players
            WHERE season=? AND generation=?
            AND (
                idx>?
                OR (idx=? AND weighted>?)
                OR (idx=? AND weighted=? AND wins>?)
                OR (idx=? AND weighted=? AND wins=? AND handle<?)
            )`,
            season.id,
            generation,
            Number(player.idx),
            Number(player.idx),
            Number(player.weighted),
            Number(player.idx),
            Number(player.weighted),
            Number(player.wins),
            Number(player.idx),
            Number(player.weighted),
            Number(player.wins),
            normalizedHandle,
        ).toArray()[0]?.n ?? 0)

        return {
            rank: ahead + 1,
            index: Number(player.idx),
        }
    }

    async recordMatch(
        match: RankMatch,
    ): Promise<RankReceipt> {
        if (
            !match.id ||
            !Number.isFinite(match.endedAt) ||
            !Number.isFinite(match.startedAt) ||
            match.endedAt < match.startedAt ||
            !isRankedTier(match.tier)
        ) {
            throw new Error('Invalid ranked match')
        }

        const season = seasonAt(match.endedAt)

        return this.ctx.storage.transactionSync(() => {
            const sql = this.ctx.storage.sql

            const previous = sql.exec(
                'SELECT receipt FROM receipts WHERE id=?',
                match.id,
            ).toArray()[0]

            if (previous) {
                return JSON.parse(
                    String(previous.receipt),
                ) as RankReceipt
            }

            const { generation, resetAt } =
                this.generation(season.id)

            const receipt: RankReceipt = {
                id: match.id,
                season,
                playedAt: match.endedAt,
                generation,
                players: {},
            }

            if (match.startedAt >= resetAt) {
                for (const {
                    player,
                    perf,
                    outcome,
                    copies,
                } of matchAwards(match)) {

                    const old = sql.exec(
                        `SELECT * FROM players
                        WHERE season=?
                        AND generation=?
                        AND handle=?`,
                        season.id,
                        generation,
                        player.handle,
                    ).toArray()[0]

                    const oldScores = old
                        ? JSON.parse(
                            String(old.scores),
                        ) as number[]
                        : []

                    const scores = perf
                        ? topScores(
                            oldScores,
                            perf.pp,
                            copies,
                        )
                        : oldScores

                    const weighted = weightedPP(scores)
                    const index = Math.trunc(weighted)

                    const plays =
                        Number(old?.plays ?? 0) + 1

                    const wins =
                        Number(old?.wins ?? 0) +
                        (outcome === 'win' ? 1 : 0)

                    const losses =
                        Number(old?.losses ?? 0) +
                        (outcome === 'loss' ? 1 : 0)

                    sql.exec(
                        `INSERT OR REPLACE INTO players
                        (
                            season,generation,handle,name,
                            plays,wins,losses,scores,
                            weighted,idx
                        ) VALUES (?,?,?,?,?,?,?,?,?,?)`,
                        season.id,
                        generation,
                        player.handle,
                        player.name,
                        plays,
                        wins,
                        losses,
                        JSON.stringify(scores),
                        weighted,
                        index,
                    )

                    if (perf) {
                        sql.exec(
                            `INSERT INTO performances
                            (
                                id,season,generation,
                                handle,name,title,
                                chart_key,difficulty,rating,
                                base_constant,source,pp,
                                grade,tier,played_at,won
                            ) VALUES
                            (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
                            match.id + ':' + player.handle,
                            season.id,
                            generation,
                            player.handle,
                            player.name,
                            match.chart.title,
                            match.chart.key,
                            match.chart.difficulty,
                            perf.rating,
                            perf.baseConstant,
                            match.chart.constantSource ??
                                'rating',
                            perf.pp,
                            perf.grade,
                            match.tier,
                            match.endedAt,
                            outcome === 'win' ? 1 : 0,
                        )
                    }

                    receipt.players[player.id] = {
                        handle: player.handle,
                        index,
                        delta:
                            index - Number(old?.idx ?? 0),
                        pp: perf?.pp ?? 0,
                        plays,
                        wins,
                        losses,
                        outcome,
                        completed: Boolean(perf),
                        copies,
                    }
                }
            }

            sql.exec(
                'INSERT INTO receipts (id,receipt) VALUES (?,?)',
                match.id,
                JSON.stringify(receipt),
            )

            return receipt
        })
    }

    async leaderboard(
        seasonId?: string,
        page = 1,
        generationOverride?: number,
    ) {
        const season = seasonId
            ? seasonById(seasonId)
            : seasonAt()

        if (!season) {
            throw new Error('Invalid season')
        }

        const generation =
            generationOverride ??
            this.generation(season.id).generation

        page = Math.max(
            1,
            Math.min(10000, Math.trunc(page) || 1),
        )

        const offset =
            (page - 1) * RANKING_SETTINGS.pageSize

        const sql = this.ctx.storage.sql

        const total = Number(
            sql.exec(
                `SELECT COUNT(*) AS n FROM players
                WHERE season=? AND generation=?`,
                season.id,
                generation,
            ).toArray()[0]?.n ?? 0,
        )

        const rows = sql.exec(
            `SELECT handle,name,idx,plays,wins,losses
            FROM players
            WHERE season=? AND generation=?
            ORDER BY
                idx DESC,
                weighted DESC,
                wins DESC,
                handle ASC
            LIMIT ? OFFSET ?`,
            season.id,
            generation,
            RANKING_SETTINGS.pageSize,
            offset,
        ).toArray()

        return {
            season,
            generation,
            page,
            pageCount: Math.max(
                1,
                Math.ceil(
                    total / RANKING_SETTINGS.pageSize,
                ),
            ),
            total,
            players: rows.map((r, i) => ({
                rank: offset + i + 1,
                handle: String(r.handle),
                name: String(r.name),
                index: Number(r.idx),
                plays: Number(r.plays),
                wins: Number(r.wins),
                losses: Number(r.losses),
            })),
        }
    }

    async topPerformances(
        seasonId?: string,
        page = 1,
        handle?: string,
        generationOverride?: number,
    ) {
        const season = seasonId
            ? seasonById(seasonId)
            : seasonAt()

        if (!season) {
            throw new Error('Invalid season')
        }

        const generation =
            generationOverride ??
            this.generation(season.id).generation

        page = Math.max(
            1,
            Math.min(10000, Math.trunc(page) || 1),
        )

        const offset =
            (page - 1) * RANKING_SETTINGS.pageSize

        const where = handle
            ? 'season=? AND generation=? AND handle=?'
            : 'season=? AND generation=?'

        const args: (string | number)[] = [
            season.id,
            generation,
            ...(handle ? [handle] : []),
        ]

        const sql = this.ctx.storage.sql

        const total = Number(
            sql.exec(
                'SELECT COUNT(*) AS n FROM performances WHERE ' +
                    where,
                ...args,
            ).toArray()[0]?.n ?? 0,
        )

        const rows = sql.exec(
            `SELECT
    id,handle,name,title,difficulty,
    rating,pp,grade,tier,played_at,won,source
FROM performances
            WHERE ${where}
            ORDER BY pp DESC,played_at ASC,id ASC
            LIMIT ? OFFSET ?`,
            ...args,
            RANKING_SETTINGS.pageSize,
            offset,
        ).toArray()

        return {
            season,
            generation,
            page,
            pageCount: Math.max(
                1,
                Math.ceil(
                    total / RANKING_SETTINGS.pageSize,
                ),
            ),
            total,
            performances: rows.map((r, i) => ({
                id: String(r.id),
                rank: offset + i + 1,
                handle: String(r.handle),
                name: String(r.name),
                title: String(r.title),
                difficulty: String(r.difficulty),
                rating: Number(r.rating),
                appendApplied: String(r.difficulty).toUpperCase() === 'APPEND' && String(r.source) !== '39s',
                pp: Number(r.pp),
                grade: String(r.grade),
                tier: String(r.tier),
                playedAt: Number(r.played_at),
                won: Boolean(r.won),
            })),
        }
    }

    async bestPerformances(
        handle: string,
        seasonId?: string,
    ) {
        const season = seasonId
            ? seasonById(seasonId)
            : seasonAt()

        if (!season) {
            throw new Error('Invalid season')
        }

        const generation = this.generation(season.id).generation
        const sql = this.ctx.storage.sql

        const player = sql.exec(
            `SELECT handle,name,weighted,idx,wins,scores
            FROM players
            WHERE season=? AND generation=? AND handle=?`,
            season.id,
            generation,
            handle,
        ).toArray()[0]

        if (!player) return null

        const ahead = Number(sql.exec(
            `SELECT COUNT(*) AS n
            FROM players
            WHERE season=? AND generation=?
            AND (
                idx>?
                OR (idx=? AND weighted>?)
                OR (idx=? AND weighted=? AND wins>?)
                OR (idx=? AND weighted=? AND wins=? AND handle<?)
            )`,
            season.id,
            generation,
            Number(player.idx),
            Number(player.idx),
            Number(player.weighted),
            Number(player.idx),
            Number(player.weighted),
            Number(player.wins),
            Number(player.idx),
            Number(player.weighted),
            Number(player.wins),
            handle,
        ).toArray()[0]?.n ?? 0)

        const scores = JSON.parse(String(player.scores)) as number[]

        const rows = sql.exec(
            `SELECT id,title,difficulty,rating,pp,grade,source,played_at
            FROM performances
            WHERE season=? AND generation=? AND handle=?
            ORDER BY pp DESC,played_at ASC,id ASC`,
            season.id,
            generation,
            handle,
        ).toArray()

        const used = new Set<number>()
        const performances = []

        for (const score of scores.slice(0, 39)) {
            const value = Number(score)

            let rowIndex = rows.findIndex((row, index) =>
                !used.has(index) &&
                Math.abs(Number(row.pp) - value) < 1e-8,
            )

            if (rowIndex < 0) {
                rowIndex = rows.findIndex(row =>
                    Math.abs(Number(row.pp) - value) < 1e-8,
                )
            }

            if (rowIndex < 0) continue

            used.add(rowIndex)

            const row = rows[rowIndex]!

            performances.push({
                id: String(row.id),
                rank: performances.length + 1,
                pp: value,
                title: String(row.title),
                difficulty: String(row.difficulty),
                rating: Number(row.rating),
                appendApplied:
                    String(row.difficulty).toUpperCase() === 'APPEND' &&
                    String(row.source) !== '39s',
                grade: String(row.grade),
                playedAt: Number(row.played_at),
            })
        }

        return {
            season,
            generation,
            handle: String(player.handle),
            name: String(player.name),
            rank: ahead + 1,
            index: Number(player.idx),
            totalPP: Number(player.weighted),
            performances,
        }
    }

    async adjustPerformances(
        seasonId: string | undefined,
        updates: { id: string; pp: number }[],
    ) {
        const season = seasonId
            ? seasonById(seasonId)
            : seasonAt()

        if (!season) {
            throw new Error('Invalid season')
        }

        if (
            !Array.isArray(updates) ||
            updates.length === 0 ||
            updates.length > 5000
        ) {
            throw new Error('Provide between 1 and 5000 updates')
        }

        const replacements = new Map<string, number>()

        for (const entry of updates) {
            const id = String(entry?.id ?? '').trim()
            const pp = Number(entry?.pp)

            if (
                !id ||
                !Number.isFinite(pp) ||
                pp < 0 ||
                pp > 100000 ||
                replacements.has(id)
            ) {
                throw new Error('Invalid or duplicate performance update')
            }

            replacements.set(id, pp)
        }

        const generation = this.generation(season.id).generation

        return this.ctx.storage.transactionSync(() => {
            const sql = this.ctx.storage.sql

            for (const id of replacements.keys()) {
                const exists = sql.exec(
                    `SELECT id FROM performances
                    WHERE id=? AND season=? AND generation=?`,
                    id,
                    season.id,
                    generation,
                ).toArray()[0]

                if (!exists) {
                    throw new Error(`Unknown performance: ${id}`)
                }
            }

            for (const [id, pp] of replacements) {
                sql.exec(
                    `UPDATE performances
                    SET pp=?
                    WHERE id=? AND season=? AND generation=?`,
                    pp,
                    id,
                    season.id,
                    generation,
                )
            }

            const existingPlayers = sql.exec(
                `SELECT handle,name,plays,wins,losses
                FROM players
                WHERE season=? AND generation=?`,
                season.id,
                generation,
            ).toArray()

            const namesByHandle = new Map<string, string>()

            for (const row of existingPlayers) {
                namesByHandle.set(
                    String(row.handle),
                    String(row.name),
                )
            }

            const performanceRows = sql.exec(
                `SELECT id,handle,name,pp
                FROM performances
                WHERE season=? AND generation=?`,
                season.id,
                generation,
            ).toArray()

            const performancePPById = new Map<string, number>()

            for (const row of performanceRows) {
                const id = String(row.id)
                const handle = String(row.handle)
                const pp = Number(row.pp)

                if (!Number.isFinite(pp) || pp < 0) {
                    throw new Error(`Invalid stored PP: ${id}`)
                }

                performancePPById.set(id, pp)

                if (!namesByHandle.has(handle)) {
                    namesByHandle.set(handle, String(row.name))
                }
            }

            const receiptRows = sql.exec(
                'SELECT receipt FROM receipts',
            ).toArray()

            const receipts: RankReceipt[] = []

            for (const row of receiptRows) {
                const receipt = JSON.parse(
                    String(row.receipt),
                ) as RankReceipt

                if (
                    receipt.season?.id === season.id &&
                    receipt.generation === generation
                ) {
                    receipts.push(receipt)
                }
            }

            receipts.sort((a, b) =>
                a.playedAt - b.playedAt ||
                a.id.localeCompare(b.id),
            )

            if (
                performanceRows.length > 0 &&
                receipts.length === 0
            ) {
                throw new Error(
                    'No match receipts found. Nothing was changed.',
                )
            }

            const referencedPerformanceIds = new Set<string>()

            for (const receipt of receipts) {
                for (const update of Object.values(receipt.players ?? {})) {
                    if (update.completed) {
                        referencedPerformanceIds.add(
                            `${receipt.id}:${String(update.handle).trim()}`,
                        )
                    }
                }
            }

            for (const row of performanceRows) {
                const id = String(row.id)

                if (!referencedPerformanceIds.has(id)) {
                    throw new Error(
                        `Performance has no matching receipt: ${id}`,
                    )
                }
            }

            const states = rebuildRankingStates(
                receipts,
                performancePPById,
                namesByHandle,
            )

            for (const row of existingPlayers) {
                const handle = String(row.handle)
                const state = states.get(handle)

                if (!state) {
                    throw new Error(
                        `No receipt history found for player ${handle}. Nothing was changed.`,
                    )
                }

                if (
                    state.plays !== Number(row.plays) ||
                    state.wins !== Number(row.wins) ||
                    state.losses !== Number(row.losses)
                ) {
                    throw new Error(
                        `Receipt history mismatch for player ${handle}. Nothing was changed.`,
                    )
                }
            }

            for (const receipt of receipts) {
                sql.exec(
                    'UPDATE receipts SET receipt=? WHERE id=?',
                    JSON.stringify(receipt),
                    receipt.id,
                )
            }

            sql.exec(
                `DELETE FROM players
                WHERE season=? AND generation=?`,
                season.id,
                generation,
            )

            for (const [handle, state] of states) {
                const weighted = weightedPP(state.scores)
                const index = Math.trunc(weighted)

                sql.exec(
                    `INSERT INTO players
                    (
                        season,generation,handle,name,
                        plays,wins,losses,scores,
                        weighted,idx
                    ) VALUES (?,?,?,?,?,?,?,?,?,?)`,
                    season.id,
                    generation,
                    handle,
                    state.name,
                    state.plays,
                    state.wins,
                    state.losses,
                    JSON.stringify(state.scores),
                    weighted,
                    index,
                )
            }

            return {
                season,
                generation,
                updatedPerformances: replacements.size,
                recalculatedPerformances: performanceRows.length,
                recalculatedPlayers: states.size,
            }
        })
    }

    async resetCurrentSeason() {
        const season = seasonAt()

        return this.ctx.storage.transactionSync(() => {
            const previous =
                this.generation(season.id).generation

            const generation = previous + 1

            this.ctx.storage.sql.exec(
                `INSERT OR REPLACE INTO seasons
                (season,generation,reset_at)
                VALUES (?,?,?)`,
                season.id,
                generation,
                Date.now(),
            )

            return {
                season,
                previousGeneration: previous,
                generation,
            }
        })
    }
}