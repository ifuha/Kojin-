import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import { parseJsonBody } from '#/server/http/body'
import { handleApiError } from '#/server/http/errors'
import {
  notificationIdParamsSchema,
  updateNotificationBodySchema,
} from '#/server/notifications/schemas'
import { notificationService } from '#/server/notifications/service'

export const Route = createFileRoute('/api/notifications/$notificationId')({
  server: {
    handlers: {
      PATCH: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { notificationId } = notificationIdParamsSchema.parse(params)
          const body = await parseJsonBody(
            request,
            updateNotificationBodySchema,
          )
          await notificationService.updateReadStatus(
            currentUser.userId,
            notificationId,
            body.is_read,
          )
          return new Response(null, { status: 204 })
        }),
    },
  },
})
