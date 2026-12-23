import { and, count, desc, eq, sql } from 'drizzle-orm'
import { follows, users } from '../../../db/schema'
import type { Cursor } from '../http/pagination'
import type { DbExecutor, DbTransaction } from '../db/types'
import type { FollowStatus } from './schemas'

export type FollowUserRow = {
  followsId: string
  createdAt: Date
  userId: string
  userName: string
  profile: string | null
  avatarUrl: string | null
  cursorCreatedAt: string
}

export const followRepository = {
  async insert(
    tx: DbTransaction,
    input: { followerId: string; followedId: string },
  ): Promise<{ followsId: string } | null> {
    const [row] = await tx
      .insert(follows)
      .values({
        followerId: input.followerId,
        followedId: input.followedId,
      })
      .onConflictDoNothing({
        target: [follows.followerId, follows.followedId],
      })
      .returning({ followsId: follows.followsId })

    return row ?? null
  },

  async delete(
    tx: DbTransaction,
    input: { followerId: string; followedId: string },
  ): Promise<void> {
    await tx
      .delete(follows)
      .where(
        and(
          eq(follows.followerId, input.followerId),
          eq(follows.followedId, input.followedId),
        ),
      )
  },

  async getStatus(
    executor: DbExecutor,
    currentUserId: string | null,
    targetUserId: string,
  ): Promise<FollowStatus> {
    let isFollowing = false

    if (currentUserId) {
      const [follow] = await executor
        .select({ followsId: follows.followsId })
        .from(follows)
        .where(
          and(
            eq(follows.followerId, currentUserId),
            eq(follows.followedId, targetUserId),
          ),
        )
        .limit(1)

      isFollowing = Boolean(follow)
    }

    const [followerCount] = await executor
      .select({ value: count() })
      .from(follows)
      .where(eq(follows.followedId, targetUserId))

    const [followingCount] = await executor
      .select({ value: count() })
      .from(follows)
      .where(eq(follows.followerId, targetUserId))

    return {
      is_following: isFollowing,
      follower_count: Number(followerCount?.value ?? 0),
      following_count: Number(followingCount?.value ?? 0),
    }
  },

  async listFollowers(
    executor: DbExecutor,
    targetUserId: string,
    cursor: Cursor | null,
    limit: number,
  ): Promise<FollowUserRow[]> {
    const conditions = [eq(follows.followedId, targetUserId)]

    if (cursor) {
      conditions.push(
        sql`(${follows.createdAt}, ${follows.followsId}) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`,
      )
    }

    return executor
      .select({
        followsId: follows.followsId,
        createdAt: follows.createdAt,
        userId: users.userId,
        userName: users.userName,
        profile: users.profile,
        avatarUrl: users.avatarUrl,
        cursorCreatedAt: sql<string>`to_char(${follows.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(follows)
      .innerJoin(users, eq(users.userId, follows.followerId))
      .where(and(...conditions))
      .orderBy(desc(follows.createdAt), desc(follows.followsId))
      .limit(limit + 1)
  },

  async listFollowing(
    executor: DbExecutor,
    userId: string,
    cursor: Cursor | null,
    limit: number,
  ): Promise<FollowUserRow[]> {
    const conditions = [eq(follows.followerId, userId)]

    if (cursor) {
      conditions.push(
        sql`(${follows.createdAt}, ${follows.followsId}) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`,
      )
    }

    return executor
      .select({
        followsId: follows.followsId,
        createdAt: follows.createdAt,
        userId: users.userId,
        userName: users.userName,
        profile: users.profile,
        avatarUrl: users.avatarUrl,
        cursorCreatedAt: sql<string>`to_char(${follows.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(follows)
      .innerJoin(users, eq(users.userId, follows.followedId))
      .where(and(...conditions))
      .orderBy(desc(follows.createdAt), desc(follows.followsId))
      .limit(limit + 1)
  },
}
