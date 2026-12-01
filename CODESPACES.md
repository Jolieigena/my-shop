# Run my-shop in GitHub Codespaces

Everything runs in your browser: no installation on your computer.

## 1. Open it

On GitHub: **Code → Codespaces → Create codespace on main**. The codespace builds and starts the whole
system by itself (the first time takes a few minutes). When it is ready, the terminal shows every address
and the sign-in details; run `python3 .devcontainer/addresses.py` to see them again.

## 2. API docs (Swagger)

Open the **Ports** tab, then the globe icon next to port **8080**, and add `/api/docs` to the address.
Use **Authorize** with a token from `POST /auth/login` to try any endpoint.

## 3. Postman

1. In the **Ports** tab, right-click port **8080** → **Port Visibility** → **Public** (Postman runs outside
   your browser, so it cannot use the private address).
2. In Postman, **Import** `postman/my-shop.postman_collection.json` and `.env.postman.json` (download
   both from the codespace's file explorer) and select the environment.
3. Run **1. Sign in first → Sign in** (it signs in with the email and password from `.env`), then any request:
   the token is added automatically, and **Create** remembers the new record's id for Get, Update and Delete.

## Stop or restart

Codespaces stop by themselves when idle; the system starts again when you reopen the codespace.
To restart it by hand: `bash .devcontainer/start.sh`.
