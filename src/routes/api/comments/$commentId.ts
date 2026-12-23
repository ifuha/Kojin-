import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '#/server/auth/current-user'
import {
  commentIdParamsSchema,
  updateCommentBodySchema,
} from '#/server/comments/schemas'
import { commentService } from '#/server/comments/service'
import { parseJsonBody } from '#/server/http/body'
import { handleApiError } from '#/server/http/errors'

export const Route = createFileRoute('/api/comments/$commentId')({
  server: {
    handlers: {
      PATCH: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { commentId } = commentIdParamsSchema.parse(params)
          const body = await parseJsonBody(request, updateCommentBodySchema)
          const result = await commentService.update(
            currentUser.userId,
            commentId,
            {
              line: body.line,
              targetLine: body.target_line,
            },
          )
          return Response.json(result)
        }),

      DELETE: async ({ request, params }) =>
        handleApiError(async () => {
          const currentUser = await requireCurrentUser(request.headers)
          const { commentId } = commentIdParamsSchema.parse(params)
          await commentService.remove(currentUser.userId, commentId)
          return new Response(null, { status: 204 })
        }),
    },
  },
})
