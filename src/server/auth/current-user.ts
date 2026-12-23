import { ApiError } from '../http/errors'
import {
  getAuthProvider,
  type AuthenticatedUser,
} from './provider'

export async function getOptionalCurrentUser(
  headers: Headers,
): Promise<AuthenticatedUser | null> {
  const provider = getAuthProvider()
  if (!provider) return null
  return provider.getCurrentUser(headers)
}

export async function requireCurrentUser(
  headers: Headers,
): Promise<AuthenticatedUser> {
  const provider = getAuthProvider()
  if (!provider) {
    throw new ApiError(
      501,
      'AUTH_NOT_CONFIGURED',
      '認証プロバイダーが設定されていません',
    )
  }

  const user = await provider.getCurrentUser(headers)
  if (!user) {
    throw new ApiError(401, 'UNAUTHENTICATED', '認証が必要です')
  }
  return user
}
