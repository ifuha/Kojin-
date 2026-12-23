export type AuthenticatedUser = {
  userId: string
}

export interface AuthProvider {
  getCurrentUser(headers: Headers): Promise<AuthenticatedUser | null>
}

let authProvider: AuthProvider | null = null

export function setAuthProvider(provider: AuthProvider): void {
  authProvider = provider
}

export function getAuthProvider(): AuthProvider | null {
  return authProvider
}
