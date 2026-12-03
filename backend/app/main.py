
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import health, auth, projects, tasks
from app.api.routes import members

app = FastAPI(
    title="ARTH Project Management API",
    description="Project and task management platform",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://arth-project-management-platform-pink.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# API routes
app.include_router(health.router)
app.include_router(auth.router, prefix="/api/v1")
app.include_router(projects.router, prefix="/api/v1")
app.include_router(tasks.router, prefix="/api/v1")
app.include_router(members.router, prefix="/api/v1")


@app.get("/")
def root():
    return {
        "message": "Welcome to ARTH Project Management API"
    }
