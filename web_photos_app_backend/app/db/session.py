from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker

DATABASE_URL = "postgresql+asyncpg://postgres:pass@localhost:5432/postgres"

engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    pool_size=40,        
    max_overflow=20,     
    pool_timeout=60,     
    pool_recycle=1800,   
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    expire_on_commit=False,
)