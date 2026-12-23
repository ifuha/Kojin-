import { and, count, desc, eq, sql } from 'drizzle-orm'
import { likes, posts, users } from '../../../db/schema'
import type { DbExecutor, DbTransaction } from '../db/types'
import type { Cursor } from '../http/pagination'
import type { LikeStatus } from './schemas'

export type LikeUserRow = {
  likeId: string
  createdAt: Date
  userId: string
  userName: string
  profile: string | null
  avatarUrl: string | null
  cursorCreatedAt: string
}

export type LikedPostRow = {
  likeId: string
  likedAt: Date
  postId: string
  title: string
  content: string
  imagesUrl: string[]
  postCreatedAt: Date
  postUserId: string
  authorUserName: string
  authorProfile: string | null
  authorAvatarUrl: string | null
  likeCount: number
  cursorCreatedAt: string
}

export const likeRepository = {
  async insert(
    tx: DbTransaction,
    input: { postId: string; userId: string },
  ): Promise<{ likeId: string } | null> {
    const [row] = await tx
      .insert(likes)
      .values({
        postId: input.postId,
        userId: input.userId,
      })
      .onConflictDoNothing({
        target: [likes.postId, likes.userId],
      })
      .returning({ likeId: likes.likeId })

    return row ?? null
  },

  async delete(
    tx: DbTransaction,
    input: { postId: string; userId: string },
  ): Promise<void> {
    await tx
      .delete(likes)
      .where(
        and(eq(likes.postId, input.postId), eq(likes.userId, input.userId)),
      )
  },

  async getStatus(
    executor: DbExecutor,
    postId: string,
    userId: string,
  ): Promise<LikeStatus> {
    const [existing] = await executor
      .select({ likeId: likes.likeId })
      .from(likes)
      .where(and(eq(likes.postId, postId), eq(likes.userId, userId)))
      .limit(1)

    const [likeCount] = await executor
      .select({ value: count() })
      .from(likes)
      .where(eq(likes.postId, postId))

    return {
      is_liked: Boolean(existing),
      like_count: Number(likeCount?.value ?? 0),
    }
  },

  async listLikes(
    executor: DbExecutor,
    postId: string,
    cursor: Cursor | null,
    limit: number,
  ): Promise<LikeUserRow[]> {
    const conditions = [eq(likes.postId, postId)]

    if (cursor) {
      conditions.push(
        sql`(${likes.createdAt}, ${likes.likeId}) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`,
      )
    }

    return executor
      .select({
        likeId: likes.likeId,
        createdAt: likes.createdAt,
        userId: users.userId,
        userName: users.userName,
        profile: users.profile,
        avatarUrl: users.avatarUrl,
        cursorCreatedAt: sql<string>`to_char(${likes.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(likes)
      .innerJoin(users, eq(users.userId, likes.userId))
      .where(and(...conditions))
      .orderBy(desc(likes.createdAt), desc(likes.likeId))
      .limit(limit + 1)
  },

  async listLikedPosts(
    executor: DbExecutor,
    userId: string,
    cursor: Cursor | null,
    limit: number,
  ): Promise<LikedPostRow[]> {
    const conditions = [eq(likes.userId, userId)]

    if (cursor) {
      conditions.push(
        sql`(${likes.createdAt}, ${likes.likeId}) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`,
      )
    }

    return executor
      .select({
        likeId: likes.likeId,
        likedAt: likes.createdAt,
        postId: posts.postId,
        title: posts.title,
        content: posts.content,
        imagesUrl: posts.imagesUrl,
        postCreatedAt: posts.createdAt,
        postUserId: posts.userId,
        authorUserName: users.userName,
        authorProfile: users.profile,
        authorAvatarUrl: users.avatarUrl,
        likeCount: sql<number>`(
          select count(*)::int
          from "likes" "post_likes"
          where "post_likes"."post_id" = ${posts.postId}
        )`,
        cursorCreatedAt: sql<string>`to_char(${likes.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(likes)
      .innerJoin(posts, eq(posts.postId, likes.postId))
      .innerJoin(users, eq(users.userId, posts.userId))
      .where(and(...conditions))
      .orderBy(desc(likes.createdAt), desc(likes.likeId))
      .limit(limit + 1)
  },
}
