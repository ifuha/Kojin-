import { eq } from 'drizzle-orm'
import { db } from 'void/db'

import { users } from '../../../db/schema'
import { idSchema } from '#/schemas/common.schema'
import { profileUpdateSchema } from '#/schemas/user.schema'
import { getCurrentUser } from '../auth/google-auth'

const profileFields = {
  user_id: users.userId,
  user_name: users.userName,
  profile: users.profile,
  avatar_url: users.avatarUrl,
}

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

async function withCurrentUser(
  request: Request,
  handle: (userId: string) => Promise<Response>,
) {
  try {
    const user = await getCurrentUser(request.headers)
    if (!user) return json({ message: '認証が必要です' }, 401)
    return await handle(user.userId)
  } catch (error) {
    console.error('User API request failed', error)
    return json({ message: 'サーバーエラーが発生しました' }, 500)
  }
}

async function readProfile(userId: string) {
  const [profile] = await db.select(profileFields).from(users)
    .where(eq(users.userId, userId)).limit(1)
  return profile ? json(profile) : json({ message: 'ユーザーが見つかりません' }, 404)
}

export function getMyProfile(request: Request) {
  return withCurrentUser(request, readProfile)
}

export function getUserProfile(request: Request, userId: string) {
  return withCurrentUser(request, async () => {
    if (!idSchema.safeParse(userId).success) {
      return json({ message: 'ユーザーIDの形式が不正です' }, 400)
    }
    return readProfile(userId)
  })
}

export function updateMyProfile(request: Request) {
  return withCurrentUser(request, async (userId) => {
    if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
      return json({ message: 'JSONで送信してください' }, 415)
    }

    const result = profileUpdateSchema.safeParse(await request.json().catch(() => null))
    if (!result.success) return json({ message: 'プロフィールの入力内容が不正です' }, 400)

    const [profile] = await db.update(users).set({
      userName: result.data.user_name,
      profile: result.data.profile,
      avatarUrl: result.data.avatar_url,
    }).where(eq(users.userId, userId)).returning(profileFields)

    return profile ? json(profile) : json({ message: 'ユーザーが見つかりません' }, 404)
  })
}
