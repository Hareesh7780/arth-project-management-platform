# ARTH – Project Management Platform

A full-stack project management application inspired by Jira and Trello. It allows users to manage projects, collaborate with project members, create and track tasks, and control access through a centralized Policy-Based Access Control (PBAC) system.

## Features

### Authentication
- User registration and login
- Password hashing
- JWT-based authentication
- Protected API endpoints

### Project Management
- Create, view, update, and delete projects
- Add and remove project members
- View project details
- Project ownership management

### Task Management
- Create, view, update, and delete tasks
- Assign tasks to project members
- Track task status and priority
- Set task due dates
- Search tasks
- Filter tasks by status and priority
- Paginated task listing
- Mark eligible tasks as completed

### Policy-Based Access Control (PBAC)
The application uses a centralized authorization engine to evaluate permissions based on the requested action and resource.

Implemented policies include:
1. Project Visibility
2. Project Update
3. Project Delete
4. Task Creation
5. Task Update
6. Task Delete
7. Task Completion

Authorization decisions are separated from business logic.

### Dashboard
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

For local development, install:
- Python 3.12+
- Node.js and npm
- PostgreSQL
- Git

Docker Desktop is required if you want to run the application using Docker.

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

Configure your database URL and secret key:

```env
DATABASE_URL=postgresql+psycopg://postgres:your_password@localhost:5433/arth_db
SECRET_KEY=your-secure-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Create the PostgreSQL database named `arth_db` if it does not already exist.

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

## Running with Docker

Make sure Docker Desktop is running.

From the project root directory, execute:

```bash
docker compose up --build -d
```

Run database migrations inside the backend container:

```bash
docker compose exec backend alembic upgrade head
```

Access the application:

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- Swagger documentation: http://localhost:8000/docs

To stop the containers:

```bash
docker compose down
```

## API Overview

The backend exposes REST APIs under `/api/v1`.

Main API areas include:

- Authentication: `/api/v1/auth`
- Projects: `/api/v1/projects`
- Tasks: `/api/v1/tasks`
- Dashboard statistics: `/api/v1/projects/dashboard/stats`

For the complete list of endpoints, request schemas, and response details, visit the Swagger documentation at `/docs` while the backend is running.

## Testing

Backend tests are implemented using Pytest.

Run tests from the `backend` directory:

```bash
python -m pytest -v
```

The test suite covers authentication and centralized authorization policies.

## Security Notes

- Passwords are stored as hashes rather than plain text.
- Protected endpoints require JWT authentication.
- Authorization decisions are handled through a centralized PBAC engine.
- Environment secrets are excluded from version control.

The included Docker credentials and secret are intended only for local development. Replace them with secure values before production deployment.

## Author

**Katari Hareesh**

GitHub: https://github.com/Hareesh7780

## License

This project was developed as a full-stack project assignment.