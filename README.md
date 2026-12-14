# library-api

Backend for a library that lends books and videogames. The frontend is [library-web](https://github.com/KoyFC/library-web). Built with Node, Express and TypeScript, with Supabase as the database.

## What it will do

- Members can browse the catalog, see if an item has copies left, and borrow it.
- Members can see what they have borrowed and return their own items.
- Admins manage the catalog and the stock.
- The catalog can be searched and filtered by type (book or game) and availability.

Right now the only endpoint is `GET /health`.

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

Each folder in `src/` has an alias in `package.json` (`#utils/*`, `#middlewares/*`, `#routes/*`) for easier imports. 

For example, instead of `import { createApp } from "../../utils/create-app.js"`, you can do `import { createApp } from "#utils/create-app.js"`.

This means that `package.json` and `tsconfig.json` must be kept updated. If a new folder is added to `src/`, add it to both files as well.