"""One MySQL connection per request, closed even when a request fails."""

import pymysql
from pymysql.cursors import DictCursor

from .config import settings


def connect():
    return pymysql.connect(
        host=settings.db_host,
        port=settings.db_port,
        user=settings.db_user,
        password=settings.db_password,
        database=settings.db_name,
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=False,
        connect_timeout=5,
        read_timeout=65,
        write_timeout=10,
    )


def get_database():
    connection = connect()
    try:
        yield connection
    finally:
        # Uncommitted work (including failed AI requests) must never leak.
        connection.rollback()
        connection.close()
