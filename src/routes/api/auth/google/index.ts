import { createFileRoute } from '@tanstack/react-router'
import { startGoogleLogin } from '#/server/auth/google-auth'

export const Route = createFileRoute('/api/auth/google/')({
  server: { handlers: { GET: ({ request }) => startGoogleLogin(request) } },
})
