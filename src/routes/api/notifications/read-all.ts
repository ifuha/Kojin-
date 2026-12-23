import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import { handleApiError } from '#/server/http/errors'
import { notificationService } from '#/server/notifications/service'

export const Route = createFileRoute('/api/notifications/read-all')({
  server: {
    handlers: {
      PATCH: async ({ request }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          await notificationService.markAllAsRead(currentUser.userId)
          return new Response(null, { status: 204 })
        }),
    },
  },
})
