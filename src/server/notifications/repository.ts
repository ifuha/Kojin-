import { and, count, desc, eq, sql } from 'drizzle-orm'
import {
  notifications,
  notificationsRecipients,
  users,
} from '../../../db/schema'
import type { DbExecutor, DbTransaction } from '../db/types'
import type { Cursor } from '../http/pagination'

export type NotificationRow = {
  notificationId: string
  type: string
  targetType: string
  targetId: string
  message: string
  notificationCreatedAt: Date
  actorUserId: string
  actorUserName: string
  actorProfile: string | null
  actorAvatarUrl: string | null
  recipientId: string
  isRead: boolean
  readAt: Date | null
  cursorCreatedAt: string
}

export const notificationRepository = {
  async insert(
    tx: DbTransaction,
    input: {
      type: string
      targetType: string
      targetId: string
      message: string
      userId: string
    },
  ): Promise<{ notificationId: string }> {
    const [notification] = await tx
      .insert(notifications)
      .values({
        type: input.type,
        targetType: input.targetType,
        targetId: input.targetId,
        message: input.message,
        userId: input.userId,
      })
      .returning({ notificationId: notifications.notificationId })

    if (!notification) {
      throw new Error('Failed to create notification')
    }

    return notification
  },

  async insertRecipient(
    tx: DbTransaction,
    input: { notificationId: string; userId: string },
  ): Promise<void> {
    await tx
      .insert(notificationsRecipients)
      .values({
        notificationId: input.notificationId,
        userId: input.userId,
        isRead: false,
      })
      .onConflictDoNothing({
        target: [
          notificationsRecipients.notificationId,
          notificationsRecipients.userId,
        ],
      })
  },

  async existsForRecipient(
    executor: DbExecutor,
    input: {
      type: string
      targetType: string
      targetId: string
      actorUserId: string
      recipientUserId: string
    },
  ): Promise<boolean> {
    const [notification] = await executor
      .select({ notificationId: notifications.notificationId })
      .from(notifications)
      .innerJoin(
        notificationsRecipients,
        eq(
          notificationsRecipients.notificationId,
          notifications.notificationId,
        ),
      )
      .where(
        and(
          eq(notifications.type, input.type),
          eq(notifications.targetType, input.targetType),
          eq(notifications.targetId, input.targetId),
          eq(notifications.userId, input.actorUserId),
          eq(notificationsRecipients.userId, input.recipientUserId),
        ),
      )
      .limit(1)

    return Boolean(notification)
  },

  async listForRecipient(
    executor: DbExecutor,
    input: {
      userId: string
      isRead?: boolean
      cursor: Cursor | null
      limit: number
    },
  ): Promise<NotificationRow[]> {
    const conditions = [eq(notificationsRecipients.userId, input.userId)]

    if (input.isRead !== undefined) {
      conditions.push(eq(notificationsRecipients.isRead, input.isRead))
    }

    if (input.cursor) {
      conditions.push(
        sql`(${notificationsRecipients.createdAt}, ${notificationsRecipients.recipientId}) < (${input.cursor.createdAt}::timestamptz, ${input.cursor.id}::uuid)`,
      )
    }

    return executor
      .select({
        notificationId: notifications.notificationId,
        type: notifications.type,
        targetType: notifications.targetType,
        targetId: notifications.targetId,
        message: notifications.message,
        notificationCreatedAt: notifications.createdAt,
        actorUserId: users.userId,
        actorUserName: users.userName,
        actorProfile: users.profile,
        actorAvatarUrl: users.avatarUrl,
        recipientId: notificationsRecipients.recipientId,
        isRead: notificationsRecipients.isRead,
        readAt: notificationsRecipients.readAt,
        cursorCreatedAt: sql<string>`to_char(${notificationsRecipients.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(notificationsRecipients)
      .innerJoin(
        notifications,
        eq(
          notifications.notificationId,
          notificationsRecipients.notificationId,
        ),
      )
      .innerJoin(users, eq(users.userId, notifications.userId))
      .where(and(...conditions))
      .orderBy(
        desc(notificationsRecipients.createdAt),
        desc(notificationsRecipients.recipientId),
      )
      .limit(input.limit + 1)
  },

  async countUnread(executor: DbExecutor, userId: string): Promise<number> {
    const [result] = await executor
      .select({ value: count() })
      .from(notificationsRecipients)
      .where(
        and(
          eq(notificationsRecipients.userId, userId),
          eq(notificationsRecipients.isRead, false),
        ),
      )

    return Number(result?.value ?? 0)
  },

  async findRecipient(
    executor: DbExecutor,
    userId: string,
    notificationId: string,
  ): Promise<{ recipientId: string; isRead: boolean } | null> {
    const [recipient] = await executor
      .select({
        recipientId: notificationsRecipients.recipientId,
        isRead: notificationsRecipients.isRead,
      })
      .from(notificationsRecipients)
      .where(
        and(
          eq(notificationsRecipients.userId, userId),
          eq(notificationsRecipients.notificationId, notificationId),
        ),
      )
      .limit(1)

    return recipient ?? null
  },

  async updateReadStatus(
    tx: DbTransaction,
    userId: string,
    notificationId: string,
    isRead: boolean,
  ): Promise<void> {
    await tx
      .update(notificationsRecipients)
      .set(
        isRead
          ? {
              isRead: true,
              readAt: sql`coalesce(${notificationsRecipients.readAt}, now())`,
            }
          : {
              isRead: false,
              readAt: null,
            },
      )
      .where(
        and(
          eq(notificationsRecipients.userId, userId),
          eq(notificationsRecipients.notificationId, notificationId),
          eq(notificationsRecipients.isRead, !isRead),
        ),
      )
  },

  async markAllAsRead(tx: DbTransaction, userId: string): Promise<void> {
    await tx
      .update(notificationsRecipients)
      .set({
        isRead: true,
        readAt: sql`now()`,
      })
      .where(
        and(
          eq(notificationsRecipients.userId, userId),
          eq(notificationsRecipients.isRead, false),
        ),
      )
  },
}
