import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import { handleApiError } from '#/server/http/errors'
import { notificationService } from '#/server/notifications/service'

export const Route = createFileRoute('/api/notifications/unread-count')({
  server: {
    handlers: {
      GET: async ({ request }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const unreadCount = await notificationService.countUnread(
            currentUser.userId,
          )
          return Response.json({ unread_count: unreadCount })
        }),
    },
  },
})
