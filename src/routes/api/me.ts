import { createFileRoute } from '@tanstack/react-router'
import { getMyProfile, updateMyProfile } from '#/server/users/profile'

export const Route = createFileRoute('/api/me')({
  server: {
    handlers: {
      GET: ({ request }) => getMyProfile(request),
      PATCH: ({ request }) => updateMyProfile(request),
    },
  },
})
