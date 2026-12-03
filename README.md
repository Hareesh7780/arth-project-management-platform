
# ARTH – Project Management Platform

**A full-stack project management application built with React, FastAPI, PostgreSQL and PBAC.**

## 🚀 Live Demo

- **Frontend:** https://arth-project-management-platform-pink.vercel.app/
- **Backend API:** https://arth-backend-jc7u.onrender.com
- **API Documentation (Swagger):** https://arth-backend-jc7u.onrender.com/docs
- **GitHub Repository:** https://github.com/Hareesh7780/arth-project-management-platform

---

# ARTH – Project Management Platform

A full-stack project management application inspired by Jira and Trello. It allows users to manage projects, collaborate with project members, create and track tasks, and control access through a centralized Policy-Based Access Control (PBAC) system.

## Features

### 1. Authentication
- User registration and login
- Secure password hashing using bcrypt
- JWT-based authentication
- Protected API endpoints
- Authenticated user information endpoint

### 2. Project Management
- Create, view, update, and delete projects
- Automatically add the project owner as a project member
- Add and remove project members
- View project details and members
- Restrict project access to authorized members

### 3. Task Management
- Create, view, update, and delete tasks
- Assign tasks to project members
- Track task status and priority
- Set task due dates
- Search tasks by title or description
- Filter tasks by status and priority
- Paginated task listing
- Mark eligible tasks as completed

### 4. Policy-Based Access Control (PBAC)

The application uses a centralized authorization engine to evaluate permissions based on the requested action and resource. Authorization decisions are separated from route and business logic.

The seven implemented policies are:

| Policy | Authorization rule |
|---|---|
| Project Visibility | Only members of a project can view it. |
| Project Update | Only the project owner can update the project. |
| Project Delete | Only the project owner can delete the project. |
| Task Creation | Project members can create tasks. |
| Task Update | The task creator or assigned user can update the task. |
| Task Delete | Only the project owner can delete a task, and only while its status is Todo. |
| Task Completion | A task must have an assignee, a non-empty title, and a non-empty description to be completed. |

The authorization engine centralizes these checks rather than relying on role-based access control (RBAC).

### 5. Dashboard
The dashboard displays:
- Total Projects
- Active Projects
- Total Tasks
- Completed Tasks
- Pending Tasks

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Authentication | JWT |
| Password Hashing | bcrypt |
| API Documentation | Swagger / OpenAPI |
| Containerization | Docker, Docker Compose |
| Testing | Pytest |

## Architecture

The application follows a frontend-backend-database architecture.

1. **Frontend:** React provides the user interface for authentication, projects, members, tasks, and dashboard statistics.
2. **API layer:** FastAPI exposes REST endpoints and validates incoming requests.
3. **Service and authorization layers:** Business operations and centralized PBAC permission checks are handled separately.
4. **Database layer:** SQLAlchemy manages database operations and relationships with PostgreSQL.
5. **Authentication:** JWT tokens are used to authenticate requests to protected endpoints.

### Request flow

1. A user logs in through the React frontend.
2. The backend validates the credentials and returns an access token.
3. The frontend includes the token in the Authorization header for protected requests.
4. FastAPI authenticates the user.
5. The authorization engine evaluates the requested action and resource.
6. If permitted, the request proceeds to the relevant business operation and database interaction.

## Database Design

The application uses PostgreSQL with SQLAlchemy models and Alembic migrations.

The main tables are:

| Table | Purpose |
|---|---|
| `users` | Stores user information and password hashes. |
| `projects` | Stores project details and the project owner. |
| `project_members` | Connects users to projects and stores membership information. |
| `tasks` | Stores task details, project association, assignee, and creator. |

### Relationships

- A user can own multiple projects.
- A project belongs to one owner.
- A project can have multiple members.
- A user can belong to multiple projects through `project_members`.
- A project can contain multiple tasks.
- A task belongs to a project.
- A task can have an assigned user.
- A task records the user who created it.

The `project_members` table uses a unique constraint on the project and user combination to prevent duplicate memberships.

## Project Structure

```text
arth-project-management-platform/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   ├── authorization/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── alembic/
│   ├── tests/
│   ├── .env.example
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

For local development:
- Python 3.12+
- Node.js and npm
- PostgreSQL
- Git

For Docker deployment:
- Docker Desktop with Docker Compose

### 1. Clone the repository

```bash
git clone https://github.com/Hareesh7780/arth-project-management-platform.git
cd arth-project-management-platform
```

### 2. Backend setup

Open a terminal:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment.

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the `backend` directory using `.env.example` as a reference.

Example configuration:

```env
DATABASE_URL=postgresql+psycopg://postgres:your_password@localhost:5433/arth_db
SECRET_KEY=replace-with-a-secure-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Create a PostgreSQL database named `arth_db` and configure the connection URL for your local PostgreSQL instance.

Run database migrations:

```bash
alembic upgrade head
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend: http://127.0.0.1:8000

Swagger API documentation: http://127.0.0.1:8000/docs

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

The frontend API URL can be configured using the `VITE_API_URL` environment variable. If it is not provided, the frontend uses `http://127.0.0.1:8000/api/v1`.

## Running with Docker

Make sure Docker Desktop is running.

From the project root directory, execute:

```bash
docker compose up --build -d
```

The Docker Compose configuration starts:
- PostgreSQL database
- FastAPI backend
- React frontend

The backend container automatically runs Alembic migrations before starting the FastAPI application.

Access the application:

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- Swagger documentation: http://localhost:8000/docs

To view running containers:

```bash
docker compose ps
```

To view backend logs:

```bash
docker compose logs backend
```

To stop the containers:

```bash
docker compose down
```

The PostgreSQL data is stored in a Docker volume, so stopping the containers without removing the volume preserves the database data.

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | Secret used for JWT signing |
| `ALGORITHM` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access-token lifetime |
| `VITE_API_URL` | Frontend API base URL |

Use `.env.example` as a configuration reference. Do not commit real `.env` files, passwords, or production secrets to GitHub.

## API Overview

The backend exposes REST APIs under `/api/v1`.

Main API areas:

| Area | Base path |
|---|---|
| Authentication | `/api/v1/auth` |
| Projects | `/api/v1/projects` |
| Tasks | `/api/v1/tasks` |
| Dashboard statistics | `/api/v1/projects/dashboard/stats` |

For the complete list of endpoints, request schemas, response details, and interactive API testing, visit Swagger documentation at `/docs` while the backend is running.

## Testing

Backend tests are implemented using Pytest.

Run tests from the backend directory:

```bash
python -m pytest -v
```

The test suite covers authentication and centralized authorization policies.

The current test result is **22 passed**.

## Assumptions and Design Decisions

- The project creator is automatically added as the project owner and a project member.
- Only project members can access project information.
- Project ownership determines who can update or delete a project.
- Assigned users must belong to the relevant project.
- Task updates are permitted for the task creator or assigned user.
- Task deletion is restricted to project owners and Todo tasks.
- Task completion requires an assigned user, a title, and a description.
- The frontend logout flow clears the locally stored authentication session. The current implementation does not provide server-side JWT revocation.
- Task search, filters, and pagination are provided through the task listing API.

## Security Notes

- Passwords are stored as hashes rather than plain text.
- Protected endpoints require JWT authentication.
- Authorization decisions are handled through a centralized PBAC engine.
- Environment secrets are excluded from version control.
- The included Docker credentials and secret are intended only for local development. Replace them with secure values before production deployment.

## Author

**Katari Hareesh**

GitHub: https://github.com/Hareesh7780

## License

This project was developed as a full-stack project assignment.
