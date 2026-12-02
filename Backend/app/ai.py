"""The only module that contacts OpenAI. History comes from MySQL."""

from fastapi import HTTPException
from openai import APIConnectionError, APIStatusError, APITimeoutError, OpenAI

from .config import settings

INSTRUCTIONS = (
    "You are a helpful, clear, friendly assistant. Continue the conversation using "
    "the supplied history. Answer in the user's language. Be honest when unsure."
)


class ChatService:
    def reply(self, history: list[dict[str, str]]) -> str:
        if not settings.openai_api_key:
            raise HTTPException(
                status_code=503,
                detail="Add OPENAI_API_KEY to Backend/.env and restart the backend.",
            )

        try:
            with OpenAI(
                api_key=settings.openai_api_key, timeout=45, max_retries=0
            ) as client:
                response = client.responses.create(
                    model=settings.openai_model,
                    instructions=INSTRUCTIONS,
                    input=history,
                    store=False,
                    max_output_tokens=2000,
                )
        except APITimeoutError as error:
            raise HTTPException(
                504, "The assistant timed out. Please try again."
            ) from error
        except APIConnectionError as error:
            raise HTTPException(
                502, "Cannot reach the assistant. Please try again."
            ) from error
        except APIStatusError as error:
            # Never return provider responses, credentials, or internal details.
            if error.status_code == 429:
                raise HTTPException(
                    503,
                    "The assistant is busy or API quota is unavailable. Please try later.",
                ) from error
            raise HTTPException(
                502,
                "The assistant could not respond. Check the server's API configuration.",
            ) from error

        answer = response.output_text.strip()
        if not answer or response.status != "completed":
            raise HTTPException(
                502, "The assistant did not finish a reply. Please try again."
            )
        return answer


def get_chat_service():
    return ChatService()
