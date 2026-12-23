import { db } from 'void/db'
import type { DbExecutor } from '../db/types'
import { ApiError, isForeignKeyViolation } from '../http/errors'
import {
  decodeCursor,
  encodeCursor,
  type CursorQuery,
} from '../http/pagination'
import { notificationService } from '../notifications/service'
import { postRepository } from '../posts/repository'
import { commentRepository, type CommentWithUserRow } from './repository'
import type { CommentPage, CommentWithUser } from './schemas'

function toCommentWithUser(row: CommentWithUserRow): CommentWithUser {
  return {
    comment_id: row.commentId,
    post_id: row.postId,
    user_id: row.userId,
    line: row.line,
    target_line: row.targetLine,
    created_at: row.createdAt.toISOString(),
    user: {
      user_id: row.userId,
      user_name: row.userName,
      profile: row.profile,
      avatar_url: row.avatarUrl,
    },
  }
}

function toCommentPage(
  rows: CommentWithUserRow[],
  limit: number,
): CommentPage {
  const hasMore = rows.length > limit
  const pageRows = rows.slice(0, limit)
  const items = pageRows.map(toCommentWithUser)
  const last = pageRows.at(-1)

  return {
    items,
    next_cursor:
      hasMore && last
        ? encodeCursor(last.cursorCreatedAt, last.commentId)
        : null,
  }
}

async function ensurePostExists(
  executor: DbExecutor,
  postId: string,
): Promise<void> {
  const post = await postRepository.findById(executor, postId)
  if (!post) {
    throw new ApiError(404, 'POST_NOT_FOUND', '投稿が見つかりません')
  }
}

async function getCommentWithUser(
  executor: DbExecutor,
  commentId: string,
): Promise<CommentWithUser> {
  const row = await commentRepository.findWithUserById(executor, commentId)
  if (!row) {
    throw new ApiError(404, 'COMMENT_NOT_FOUND', 'コメントが見つかりません')
  }
  return toCommentWithUser(row)
}

export const commentService = {
  async create(
    currentUserId: string,
    postId: string,
    line: string,
    targetLine: number,
  ): Promise<CommentWithUser> {
    try {
      return await db.transaction(async (tx) => {
        const post = await postRepository.findById(tx, postId)
        if (!post) {
          throw new ApiError(404, 'POST_NOT_FOUND', '投稿が見つかりません')
        }

        const created = await commentRepository.insert(tx, {
          postId,
          userId: currentUserId,
          line,
          targetLine,
        })

        if (post.userId !== currentUserId) {
          await notificationService.createCommentNotification(tx, {
            actorUserId: currentUserId,
            recipientUserId: post.userId,
            postId,
          })
        }

        return getCommentWithUser(tx, created.commentId)
      })
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new ApiError(404, 'POST_NOT_FOUND', '投稿が見つかりません')
      }
      throw error
    }
  },

  async update(
    currentUserId: string,
    commentId: string,
    input: { line?: string; targetLine?: number },
  ): Promise<CommentWithUser> {
    if (input.line === undefined && input.targetLine === undefined) {
      throw new ApiError(400, 'VALIDATION_ERROR', '更新内容がありません')
    }

    return db.transaction(async (tx) => {
      const comment = await commentRepository.findById(tx, commentId)
      if (!comment) {
        throw new ApiError(404, 'COMMENT_NOT_FOUND', 'コメントが見つかりません')
      }
      if (comment.userId !== currentUserId) {
        throw new ApiError(403, 'FORBIDDEN', 'このコメントを編集する権限がありません')
      }

      await commentRepository.update(tx, commentId, input)
      return getCommentWithUser(tx, commentId)
    })
  },

  async remove(currentUserId: string, commentId: string): Promise<void> {
    await db.transaction(async (tx) => {
      const comment = await commentRepository.findById(tx, commentId)
      if (!comment) {
        throw new ApiError(404, 'COMMENT_NOT_FOUND', 'コメントが見つかりません')
      }
      if (comment.userId !== currentUserId) {
        throw new ApiError(403, 'FORBIDDEN', 'このコメントを削除する権限がありません')
      }

      await commentRepository.delete(tx, commentId)
    })
  },

  async listByPost(postId: string, query: CursorQuery): Promise<CommentPage> {
    await ensurePostExists(db, postId)
    const cursor = decodeCursor(query.cursor)
    const rows = await commentRepository.listByPost(
      db,
      postId,
      cursor,
      query.limit,
    )
    return toCommentPage(rows, query.limit)
  },
}
