# Validation — 2 December 2026

## Completed checks

| Check | Result |
| --- | --- |
| Python backend tests | **20 passed**: 8 OpenAI adapter cases and 12 real MySQL integration cases |
| Database engine used in integration tests | **MySQL Community Server 8.4.7** |
| Context and persistence | Follow-up receives complete ordered history; saved messages readable through another client/connection |
| Conversation isolation | A new conversation receives only its own history |
| Unicode | Hebrew and emoji survive database round-trip |
| Failed generation | Failed turn rolls back; retry does not add duplicate messages from that failed turn |
| Concurrent requests | Two requests to the same conversation see committed preceding context |
| Invalid requests | Blank/oversized messages, extra fields, client-injected history, unknown/invalid conversation IDs rejected |
| OpenAI integration | Real Python SDK tested with deterministic HTTP responses, including timeout, authentication/rate errors, and incomplete replies |
| Frontend interaction tests | **5 passed** in React Testing Library / jsdom: chat and follow-up, new/reopened thread, retry with preserved draft, duplicate-send prevention, Home/About navigation |
| React production build | Passed with Vite |
| JavaScript/CSS formatting | Prettier check passed |
| Python lint and formatting | Ruff check and format check passed |
| Database export | Generated using **mysqldump 8.4.7**, restored successfully into a separate empty MySQL database |
| Postman collection | Ten ordered requests with assertions; JSON parsed and scripts syntax-checked |
| Compose / GitHub Actions configuration | YAML parsed successfully |
| Submission archive | Checked for expected root/directories/files and excluded installs, caches, real `.env`, and Git data |

Only the OpenAI network boundary is substituted during automated conversation
tests. The integration tests use a real MySQL server, real SQL, FastAPI routes,
validation, and transactions. The application itself contains no mock AI mode.

## External setup still required

- Add your own `OPENAI_API_KEY` and MySQL credentials to `Backend/.env` locally.
  No real API key was supplied, so a live, billable OpenAI request was not made.
- Docker Compose configuration is included, but Docker is not installed in the
  build environment, so the complete container build was not executed here.
- UI workflows were tested in jsdom, not visually inspected in a real browser.
- GitHub repository: `https://github.com/galsapir123/gal-sapir-chat`.
  The project is published with its source, tests, database export, Postman
  collection, and CI workflow.
- Upload the finished ZIP to the course submission tab using your student account.

The assignment's refresh behavior explicitly allows starting a new conversation.
The database still retains past messages even though the refreshed browser
session does not list them.
