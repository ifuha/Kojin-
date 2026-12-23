import { getCurrentUser } from './google-auth'
import { ApiError } from '../http/errors'

export async function getOptionalCurrentUser(headers: Headers) {
  return getCurrentUser(headers)
}

export async function requireCurrentUser(headers: Headers) {
  const user = await getOptionalCurrentUser(headers)
  if (!user) {
    throw new ApiError(401, 'UNAUTHENTICATED', '認証が必要です')
  }
  return user
}
