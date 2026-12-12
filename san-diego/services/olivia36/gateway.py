import hmac
import os
import threading
import time
from collections import defaultdict, deque
from typing import Literal

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from .chat_engine import generate

SITE = "o7digitalgroup"
VERSION = "3.6.0"
WINDOW_SECONDS = 60
limits = defaultdict(deque)
active = set()
lock = threading.Lock()
app = FastAPI(title="o7 Digital Group Olivia", version=VERSION, docs_url=None, redoc_url=None, openapi_url=None)


class Message(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1600)


class Chat(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str = Field(min_length=1, max_length=1600)
    language: Literal["fr", "en", "es"]
    history: list[Message] = Field(default_factory=list, max_length=12)
    session_id: str = Field(pattern=r"^[0-9a-f]{32}$")
    client_hash: str = Field(pattern=r"^[0-9a-f]{64}$")
    consent: Literal[True]


def reserve(body):
    now = time.monotonic()
    caps = (("global", 40), ("session:" + body.session_id, 8), ("visitor:" + body.client_hash, 16))
    with lock:
        for key in list(limits):
            while limits[key] and limits[key][0] <= now - WINDOW_SECONDS:
                limits[key].popleft()
            if not limits[key]:
                del limits[key]
        if body.session_id in active or len(active) >= 3 or any(len(limits.get(key, ())) >= cap for key, cap in caps):
            raise HTTPException(429, "Please wait before sending another message")
        for key, _ in caps:
            limits[key].append(now)
        active.add(body.session_id)


@app.get("/health")
def health():
    return {
        "status": "ok", "site": SITE, "version": VERSION,
        "provider_configured": bool(os.getenv("OPENAI_API_KEY") and os.getenv("OLIVIA_WIDGET_GATEWAY_KEY")),
    }


@app.post("/chat")
def chat(body: Chat, authorization: str | None = Header(None)):
    key = os.getenv("OLIVIA_WIDGET_GATEWAY_KEY", "")
    if not key or not hmac.compare_digest((authorization or "").encode(), ("Bearer " + key).encode()):
        raise HTTPException(401, "Authentication required")
    if not body.message.strip():
        raise HTTPException(422, "Message required")
    reserve(body)
    try:
        prompt = f"Website interface locale (fallback only): {body.language}.\nVisitor message:\n{body.message}"
        reply, _, _, _ = generate("BALANCED", prompt, body.history, [])
        return {"reply": reply, "clientCode": SITE, "version": VERSION}
    finally:
        with lock:
            active.discard(body.session_id)
