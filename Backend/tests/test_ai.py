"""Exercise the real OpenAI SDK against a local, deterministic HTTP transport."""

import json
from dataclasses import replace

import httpx
import pytest
from fastapi import HTTPException
from openai import OpenAI

from app import ai


def configure_sdk(monkeypatch, handler):
    monkeypatch.setattr(
        ai, "settings", replace(ai.settings, openai_api_key="test-not-a-real-key")
    )
    monkeypatch.setattr(
        ai,
        "OpenAI",
        lambda **kwargs: OpenAI(
            **kwargs, http_client=httpx.Client(transport=httpx.MockTransport(handler))
        ),
    )


def response_body(text="Hello!", status="completed"):
    return {
        "id": "resp_test",
        "object": "response",
        "created_at": 1,
        "model": "gpt-4.1-mini",
        "status": status,
        "output": [
            {
                "type": "message",
                "id": "msg_test",
                "role": "assistant",
                "status": "completed",
                "content": [{"type": "output_text", "text": text, "annotations": []}],
            }
        ],
    }


def test_sends_full_history_from_server(monkeypatch):
    captured = []

    def handler(request):
        captured.append(json.loads(request.content))
        return httpx.Response(200, json=response_body("Your name is Gal."))

    configure_sdk(monkeypatch, handler)
    history = [
        {"role": "user", "content": "My name is Gal."},
        {"role": "assistant", "content": "Nice to meet you."},
        {"role": "user", "content": "What is my name?"},
    ]
    assert ai.ChatService().reply(history) == "Your name is Gal."
    assert captured[0]["input"] == history
    assert captured[0]["store"] is False
    assert captured[0]["instructions"] == ai.INSTRUCTIONS


def test_missing_key_is_a_clear_configuration_error(monkeypatch):
    monkeypatch.setattr(ai, "settings", replace(ai.settings, openai_api_key=""))
    with pytest.raises(HTTPException) as caught:
        ai.ChatService().reply([{"role": "user", "content": "Hello"}])
    assert caught.value.status_code == 503
    assert "Backend/.env" in caught.value.detail


@pytest.mark.parametrize("upstream,expected", [(401, 502), (429, 503), (500, 502)])
def test_provider_errors_do_not_leak_details(monkeypatch, upstream, expected):
    configure_sdk(
        monkeypatch,
        lambda request: httpx.Response(
            upstream, json={"error": {"message": "PRIVATE PROVIDER DETAIL"}}
        ),
    )
    with pytest.raises(HTTPException) as caught:
        ai.ChatService().reply([{"role": "user", "content": "Hello"}])
    assert caught.value.status_code == expected
    assert "PRIVATE" not in caught.value.detail


def test_timeout_is_reported_without_a_fake_reply(monkeypatch):
    def timeout(request):
        raise httpx.ReadTimeout("test timeout", request=request)

    configure_sdk(monkeypatch, timeout)
    with pytest.raises(HTTPException) as caught:
        ai.ChatService().reply([{"role": "user", "content": "Hello"}])
    assert caught.value.status_code == 504


@pytest.mark.parametrize("text,status", [("", "completed"), ("Partial", "incomplete")])
def test_empty_or_incomplete_replies_are_rejected(monkeypatch, text, status):
    configure_sdk(
        monkeypatch,
        lambda request: httpx.Response(200, json=response_body(text, status)),
    )
    with pytest.raises(HTTPException) as caught:
        ai.ChatService().reply([{"role": "user", "content": "Hello"}])
    assert caught.value.status_code == 502
