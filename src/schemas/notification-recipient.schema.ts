import { z } from 'zod'
import { idSchema, timestampSchema } from './common.schema'

export const notificationRecipientSchema = z.object({
  recipient_id: idSchema,
  notification_id: idSchema,
  user_id: idSchema,
  is_read: z.boolean(),
  read_at: timestampSchema.nullable(),
  created_at: timestampSchema,
})

/** 通知を受信者に配信するときの入力。既読状態は初期値falseとします。 */
export const createNotificationRecipientSchema = z.object({
  notification_id: idSchema,
  user_id: idSchema,
  is_read: z.boolean().default(false),
})

/** 既読状態の更新 */
export const updateNotificationRecipientSchema = z.object({
  is_read: z.boolean(),
  read_at: timestampSchema.nullable(),
})

export type NotificationRecipient = z.infer<typeof notificationRecipientSchema>
export type CreateNotificationRecipient = z.infer<typeof createNotificationRecipientSchema>
export type UpdateNotificationRecipient = z.infer<typeof updateNotificationRecipientSchema>
