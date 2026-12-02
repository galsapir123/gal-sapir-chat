"""Conversation endpoints. SQL parameters are always passed separately."""

from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException

from .ai import ChatService, get_chat_service
from .database import get_database
from .schemas import Conversation, SendMessage

router = APIRouter(prefix="/api")


def read_conversation(connection, conversation_id: str):
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT id, created_at FROM conversations WHERE id = %s",
            (conversation_id,),
        )
        conversation = cursor.fetchone()
        if conversation is None:
            raise HTTPException(404, "Conversation not found.")
        cursor.execute(
            "SELECT id, role, content, created_at FROM messages "
            "WHERE conversation_id = %s ORDER BY id",
            (conversation_id,),
        )
        conversation["messages"] = cursor.fetchall()
        return conversation


@router.get("/health")
def health(connection=Depends(get_database)):
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1 FROM conversations LIMIT 1")
    return {"status": "ok", "database": "mysql"}


@router.post("/conversations", response_model=Conversation, status_code=201)
def create_conversation(connection=Depends(get_database)):
    conversation_id = str(uuid4())
    with connection.cursor() as cursor:
        cursor.execute("INSERT INTO conversations (id) VALUES (%s)", (conversation_id,))
    connection.commit()
    return read_conversation(connection, conversation_id)


@router.get("/conversations/{conversation_id}", response_model=Conversation)
def get_conversation(conversation_id: UUID, connection=Depends(get_database)):
    return read_conversation(connection, str(conversation_id))


@router.post("/conversations/{conversation_id}/messages", response_model=Conversation)
def send_message(
    conversation_id: UUID,
    message: SendMessage,
    connection=Depends(get_database),
    assistant: ChatService = Depends(get_chat_service),
):
    conversation_id = str(conversation_id)
    with connection.cursor() as cursor:
        # Serialize replies to the same conversation, including across server workers.
        cursor.execute(
            "SELECT id FROM conversations WHERE id = %s FOR UPDATE",
            (conversation_id,),
        )
        if cursor.fetchone() is None:
            raise HTTPException(404, "Conversation not found.")

        cursor.execute(
            "SELECT role, content FROM messages WHERE conversation_id = %s ORDER BY id",
            (conversation_id,),
        )
        history = list(cursor.fetchall())
        # A visible limit is preferable to silently discarding earlier context.
        if (
            len(history) >= 100
            or sum(len(item["content"]) for item in history) + len(message.content)
            > 100000
        ):
            raise HTTPException(
                409, "This conversation is full. Please start a new chat."
            )
        history.append({"role": "user", "content": message.content})
        answer = assistant.reply(history)

        # Save the complete turn together. On failure the dependency rolls back.
        cursor.executemany(
            "INSERT INTO messages (conversation_id, role, content) VALUES (%s, %s, %s)",
            [
                (conversation_id, "user", message.content),
                (conversation_id, "assistant", answer),
            ],
        )
    connection.commit()
    return read_conversation(connection, conversation_id)
