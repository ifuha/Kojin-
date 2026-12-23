import type { z } from 'zod'
import { ApiError } from './errors'

export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.infer<Schema>> {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'リクエストボディが不正なJSONです',
    )
  }

  return schema.parse(body)
}
