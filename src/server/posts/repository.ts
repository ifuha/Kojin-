import { eq } from 'drizzle-orm'
import { posts, type Post } from '../../../db/schema'
import type { DbExecutor } from '../db/types'

export const postRepository = {
  async findById(executor: DbExecutor, postId: string): Promise<Post | null> {
    const [post] = await executor
      .select()
      .from(posts)
      .where(eq(posts.postId, postId))
      .limit(1)

    return post ?? null
  },
}
