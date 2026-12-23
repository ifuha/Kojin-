import { z } from 'zod'
import { idSchema, timestampSchema } from './common.schema'

export const commentSchema = z.object({
  comment_id: idSchema,
  post_id: idSchema,
  user_id: idSchema,
  line: z.string().min(1),
  target_line: z.number().int().min(1),
  created_at: timestampSchema,
})

export const createCommentSchema = commentSchema.omit({
  comment_id: true,
  created_at: true,
})

export const updateCommentSchema = commentSchema
  .pick({ line: true, target_line: true })
  .partial()

export type Comment = z.infer<typeof commentSchema>
export type CreateComment = z.infer<typeof createCommentSchema>
export type UpdateComment = z.infer<typeof updateCommentSchema>
