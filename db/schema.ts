
import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  boolean,
  uniqueIndex,
  index,
  integer,
  check,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

// ========================================
// Users
// ========================================

export const users = pgTable('users', {
  userId: uuid('user_id').primaryKey().defaultRandom(),

  userName: text('user_name').notNull(),

  profile: text('profile'),

  avatarUrl: text('avatar_url'),

  googleSub: text('google_sub').notNull().unique(),
})

// ========================================
// Follows
// ========================================

export const follows = pgTable(
  'follows',
  {
    followsId: uuid('follows_id').primaryKey().defaultRandom(),

    followerId: uuid('follower_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),

    followedId: uuid('followed_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('follows_follower_followed_unique')
      .on(table.followerId, table.followedId),

    index('follows_followed_id_created_at_idx').on(
      table.followedId,
      table.createdAt.desc(),
    ),

    index('follows_follower_id_created_at_idx').on(
      table.followerId,
      table.createdAt.desc(),
    ),

    check(
      'follows_no_self_follow',
      sql`${table.followerId} <> ${table.followedId}`,
    ),
  ],
)

// ========================================
// Posts
// ========================================

export const posts = pgTable(
  'posts',
  {
    postId: uuid('post_id').primaryKey().defaultRandom(),

    title: text('title').notNull(),

    content: text('content').notNull(),

    // 複数の画像URLをJSON配列で保存
    imagesUrl: jsonb('images_url')
      .$type<string[]>()
      .notNull()
      .default([]),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    }).notNull().defaultNow(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
  },
  (table) => [
    index('posts_user_id_idx').on(table.userId),
  ],
)

// ========================================
// Likes
// ========================================

export const likes = pgTable(
  'likes',
  {
    likeId: uuid('like_id').primaryKey().defaultRandom(),

    postId: uuid('post_id')
      .notNull()
      .references(() => posts.postId, { onDelete: 'cascade' }),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('likes_post_user_unique')
      .on(table.postId, table.userId),

    index('likes_post_id_created_at_idx')
      .on(table.postId, table.createdAt.desc(), table.likeId.desc()),

    index('likes_user_id_created_at_idx')
      .on(table.userId, table.createdAt.desc(), table.likeId.desc()),
  ],
)

// ========================================
// Comments
// ========================================

export const comments = pgTable(
  'comments',
  {
    commentId: uuid('comment_id').primaryKey().defaultRandom(),

    postId: uuid('post_id')
      .notNull()
      .references(() => posts.postId, { onDelete: 'cascade' }),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),

    line: text('line').notNull(),

    targetLine: integer('target_line').notNull(),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index('comments_post_id_idx').on(table.postId),

    index('comments_post_id_created_at_idx').on(
      table.postId,
      table.createdAt.desc(),
      table.commentId.desc(),
    ),

    index('comments_user_id_created_at_idx').on(
      table.userId,
      table.createdAt.desc(),
      table.commentId.desc(),
    ),
  ],
)

// ========================================
// Notifications
// ========================================

export const notifications = pgTable(
  'notifications',
  {
    notificationId: uuid('notification_id')
      .primaryKey()
      .defaultRandom(),

    type: text('type').notNull(),

    targetType: text('target_type').notNull(),

    targetId: uuid('target_id').notNull(),

    message: text('message').notNull(),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    }).notNull().defaultNow(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
  },
  (table) => [
    index('notifications_user_id_idx').on(table.userId),
  ],
)

// ========================================
// Notifications Recipients
// ========================================

export const notificationsRecipients = pgTable(
  'notifications_recipients',
  {
    recipientId: uuid('recipient_id')
      .primaryKey()
      .defaultRandom(),

    notificationId: uuid('notification_id')
      .notNull()
      .references(() => notifications.notificationId, {
        onDelete: 'cascade',
      }),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),

    isRead: boolean('is_read').notNull().default(false),

    readAt: timestamp('read_at', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('notification_recipient_unique')
      .on(table.notificationId, table.userId),

    index('notification_recipients_user_id_idx')
      .on(table.userId),

    index('notification_recipients_user_created_at_idx').on(
      table.userId,
      table.createdAt.desc(),
      table.recipientId.desc(),
    ),

    index('notification_recipients_user_is_read_created_at_idx').on(
      table.userId,
      table.isRead,
      table.createdAt.desc(),
      table.recipientId.desc(),
    ),
  ],
)

// ========================================
// Type Exports
// ========================================

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export type Follow = typeof follows.$inferSelect
export type NewFollow = typeof follows.$inferInsert

export type Post = typeof posts.$inferSelect
export type NewPost = typeof posts.$inferInsert

export type Like = typeof likes.$inferSelect
export type NewLike = typeof likes.$inferInsert

export type Comment = typeof comments.$inferSelect
export type NewComment = typeof comments.$inferInsert

export type Notification = typeof notifications.$inferSelect
export type NewNotification = typeof notifications.$inferInsert

export type NotificationRecipient =
  typeof notificationsRecipients.$inferSelect

export type NewNotificationRecipient =
  typeof notificationsRecipients.$inferInsert

export * from './auth-schema'
