import { createFileRoute } from '@tanstack/react-router'
import { getUserProfile } from '#/server/users/profile'

export const Route = createFileRoute('/api/users/$userId')({
  server: {
    handlers: {
      GET: ({ request, params }) => getUserProfile(request, params.userId),
    },
  },
})
