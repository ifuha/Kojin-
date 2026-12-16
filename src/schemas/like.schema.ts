import { z } from 'zod'
import { idSchema, timestampSchema } from './common.schema'

export const likeSchema = z.object({
  like_id: idSchema,
  post_id: idSchema,
  user_id: idSchema,
  created_at: timestampSchema,
})

export const createLikeSchema = likeSchema.omit({
  like_id: true,
  created_at: true,
})

export type Like = z.infer<typeof likeSchema>
export type CreateLike = z.infer<typeof createLikeSchema>
