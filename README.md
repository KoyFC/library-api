# library-api

Backend for a library that lends books and videogames. The frontend is [library-web](https://github.com/KoyFC/library-web). Built with Node, Express and TypeScript, with Supabase as the database.

## What it will do

- Members can browse the catalog, see if an item has copies left, and borrow it.
- Members can see what they have borrowed and return their own items.
- Admins manage the catalog, the stock and the users.
- The catalog can be searched and filtered by type (book or game) and availability.

## Next steps

- **User accounts**: deactivate users while keeping the record of their loans, delete fake accounts that have none, and decide how long personal data is kept (ask someone who knows the data protection law).

## Endpoints

| Method | Route | Description |
| --- | --- | --- |
| GET | `/health` | Checks that the API and the database are up |
| GET | `/docs` | Page to read and try every endpoint |
| GET | `/docs/openapi.json` | The OpenAPI document the page reads |
| POST | `/auth/register` | Creates a member account (201) |
| POST | `/auth/login` | Returns a token, a refresh token and the user |
| POST | `/auth/refresh` | Exchanges a refresh token for new tokens |
| POST | `/auth/logout` | Ends the session (204) |
| GET | `/items` | Lists the catalog. Optional filters: `search`, `type`, `available`, `hidden`. Optional order: `sort`, `order`. Pages: `limit`, `offset` |
| GET | `/items/:id` | Gets one item |
| POST | `/items` | Creates an item (201) |
| PUT | `/items/:id` | Replaces an item |
| DELETE | `/items/:id` | Hides an item (admin, 204) |
| POST | `/items/:id/restore` | Shows a hidden item again (admin) |
| DELETE | `/items/:id/permanent` | Deletes a hidden item for good (admin, 204) |
| POST | `/loans` | Borrows an item (201) |
| GET | `/loans/me` | Lists your loans, newest first |
| POST | `/loans/:id/return` | Returns a loan |
| GET | `/loans` | Lists every loan (admin). Optional filters: `user_id`, `status` |
| GET | `/users/me` | Gets your own user |
| GET | `/users` | Lists the users (admin) |
| GET | `/users/:id` | Gets one user (admin) |
| POST | `/users` | Creates a member or an admin (admin, 201) |
| PATCH | `/users/:id` | Updates the fields you send (admin) |

Filters for `GET /items`:

- `search`: text to look for in the title or the creator, ignoring case.
- `type`: `book` or `game`.
- `available`: `true` to show only items with copies left.
- `hidden`: `true` for only hidden items, `false` for only visible ones. It's ignored for members, who never see hidden items.

Order for `GET /items`:

- `sort`: `title` (default), `creator`, `available` (copies left) or `added` (creation date). Ties are sorted by title.
- `order`: `asc` (default) or `desc`.

`GET /items` returns one page:

- `limit`: items per page, from 1 to 100 (12 by default).
- `offset`: items to skip, from 0 (default) to 1000000.

```json
{ "items": [], "total": 48 }
```

`total` counts every item that matches the filters, so there are more pages if `offset` plus the items received is lower than `total`.

Body for `POST /items` and `PUT /items/:id`:

```json
{
  "type": "book",
  "title": "Dune",
  "creator": "Frank Herbert",
  "description": "optional",
  "total_copies": 3
}
```

`description` is optional. The API calculates `available_copies` (`total_copies` minus the copies on loan) and ignores it if you send it. `PUT` gets 409 if `total_copies` is lower than the copies on loan.

Body for `POST /users`:

```json
{ "email": "ana@example.com", "password": "at-least-8-characters", "name": "Ana", "role": "member" }
```

`role` is `member` or `admin`, and defaults to `member`.

`PATCH /users/:id` takes any of `email`, `password`, `name` and `role`, at least one. Other fields are ignored. An admin can't change their own role (403). Changing a password ends all that user's sessions, although access tokens already issued work until they expire.

No user response includes the password hash.

Errors come as `{ "message": "..." }`: 400 for invalid data, 401 without a valid token or refresh token, 403 without permission, 404 if the item, user or loan does not exist, 409 if the request conflicts with the current data, like an email already registered or an item with no copies left.

## API docs

Open `/docs` (locally, `http://localhost:3000/docs`) to see every endpoint and try it from the browser. It's public, also in production.

For a route that needs a token, log in with `POST /auth/login`, copy `token`, and paste it in **Authorize** without writing `Bearer`. The page forgets it when you reload.

**Execute sends real requests.** In production they change real data, and some can't be undone, like deleting an item permanently or creating a user.

### Documenting a route

The descriptions are TypeScript objects in `src/docs/contexts/`, one file per context. `src/docs/openapi.ts` joins them.

1. Add the route to the file of its context. Express writes `/items/:id` and OpenAPI writes `/items/{id}`.
2. A token is required by default. Add `security: []` to a route that doesn't need one.
3. A new context also needs its paths and schemas in `openapi.ts`.
4. Run `npm run check`. It fails if a route is missing from the docs, or documented but not real.

That check only compares methods and paths. Status codes, filters and permissions have to be kept up to date by hand.

### Updating Swagger UI

The page loads Swagger UI from the jsDelivr CDN, with a fixed version and the hash of each file, so the browser rejects a file that changed. To update it, change the version in `src/docs/swagger-page.ts`, then both `integrity` values, keeping the `sha256-` prefix. Get each hash by running these with the new version in the URL:

```bash
curl -s https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0/swagger-ui.css | openssl dgst -sha256 -binary | base64
curl -s https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0/swagger-ui-bundle.js | openssl dgst -sha256 -binary | base64
```

## Authentication

Every `/items`, `/users` and `/loans` route needs the token from `/auth/login`:

```
Authorization: Bearer <token>
```

Any logged-in user can read the catalog and `/users/me`. Members can also borrow and return their own items. Changing the catalog, listing every loan and the rest of `/users` are for admins only. A missing, invalid or expired token gets 401, and a member trying an admin route gets 403. Access tokens last `JWT_EXPIRES_IN` (15 minutes by default).

Body for `/auth/register` (the password needs 8 to 128 characters):

```json
{ "email": "ana@example.com", "password": "at-least-8-characters", "name": "Ana" }
```

`/auth/login` takes `email` and `password`, and returns `token` (the access token), `refresh_token` and `user`.

### Sessions

The refresh token gets new tokens without typing the password again. Send it to `/auth/refresh` or `/auth/logout`, with no `Authorization` header:

```json
{ "refresh_token": "..." }
```

- A session lasts `REFRESH_TOKEN_DAYS` (7 by default) without being used. Each refresh starts the count again.
- A refresh token works only once. `/auth/refresh` returns a new `token` and `refresh_token`: save both.
- Using an old refresh token closes its session, because someone else may have a copy. In the 10 seconds after a refresh it only gets a 401, so two requests at once don't close it.
- Each login is a separate session, so logging out on one device keeps the others.
- `/auth/logout` doesn't cancel the access token, which works until it expires. The client should delete both.

## Hiding and deleting items

`DELETE /items/:id` only hides the item: members can't see or borrow it, admins still can see it and restore it, and whoever has it on loan can return it.

`DELETE /items/:id/permanent` removes a hidden item for good. If copies are on loan it gets 409, unless you add `?force=true`. Its loans are kept with the item's title and `item_id: null`, and can still be returned.

## Loans

Body for `POST /loans`. The borrower is always the logged-in user, admins included:

```json
{ "item_id": "..." }
```

A loan looks like this:

```json
{
  "id": "...",
  "user_id": "...",
  "item_id": "...",
  "item_title": "Dune",
  "borrowed_at": "2026-01-01T10:00:00.000Z",
  "due_at": "2026-01-15T10:00:00.000Z",
  "returned_at": null,
  "overdue": false
}
```

`GET /loans` also includes `user_name` and `user_email`.

- A loan lasts `LOAN_DAYS` (14 by default). After `due_at` it is `overdue`.
- You can have up to `MAX_ACTIVE_LOANS` items on loan (3 by default), and one copy of each.
- With an overdue loan you can't borrow more until you return it.
- `POST /loans/:id/return` takes no body. Members return their own loans, admins can return anyone's.
- `status` can be `active` (not returned, overdue ones included), `overdue` or `returned`.

`POST /loans` gets 409 when there are no copies left or one of these rules doesn't allow it, and 404 if the item doesn't exist or is hidden. Returning a loan twice gets 409, and someone else's loan looks like it doesn't exist (404).


## CORS

Browsers only let a website read the API's responses if its origin is in `CORS_ORIGINS`. Separate several origins with commas:

```
CORS_ORIGINS=http://localhost:4200,https://library.example.com
```

An origin is only the protocol, host and port, with no slash at the end. The API doesn't start if the variable is missing or has an invalid origin.

CORS only affects browsers, so tools like Bruno work from anywhere. It doesn't replace authentication.

## Run it

```bash
npm install
cp .env.example .env
npm run db:init
npm run admin:create
npm run dev
```

If you already have the database, run `npm run db:init` again to create the new tables. It doesn't delete data.

Before `db:init`, put your Supabase session pooler URI in `DATABASE_URI` (Connect > Session pooler) and set `JWT_SECRET` in `.env`. `CORS_ORIGINS` already allows library-web's development server.

## Scripts

- `npm run dev`: run with auto-restart
- `npm run db:init`: create the tables
- `npm run admin:create`: create an admin, or promote a registered user
- `npm run check`: type-check, and compare the docs with the routes
- `npm run docs:check`: only compare the docs with the routes
- `npm run build`: compile to `dist/`
- `npm start`: run the compiled code

## Import aliases

Each folder in `src/` has an alias in `package.json` (`#utils/*`, `#middlewares/*`, `#routes/*`, `#contexts/*`, `#docs/*`) for easier imports. 

For example, instead of `import { createApp } from "../../utils/create-app.js"`, you can do `import { createApp } from "#utils/create-app.js"`.

If a new folder is added to `src/`, add its alias to `imports` in `package.json`. `tsconfig.json` doesn't need changes, TypeScript reads the aliases from `package.json`.