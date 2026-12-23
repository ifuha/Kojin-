import { z } from 'zod'
import { idSchema, timestampSchema } from '#/schemas/common.schema'
import { userSummarySchema } from '../users/schemas'

export const postIdParamsSchema = z.object({
  postId: idSchema,
})

export const likeStatusSchema = z.object({
  is_liked: z.boolean(),
  like_count: z.number().int().nonnegative(),
})

export const likeUserItemSchema = z.object({
  like_id: idSchema,
  created_at: timestampSchema,
  user: userSummarySchema,
})

export const likePageSchema = z.object({
  items: z.array(likeUserItemSchema),
  next_cursor: z.string().nullable(),
})

export const likedPostSummarySchema = z.object({
  post_id: idSchema,
  title: z.string().min(1),
  content: z.string(),
  images_url: z.array(z.string().url()),
  created_at: timestampSchema,
  user_id: idSchema,
  like_count: z.number().int().nonnegative(),
  is_liked: z.boolean(),
  user: userSummarySchema,
})

export const likedPostItemSchema = z.object({
  like_id: idSchema,
  liked_at: timestampSchema,
  post: likedPostSummarySchema,
})

export const likedPostPageSchema = z.object({
  items: z.array(likedPostItemSchema),
  next_cursor: z.string().nullable(),
})

export type LikeStatus = z.infer<typeof likeStatusSchema>
export type LikeUserItem = z.infer<typeof likeUserItemSchema>
export type LikePage = z.infer<typeof likePageSchema>
export type LikedPostItem = z.infer<typeof likedPostItemSchema>
export type LikedPostPage = z.infer<typeof likedPostPageSchema>
