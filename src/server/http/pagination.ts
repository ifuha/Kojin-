import { z } from 'zod'
import { idSchema, timestampSchema } from '#/schemas/common.schema'
import { ApiError } from './errors'

export const cursorQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export type CursorQuery = z.infer<typeof cursorQuerySchema>

export type Cursor = {
  createdAt: string
  id: string
}

const cursorPayloadSchema = z.object({
  created_at: timestampSchema,
  id: idSchema,
})

export function decodeCursor(cursor: string | undefined): Cursor | null {
  if (!cursor) return null

  try {
    const json = Buffer.from(cursor, 'base64url').toString('utf8')
    const payload = cursorPayloadSchema.parse(JSON.parse(json))

    return {
      createdAt: payload.created_at,
      id: payload.id,
    }
  } catch {
    throw new ApiError(400, 'VALIDATION_ERROR', 'カーソルが不正です')
  }
}

export function encodeCursor(createdAt: Date | string, id: string): string {
  return Buffer.from(
    JSON.stringify({
      created_at:
        typeof createdAt === 'string' ? createdAt : createdAt.toISOString(),
      id,
    }),
    'utf8',
  ).toString('base64url')
}
