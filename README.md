# library-api

Backend for a library that lends books and videogames. The frontend is [library-web](https://github.com/KoyFC/library-web). Built with Node, Express and TypeScript, with Supabase as the database.

## What it will do

- Members can browse the catalog, see if an item has copies left, and borrow it.
- Members can see what they have borrowed and return their own items.
- Admins manage the catalog and the stock.
- The catalog can be searched and filtered by type (book or game) and availability.

## Endpoints

| Method | Route | Description |
| --- | --- | --- |
| GET | `/health` | Checks that the API and the database are up |
| GET | `/items` | Lists the catalog. Optional filters: `search`, `type`, `available` |
| GET | `/items/:id` | Gets one item |
| POST | `/items` | Creates an item (201) |
| PUT | `/items/:id` | Replaces an item |
| DELETE | `/items/:id` | Deletes an item (204) |

Filters for `GET /items`:

- `search`: text to look for in the title or the creator, ignoring case.
- `type`: `book` or `game`.
- `available`: `true` to show only items with copies left.

Body for `POST` and `PUT`:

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

Errors come as `{ "message": "..." }`: 400 for invalid data, 404 if the item does not exist.

## Run it

```bash
npm install
cp .env.example .env
npm run dev
```

Put your Supabase session pooler URI in `DATABASE_URI` (Connect > Session pooler).

## Scripts

- `npm run dev`: run with auto-restart
- `npm run check`: type-check
- `npm run build`: compile to `dist/`
- `npm start`: run the compiled code

## Import aliases

Each folder in `src/` has an alias in `package.json` (`#utils/*`, `#middlewares/*`, `#routes/*`, `#contexts/*`) for easier imports. 

For example, instead of `import { createApp } from "../../utils/create-app.js"`, you can do `import { createApp } from "#utils/create-app.js"`.

This means that `package.json` and `tsconfig.json` must be kept updated. If a new folder is added to `src/`, add it to both files as well.