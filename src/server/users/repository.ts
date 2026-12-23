import { eq } from 'drizzle-orm'
import { users, type User } from '../../../db/schema'
import type { DbExecutor } from '../db/types'

export const userRepository = {
  async findById(executor: DbExecutor, userId: string): Promise<User | null> {
    const [user] = await executor
      .select()
      .from(users)
      .where(eq(users.userId, userId))
      .limit(1)

    return user ?? null
  },
}
