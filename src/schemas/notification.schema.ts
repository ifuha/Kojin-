import { z } from 'zod'
import { idSchema, timestampSchema } from './common.schema'

export const notificationSchema = z.object({
  notification_id: idSchema,
  type: z.string().min(1),
  target_type: z.string().min(1),
  target_id: idSchema,
  message: z.string(),
  created_at: timestampSchema,
  user_id: idSchema,
})

export const createNotificationSchema = notificationSchema.omit({
  notification_id: true,
  created_at: true,
})

export type Notification = z.infer<typeof notificationSchema>
export type CreateNotification = z.infer<typeof createNotificationSchema>
