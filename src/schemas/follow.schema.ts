import { z } from 'zod'
import { idSchema, timestampSchema } from './common.schema'

export const followSchema = z.object({
  follows_id: idSchema,
  follower_id: idSchema,
  followed_id: idSchema,
  created_at: timestampSchema,
})


export const createFollowSchema = followSchema.omit({
  follows_id: true,
  created_at: true,
})

export type Follow = z.infer<typeof followSchema>
export type CreateFollow = z.infer<typeof createFollowSchema>
