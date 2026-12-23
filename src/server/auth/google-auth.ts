import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { and, eq } from 'drizzle-orm'

import { db } from 'void/db'
import { authAccount, authSession, authUser, authVerification, users } from '../../../db/schema'

const authPath = '/api/auth'
const googleCallback = `${authPath}/google/callback`

function requiredEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing authentication setting: ${name}`)
  return value
}

function googleAccountFor(authUserId: string) {
  return and(eq(authAccount.userId, authUserId), eq(authAccount.providerId, 'google'))
}

function createAuth() {
  const origin = new URL(requiredEnv('BETTER_AUTH_URL')).origin
  const auth = betterAuth({
    baseURL: origin,
    basePath: authPath,
    onAPIError: { errorURL: new URL('/?auth=error', origin).href },
    secret: requiredEnv('BETTER_AUTH_SECRET'),
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: authUser,
        session: authSession,
        account: authAccount,
        verification: authVerification,
      },
    }),
    account: {
      accountLinking: { enabled: false },
      encryptOAuthTokens: true,
    },
    socialProviders: {
      google: {
        clientId: requiredEnv('GOOGLE_CLIENT_ID'),
        clientSecret: requiredEnv('GOOGLE_CLIENT_SECRET'),
        redirectURI: new URL(googleCallback, origin).href,
        mapProfileToUser: (profile) => ({ name: profile.name || 'ユーザー' }),
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const [account] = await db
              .select({
                googleSub: authAccount.accountId,
                userName: authUser.name,
                avatarUrl: authUser.image,
              })
              .from(authAccount)
              .innerJoin(authUser, eq(authUser.id, authAccount.userId))
              .where(googleAccountFor(session.userId))
              .limit(1)

            if (!account) return false
            await db.insert(users).values(account).onConflictDoNothing({
              target: users.googleSub,
            })
          },
        },
      },
    },
  })
  return { auth, origin }
}

let config: ReturnType<typeof createAuth> | undefined

function getAuth() {
  return (config ??= createAuth())
}

export async function startGoogleLogin(request: Request) {
  const { auth, origin } = getAuth()
  const headers = new Headers(request.headers)
  headers.set('origin', origin)
  headers.set('content-type', 'application/json')
  headers.delete('content-length')
  const response = await auth.handler(new Request(new URL(`${authPath}/sign-in/social`, origin), {
    method: 'POST',
    headers,
    body: JSON.stringify({ provider: 'google', callbackURL: '/', disableRedirect: false }),
  }))
  if (!response.ok) return response

  const redirect = response.headers.get('location')
  if (!redirect) return new Response('Google login could not be started', { status: 502 })

  const redirectHeaders = new Headers({ location: redirect, 'cache-control': 'no-store' })
  for (const cookie of response.headers.getSetCookie()) redirectHeaders.append('set-cookie', cookie)
  return new Response(null, { status: 302, headers: redirectHeaders })
}

export function finishGoogleLogin(request: Request) {
  const { auth, origin } = getAuth()
  const url = new URL(`${authPath}/callback/google`, origin)
  url.search = new URL(request.url).search
  return auth.handler(new Request(url, request))
}

export function logout(request: Request) {
  const { auth, origin } = getAuth()
  return auth.handler(new Request(new URL(`${authPath}/sign-out`, origin), request))
}

export async function getCurrentUser(headers: Headers) {
  const { auth } = getAuth()
  const session = await auth.api.getSession({ headers })
  if (!session) return null

  const [user] = await db
    .select({ userId: users.userId })
    .from(authAccount)
    .innerJoin(users, eq(users.googleSub, authAccount.accountId))
    .where(googleAccountFor(session.user.id))
    .limit(1)
  return user ?? null
}
