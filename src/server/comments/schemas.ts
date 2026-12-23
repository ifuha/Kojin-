import { z } from 'zod'
import { idSchema, timestampSchema } from '#/schemas/common.schema'
import { userSummarySchema } from '../users/schemas'

export const postIdParamsSchema = z.object({
  postId: idSchema,
})

export const commentIdParamsSchema = z.object({
  commentId: idSchema,
})

const targetLineSchema = z.number().int().min(1)

export const createCommentBodySchema = z.object({
  line: z.string().trim().min(1).max(2000),
  target_line: targetLineSchema,
})

export const updateCommentBodySchema = z
  .object({
    line: z.string().trim().min(1).max(2000).optional(),
    target_line: targetLineSchema.optional(),
  })
  .refine(
    (body) => body.line !== undefined || body.target_line !== undefined,
    {
      message: 'line または target_line を指定してください',
    },
  )

export const commentWithUserSchema = z.object({
  comment_id: idSchema,
  post_id: idSchema,
  user_id: idSchema,
  line: z.string(),
  target_line: z.number().int().min(1),
  created_at: timestampSchema,
  user: userSummarySchema,
})

export const commentPageSchema = z.object({
  items: z.array(commentWithUserSchema),
  next_cursor: z.string().nullable(),
})

export type CreateCommentBody = z.infer<typeof createCommentBodySchema>
export type UpdateCommentBody = z.infer<typeof updateCommentBodySchema>
export type CommentWithUser = z.infer<typeof commentWithUserSchema>
export type CommentPage = z.infer<typeof commentPageSchema>
