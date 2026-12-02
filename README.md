# Thread — Gal Sapir Chat

A ChatGPT-style application built by **Gal Sapir** with **Python FastAPI**,
**React**, **MySQL 8.4**, and the **OpenAI API**. The interface is named Thread.
The code is intentionally small and organized for reading and explaining.

**GitHub:** https://github.com/galsapir123/gal-sapir-chat

**Assignment:** https://docs.google.com/document/d/1TArA_ISjtBzxMrge4I0zM_s4sFW6eZGMH-A41em8rvs/edit?tab=t.0

## What it does

- Start and continue a conversation, with the entire exchange visible.
- Show user messages on the right and assistant replies on the left.
- Load all earlier messages from MySQL before every OpenAI request.
- Start a new conversation without mixing it with earlier conversations.
- Keep this session's conversations in the sidebar (desktop).
- Save conversation IDs, message roles, content, and timestamps in MySQL.
- Navigate between Home and About, including developer information.
- Handle loading, blank input, server failures, API errors, and retrying a failed turn.
- Display English, Hebrew, emoji, and multiline text without interpreting HTML.

The browser never receives the OpenAI API key. Only the Python backend calls
OpenAI. There is **no fake assistant or fallback reply in the application**.
Automated tests substitute OpenAI to run without spending API credits.

Refreshing starts a fresh browser session, as allowed by the assignment.
Previously saved conversations remain in MySQL; they are not deleted on refresh
or when you choose **New conversation**. Switching Home/About preserves the
current conversation. A new conversation is created in MySQL when its first
message is sent.

## Project structure

The submitted archive contains a root folder named **GalSapir**, with the three
required directories:

| Location | Responsibility |
| --- | --- |
| `Database/` | Readable schema, actual MySQL export, import/export instructions |
| `Backend/app/config.py` | Server-only environment configuration |
| `Backend/app/database.py` | MySQL connections and request cleanup |
| `Backend/app/schemas.py` | Request validation and response types |
| `Backend/app/ai.py` | Server-side OpenAI request and provider error handling |
| `Backend/app/routes.py` | Health, conversation, and message endpoints |
| `Backend/app/main.py` | FastAPI setup and optional built frontend serving |
| `Backend/tests/` | OpenAI adapter tests and real MySQL integration tests |
| `Backend/GalSapirChat.postman_collection.json` | Exported Postman collection |
| `Backend/requirements.txt` | Python runtime dependencies |
| `Frontend/src/App.jsx` | Session state and chat actions |
| `Frontend/src/api.js` | Calls to the Python API |
| `Frontend/src/components/` | Sidebar, conversation, composer, messages, About |
| `Frontend/src/styles.css` | Theme, layouts, and responsive styles |
| `REQUIREMENTS.md` | Assignment compliance checklist |
| `VALIDATION.md` | Verified checks and remaining external setup |

## Quick start with Docker Desktop

This starts MySQL and the complete built application. No local Python, Node, or
MySQL installation is needed if you use Docker Desktop.

1. Open a terminal in the `GalSapir` folder.
2. Copy `Backend/.env.example` to `Backend/.env`.
3. Set `OPENAI_API_KEY` to your OpenAI API key. Set your own `DB_PASSWORD` and
   `MYSQL_ROOT_PASSWORD`. Keep `.env` on your machine only.
4. Start:

```sh
docker compose --env-file Backend/.env up --build -d
```

5. Open **http://127.0.0.1:8000**.

The first startup imports `Database/gal_sapir_chat.sql`. The named volume keeps
conversations between restarts. Only the app is exposed, on the local loopback
interface; MySQL is available to the app inside the Compose network.

```sh
docker compose --env-file Backend/.env logs -f app
docker compose --env-file Backend/.env down
```

Stopping with `down` keeps your database volume. Changing the MySQL passwords
in `.env` after initial creation does not change existing database users; update
the user's password in MySQL too. After changing the API key, run the `up` command
again so the app container receives it.

## Local development in VS Code (Windows)

Install **Python 3.12+**, **Node.js 24+**, and **MySQL 8.4**. Open the `GalSapir`
folder in VS Code.

### 1. MySQL

Import the supplied dump into a new `gal_sapir_chat` database using MySQL
Workbench. Full steps and user permissions are in [Database/README.md](Database/README.md).

### 2. Python backend

Open a PowerShell terminal in `Backend`:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` to set your database credentials and `OPENAI_API_KEY`. The database
name must match the imported database. Then run:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

There is no need to activate the virtual environment or change PowerShell's
execution policy. Leave this terminal running.

### 3. React frontend

Open a second terminal in `Frontend`:

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. Vite forwards `/api` to Python on port 8000, so no
cross-origin setup is needed. Stop both servers with **Ctrl+C**.

On macOS/Linux, create the environment with `python3 -m venv .venv` and use
`.venv/bin/python` instead of `.\.venv\Scripts\python.exe`.

## API and Postman

Interactive API documentation: **http://127.0.0.1:8000/docs**.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check MySQL connectivity and imported schema |
| POST | `/api/conversations` | Create an empty conversation |
| GET | `/api/conversations/{id}` | Read saved messages in order |
| POST | `/api/conversations/{id}/messages` | Generate and save the next turn |

The message body is `{"content": "Hello"}`. The client cannot supply message
roles or conversation history. All SQL inputs are parameterized.

Import `Backend/GalSapirChat.postman_collection.json` in Postman and run its
requests in order. It creates a conversation, introduces a name and favorite
color, checks a follow-up, reads stored messages, starts another conversation,
and checks validation failures. The collection captures IDs automatically.
Requests 3–4 call the real OpenAI API and require the server's key and API quota.
No API key should be pasted into Postman.

## How context and saving work

1. React sends the conversation ID and the new message to FastAPI.
2. FastAPI locks the conversation row, then reads that conversation's messages.
3. The backend sends the full ordered user/assistant history plus the new message
   to OpenAI's Responses API, using a key from its environment.
4. It saves the new user message and completed assistant reply in one transaction.
5. React receives the saved history and displays it.

If OpenAI fails, the turn is not saved and the draft remains available to retry.
Requests to the same conversation are serialized using MySQL row locks.
Conversation size is limited to 50 turns or approximately 100,000 characters of
input history. On reaching a limit, the API asks the user to start a new chat;
it never silently removes earlier messages from the context.

## Tests and formatting

In `Backend`, install test tools into the same virtual environment:

```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m ruff check app tests
python -m ruff format --check app tests
```

Use your virtual environment's Python executable in place of `python` when it is
not activated. The default test run exercises the actual OpenAI SDK with mocked
HTTP responses and skips MySQL tests unless explicitly enabled.

For real MySQL integration tests, create a **separate disposable** database named
`gal_sapir_chat_test`, and give the test user access to create tables, read,
insert, and delete in that database. Never point tests at your normal database.

PowerShell (environment variables override `.env`):

```powershell
$env:RUN_MYSQL_TESTS = "1"
$env:DB_NAME = "gal_sapir_chat_test"
# Also set DB_USER / DB_PASSWORD if using a separate test user.
.\.venv\Scripts\python.exe -m pytest -q
Remove-Item Env:RUN_MYSQL_TESTS, Env:DB_NAME
```

On macOS/Linux:

```sh
RUN_MYSQL_TESTS=1 DB_NAME=gal_sapir_chat_test python -m pytest -q
```

The integration suite refuses database names that do not end in `_test`. It
clears only that dedicated test database's chat tables before each test.

In `Frontend`:

```sh
npm test
npm run format:check
npm run build
```

For a local production build, build the frontend, restart Python without
`--reload`, and open port 8000. FastAPI serves `Frontend/dist` automatically.
The frontend uses hash navigation so Home/About work on the same SPA.

## Configuration and scope

`Backend/.env.example` documents all settings. The default model is
`gpt-4.1-mini`; choose another Responses API model available to your API account
with `OPENAI_MODEL`. A ChatGPT subscription alone is not a server API key.

This is a **local course project** without account authentication. Conversation
UUIDs are unguessable identifiers, not a replacement for authenticated access.
Run it locally as documented. Public multi-user deployment requires access
control, user ownership, rate limiting, and HTTPS. Conversation text is sent to
OpenAI to generate replies and is saved locally in MySQL; avoid using private
data when demonstrating or publishing your database export.

## Submission

Run `python package_submission.py` from the project root. It creates
`GalSapir_Submission.zip` in the parent folder. The script excludes actual `.env`
files, virtual environments, `node_modules`, built files, caches, and Git data.
It keeps `.env.example`, the dependency lockfile, SQL export, source, tests, and
Postman collection. The archive opens to a `GalSapir` folder with `Database`,
`Backend`, and `Frontend`.

Upload that ZIP to the course submission tab yourself. Do not upload your real
API key or virtual environment. See [REQUIREMENTS.md](REQUIREMENTS.md) for the
complete assignment mapping.
