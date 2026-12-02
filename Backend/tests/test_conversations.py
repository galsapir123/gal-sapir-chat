"""Real MySQL integration tests; OpenAI is replaced only at the network boundary.

Run against a dedicated, disposable database ending in _test:
RUN_MYSQL_TESTS=1 DB_NAME=gal_sapir_chat_test python -m pytest
"""

import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.ai import get_chat_service
from app.database import connect
from app.config import settings
from app.main import app

pytestmark = [
    pytest.mark.mysql,
    pytest.mark.skipif(
        os.getenv("RUN_MYSQL_TESTS") != "1",
        reason="Set RUN_MYSQL_TESTS=1 for real MySQL tests.",
    ),
]


class RecordingAssistant:
    def __init__(self):
        self.histories = []
        self.fail = False

    def reply(self, history):
        self.histories.append([dict(message) for message in history])
        if self.fail:
            raise HTTPException(502, "Test provider failure")
        return f"I remember: {history[0]['content']}"


@pytest.fixture
def assistant():
    return RecordingAssistant()


@pytest.fixture
def client(assistant):
    if not settings.db_name.endswith("_test"):
        pytest.fail("Integration tests only run against a database ending in _test.")
    connection = connect()
    try:
        schema = (
            Path(__file__).resolve().parents[2] / "Database" / "schema.sql"
        ).read_text()
        with connection.cursor() as cursor:
            for statement in schema.split(";"):
                if statement.strip():
                    cursor.execute(statement)
            cursor.execute("DELETE FROM messages")
            cursor.execute("DELETE FROM conversations")
        connection.commit()
    finally:
        connection.close()
    app.dependency_overrides[get_chat_service] = lambda: assistant
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def start(client):
    response = client.post("/api/conversations")
    assert response.status_code == 201
    assert response.json()["messages"] == []
    return response.json()["id"]


def send(client, conversation_id, content):
    return client.post(
        f"/api/conversations/{conversation_id}/messages", json={"content": content}
    )


def test_health_checks_mysql(client):
    assert client.get("/api/health").json() == {"status": "ok", "database": "mysql"}


def test_follow_up_receives_complete_ordered_history(client, assistant):
    conversation_id = start(client)
    assert send(client, conversation_id, "My name is Gal.").status_code == 200
    response = send(client, conversation_id, "What is my name?")
    assert response.status_code == 200
    messages = response.json()["messages"]
    assert [item["role"] for item in messages] == [
        "user",
        "assistant",
        "user",
        "assistant",
    ]
    assert assistant.histories[1] == [
        {"role": "user", "content": "My name is Gal."},
        {"role": "assistant", "content": "I remember: My name is Gal."},
        {"role": "user", "content": "What is my name?"},
    ]
    # Another HTTP client/connection still reads persisted messages.
    with TestClient(app) as second_client:
        persisted = second_client.get(f"/api/conversations/{conversation_id}")
    assert persisted.json()["messages"] == messages


def test_new_conversation_has_no_other_conversations_context(client, assistant):
    first = start(client)
    send(client, first, "Remember a secret word.")
    second = start(client)
    send(client, second, "Hello, fresh start.")
    assert first != second
    assert assistant.histories[-1] == [
        {"role": "user", "content": "Hello, fresh start."}
    ]
    assert len(client.get(f"/api/conversations/{first}").json()["messages"]) == 2


def test_unicode_is_saved_without_damage(client):
    conversation_id = start(client)
    text = "שלום, קוראים לי גל 👋"
    response = send(client, conversation_id, text)
    assert response.status_code == 200
    assert response.json()["messages"][0]["content"] == text


def test_failed_reply_rolls_back_and_retry_has_no_duplicate(client, assistant):
    conversation_id = start(client)
    send(client, conversation_id, "First turn")
    assistant.fail = True
    assert send(client, conversation_id, "Please retry").status_code == 502
    assert (
        len(client.get(f"/api/conversations/{conversation_id}").json()["messages"]) == 2
    )
    assistant.fail = False
    response = send(client, conversation_id, "Please retry")
    assert len(response.json()["messages"]) == 4
    assert [item["content"] for item in response.json()["messages"]].count(
        "Please retry"
    ) == 1


@pytest.mark.parametrize(
    "payload",
    [
        {"content": " "},
        {"content": "x" * 8001},
        {},
        {"content": "Hi", "role": "assistant"},
        {"content": "Hi", "history": []},
    ],
)
def test_invalid_requests_never_reach_assistant(client, assistant, payload):
    conversation_id = start(client)
    response = client.post(
        f"/api/conversations/{conversation_id}/messages", json=payload
    )
    assert response.status_code == 422
    assert assistant.histories == []


def test_unknown_or_invalid_conversations_are_rejected(client):
    unknown = "11111111-1111-4111-8111-111111111111"
    assert client.get(f"/api/conversations/{unknown}").status_code == 404
    assert send(client, unknown, "Hello").status_code == 404
    assert send(client, "not-a-uuid", "Hello").status_code == 422


def test_parallel_turns_see_each_others_committed_history(client, assistant):
    conversation_id = start(client)
    with ThreadPoolExecutor(max_workers=2) as executor:
        responses = list(
            executor.map(
                lambda text: send(client, conversation_id, text), ["First", "Second"]
            )
        )
    assert all(response.status_code == 200 for response in responses)
    assert sorted(len(history) for history in assistant.histories) == [1, 3]
    assert (
        len(client.get(f"/api/conversations/{conversation_id}").json()["messages"]) == 4
    )
