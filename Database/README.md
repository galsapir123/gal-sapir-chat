# Database

The application uses **MySQL 8.4**, not SQLite. `schema.sql` is the readable
schema. `gal_sapir_chat.sql` is the clean MySQL dump for the course submission.
It contains no private conversations. Both describe the same two tables.

| Table | Columns | Purpose |
| --- | --- | --- |
| `conversations` | `id`, `created_at` | One UUID per independent conversation |
| `messages` | `id`, `conversation_id`, `role`, `content`, `created_at` | Messages in insertion order; `role` distinguishes `user` and `assistant` |

The foreign key links every message to a conversation. `(conversation_id, id)`
is indexed for loading complete ordered histories. InnoDB transactions save
the user message and assistant reply together. A conversation row lock prevents
two simultaneous requests from generating replies using the same stale history.
Timestamps are stored by MySQL; the application displays messages in ID order.

## Import using MySQL Workbench

1. Connect to your local MySQL 8.4 server.
2. Create a schema named `gal_sapir_chat` using `utf8mb4`.
3. Choose **Server → Data Import**, then **Import from Self-Contained File**.
4. Select `gal_sapir_chat.sql`, set the default target schema to `gal_sapir_chat`,
   and choose **Start Import**. Import into a new database: the dump recreates tables.
5. Set the backend database credentials in `Backend/.env`.

Or, in a terminal:

```sh
mysql -u root -p -e "CREATE DATABASE gal_sapir_chat CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
mysql -u root -p gal_sapir_chat < Database/gal_sapir_chat.sql
```

In Workbench create a local user with access to this schema, or execute the
following with your own password. Set the matching values in `Backend/.env`:

```sql
CREATE USER 'chat_app'@'localhost' IDENTIFIED BY 'your-own-local-password';
GRANT SELECT, INSERT ON gal_sapir_chat.* TO 'chat_app'@'localhost';
```

## Inspect a conversation

```sql
SELECT c.id AS conversation_id, m.id, m.role, m.content, m.created_at
FROM conversations AS c
JOIN messages AS m ON m.conversation_id = c.id
ORDER BY c.created_at, c.id, m.id;
```

## Export your final database

Stop the backend first. Do not include private messages in a public repository.
Run from the project root:

```sh
mysqldump -u root -p --single-transaction --no-tablespaces --set-gtid-purged=OFF gal_sapir_chat > Database/gal_sapir_chat.sql
```

The supplied export is a tested, empty database. To export only the schema
after you have entered private conversations, add `--no-data`.
