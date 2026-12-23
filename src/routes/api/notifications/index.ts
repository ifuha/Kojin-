import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import { handleApiError } from '#/server/http/errors'
import { notificationListQuerySchema } from '#/server/notifications/schemas'
import { notificationService } from '#/server/notifications/service'

export const Route = createFileRoute('/api/notifications/')({
  server: {
    handlers: {
      GET: async ({ request }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const url = new URL(request.url)
          const query = notificationListQuerySchema.parse(
            Object.fromEntries(url.searchParams),
          )
          const result = await notificationService.listForRecipient(
            currentUser.userId,
            query,
          )
          return Response.json(result)
        }),
    },
  },
})
