import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import { handleApiError } from '#/server/http/errors'
import { notificationIdParamsSchema } from '#/server/notifications/schemas'
import { notificationService } from '#/server/notifications/service'

export const Route = createFileRoute('/api/notifications/$notificationId/read')({
  server: {
    handlers: {
      PATCH: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { notificationId } = notificationIdParamsSchema.parse(params)
          await notificationService.markAsRead(
            currentUser.userId,
            notificationId,
          )
          return new Response(null, { status: 204 })
        }),
    },
  },
})
