import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import {
  createCommentBodySchema,
  postIdParamsSchema,
} from '#/server/comments/schemas'
import { commentService } from '#/server/comments/service'
import { parseJsonBody } from '#/server/http/body'
import { handleApiError } from '#/server/http/errors'
import { cursorQuerySchema } from '#/server/http/pagination'

export const Route = createFileRoute('/api/posts/$postId/comments')({
  server: {
    handlers: {
      GET: async ({ request, params }) =>
        handleApiError(async () => {
          const { postId } = postIdParamsSchema.parse(params)
          const url = new URL(request.url)
          const query = cursorQuerySchema.parse(
            Object.fromEntries(url.searchParams),
          )
          const result = await commentService.listByPost(postId, query)
          return Response.json(result)
        }),

      POST: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { postId } = postIdParamsSchema.parse(params)
          const body = await parseJsonBody(request, createCommentBodySchema)
          const result = await commentService.create(
            currentUser.userId,
            postId,
            body.line,
            body.target_line,
          )
          return Response.json(result, { status: 201 })
        }),
    },
  },
})
