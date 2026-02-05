import os

os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"

from fastapi import FastAPI

from app.routers import locations, users, photos, people, albums
from fastapi.staticfiles import StaticFiles

from fastapi.middleware.cors import CORSMiddleware
from app.ai import pipeline 

app = FastAPI(
    title="PhotoApp API",
    description="REST API",
    version="0.1.0",
)


os.makedirs("uploads", exist_ok=True)
app.mount("/static", StaticFiles(directory="uploads"), name="static")

app.include_router(photos.router)
app.include_router(users.router)
app.include_router(people.router)
app.include_router(albums.router)
app.include_router(locations.router)


@app.get("/", tags=["Root"])
async def read_root():
    return {"message": "hello world"}

origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,      # Pozwala na zapytania z Frontendu
    allow_credentials=True,     # Pozwala na ciasteczka/tokeny
    allow_methods=["*"],        # Pozwala na wszystkie metody (GET, POST, OPTIONS...)
    allow_headers=["*"],        # !!! KLUCZOWE: Pozwala na nagłówek "Authorization"
)
