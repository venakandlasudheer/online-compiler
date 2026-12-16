# Online Compiler (React + Vercel + MySQL)
Write and run C, C++, Java, Python and C# code in the browser, with input, shareable links and rate limiting.

## Setup
1. Database: use a TiDB Cloud (MySQL compatible) cluster. Copy host, port, user and password.
2. Compiler key: sign up free (no card) at https://api.onlinecompiler.io/compilers/api-keys/ , create a key of type "API" and copy it.
3. `cp .env.example .env` and fill it in.
4. `npm install` then `npm run setup` (creates the tables).
5. Push to GitHub, import in Vercel, add the same variables, deploy.

## Test locally
`npx vercel dev --local --yes` starts the frontend and API routes without linking a Vercel account. The local `.env` file must contain valid database credentials and a compiler API key. If the database tables have not been created yet, run `npm run setup` once first. Plain `npm run dev` starts Vite only and does not provide the API routes.
