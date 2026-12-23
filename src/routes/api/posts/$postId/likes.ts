import { createFileRoute } from '@tanstack/react-router'
import { handleApiError } from '#/server/http/errors'
import { cursorQuerySchema } from '#/server/http/pagination'
import { postIdParamsSchema } from '#/server/likes/schemas'
import { likeService } from '#/server/likes/service'

export const Route = createFileRoute('/api/posts/$postId/likes')({
  server: {
    handlers: {
      GET: async ({ request, params }) =>
        handleApiError(async () => {
          const { postId } = postIdParamsSchema.parse(params)
          const url = new URL(request.url)
          const query = cursorQuerySchema.parse(
            Object.fromEntries(url.searchParams),
          )
          const result = await likeService.listLikes(postId, query)
          return Response.json(result)
        }),
    },
  },
})
