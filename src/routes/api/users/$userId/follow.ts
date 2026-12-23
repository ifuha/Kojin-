import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import { followService } from '#/server/follows/service'
import { userIdParamsSchema } from '#/server/follows/schemas'
import { handleApiError } from '#/server/http/errors'

export const Route = createFileRoute('/api/users/$userId/follow')({
  server: {
    handlers: {
      POST: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { userId } = userIdParamsSchema.parse(params)
          const result = await followService.follow(currentUser.userId, userId)
          return Response.json(result)
        }),

      DELETE: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { userId } = userIdParamsSchema.parse(params)
          await followService.unfollow(currentUser.userId, userId)
          return new Response(null, { status: 204 })
        }),
    },
  },
})
