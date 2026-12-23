import { db } from 'void/db'
import { ApiError, isForeignKeyViolation } from '../http/errors'
import { decodeCursor, encodeCursor, type CursorQuery } from '../http/pagination'
import { notificationService } from '../notifications/service'
import { userRepository } from '../users/repository'
import { followRepository, type FollowUserRow } from './repository'
import type {
  FollowPage,
  FollowStatus,
  FollowUserItem,
} from './schemas'

function toFollowUserItem(row: FollowUserRow): FollowUserItem {
  return {
    follows_id: row.followsId,
    created_at: row.createdAt.toISOString(),
    user: {
      user_id: row.userId,
      user_name: row.userName,
      profile: row.profile,
      avatar_url: row.avatarUrl,
    },
  }
}

function toFollowPage(rows: FollowUserRow[], limit: number): FollowPage {
  const hasMore = rows.length > limit
  const pageRows = rows.slice(0, limit)
  const items = pageRows.map(toFollowUserItem)
  const last = pageRows.at(-1)

  return {
    items,
    next_cursor:
      hasMore && last
        ? encodeCursor(last.cursorCreatedAt, last.followsId)
        : null,
  }
}

async function ensureUserExists(
  executor: Parameters<typeof userRepository.findById>[0],
  userId: string,
): Promise<void> {
  const user = await userRepository.findById(executor, userId)
  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'ユーザーが見つかりません')
  }
}

export const followService = {
  async follow(
    currentUserId: string,
    targetUserId: string,
  ): Promise<FollowStatus> {
    if (currentUserId === targetUserId) {
      throw new ApiError(
        400,
        'SELF_FOLLOW_NOT_ALLOWED',
        '自分自身をフォローすることはできません',
      )
    }

    try {
      return await db.transaction(async (tx) => {
        await ensureUserExists(tx, targetUserId)

        const inserted = await followRepository.insert(tx, {
          followerId: currentUserId,
          followedId: targetUserId,
        })

        if (inserted) {
          await notificationService.createFollowNotification(tx, {
            actorUserId: currentUserId,
            recipientUserId: targetUserId,
          })
        }

        return followRepository.getStatus(tx, currentUserId, targetUserId)
      })
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new ApiError(404, 'USER_NOT_FOUND', 'ユーザーが見つかりません')
      }
      throw error
    }
  },

  async unfollow(currentUserId: string, targetUserId: string): Promise<void> {
    await db.transaction(async (tx) => {
      await followRepository.delete(tx, {
        followerId: currentUserId,
        followedId: targetUserId,
      })
    })
  },

  async getFollowStatus(
    currentUserId: string | null,
    targetUserId: string,
  ): Promise<FollowStatus> {
    await ensureUserExists(db, targetUserId)
    return followRepository.getStatus(db, currentUserId, targetUserId)
  },

  async listFollowers(
    targetUserId: string,
    query: CursorQuery,
  ): Promise<FollowPage> {
    await ensureUserExists(db, targetUserId)
    const cursor = decodeCursor(query.cursor)
    const rows = await followRepository.listFollowers(
      db,
      targetUserId,
      cursor,
      query.limit,
    )
    return toFollowPage(rows, query.limit)
  },

  async listFollowing(userId: string, query: CursorQuery): Promise<FollowPage> {
    await ensureUserExists(db, userId)
    const cursor = decodeCursor(query.cursor)
    const rows = await followRepository.listFollowing(
      db,
      userId,
      cursor,
      query.limit,
    )
    return toFollowPage(rows, query.limit)
  },
}
