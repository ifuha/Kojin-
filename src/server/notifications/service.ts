import { db } from 'void/db'
import { ApiError } from '../http/errors'
import { decodeCursor, encodeCursor } from '../http/pagination'
import type { DbTransaction } from '../db/types'
import { userRepository } from '../users/repository'
import { notificationRepository } from './repository'
import {
  notificationTargetTypeSchema,
  notificationTypeSchema,
  type NotificationListQuery,
  type NotificationPage,
  type NotificationTargetType,
  type NotificationType,
} from './schemas'

type CreateNotificationInput = {
  type: NotificationType
  targetType: NotificationTargetType
  targetId: string
  actorUserId: string
  recipientUserIds: string[]
  dedupeForRecipients?: boolean
}

function buildMessage(type: NotificationType, actorName: string): string {
  switch (type) {
    case 'follow':
      return `${actorName}さんがあなたをフォローしました`
    case 'like':
      return `${actorName}さんがあなたの投稿にいいねしました`
    case 'comment':
      return `${actorName}さんがあなたの投稿にコメントしました`
  }
}

function buildTargetPath(
  targetType: NotificationTargetType,
  targetId: string,
): string {
  return targetType === 'user' ? `/users/${targetId}` : `/posts/${targetId}`
}

async function createNotification(
  tx: DbTransaction,
  input: CreateNotificationInput,
): Promise<void> {
  let recipientUserIds = [...new Set(input.recipientUserIds)].filter(
    (userId) => userId !== input.actorUserId,
  )

  if (recipientUserIds.length === 0) return

  if (input.dedupeForRecipients) {
    const remainingRecipientUserIds: string[] = []
    for (const recipientUserId of recipientUserIds) {
      const exists = await notificationRepository.existsForRecipient(tx, {
        type: input.type,
        targetType: input.targetType,
        targetId: input.targetId,
        actorUserId: input.actorUserId,
        recipientUserId,
      })
      if (!exists) remainingRecipientUserIds.push(recipientUserId)
    }
    recipientUserIds = remainingRecipientUserIds
  }

  if (recipientUserIds.length === 0) return

  const actor = await userRepository.findById(tx, input.actorUserId)
  if (!actor) {
    throw new ApiError(
      404,
      'USER_NOT_FOUND',
      '通知の発生元ユーザーが見つかりません',
    )
  }

  const notification = await notificationRepository.insert(tx, {
    type: input.type,
    targetType: input.targetType,
    targetId: input.targetId,
    message: buildMessage(input.type, actor.userName),
    userId: actor.userId,
  })

  for (const userId of recipientUserIds) {
    await notificationRepository.insertRecipient(tx, {
      notificationId: notification.notificationId,
      userId,
    })
  }
}

export const notificationService = {
  async createFollowNotification(
    tx: DbTransaction,
    input: { actorUserId: string; recipientUserId: string },
  ): Promise<void> {
    await createNotification(tx, {
      type: 'follow',
      targetType: 'user',
      targetId: input.actorUserId,
      actorUserId: input.actorUserId,
      recipientUserIds: [input.recipientUserId],
      dedupeForRecipients: true,
    })
  },

  async createLikeNotification(
    tx: DbTransaction,
    input: { actorUserId: string; recipientUserId: string; postId: string },
  ): Promise<void> {
    await createNotification(tx, {
      type: 'like',
      targetType: 'post',
      targetId: input.postId,
      actorUserId: input.actorUserId,
      recipientUserIds: [input.recipientUserId],
      dedupeForRecipients: true,
    })
  },

  async createCommentNotification(
    tx: DbTransaction,
    input: { actorUserId: string; recipientUserId: string; postId: string },
  ): Promise<void> {
    await createNotification(tx, {
      type: 'comment',
      targetType: 'post',
      targetId: input.postId,
      actorUserId: input.actorUserId,
      recipientUserIds: [input.recipientUserId],
    })
  },

  async listForRecipient(
    userId: string,
    query: NotificationListQuery,
  ): Promise<NotificationPage> {
    const cursor = decodeCursor(query.cursor)
    const rows = await notificationRepository.listForRecipient(db, {
      userId,
      isRead: query.is_read,
      cursor,
      limit: query.limit,
    })

    const hasMore = rows.length > query.limit
    const pageRows = rows.slice(0, query.limit)
    const items = pageRows.map((row) => {
      const type = notificationTypeSchema.parse(row.type)
      const targetType = notificationTargetTypeSchema.parse(row.targetType)

      return {
        notification_id: row.notificationId,
        type,
        target_type: targetType,
        target_id: row.targetId,
        message: row.message,
        created_at: row.notificationCreatedAt.toISOString(),
        user: {
          user_id: row.actorUserId,
          user_name: row.actorUserName,
          profile: row.actorProfile,
          avatar_url: row.actorAvatarUrl,
        },
        recipient_id: row.recipientId,
        is_read: row.isRead,
        read_at: row.readAt ? row.readAt.toISOString() : null,
        target_path: buildTargetPath(targetType, row.targetId),
      }
    })

    const last = pageRows.at(-1)

    return {
      items,
      next_cursor:
        hasMore && last
          ? encodeCursor(last.cursorCreatedAt, last.recipientId)
          : null,
    }
  },

  async countUnread(userId: string): Promise<number> {
    return notificationRepository.countUnread(db, userId)
  },

  async updateReadStatus(
    userId: string,
    notificationId: string,
    isRead: boolean,
  ): Promise<void> {
    const recipient = await notificationRepository.findRecipient(
      db,
      userId,
      notificationId,
    )

    if (!recipient) {
      throw new ApiError(
        404,
        'NOTIFICATION_NOT_FOUND',
        '通知が見つかりません',
      )
    }

    if (recipient.isRead === isRead) return

    await db.transaction(async (tx) => {
      await notificationRepository.updateReadStatus(
        tx,
        userId,
        notificationId,
        isRead,
      )
    })
  },

  async markAllAsRead(userId: string): Promise<void> {
    await db.transaction(async (tx) => {
      await notificationRepository.markAllAsRead(tx, userId)
    })
  },
}
