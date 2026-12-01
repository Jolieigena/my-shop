"""Connected accounts (--connect=github,gitlab): link a signed-in account to GitHub and/or GitLab.

The browser never sees a provider token. The identity service runs the OAuth exchange, keeps the
tokens encrypted at rest (AES-256-GCM, key from CONNECTIONS_KEY, bound to the account and
provider), refreshes short-lived ones (GitLab) when a service asks for them, and hands them only
to internal services acting for that same signed-in account.
"""

import base64
import hashlib
import json
import logging
import os
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

SCHEMA = """
CREATE TABLE IF NOT EXISTS connection_states(digest TEXT PRIMARY KEY,account_id TEXT NOT NULL REFERENCES accounts(id),provider TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS signin_states(digest TEXT PRIMARY KEY,provider TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS connections(account_id TEXT NOT NULL REFERENCES accounts(id),provider TEXT NOT NULL,login TEXT NOT NULL,external_id TEXT NOT NULL,scopes TEXT NOT NULL,token TEXT NOT NULL,connected_at INTEGER NOT NULL,PRIMARY KEY(account_id,provider));
"""
# Added for providers with expiring tokens; existing databases are upgraded in place.
EXTRA_COLUMNS = {"refresh": "TEXT", "expires_at": "INTEGER", "instance": "TEXT"}
STATE_SECONDS = 600
REFRESH_MARGIN = 120  # renew a token this many seconds before it expires
USER_AGENT = "huzapilot-identity"


def http(method, url, headers=None, data=None, auth=None):
    """Small JSON-over-HTTP helper (standard library only). Returns (status, parsed JSON or {})."""
    headers = dict(headers or {})
    if auth:
        headers["Authorization"] = "Basic " + base64.b64encode(f"{auth[0]}:{auth[1]}".encode()).decode()
    body = None
    if isinstance(data, dict):
        if headers.get("Content-Type") == "application/json":
            body = json.dumps(data).encode()
        else:
            headers.setdefault("Content-Type", "application/x-www-form-urlencoded")
            body = urllib.parse.urlencode(data).encode()
    request = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            raw = response.read()
            return response.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as error:
        raw = error.read()
        try:
            return error.code, json.loads(raw) if raw else {}
        except ValueError:
            return error.code, {}


class Provider:
    """One OAuth provider. Subclasses supply the endpoints; the registry does the safety work."""

    name = ""
    label = ""
    default_scopes = ""

    def __init__(self, registry):
        self.registry = registry
        prefix = self.name.upper() + "_"
        self.client_id = os.getenv(prefix + "CLIENT_ID", "").strip()
        self.client_secret = os.getenv(prefix + "CLIENT_SECRET", "").strip()
        self.callback_url = os.getenv(prefix + "CALLBACK_URL", "").strip()
        self.scopes = os.getenv(prefix + "SCOPES", self.default_scopes).strip() or self.default_scopes
        if not self.configured:
            logging.warning(
                "CONNECT includes %s but %sCLIENT_ID, %sCLIENT_SECRET or %sCALLBACK_URL is missing; "
                "people cannot connect %s until they are set", self.name, prefix, prefix, prefix, self.label
            )

    @property
    def configured(self):
        return bool(self.client_id and self.client_secret and self.callback_url)

    def call(self, *args, **kwargs):
        return self.registry.http(*args, **kwargs)

    # Subclasses: authorize_url(state), exchange(code), profile(token), refresh(token), revoke(token)
    def refresh(self, refresh_token):
        return None

    def describe(self):
        return {}


class GitHub(Provider):
    # "workflow" lets services push CI workflow files (.github/workflows); GitHub refuses them otherwise.
    name, label, default_scopes = "github", "GitHub", "repo workflow"
    AUTHORIZE = "https://github.com/login/oauth/authorize"
    TOKEN = "https://github.com/login/oauth/access_token"
    API = "https://api.github.com"

    def api_headers(self, token):
        headers = {"Accept": "application/vnd.github+json", "User-Agent": USER_AGENT, "X-GitHub-Api-Version": "2022-11-28"}
        if token:
            headers["Authorization"] = "Bearer " + token
        return headers

    def authorize_url(self, state):
        return self.AUTHORIZE + "?" + urllib.parse.urlencode({
            "client_id": self.client_id, "redirect_uri": self.callback_url,
            "scope": self.scopes, "state": state, "allow_signup": "true"})

    def exchange(self, code):
        status, grant = self.call("POST", self.TOKEN, headers={"Accept": "application/json", "User-Agent": USER_AGENT},
                                  data={"client_id": self.client_id, "client_secret": self.client_secret,
                                        "code": code, "redirect_uri": self.callback_url})
        return grant if status == 200 and grant.get("access_token") else None

    def refresh(self, refresh_token):
        # Only used when the OAuth App has "Expire user access tokens" on (GitHub's default for new
        # apps): access tokens then last 8 hours and come with a refresh token.
        status, grant = self.call("POST", self.TOKEN, headers={"Accept": "application/json", "User-Agent": USER_AGENT},
                                  data={"client_id": self.client_id, "client_secret": self.client_secret,
                                        "grant_type": "refresh_token", "refresh_token": refresh_token})
        return grant if status == 200 and grant.get("access_token") else None

    def profile(self, token):
        status, user = self.call("GET", self.API + "/user", headers=self.api_headers(token))
        return (str(user["login"]), str(user.get("id", ""))) if status == 200 and user.get("login") else None

    def verified_email(self, token):
        """The primary, verified email address (needs the user:email scope), or None."""
        status, emails = self.call("GET", self.API + "/user/emails", headers=self.api_headers(token))
        if status != 200 or not isinstance(emails, list):
            return None
        for entry in emails:
            if isinstance(entry, dict) and entry.get("primary") and entry.get("verified") and entry.get("email"):
                return str(entry["email"])
        return None

    def revoke(self, token):
        self.call("DELETE", f"{self.API}/applications/{self.client_id}/grant",
                  headers={**self.api_headers(None), "Content-Type": "application/json"},
                  data={"access_token": token}, auth=(self.client_id, self.client_secret))


class GitLab(Provider):
    """gitlab.com or one self-hosted GitLab (GITLAB_URL). Access tokens expire, so they are refreshed."""

    name, label, default_scopes = "gitlab", "GitLab", "api"

    def __init__(self, registry):
        url = os.getenv("GITLAB_URL", "https://gitlab.com").strip().rstrip("/") or "https://gitlab.com"
        if not url.startswith(("https://", "http://")):
            raise ValueError("GITLAB_URL must start with https:// (or http:// for a test server)")
        if url.startswith("http://"):
            logging.warning("GITLAB_URL uses plain http; tokens would travel unencrypted to %s", url)
        self.url = url
        super().__init__(registry)

    def describe(self):
        return {"url": self.url}

    def token_request(self, data):
        status, grant = self.call("POST", self.url + "/oauth/token", headers={"Accept": "application/json", "User-Agent": USER_AGENT},
                                  data={"client_id": self.client_id, "client_secret": self.client_secret,
                                        "redirect_uri": self.callback_url, **data})
        return grant if status == 200 and grant.get("access_token") else None

    def authorize_url(self, state):
        return self.url + "/oauth/authorize?" + urllib.parse.urlencode({
            "client_id": self.client_id, "redirect_uri": self.callback_url, "response_type": "code",
            "scope": self.scopes, "state": state})

    def exchange(self, code):
        return self.token_request({"grant_type": "authorization_code", "code": code})

    def refresh(self, refresh_token):
        return self.token_request({"grant_type": "refresh_token", "refresh_token": refresh_token})

    def profile(self, token):
        status, user = self.call("GET", self.url + "/api/v4/user",
                                 headers={"Authorization": "Bearer " + token, "Accept": "application/json", "User-Agent": USER_AGENT})
        return (str(user["username"]), str(user.get("id", ""))) if status == 200 and user.get("username") else None

    def verified_email(self, token):
        """GitLab only shows the signed-in user's primary email, which GitLab has confirmed."""
        status, user = self.call("GET", self.url + "/api/v4/user",
                                 headers={"Authorization": "Bearer " + token, "Accept": "application/json", "User-Agent": USER_AGENT})
        return str(user["email"]) if status == 200 and user.get("email") and user.get("confirmed_at", True) else None

    def revoke(self, token):
        self.call("POST", self.url + "/oauth/revoke", headers={"User-Agent": USER_AGENT},
                  data={"client_id": self.client_id, "client_secret": self.client_secret, "token": token})


PROVIDERS = {"github": GitHub, "gitlab": GitLab}


class Connections:
    """All enabled providers. Shared: encryption, single-use state, account binding, refresh."""

    def __init__(self, db, error, names, http_call=None, now=time.time, signin=False):
        self.db, self.Error, self.http, self.now = db, error, http_call or http, now
        key = os.getenv("CONNECTIONS_KEY", "").strip()
        try:
            raw_key = bytes.fromhex(key)
        except ValueError:
            raw_key = b""
        if len(raw_key) != 32:
            raise ValueError("CONNECT needs CONNECTIONS_KEY: 64 hexadecimal characters (32 random bytes)")
        self.aead = AESGCM(raw_key)
        self.db.executescript(SCHEMA)
        existing = {r["name"] for r in self.db.execute("PRAGMA table_info(connections)")}
        for column, kind in EXTRA_COLUMNS.items():
            if column not in existing:
                self.db.execute(f"ALTER TABLE connections ADD COLUMN {column} {kind}")
        self.providers = {name: PROVIDERS[name](self) for name in names}
        self.signin = signin
        github = self.providers.get("github")
        if signin and github and "user:email" not in github.scopes.split():
            # Signing in needs the person's verified email address, which GitHub only shares with this scope.
            github.scopes = (github.scopes + " user:email").strip()

    # ---------------------------------------------------------------- encryption
    def seal(self, account_id, provider, value, kind="token"):
        nonce = secrets.token_bytes(12)
        sealed = self.aead.encrypt(nonce, value.encode(), f"{account_id}|{provider}|{kind}".encode())
        return base64.b64encode(nonce + sealed).decode()

    def open(self, account_id, provider, value, kind="token"):
        raw = base64.b64decode(value)
        return self.aead.decrypt(raw[:12], raw[12:], f"{account_id}|{provider}|{kind}".encode()).decode()

    # ---------------------------------------------------------------- helpers
    def provider(self, name):
        if name not in self.providers:
            raise self.Error(404, "Not found")
        return self.providers[name]

    def configured(self, name):
        p = self.provider(name)
        if not p.configured:
            raise self.Error(503, f"{p.label} connection is not configured on this system")
        return p

    def row(self, account_id, name):
        return self.db.execute("SELECT * FROM connections WHERE account_id=? AND provider=?", (account_id, name)).fetchone()

    def expiry(self, grant):
        try:
            seconds = int(grant.get("expires_in") or 0)
        except (TypeError, ValueError):
            seconds = 0
        return int(self.now()) + seconds if seconds > 0 else None

    # ---------------------------------------------------------------- routes
    def status(self, account_id):
        result = {}
        for name, p in self.providers.items():
            row = self.row(account_id, name)
            entry = {"configured": p.configured, "connected": bool(row), **p.describe()}
            if row:
                entry.update(login=row["login"], scopes=row["scopes"], connected_at=row["connected_at"])
            result[name] = entry
        return result

    def start(self, account_id, name):
        p = self.configured(name)
        now = int(self.now())
        self.db.execute("DELETE FROM connection_states WHERE expires_at<=? OR (account_id=? AND provider=?)", (now, account_id, name))
        state = secrets.token_urlsafe(32)
        self.db.execute("INSERT INTO connection_states VALUES(?,?,?,?)",
                        (hashlib.sha256(state.encode()).hexdigest(), account_id, name, now + STATE_SECONDS))
        return {"authorize_url": p.authorize_url(state), "expires_in": STATE_SECONDS}

    def complete(self, account_id, name, code, state):
        p = self.configured(name)
        if not isinstance(code, str) or not code or len(code) > 512 or not isinstance(state, str) or len(state) > 256:
            raise self.Error(400, f"A {p.label} code and state are required")
        digest = hashlib.sha256(state.encode()).hexdigest()
        row = self.db.execute("SELECT account_id,provider,expires_at FROM connection_states WHERE digest=?", (digest,)).fetchone()
        # Single use: the state is gone whatever happens next, even if a later step fails and the request rolls back.
        self.db.execute("DELETE FROM connection_states WHERE digest=?", (digest,))
        self.db.commit()
        if not row or row["account_id"] != account_id or row["provider"] != name or row["expires_at"] <= self.now():
            raise self.Error(400, f"This {p.label} sign-in link is invalid or has expired. Please try again.")
        grant = p.exchange(code)
        if not grant:
            logging.warning("%s code exchange failed", p.label)
            raise self.Error(502, f"{p.label} did not accept the sign-in. Please try again.")
        who = p.profile(grant["access_token"])
        if not who:
            raise self.Error(502, f"Could not read your {p.label} account. Please try again.")
        self.link(account_id, name, who, grant)
        return self.status(account_id)

    def link(self, account_id, name, who, grant):
        """Store (or replace) the account's connection: who it is on the provider and its sealed tokens."""
        p = self.provider(name)
        refresh = grant.get("refresh_token")
        self.db.execute(
            "INSERT OR REPLACE INTO connections(account_id,provider,login,external_id,scopes,token,connected_at,refresh,expires_at,instance) VALUES(?,?,?,?,?,?,?,?,?,?)",
            (account_id, name, who[0], who[1], str(grant.get("scope", "")),
             self.seal(account_id, name, grant["access_token"]), int(self.now()),
             self.seal(account_id, name, refresh, "refresh") if refresh else None,
             self.expiry(grant), p.describe().get("url")))

    # ---------------------------------------------------------------- sign in with a provider
    def signin_start(self, name):
        """A provider sign-in link for someone who is not signed in yet (same callback URL as connecting)."""
        p = self.configured(name)
        now = int(self.now())
        self.db.execute("DELETE FROM signin_states WHERE expires_at<=?", (now,))
        state = secrets.token_urlsafe(32)
        self.db.execute("INSERT INTO signin_states VALUES(?,?,?)", (hashlib.sha256(state.encode()).hexdigest(), name, now + STATE_SECONDS))
        return {"authorize_url": p.authorize_url(state), "state": state, "expires_in": STATE_SECONDS}

    def signin_finish(self, name, code, state):
        """Check the single-use state, exchange the code and say who the person is on the provider."""
        p = self.configured(name)
        if not isinstance(code, str) or not code or len(code) > 512 or not isinstance(state, str) or len(state) > 256:
            raise self.Error(400, f"A {p.label} code and state are required")
        digest = hashlib.sha256(state.encode()).hexdigest()
        row = self.db.execute("SELECT provider,expires_at FROM signin_states WHERE digest=?", (digest,)).fetchone()
        # Single use, as for connecting: committed now so a failed exchange cannot be retried with it.
        self.db.execute("DELETE FROM signin_states WHERE digest=?", (digest,))
        self.db.commit()
        if not row or row["provider"] != name or row["expires_at"] <= self.now():
            raise self.Error(400, f"This {p.label} sign-in link is invalid or has expired. Please try again.")
        grant = p.exchange(code)
        if not grant:
            logging.warning("%s code exchange failed", p.label)
            raise self.Error(502, f"{p.label} did not accept the sign-in. Please try again.")
        who = p.profile(grant["access_token"])
        if not who or not who[1]:
            raise self.Error(502, f"Could not read your {p.label} account. Please try again.")
        return {"who": who, "grant": grant, "email": p.verified_email(grant["access_token"]), "label": p.label}

    def account_for(self, name, external_id):
        """The account here linked to this provider account (same GitLab server for GitLab), or None."""
        instance = self.provider(name).describe().get("url") or ""
        row = self.db.execute(
            "SELECT account_id FROM connections WHERE provider=? AND external_id=? AND COALESCE(instance,'')=?",
            (name, external_id, instance)).fetchone()
        return row["account_id"] if row else None

    def disconnect(self, account_id, name):
        p = self.provider(name)
        row = self.row(account_id, name)
        self.db.execute("DELETE FROM connections WHERE account_id=? AND provider=?", (account_id, name))
        if row and p.configured:
            try:  # Best effort: also revoke on the provider's side.
                p.revoke(self.open(account_id, name, row["token"]))
            except Exception:
                logging.warning("Could not revoke the %s grant; it was removed here", p.label)
        return self.status(account_id)

    def token(self, account_id, name):
        """The account's provider token, refreshed if it is about to expire (internal services only)."""
        p = self.provider(name)
        row = self.row(account_id, name)
        if not row:
            raise self.Error(404, f"This account has not connected {p.label}")
        access = self.open(account_id, name, row["token"])
        if row["expires_at"] and row["expires_at"] - REFRESH_MARGIN <= self.now():
            grant = p.refresh(self.open(account_id, name, row["refresh"], "refresh")) if row["refresh"] and p.configured else None
            if not grant:
                raise self.Error(409, f"Your {p.label} connection has expired. Please connect {p.label} again.")
            access = grant["access_token"]
            refresh = grant.get("refresh_token")  # GitLab rotates refresh tokens
            self.db.execute(
                "UPDATE connections SET token=?,refresh=COALESCE(?,refresh),expires_at=? WHERE account_id=? AND provider=?",
                (self.seal(account_id, name, access), self.seal(account_id, name, refresh, "refresh") if refresh else None,
                 self.expiry(grant), account_id, name))
        result = {"provider": name, "login": row["login"], "scopes": row["scopes"], "access_token": access}
        if row["instance"]:
            result["url"] = row["instance"]
        return result
