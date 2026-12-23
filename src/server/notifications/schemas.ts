import { z } from 'zod'
import { idSchema, timestampSchema } from '#/schemas/common.schema'
import { cursorQuerySchema } from '../http/pagination'
import { userSummarySchema } from '../users/schemas'

export const notificationTypeSchema = z.enum(['follow', 'like', 'comment'])
export const notificationTargetTypeSchema = z.enum(['user', 'post'])

export const notificationIdParamsSchema = z.object({
  notificationId: idSchema,
})

export const notificationListQuerySchema = cursorQuerySchema.extend({
  is_read: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
})

export const updateNotificationBodySchema = z.object({
  is_read: z.boolean(),
})

export const notificationItemSchema = z.object({
  notification_id: idSchema,
  type: notificationTypeSchema,
  target_type: notificationTargetTypeSchema,
  target_id: idSchema,
  message: z.string().min(1),
  created_at: timestampSchema,
  user: userSummarySchema,
  recipient_id: idSchema,
  is_read: z.boolean(),
  read_at: timestampSchema.nullable(),
  target_path: z.string().startsWith('/'),
})

export const notificationPageSchema = z.object({
  items: z.array(notificationItemSchema),
  next_cursor: z.string().nullable(),
})

export const unreadCountSchema = z.object({
  unread_count: z.number().int().nonnegative(),
})

export type NotificationType = z.infer<typeof notificationTypeSchema>
export type NotificationTargetType = z.infer<
  typeof notificationTargetTypeSchema
>
export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>
export type UpdateNotificationBody = z.infer<
  typeof updateNotificationBodySchema
>
export type NotificationItem = z.infer<typeof notificationItemSchema>
export type NotificationPage = z.infer<typeof notificationPageSchema>
