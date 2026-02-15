from pathlib import Path
from sqlmodel import SQLModel, create_engine, Session

# Get absolute path to the directory this file is in
BASE_DIR = Path(__file__).resolve().parent
sqlite_file_name = str(BASE_DIR / "database.db")
sqlite_url = f"sqlite:///{sqlite_file_name}"

connect_args = {"check_same_thread": False}
engine = create_engine(sqlite_url, connect_args=connect_args)

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session
