# library-api

Backend for a library that lends books and videogames. The frontend is [library-web](https://github.com/KoyFC/library-web). Built with Node, Express and TypeScript, with Supabase as the database.

## What it will do

- Members can browse the catalog, see if an item has copies left, and borrow it.
- Members can see what they have borrowed and return their own items.
- Admins manage the catalog, the stock and the users.
- The catalog can be searched and filtered by type (book or game) and availability.

## Next steps

In this order:

1. **Refresh token and logout**, so the session doesn't end after an hour. The role keeps being read from the database on each request.
2. **Loans**: members borrow an item if it has copies left, see their loans and return their own. `available_copies` must stay right even when two requests want the last copy.

## Endpoints

| Method | Route | Description |
| --- | --- | --- |
| GET | `/health` | Checks that the API and the database are up |
| POST | `/auth/register` | Creates a member account (201) |
| POST | `/auth/login` | Returns a token and the user |
| GET | `/items` | Lists the catalog. Optional filters: `search`, `type`, `available` |
| GET | `/items/:id` | Gets one item |
| POST | `/items` | Creates an item (201) |
| PUT | `/items/:id` | Replaces an item |
| DELETE | `/items/:id` | Deletes an item (204) |
| GET | `/users/me` | Gets your own user |
| GET | `/users` | Lists the users (admin) |
| GET | `/users/:id` | Gets one user (admin) |
| POST | `/users` | Creates a member or an admin (admin, 201) |
| PATCH | `/users/:id` | Updates the fields you send (admin) |

Filters for `GET /items`:

- `search`: text to look for in the title or the creator, ignoring case.
- `type`: `book` or `game`.
- `available`: `true` to show only items with copies left.

Body for `POST /items` and `PUT /items/:id`:

```json
{
  "type": "book",
  "title": "Dune",
  "creator": "Frank Herbert",
  "description": "optional",
  "total_copies": 3,
  "available_copies": 3
}
```

`description` is optional. `available_copies` is optional too: on `POST` it defaults to `total_copies`, and on `PUT` the current value is kept. It can never be greater than `total_copies`.

Body for `POST /users`:

```json
{ "email": "ana@example.com", "password": "at-least-8-characters", "name": "Ana", "role": "member" }
```

`role` is `member` or `admin`, and defaults to `member`.

`PATCH /users/:id` takes any of `email`, `password`, `name` and `role`, at least one. Other fields are ignored. An admin can't change their own role (403). Changing a password doesn't end that user's sessions: their tokens work until they expire.

No user response includes the password hash.

Errors come as `{ "message": "..." }`: 400 for invalid data, 401 without a valid token, 403 without permission, 404 if the item or user does not exist, 409 if the email is already registered.

## Authentication

Every `/items` and `/users` route needs the token from `/auth/login`:

```
Authorization: Bearer <token>
```

Any logged-in user can read the catalog and `/users/me`. Changing the catalog and the rest of `/users` are for admins only. A missing, invalid or expired token gets 401, and a member trying an admin route gets 403. Tokens last `JWT_EXPIRES_IN` (1 hour by default).

Body for `/auth/register` (the password needs 8 to 128 characters):

```json
{ "email": "ana@example.com", "password": "at-least-8-characters", "name": "Ana" }
```

`/auth/login` takes `email` and `password`.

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

Before `db:init`, put your Supabase session pooler URI in `DATABASE_URI` (Connect > Session pooler) and set `JWT_SECRET` in `.env`. `CORS_ORIGINS` already allows library-web's development server.

## Scripts

- `npm run dev`: run with auto-restart
- `npm run db:init`: create the tables
- `npm run admin:create`: create an admin, or promote a registered user
- `npm run check`: type-check
- `npm run build`: compile to `dist/`
- `npm start`: run the compiled code

## Import aliases

Each folder in `src/` has an alias in `package.json` (`#utils/*`, `#middlewares/*`, `#routes/*`, `#contexts/*`) for easier imports. 

For example, instead of `import { createApp } from "../../utils/create-app.js"`, you can do `import { createApp } from "#utils/create-app.js"`.

This means that `package.json` and `tsconfig.json` must be kept updated. If a new folder is added to `src/`, add it to both files as well.