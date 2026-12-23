import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import { handleApiError } from '#/server/http/errors'
import { postIdParamsSchema } from '#/server/likes/schemas'
import { likeService } from '#/server/likes/service'

export const Route = createFileRoute('/api/posts/$postId/like')({
  server: {
    handlers: {
      PUT: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { postId } = postIdParamsSchema.parse(params)
          const result = await likeService.like(currentUser.userId, postId)
          return Response.json(result)
        }),

      DELETE: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { postId } = postIdParamsSchema.parse(params)
          const result = await likeService.unlike(currentUser.userId, postId)
          return Response.json(result)
        }),
    },
  },
})
