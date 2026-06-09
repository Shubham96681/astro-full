import pymysql
from pymysql.cursors import DictCursor
from app.core.config import settings

class DatabasePool:
    def __init__(self):
        self.host = settings.MYSQL_HOST
        self.user = settings.MYSQL_USER
        self.password = settings.MYSQL_PASSWORD
        self.database = settings.MYSQL_DATABASE
        self.port = settings.MYSQL_PORT

    def get_connection(self):
        """Create a fresh connection each time to avoid stale connection issues."""
        try:
            conn = pymysql.connect(
                host=self.host,
                user=self.user,
                password=self.password,
                database=self.database,
                port=self.port,
                cursorclass=DictCursor,
                connect_timeout=10
            )
            return conn
        except Exception as e:
            print(f"[ERROR] Database connection failed: {str(e)}")
            raise

db_pool = DatabasePool()