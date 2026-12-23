import { z } from 'zod'
import { idSchema, timestampSchema } from '#/schemas/common.schema'
import { userIdParamsSchema, userSummarySchema } from '../users/schemas'

export { userIdParamsSchema, userSummarySchema }

export const followStatusSchema = z.object({
  is_following: z.boolean(),
  follower_count: z.number().int().nonnegative(),
  following_count: z.number().int().nonnegative(),
})

export const followUserItemSchema = z.object({
  follows_id: idSchema,
  created_at: timestampSchema,
  user: userSummarySchema,
})

export const followPageSchema = z.object({
  items: z.array(followUserItemSchema),
  next_cursor: z.string().nullable(),
})

export type FollowStatus = z.infer<typeof followStatusSchema>
export type FollowUserItem = z.infer<typeof followUserItemSchema>
export type FollowPage = z.infer<typeof followPageSchema>
