import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import { handleApiError } from '#/server/http/errors'
import { cursorQuerySchema } from '#/server/http/pagination'
import { likeService } from '#/server/likes/service'

export const Route = createFileRoute('/api/users/me/likes')({
  server: {
    handlers: {
      GET: async ({ request }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const url = new URL(request.url)
          const query = cursorQuerySchema.parse(
            Object.fromEntries(url.searchParams),
          )
          const result = await likeService.listLikedPosts(
            currentUser.userId,
            query,
          )
          return Response.json(result)
        }),
    },
  },
})
