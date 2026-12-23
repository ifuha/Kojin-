import { db } from 'void/db'
import { ApiError, isForeignKeyViolation } from '../http/errors'
import {
  decodeCursor,
  encodeCursor,
  type CursorQuery,
} from '../http/pagination'
import { notificationService } from '../notifications/service'
import { postRepository } from '../posts/repository'
import {
  likeRepository,
  type LikedPostRow,
  type LikeUserRow,
} from './repository'
import type {
  LikedPostItem,
  LikedPostPage,
  LikePage,
  LikeStatus,
  LikeUserItem,
} from './schemas'
import type { DbExecutor } from '../db/types'

function toLikeUserItem(row: LikeUserRow): LikeUserItem {
  return {
    like_id: row.likeId,
    created_at: row.createdAt.toISOString(),
    user: {
      user_id: row.userId,
      user_name: row.userName,
      profile: row.profile,
      avatar_url: row.avatarUrl,
    },
  }
}

function toLikePage(rows: LikeUserRow[], limit: number): LikePage {
  const hasMore = rows.length > limit
  const pageRows = rows.slice(0, limit)
  const items = pageRows.map(toLikeUserItem)
  const last = pageRows.at(-1)

  return {
    items,
    next_cursor:
      hasMore && last
        ? encodeCursor(last.cursorCreatedAt, last.likeId)
        : null,
  }
}

function toLikedPostItem(row: LikedPostRow): LikedPostItem {
  return {
    like_id: row.likeId,
    liked_at: row.likedAt.toISOString(),
    post: {
      post_id: row.postId,
      title: row.title,
      content: row.content,
      images_url: row.imagesUrl,
      created_at: row.postCreatedAt.toISOString(),
      user_id: row.postUserId,
      like_count: Number(row.likeCount),
      is_liked: true,
      user: {
        user_id: row.postUserId,
        user_name: row.authorUserName,
        profile: row.authorProfile,
        avatar_url: row.authorAvatarUrl,
      },
    },
  }
}

function toLikedPostPage(
  rows: LikedPostRow[],
  limit: number,
): LikedPostPage {
  const hasMore = rows.length > limit
  const pageRows = rows.slice(0, limit)
  const items = pageRows.map(toLikedPostItem)
  const last = pageRows.at(-1)

  return {
    items,
    next_cursor:
      hasMore && last
        ? encodeCursor(last.cursorCreatedAt, last.likeId)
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

export const likeService = {
  async like(currentUserId: string, postId: string): Promise<LikeStatus> {
    try {
      return await db.transaction(async (tx) => {
        const post = await postRepository.findById(tx, postId)
        if (!post) {
          throw new ApiError(404, 'POST_NOT_FOUND', '投稿が見つかりません')
        }

        const inserted = await likeRepository.insert(tx, {
          postId,
          userId: currentUserId,
        })

        if (inserted && post.userId !== currentUserId) {
          await notificationService.createLikeNotification(tx, {
            actorUserId: currentUserId,
            recipientUserId: post.userId,
            postId,
          })
        }

        return likeRepository.getStatus(tx, postId, currentUserId)
      })
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new ApiError(404, 'POST_NOT_FOUND', '投稿が見つかりません')
      }
      throw error
    }
  },

  async unlike(currentUserId: string, postId: string): Promise<LikeStatus> {
    return db.transaction(async (tx) => {
      const post = await postRepository.findById(tx, postId)
      if (!post) {
        throw new ApiError(404, 'POST_NOT_FOUND', '投稿が見つかりません')
      }

      await likeRepository.delete(tx, {
        postId,
        userId: currentUserId,
      })

      return likeRepository.getStatus(tx, postId, currentUserId)
    })
  },

  async listLikes(postId: string, query: CursorQuery): Promise<LikePage> {
    await ensurePostExists(db, postId)
    const cursor = decodeCursor(query.cursor)
    const rows = await likeRepository.listLikes(
      db,
      postId,
      cursor,
      query.limit,
    )
    return toLikePage(rows, query.limit)
  },

  async listLikedPosts(
    userId: string,
    query: CursorQuery,
  ): Promise<LikedPostPage> {
    const cursor = decodeCursor(query.cursor)
    const rows = await likeRepository.listLikedPosts(
      db,
      userId,
      cursor,
      query.limit,
    )
    return toLikedPostPage(rows, query.limit)
  },
}
