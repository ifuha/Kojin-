import { z } from 'zod'
import { idSchema } from '#/schemas/common.schema'

export const userIdParamsSchema = z.object({
  userId: idSchema,
})

export const userSummarySchema = z.object({
  user_id: idSchema,
  user_name: z.string().min(1),
  profile: z.string().nullable(),
  avatar_url: z.string().url().nullable(),
})

export type UserSummary = z.infer<typeof userSummarySchema>
