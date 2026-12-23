import { and, desc, eq, sql } from 'drizzle-orm'
import { comments, users, type Comment } from '../../../db/schema'
import type { DbExecutor, DbTransaction } from '../db/types'
import type { Cursor } from '../http/pagination'

export type CommentWithUserRow = {
  commentId: string
  postId: string
  userId: string
  line: string
  targetLine: number
  createdAt: Date
  userName: string
  profile: string | null
  avatarUrl: string | null
  cursorCreatedAt: string
}

export const commentRepository = {
  async findById(
    executor: DbExecutor,
    commentId: string,
  ): Promise<Comment | null> {
    const [comment] = await executor
      .select()
      .from(comments)
      .where(eq(comments.commentId, commentId))
      .limit(1)

    return comment ?? null
  },

  async findWithUserById(
    executor: DbExecutor,
    commentId: string,
  ): Promise<CommentWithUserRow | null> {
    const [row] = await executor
      .select({
        commentId: comments.commentId,
        postId: comments.postId,
        userId: comments.userId,
        line: comments.line,
        targetLine: comments.targetLine,
        createdAt: comments.createdAt,
        userName: users.userName,
        profile: users.profile,
        avatarUrl: users.avatarUrl,
        cursorCreatedAt: sql<string>`to_char(${comments.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(comments)
      .innerJoin(users, eq(users.userId, comments.userId))
      .where(eq(comments.commentId, commentId))
      .limit(1)

    return row ?? null
  },

  async insert(
    tx: DbTransaction,
    input: {
      postId: string
      userId: string
      line: string
      targetLine: number
    },
  ): Promise<Comment> {
    const [comment] = await tx
      .insert(comments)
      .values({
        postId: input.postId,
        userId: input.userId,
        line: input.line,
        targetLine: input.targetLine,
      })
      .returning()

    if (!comment) {
      throw new Error('Failed to create comment')
    }

    return comment
  },

  async update(
    tx: DbTransaction,
    commentId: string,
    input: { line?: string; targetLine?: number },
  ): Promise<void> {
    const values: { line?: string; targetLine?: number } = {}
    if (input.line !== undefined) values.line = input.line
    if (input.targetLine !== undefined) values.targetLine = input.targetLine

    if (Object.keys(values).length === 0) return

    await tx
      .update(comments)
      .set(values)
      .where(eq(comments.commentId, commentId))
  },

  async delete(tx: DbTransaction, commentId: string): Promise<void> {
    await tx.delete(comments).where(eq(comments.commentId, commentId))
  },

  async listByPost(
    executor: DbExecutor,
    postId: string,
    cursor: Cursor | null,
    limit: number,
  ): Promise<CommentWithUserRow[]> {
    const conditions = [eq(comments.postId, postId)]

    if (cursor) {
      conditions.push(
        sql`(${comments.createdAt}, ${comments.commentId}) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`,
      )
    }

    return executor
      .select({
        commentId: comments.commentId,
        postId: comments.postId,
        userId: comments.userId,
        line: comments.line,
        targetLine: comments.targetLine,
        createdAt: comments.createdAt,
        userName: users.userName,
        profile: users.profile,
        avatarUrl: users.avatarUrl,
        cursorCreatedAt: sql<string>`to_char(${comments.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(comments)
      .innerJoin(users, eq(users.userId, comments.userId))
      .where(and(...conditions))
      .orderBy(desc(comments.createdAt), desc(comments.commentId))
      .limit(limit + 1)
  },
}
