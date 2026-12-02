# Assignment checklist

Specification: the supplied John Bryce **Full Stack Web Developer Project —
Database | Python | REST API | React | GenAI** document.

The chosen allowed infrastructure is **Python REST API + React SPA**. The Flask
MPA alternative is not needed because these are alternative implementation paths.

| Requirement | Implementation / evidence |
| --- | --- |
| Build a ChatGPT-style site | `Frontend/src/components/ChatPanel.jsx`, `Backend/app/ai.py` |
| Python FastAPI or Flask REST API | `Backend/app/main.py`, `routes.py`; FastAPI |
| React SPA communicating with API | `Frontend/src/App.jsx`, `api.js` |
| MySQL database | `Database/schema.sql`, actual dump `gal_sapir_chat.sql`, `Backend/app/database.py` |
| Start a conversation from Home | Composer creates a conversation on first send |
| User messages and assistant messages on opposite sides | `MessageList.jsx`, `.user-message` and `.assistant-message` in CSS |
| Continue the same conversation in the same context | API loads the full ordered database history for that conversation before every call |
| Keep the whole conversation visible | Scrollable message log displays all messages in the selected conversation |
| Button to start a new conversation | Sidebar **New conversation**; creates independent conversation ID on first send |
| Refresh may start a new chat | React session state resets on refresh; database history remains saved |
| Call OpenAI only from server | Only `Backend/app/ai.py` imports OpenAI; frontend calls `/api` |
| API key in server `.env`, never in client | `Backend/.env.example`, `app/config.py`; `.env` ignored and excluded from ZIP |
| Server `requirements.txt` | `Backend/requirements.txt` with pinned runtime packages |
| About page with system and programmer information | `Frontend/src/components/About.jsx`; Gal Sapir and system stack |
| Main menu navigates Home / About | `Sidebar.jsx`, hash navigation in `App.jsx` |
| Save conversations in database | `conversations` + `messages` tables; atomic inserts for each complete turn |
| Distinguish sender (user / assistant) | `messages.role` ENUM |
| Distinguish conversations with unique ID | `conversations.id` UUID, foreign key `messages.conversation_id` |
| Project code on GitHub | Target repository: `galsapir123/gal-sapir-chat`; publication status in `VALIDATION.md` |
| Repository link in root README | `README.md` contains full target URL |
| Never commit `.env`; list it in `.gitignore` | Root `.gitignore`; no real API key in source or submission |
| Root folder uses student's full English name | Submission folder `GalSapir` |
| `Database` includes proper database export | `Database/gal_sapir_chat.sql`; import/export instructions in `Database/README.md` |
| `Backend` includes server project | Python project, requirements, tests, `.env.example` |
| `Frontend` includes client project | React source, package manifest, npm lockfile, Vite config |
| Export Postman document into server folder | `Backend/GalSapirChat.postman_collection.json` |
| Remove server environment directory from submission | Packaging excludes `.venv`, `venv`, `env`, `__pycache__` |
| Remove client `node_modules` from submission | Packaging excludes `node_modules` and `dist` |
| One ZIP of root folder | `package_submission.py` creates `GalSapir_Submission.zip` |
| Upload ZIP to course site | Requires student access; a manual final submission step |

The document's sample screenshots are illustrative; the assignment explicitly
allows another aesthetic interface that satisfies the behavior. Thread uses a
responsive green and ivory layout with no externally loaded fonts or images.
