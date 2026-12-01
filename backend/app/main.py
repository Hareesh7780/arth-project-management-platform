
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import health


app = FastAPI(
    title="ARTH Project Management API",
    description="Project and task management platform",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


app.include_router(health.router)


@app.get("/")
def root():
    return {
        "message": "Welcome to ARTH Project Management API"
    }
