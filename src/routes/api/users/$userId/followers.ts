import { createFileRoute } from '@tanstack/react-router'
import { followService } from '#/server/follows/service'
import { userIdParamsSchema } from '#/server/follows/schemas'
import { handleApiError } from '#/server/http/errors'
import { cursorQuerySchema } from '#/server/http/pagination'

export const Route = createFileRoute('/api/users/$userId/followers')({
  server: {
    handlers: {
      GET: async ({ request, params }) =>
        handleApiError(async () => {
          const { userId } = userIdParamsSchema.parse(params)
          const url = new URL(request.url)
          const query = cursorQuerySchema.parse(
            Object.fromEntries(url.searchParams),
          )
          const result = await followService.listFollowers(userId, query)
          return Response.json(result)
        }),
    },
  },
})
