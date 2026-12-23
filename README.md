# Kojin-

## セットアップ

```bash
# .env に DATABASE_URL を設定してください
pnpm install
pnpm db:up
pnpm db:migrate
pnpm dev
```

## フォローAPI

| メソッド | パス | 概要 |
| --- | --- | --- |
| `POST` | `/api/users/{userId}/follow` | フォロー |
| `DELETE` | `/api/users/{userId}/follow` | フォロー解除 |
| `GET` | `/api/users/{userId}/follow-status` | フォロー状況 |
| `GET` | `/api/users/{userId}/followers` | フォロワー一覧 |
| `GET` | `/api/users/{userId}/following` | フォロー中一覧 |

フォロー・フォロー解除は認証必須です。認証機能側で `setAuthProvider()` を呼び、`AuthProvider` を登録してください。一覧・状況取得は未認証でも利用できます。
