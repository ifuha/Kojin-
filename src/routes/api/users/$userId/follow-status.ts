import { createFileRoute } from '@tanstack/react-router'
import { getOptionalCurrentUser } from '#/server/auth/current-user'
import { followService } from '#/server/follows/service'
import { userIdParamsSchema } from '#/server/follows/schemas'
import { handleApiError } from '#/server/http/errors'

export const Route = createFileRoute('/api/users/$userId/follow-status')({
  server: {
    handlers: {
      GET: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await getOptionalCurrentUser(request.headers)
          const { userId } = userIdParamsSchema.parse(params)
          const result = await followService.getFollowStatus(
            currentUser?.userId ?? null,
            userId,
          )
          return Response.json(result)
        }),
    },
  },
})
