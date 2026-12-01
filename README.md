# my-shop

Backend generated with [HuzaPilot](https://github.com/Huzalabs/huzapilot): an API gateway, sign-in with roles and API keys, and 2 services, each with its own database, ready to run with Docker.

## What is inside

| Part | Language | Database | Models | Instances |
|---|---|---|---|---|
| `api-gateway` (front door: routing, sign-in and API keys) | NestJS | | | 1 |
| `identity` (accounts, roles, sessions, permissions) | FastAPI | SQLite | | 1 |
| `catalog` | NestJS | PostgreSQL | `product`, `category` | 2 |
| `payment` | NestJS | PostgreSQL | `payment`, `refund` | 2 |

Every model has list, detail, create, update and delete routes plus search (`_query`) and grouping (`_aggregate`), for example `/api/catalog/product/`.

## Run it

Needs Docker with Compose v2, bash and Python 3.

```bash
python3 ci/make-env.py   # creates .env with fresh secrets (only the first time)
bash build.sh            # builds and starts every service, then waits until they are healthy
```

| What | Where |
|---|---|
| API gateway | http://localhost:8080 |
| Live API docs | http://localhost:8080/api/docs |
| Admin portal | http://localhost:5173 |

Sign in to the portal with `AUTH_USERNAME` and `AUTH_PASSWORD` from `.env` (the administrator's email address). Never commit `.env`; it holds this system's secrets.

Run the smoke tests against the running system with `bash smoke-test.sh .`

## Try it in the browser

Postman: import `postman/my-shop.postman_collection.json` (sign in first; the token is then added to every request).
GitHub Codespaces: **Code → Codespaces → Create codespace on main** starts the whole system in your browser, with the API docs, the admin portal. See [CODESPACES.md](CODESPACES.md).

## Continuous integration

Every push to `main` builds the whole system and runs its smoke tests on GitHub Actions (`.github/workflows/huzapilot.yml`). CI creates its own `.env` with throw-away secrets from `.env.example`.

## Options enabled

- self-service sign-up
- sign-in by email
- Redis response cache
- password reset by email

## Project settings

`.huzapilot.json` records how this project was generated (services, languages, databases and options).
