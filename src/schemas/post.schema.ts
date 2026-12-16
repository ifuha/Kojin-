import { z } from 'zod'
import { idSchema, timestampSchema } from './common.schema'

export const postSchema = z.object({
  post_id: idSchema,
  title: z.string().min(1),
  content: z.string(),
  images_url: z.array(z.string().url()),
  created_at: timestampSchema,
  user_id: idSchema,
})

export const createPostSchema = postSchema.omit({
  post_id: true,
  created_at: true,
})

export const updatePostSchema = postSchema
  .pick({ title: true, content: true, images_url: true })
  .partial()

export type Post = z.infer<typeof postSchema>
export type CreatePost = z.infer<typeof createPostSchema>
export type UpdatePost = z.infer<typeof updatePostSchema>

