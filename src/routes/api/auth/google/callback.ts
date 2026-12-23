import { createFileRoute } from '@tanstack/react-router'
import { finishGoogleLogin } from '#/server/auth/google-auth'

export const Route = createFileRoute('/api/auth/google/callback')({
  server: { handlers: { GET: ({ request }) => finishGoogleLogin(request) } },
})
