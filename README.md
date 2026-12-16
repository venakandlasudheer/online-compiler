# Online Compiler (React + Vercel + MySQL)
Write and run C, C++, Java, Python and C# code in the browser, with input, shareable links and rate limiting.

## Setup
1. Database: use a TiDB Cloud (MySQL compatible) cluster. Copy host, port, user and password.
2. Compiler key: sign up free (no card) at https://api.onlinecompiler.io/compilers/api-keys/ , create a key of type "API" and copy it.
3. `cp .env.example .env` and fill it in.
4. `npm install` then `npm run setup` (creates the tables).
5. Push to GitHub, import in Vercel, add the same variables, deploy.

## Test locally
`npm i -g vercel` then `vercel dev` (plain `npm run dev` does not run the API).
