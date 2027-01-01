# library-api

Backend for a library that lends books and videogames. The frontend is [library-web](https://github.com/KoyFC/library-web). Built with Node, Express and TypeScript, with Supabase as the database.

## What it will do

- Members can browse the catalog, see if an item has copies left, and reserve it. An admin hands it over.
- Members can see what they have reserved or borrowed and report that they returned it.
- Admins manage the catalog, the stock and the users.
- The catalog can be searched and filtered by type (book or game) and availability.

## Next steps

- **Forgotten passwords**: nobody can recover one yet, and admins can't reset it.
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
| POST | `/loans` | Reserves an item (201) |
| GET | `/loans/me` | Lists your loans, newest first |
| POST | `/loans/:id/actions` | Does something with a loan, like cancelling your reservation |
| GET | `/loans` | Lists every loan (admin). Optional filters: `user_id`, `status` |
| GET | `/users/me` | Gets your own user |
| POST | `/users/me/password` | Changes your own password (204) |
| GET | `/users` | Lists the users (admin). Optional filters: `search`, `role`. Pages: `limit`, `offset` |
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

`PUT` also takes an optional `expected_total_copies`: the total you saw when you started editing. If it is not the current one, for example because a copy was marked as lost, nothing is saved and it gets 409. Without it, or with `null`, there is no check.

`GET /users` returns one page, ordered by name: `{ "users": [], "total": 48 }`. `search` looks at the name and the email, ignoring case, and `role` is `member` or `admin`. `limit` and `offset` work like in `/items`.

Body for `POST /users`:

```json
{ "email": "ana@example.com", "password": "at-least-8-characters", "name": "Ana", "role": "member" }
```

`role` is `member` or `admin`, and defaults to `member`.

`PATCH /users/:id` takes any of `email`, `name` and `role`, at least one. Other fields are ignored, except `password`, which gets 400. An admin can't change their own role (403).

Only the user can change their password, with `POST /users/me/password`:

```json
{ "current_password": "...", "new_password": "at-least-8-characters", "refresh_token": "..." }
```

A wrong current password gets 400, not 401, so a client doesn't take it for an expired session. The session of `refresh_token` stays open and the others end, although access tokens already issued work until they expire.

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

Any logged-in user can read the catalog and `/users/me`, and change their own password. Members can also reserve items and report their returns. Changing the catalog, listing every loan and the rest of `/users` are for admins only. A missing, invalid or expired token gets 401, and a member trying an admin route gets 403. Access tokens last `JWT_EXPIRES_IN` (15 minutes by default).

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

`DELETE /items/:id` only hides the item: members can't see or borrow it, admins still can see it and restore it, and whoever has it on loan can still return it.

`DELETE /items/:id/permanent` removes a hidden item for good. If copies are on loan or reserved it gets 409, unless you add `?force=true`, which rejects the reservations. Its loans are kept with the item's title and `item_id: null`, and their returns can still be reported and confirmed.

## Loans

Body for `POST /loans`, which reserves an item and sets one copy aside. The borrower is always the logged-in user, admins included:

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
  "status": "on_loan",
  "reason": null,
  "pickup_pending": false,
  "needs_review": false,
  "expires_at": null,
  "status_since": "2026-01-01T10:00:00.000Z",
  "borrowed_at": "2026-01-01T10:00:00.000Z",
  "due_at": "2026-01-15T10:00:00.000Z",
  "returned_at": null,
  "overdue": false
}
```

`GET /loans` also includes `user_name` and `user_email`.

- A loan lasts `LOAN_DAYS` (14 by default). After `due_at` it is `overdue`.
- You can have up to `MAX_ACTIVE_LOANS` items on loan or reserved (3 by default), and one copy of each.
- With an overdue loan you can't borrow more until its return is confirmed, or until you report it if it was not late yet.
- `status` is `reserved`, `on_loan`, `pickup_disputed`, `return_reported`, `return_disputed`, `returned`, `rejected`, `cancelled`, `expired`, `voided` or `lost`. The filter also takes `overdue`, and `on_loan` includes the overdue ones.
- `POST /loans/:id/actions` takes `{ "action": "...", "reason": "..." }`. What you can do depends on the status:

| Action | Who | From | What it does |
|---|---|---|---|
| `cancel` | Who reserved | `reserved` | The copy comes back |
| `hand_over` | Admin | `reserved` | The loan starts now |
| `reject` | Admin, `reason` | `reserved` | The copy comes back and the member sees why |
| `confirm_pickup` | Borrower | `on_loan`, within 3 days | Says they got it |
| `dispute_pickup` | Borrower | `on_loan`, within 3 days | `pickup_disputed`, lateness frozen |
| `keep_loan` | Admin, `reason` | `pickup_disputed` | Back to `on_loan` |
| `void_loan` | Admin | `pickup_disputed` | `voided`, the copy comes back |
| `report_return` | Borrower | `on_loan` | `return_reported`. The copy stays out, lateness frozen |
| `withdraw_report` | Borrower | `return_reported` | Back to `on_loan` |
| `confirm_return` | Admin | `on_loan`, `return_reported`, `return_disputed` | `returned`, dated when it was reported |
| `not_received` | Admin, `reason` | `return_reported` | `return_disputed`, goes to review |
| `not_returned` | Admin, `reason` | `return_disputed` | Back to `on_loan`, lateness counts again |
| `mark_lost` | Admin, `reason` | `on_loan` and the disputed or reported ones | `lost`, one copy less in total |
| `mark_found` | Admin | `lost` | `returned`, the copy comes back |

`POST /loans` gets 409 when there are no copies left or one of these rules doesn't allow it, and 404 if the item doesn't exist or is hidden. An action the status doesn't allow gets 409, and someone else's loan looks like it doesn't exist (404).


## Reservations and returns

These are the rules, and why.

The code can't know who is telling the truth. It only records who did what and when, so that a person can decide.

A reservation is not a separate thing: it is a loan in an earlier state, so `loans` has a `status` and since when. `loan_events` records what happened: what, who, when and why.

Reserving is `POST /loans`. Everything after that goes through `POST /loans/:id/actions`, and a single table in the code says who can do each action and from which status.

### Reserving and handing over

| Rule | Why |
| --- | --- |
| A member reserves, and the loan starts when an admin hands the item over | A physical item does not change hands because someone presses a button |
| The copy is set aside when reserving. An unattended reservation expires after 1 day and gives it back | The member is sure to get it, and copies are not blocked for long |
| Open loans and pending reservations together can't be more than 3 | Nobody can hoard copies |
| The loan period starts at the hand-over | Its days are days with the item in hand |
| A member can cancel a reservation that was not handed over | A mistake should not need an admin |
| After a cancelled or expired reservation, the same person waits to reserve the same item: 15 minutes, 1 hour, 6 hours, then 24 hours. The count covers the last 30 days | Nobody can keep a copy reserved forever |
| Rejecting a reservation needs a reason, which the member sees | A rejection leaves a trace |
| A reservation can be handed over to someone who has since become overdue, and the admin is warned | A person decides |
| A member can answer "I got it" or "I didn't get it" within 3 days. No answer means delivered. An admin keeps the loan, giving a reason, or voids it | A wrong hand-over can be disputed, and silence blocks nothing |

There is no scheduled job: expired reservations are closed just before a request to `/loans` or `/items` reads or uses them, dated when they expired.

### Returning

| Rule | Why |
| --- | --- |
| A return needs both sides: the member reports it and an admin confirms it | If only the admin could record it, a member who returned the item could not show it and would become overdue |
| A report does not put the copy back in the catalog | The member could be lying |
| An admin can't delete a report: they confirm it, or mark "not received" with a reason | Staying silent would be rejecting without a trace |
| A report never expires. After 3 days without an answer, or when the admin disagrees, it goes to review | Neither side wins by waiting |
| A review, including closing it as lost, is done by an admin who is neither the borrower nor the one who disagreed. If there is no such admin, any admin can do it | A second opinion, without cases stuck forever |
| While a report or a "didn't get it" is open, lateness is frozen at its date, and the loan still counts | The admin's delay is not the member's fault |
| Confirmed returns count as returned on the report date. If the review decides it was not returned, lateness counts as usual | A false report does not forgive the delay |
| Nothing is confirmed by time alone | Otherwise reporting and waiting would be enough to keep the item |
| A member can withdraw a report that no admin has answered | A mistake should not need an admin |
| An admin can record a return without a report | It only helps the member, who may have forgotten |

### Lost items and admins

| Rule | Why |
| --- | --- |
| An admin can close a loan as lost, with a reason the member sees. It takes one copy off the total | Otherwise it would stay on loan forever. Blame and replacement are decided outside the web |
| If a lost item appears, an admin marks it as found and the copy comes back | The stock stays right |
| Admins can hand over and confirm their own reservations and returns, and it is recorded | The library has to work with a single admin |
| Only admins can confirm a return or mark something as lost. The API checks it | Hiding a button is not enough |

Digital items will need no hand-over in person. The code only leaves room for actions when an item is handed over, like emailing a secure link. No email is sent yet, because there is no digital content.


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
- `npm test`: run the tests
- `npm run docs:check`: only compare the docs with the routes
- `npm run build`: compile to `dist/`
- `npm start`: run the compiled code

## Import aliases

Each folder in `src/` has an alias in `package.json` (`#utils/*`, `#middlewares/*`, `#routes/*`, `#contexts/*`, `#docs/*`) for easier imports. 

For example, instead of `import { createApp } from "../../utils/create-app.js"`, you can do `import { createApp } from "#utils/create-app.js"`.

If a new folder is added to `src/`, add its alias to `imports` in `package.json`. `tsconfig.json` doesn't need changes, TypeScript reads the aliases from `package.json`.