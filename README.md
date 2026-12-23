# Kojin-

## Google 認証（#277）

ルート直下の `.env` に以下を設定する。

```dotenv
DATABASE_URL=postgresql://kojin:kojin@localhost:15432/kojin
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=<32文字以上のランダムな値>
GOOGLE_CLIENT_ID=<Google OAuth クライアント ID>
GOOGLE_CLIENT_SECRET=<Google OAuth クライアントシークレット>
```

Google OAuth のウェブアプリ用クライアントに
`http://localhost:3000/api/auth/google/callback` を承認済みのリダイレクト URI として登録する。
ローカル PostgreSQL を `pnpm db:up` で起動し、`pnpm db:migrate` を実行してから
`pnpm dev` でアプリを起動する。

- `GET /api/auth/google` をブラウザーで開くと Google のログイン画面に移動する。
- `GET /api/auth/google/callback` は OAuth のコールバックを受け取り、ログイン成功時はホームに戻る。エラー時は `/?auth=error` に戻る。
- `POST /api/auth/logout` を同一オリジンから送るとセッションを終了する。
- 保護する API ではサーバー側の `getCurrentUser(request.headers)` からアプリのユーザー ID を取得できる。

## フォローAPI（#279）

| メソッド | パス | 概要 |
| --- | --- | --- |
| `POST` | `/api/users/{userId}/follow` | フォロー |
| `DELETE` | `/api/users/{userId}/follow` | フォロー解除 |
| `GET` | `/api/users/{userId}/follow-status` | フォロー状況 |
| `GET` | `/api/users/{userId}/followers` | フォロワー一覧 |
| `GET` | `/api/users/{userId}/following` | フォロー中一覧 |

フォロー・フォロー解除は認証必須です。一覧・状況取得は未認証でも利用できます。
