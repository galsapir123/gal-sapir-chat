"""Public request and response shapes, also shown in /docs."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SendMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")
    content: str = Field(min_length=1, max_length=8000)

    @field_validator("content")
    @classmethod
    def trim_content(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Please enter a message.")
        return value


class Message(BaseModel):
    id: int
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class Conversation(BaseModel):
    id: UUID
    created_at: datetime
    messages: list[Message]
