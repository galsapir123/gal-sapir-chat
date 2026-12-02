"""Run from Backend: python -m uvicorn app.main:app --reload."""

import logging
from pathlib import Path

import pymysql
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .routes import router

app = FastAPI(title="Gal Sapir Chat", version="1.0.0")
app.include_router(router)


@app.exception_handler(pymysql.MySQLError)
def database_error(_request: Request, error: pymysql.MySQLError):
    logging.getLogger(__name__).error("MySQL request failed (%s)", type(error).__name__)
    return JSONResponse(
        status_code=503,
        content={
            "detail": "Database unavailable. Check MySQL and the server configuration."
        },
    )


# Vite handles development. A production build is served from the same origin.
frontend_build = Path(__file__).resolve().parents[2] / "Frontend" / "dist"
if frontend_build.is_dir():
    app.mount("/", StaticFiles(directory=frontend_build, html=True), name="frontend")
