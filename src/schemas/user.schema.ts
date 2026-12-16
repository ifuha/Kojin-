import { z } from 'zod'
import { idSchema } from './common.schema'

export const userSchema = z.object({
  user_id: idSchema,
  user_name: z.string().min(1),
  profile: z.string(),
  avatar_url: z.string().url().nullable(),
  google_sub: z.string().min(1),
})

/** usersテーブルへの新規登録時に受け取るデータ */
export const createUserSchema = userSchema.omit({
  user_id: true,
})

/** usersテーブルの更新時に受け取るデータ */
export const updateUserSchema = userSchema
  .omit({ user_id: true })
  .partial()

export type User = z.infer<typeof userSchema>
export type CreateUser = z.infer<typeof createUserSchema>
export type UpdateUser = z.infer<typeof updateUserSchema>
