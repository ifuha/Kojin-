
import { relations } from 'drizzle-orm'

import {
  users,
  follows,
  posts,
  likes,
  comments,
  notifications,
  notificationsRecipients,
} from './schema'

// ========================================
// Users Relations
// ========================================

export const usersRelations = relations(users, ({ many }) => ({
  // 投稿
  posts: many(posts),

  // フォロー・フォロワー
  following: many(follows, {
    relationName: 'follower',
  }),

  followers: many(follows, {
    relationName: 'followed',
  }),

  // いいね
  likes: many(likes),

  // コメント
  comments: many(comments),

  // 通知
  notifications: many(notifications),

  // 通知受信履歴
  notificationRecipients: many(notificationsRecipients),
}))

// ========================================
// Follows Relations
// ========================================

export const followsRelations = relations(follows, ({ one }) => ({
  // フォローするユーザー
  follower: one(users, {
    fields: [follows.followerId],
    references: [users.userId],
    relationName: 'follower',
  }),

  // フォローされるユーザー
  followed: one(users, {
    fields: [follows.followedId],
    references: [users.userId],
    relationName: 'followed',
  }),
}))

// ========================================
// Posts Relations
// ========================================

export const postsRelations = relations(posts, ({ one, many }) => ({
  // 投稿者
  user: one(users, {
    fields: [posts.userId],
    references: [users.userId],
  }),

  // いいね
  likes: many(likes),

  // コメント
  comments: many(comments),
}))

// ========================================
// Likes Relations
// ========================================

export const likesRelations = relations(likes, ({ one }) => ({
  // 対象の投稿
  post: one(posts, {
    fields: [likes.postId],
    references: [posts.postId],
  }),

  // いいねしたユーザー
  user: one(users, {
    fields: [likes.userId],
    references: [users.userId],
  }),
}))

// ========================================
// Comments Relations
// ========================================

export const commentsRelations = relations(comments, ({ one }) => ({
  // 対象の投稿
  post: one(posts, {
    fields: [comments.postId],
    references: [posts.postId],
  }),

  // コメントしたユーザー
  user: one(users, {
    fields: [comments.userId],
    references: [users.userId],
  }),
}))

// ========================================
// Notifications Relations
// ========================================

export const notificationsRelations = relations(
  notifications,
  ({ one, many }) => ({
    // 通知の作成者・発生元ユーザー
    user: one(users, {
      fields: [notifications.userId],
      references: [users.userId],
    }),

    // 通知の受信者
    recipients: many(notificationsRecipients),
  }),
)

// ========================================
// Notifications Recipients Relations
// ========================================

export const notificationsRecipientsRelations = relations(
  notificationsRecipients,
  ({ one }) => ({
    // 通知
    notification: one(notifications, {
      fields: [notificationsRecipients.notificationId],
      references: [notifications.notificationId],
    }),

    // 受信ユーザー
    user: one(users, {
      fields: [notificationsRecipients.userId],
      references: [users.userId],
    }),
  }),
)
