
import { useState, useEffect } from "react";
import { useAuth } from "./context/AuthContext";
import api from "./services/api";
import Register from "./pages/Register";
import Tasks from "./pages/Tasks";

import {
  LayoutDashboard,
  FolderKanban,
  Users,
  LogOut,
  Plus,
  Bell,
  ChevronRight,
  ArrowLeft,
  Pencil,
  Trash2,
  X,
  BriefcaseBusiness,
  CircleUserRound,
} from "lucide-react";

import "./App.css";

function App() {
  const { user, login, logout } = useAuth();

  // ==========================================
  // AUTHENTICATION STATE
  // ==========================================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showRegister, setShowRegister] = useState(false);

  // ==========================================
  // PROJECT STATE
  // ==========================================

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  // ==========================================
  // EDIT PROJECT STATE
  // ==========================================

  const [editingProjectId, setEditingProjectId] = useState(null);
  const [editProjectName, setEditProjectName] = useState("");
  const [editProjectDescription, setEditProjectDescription] = useState("");
  const [editProjectStatus, setEditProjectStatus] = useState("active");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  const [selectedProject, setSelectedProject] = useState(null);

  // ==========================================
  // PROJECT MEMBER STATE
  // ==========================================

  const [memberUserId, setMemberUserId] = useState("");
  const [memberRole, setMemberRole] = useState("member");
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberMessage, setMemberMessage] = useState("");
  const [memberError, setMemberError] = useState("");

  // ==========================================
  // DASHBOARD STATISTICS STATE
  // ==========================================

  const [dashboardStats, setDashboardStats] = useState({
    total_projects: 0,
    active_projects: 0,
    total_tasks: 0,
    completed_tasks: 0,
    pending_tasks: 0,
  });

  const [statsLoading, setStatsLoading] = useState(false);

  // ==========================================
  // FETCH DASHBOARD STATISTICS
  // ==========================================

  const fetchDashboardStats = async () => {
    setStatsLoading(true);

    try {
      const response = await api.get("/projects/dashboard/stats");
      setDashboardStats(response.data);
    } catch (err) {
      console.error(
        "Unable to load dashboard statistics:",
        err.response?.data || err.message
      );
    } finally {
      setStatsLoading(false);
    }
  };

  // ==========================================
  // FETCH PROJECTS AND DASHBOARD DATA
  // ==========================================

  useEffect(() => {
    if (!user) {
      setProjects([]);
      setDashboardStats({
        total_projects: 0,
        active_projects: 0,
        total_tasks: 0,
        completed_tasks: 0,
        pending_tasks: 0,
      });
      return;
    }

    const fetchProjects = async () => {
      setProjectsLoading(true);
      setProjectsError("");

      try {
        const response = await api.get("/projects/");
        setProjects(response.data);
      } catch (err) {
        setProjectsError(
          err.response?.data?.detail || "Unable to load projects."
        );
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchProjects();
    fetchDashboardStats();
  }, [user]);

  // ==========================================
  // LOGIN
  // ==========================================

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // CREATE PROJECT
  // ==========================================

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreateLoading(true);

    try {
      const response = await api.post("/projects/", {
        name: projectName,
        description: projectDescription,
      });

      setProjects((previous) => [...previous, response.data]);

      setProjectName("");
      setProjectDescription("");
      setShowCreateForm(false);

      await fetchDashboardStats();
    } catch (err) {
      setCreateError(
        err.response?.data?.detail || "Unable to create project."
      );
    } finally {
      setCreateLoading(false);
    }
  };

  // ==========================================
  // EDIT PROJECT
  // ==========================================

  const handleEditClick = (project) => {
    setEditingProjectId(project.id);
    setEditProjectName(project.name || "");
    setEditProjectDescription(project.description || "");
    setEditProjectStatus(project.status || "active");
    setEditError("");
  };

  const handleCancelEdit = () => {
    setEditingProjectId(null);
    setEditProjectName("");
    setEditProjectDescription("");
    setEditProjectStatus("");
    setEditError("");
  };

  // ==========================================
  // UPDATE PROJECT
  // ==========================================

  const handleUpdateProject = async (e) => {
    e.preventDefault();
    setEditError("");
    setEditLoading(true);

    try {
      const response = await api.put(
        `/projects/${editingProjectId}`,
        {
          name: editProjectName,
          description: editProjectDescription,
          status: editProjectStatus,
        }
      );

      setProjects((previous) =>
        previous.map((project) =>
          project.id === editingProjectId ? response.data : project
        )
      );

      if (selectedProject?.id === editingProjectId) {
        setSelectedProject(response.data);
      }

      handleCancelEdit();

      await fetchDashboardStats();

      alert("Project updated successfully!");
    } catch (err) {
      setEditError(
        err.response?.data?.detail || "Unable to update project."
      );
    } finally {
      setEditLoading(false);
    }
  };

  // ==========================================
  // ADD PROJECT MEMBER
  // ==========================================

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberMessage("");
    setMemberError("");

    if (!memberUserId || Number(memberUserId) <= 0) {
      setMemberError("Please enter a valid user ID.");
      return;
    }

    setMemberLoading(true);

    try {
      await api.post(
        `/projects/${selectedProject.id}/members`,
        {
          user_id: Number(memberUserId),
          role: memberRole,
        }
      );

      setMemberMessage("Member added successfully!");
      setMemberUserId("");
      setMemberRole("member");
    } catch (err) {
      setMemberError(
        err.response?.data?.detail || "Unable to add project member."
      );
    } finally {
      setMemberLoading(false);
    }
  };

  // ==========================================
  // DELETE PROJECT
  // ==========================================

  const handleDeleteProject = async (projectId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmDelete) return;

    try {
      await api.delete(`/projects/${projectId}`);

      setProjects((previous) =>
        previous.filter((project) => project.id !== projectId)
      );

      await fetchDashboardStats();

      alert("Project deleted successfully!");
    } catch (err) {
      alert(
        err.response?.data?.detail || "Unable to delete project."
      );
    }
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    logout();

    setEmail("");
    setPassword("");
    setError("");
    setShowRegister(false);

    setProjects([]);
    setDashboardStats({
      total_projects: 0,
      active_projects: 0,
      total_tasks: 0,
      completed_tasks: 0,
      pending_tasks: 0,
    });

    setShowCreateForm(false);
    setSelectedProject(null);
    handleCancelEdit();

    setMemberUserId("");
    setMemberRole("member");
    setMemberMessage("");
    setMemberError("");
  };

  // ==========================================
  // REGISTRATION PAGE
  // ==========================================

  if (showRegister && !user) {
    return (
      <Register onBackToLogin={() => setShowRegister(false)} />
    );
  }

  // ==========================================
  // AUTHENTICATED DASHBOARD
  // ==========================================

  if (user) {
    return (
      <div className="app-shell">

        {/* SIDEBAR */}

        <aside className="sidebar">

          <div className="sidebar-brand">
            <div className="brand-icon">A</div>

            <div>
              <h2>ARTH</h2>
              <span>Workspace</span>
            </div>
          </div>

          <div className="sidebar-section-label">
            WORKSPACE
          </div>

          <nav className="sidebar-nav">

            <button
              className={!selectedProject ? "nav-item active" : "nav-item"}
              onClick={() => setSelectedProject(null)}
            >
              <LayoutDashboard size={19} />
              Dashboard
            </button>

            <button
              className={selectedProject ? "nav-item active" : "nav-item"}
              onClick={() => setSelectedProject(null)}
            >
              <FolderKanban size={19} />
              My Projects
            </button>

          </nav>

          <div className="sidebar-bottom">

            <div className="sidebar-user">

              <div className="user-avatar">
                {user.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div className="sidebar-user-info">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </div>

            </div>

            <button
              className="logout-button"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              Sign out
            </button>

          </div>

        </aside>

        {/* MAIN AREA */}

        <div className="main-area">

          {/* TOPBAR */}

          <header className="topbar">

            <div className="topbar-breadcrumb">
              <span>Workspace</span>
              <ChevronRight size={15} />

              <strong>
                {selectedProject ? selectedProject.name : "Dashboard"}
              </strong>
            </div>

            <div className="topbar-actions">

              <div className="topbar-user">

                <div className="user-avatar small">
                  {user.name?.charAt(0)?.toUpperCase() || "U"}
                </div>

                <span>{user.name}</span>

              </div>

              <button
                className="icon-button"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell size={19} />
              </button>

            </div>

          </header>

          {/* PAGE CONTENT */}

          <main className="page-content">

            {/* ======================================
                PROJECT DETAILS PAGE
            ====================================== */}

            {selectedProject ? (

              <>

                <button
                  className="back-link"
                  onClick={() => {
                    setSelectedProject(null);
                    setMemberMessage("");
                    setMemberError("");
                    setMemberUserId("");
                    fetchDashboardStats();
                  }}
                >
                  <ArrowLeft size={17} />
                  Back to Projects
                </button>

                <section className="project-detail-heading">

                  <div>

                    <div className="eyebrow">
                      PROJECT WORKSPACE
                    </div>

                    <h1>{selectedProject.name}</h1>

                    <p>
                      {selectedProject.description ||
                        "No project description provided."}
                    </p>

                  </div>

                  <span className="status-pill">
                    {selectedProject.status}
                  </span>

                </section>

                <div className="detail-meta">
                  <span>Project ID: {selectedProject.id}</span>
                  <span>Project status: {selectedProject.status}</span>
                </div>

                {/* ADD PROJECT MEMBER */}

                <section className="content-card member-card">

                  <div className="section-heading">

                    <div className="section-icon">
                      <Users size={20} />
                    </div>

                    <div>
                      <h2>Add Project Member</h2>
                      <p>
                        Invite an existing user to collaborate.
                      </p>
                    </div>

                  </div>

                  <form
                    onSubmit={handleAddMember}
                    className="member-form"
                  >

                    <div className="form-field">

                      <label>User ID</label>

                      <input
                        type="number"
                        min="1"
                        placeholder="Enter user ID"
                        value={memberUserId}
                        onChange={(e) => {
                          setMemberUserId(e.target.value);
                          setMemberMessage("");
                          setMemberError("");
                        }}
                        required
                      />

                    </div>

                    <div className="form-field">

                      <label>Member Role</label>

                      <select
                        value={memberRole}
                        onChange={(e) => setMemberRole(e.target.value)}
                      >
                        <option value="member">Member</option>
                        <option value="manager">Manager</option>
                      </select>

                    </div>

                    <button
                      type="submit"
                      className="primary-button"
                      disabled={memberLoading}
                    >
                      <Plus size={17} />
                      {memberLoading ? "Adding..." : "Add Member"}
                    </button>

                  </form>

                  {memberMessage && (
                    <p className="success-message">
                      {memberMessage}
                    </p>
                  )}

                  {memberError && (
                    <p className="error-message">
                      {memberError}
                    </p>
                  )}

                </section>

                {/* TASKS */}

                <Tasks projectId={selectedProject.id} />

              </>

            ) : (

              <>

                {/* ======================================
                    DASHBOARD WELCOME
                ====================================== */}

                <section className="welcome-section">

                  <div>

                    <div className="eyebrow">
                      OVERVIEW
                    </div>

                    <h1>Welcome back, {user.name}!</h1>

                    <p>
                      Here's what's happening in your workspace today.
                    </p>

                  </div>

                  <button
                    className="primary-button"
                    onClick={() => {
                      setShowCreateForm(!showCreateForm);
                      setCreateError("");
                    }}
                  >
                    {showCreateForm ? (
                      <X size={18} />
                    ) : (
                      <Plus size={18} />
                    )}

                    {showCreateForm ? "Cancel" : "Create Project"}

                  </button>

                </section>

                {/* ======================================
                    DASHBOARD STATISTICS
                ====================================== */}

                <section className="stats-grid">

                  {/* TOTAL PROJECTS */}

                  <div className="stat-card">

                    <div className="stat-icon blue">
                      <FolderKanban size={21} />
                    </div>

                    <div>
                      <span>Total Projects</span>

                      <strong>
                        {statsLoading
                          ? "—"
                          : dashboardStats.total_projects}
                      </strong>
                    </div>

                  </div>

                  {/* ACTIVE PROJECTS */}

                  <div className="stat-card">

                    <div className="stat-icon purple">
                      <BriefcaseBusiness size={21} />
                    </div>

                    <div>
                      <span>Active Projects</span>

                      <strong>
                        {statsLoading
                          ? "—"
                          : dashboardStats.active_projects}
                      </strong>
                    </div>

                  </div>

                  {/* TOTAL TASKS */}

                  <div className="stat-card">

                    <div className="stat-icon orange">
                      <FolderKanban size={21} />
                    </div>

                    <div>
                      <span>Total Tasks</span>

                      <strong>
                        {statsLoading
                          ? "—"
                          : dashboardStats.total_tasks}
                      </strong>
                    </div>

                  </div>

                  {/* COMPLETED TASKS */}

                  <div className="stat-card">

                    <div className="stat-icon purple">
                      <Users size={21} />
                    </div>

                    <div>
                      <span>Completed Tasks</span>

                      <strong>
                        {statsLoading
                          ? "—"
                          : dashboardStats.completed_tasks}
                      </strong>
                    </div>

                  </div>

                  {/* PENDING TASKS */}

                  <div className="stat-card">

                    <div className="stat-icon orange">
                      <BriefcaseBusiness size={21} />
                    </div>

                    <div>
                      <span>Pending Tasks</span>

                      <strong>
                        {statsLoading
                          ? "—"
                          : dashboardStats.pending_tasks}
                      </strong>
                    </div>

                  </div>

                </section>

                {/* ======================================
                    CREATE PROJECT FORM
                ====================================== */}

                {showCreateForm && (

                  <section className="content-card create-card">

                    <div className="section-heading">

                      <div className="section-icon">
                        <Plus size={20} />
                      </div>

                      <div>
                        <h2>Create New Project</h2>
                        <p>
                          Enter the details for your new project.
                        </p>
                      </div>

                    </div>

                    <form
                      onSubmit={handleCreateProject}
                      className="project-form"
                    >

                      <div className="form-field">

                        <label>Project Name</label>

                        <input
                          type="text"
                          placeholder="e.g. Website Development"
                          value={projectName}
                          onChange={(e) => setProjectName(e.target.value)}
                          required
                        />

                      </div>

                      <div className="form-field">

                        <label>Project Description</label>

                        <textarea
                          placeholder="Describe the purpose of this project..."
                          value={projectDescription}
                          onChange={(e) =>
                            setProjectDescription(e.target.value)
                          }
                          rows="3"
                        />

                      </div>

                      {createError && (
                        <p className="error-message">
                          {createError}
                        </p>
                      )}

                      <button
                        type="submit"
                        className="primary-button"
                        disabled={createLoading}
                      >
                        <Plus size={17} />

                        {createLoading
                          ? "Creating..."
                          : "Create Project"}
                      </button>

                    </form>

                  </section>

                )}

                {/* ======================================
                    MY PROJECTS
                ====================================== */}

                <section className="projects-section">

                  <div className="projects-heading">

                    <div>
                      <h2>My Projects</h2>
                      <p>
                        Manage and track your project workspace.
                      </p>
                    </div>

                    <span className="project-count">
                      {projects.length} Projects
                    </span>

                  </div>

                  {projectsLoading && (
                    <div className="empty-state">
                      Loading projects...
                    </div>
                  )}

                  {projectsError && (
                    <div className="error-message">
                      {projectsError}
                    </div>
                  )}

                  {!projectsLoading &&
                    !projectsError &&
                    projects.length === 0 && (

                      <div className="empty-state">

                        <div className="empty-icon">
                          <FolderKanban size={30} />
                        </div>

                        <h3>No projects yet</h3>

                        <p>
                          Create your first project to get started.
                        </p>

                        <button
                          className="primary-button"
                          onClick={() => setShowCreateForm(true)}
                        >
                          <Plus size={17} />
                          Create Project
                        </button>

                      </div>

                    )}

                  <div className="project-grid">

                    {projects.map((project) => (

                      <article
                        className="project-card"
                        key={project.id}
                      >

                        {editingProjectId === project.id ? (

                          /* EDIT PROJECT FORM */

                          <form
                            onSubmit={handleUpdateProject}
                            className="project-form edit-form"
                          >

                            <div className="edit-form-heading">

                              <h3>Edit Project</h3>

                              <button
                                type="button"
                                className="icon-button"
                                onClick={handleCancelEdit}
                              >
                                <X size={18} />
                              </button>

                            </div>

                            <div className="form-field">

                              <label>Project Name</label>

                              <input
                                value={editProjectName}
                                onChange={(e) =>
                                  setEditProjectName(e.target.value)
                                }
                                required
                              />

                            </div>

                            <div className="form-field">

                              <label>Description</label>

                              <textarea
                                rows="3"
                                value={editProjectDescription}
                                onChange={(e) =>
                                  setEditProjectDescription(e.target.value)
                                }
                              />

                            </div>

                            <div className="form-field">

                              <label>Status</label>

                              <select
                                value={editProjectStatus}
                                onChange={(e) =>
                                  setEditProjectStatus(e.target.value)
                                }
                              >
                                <option value="active">Active</option>
                                <option value="completed">Completed</option>
                                <option value="on_hold">On Hold</option>
                              </select>

                            </div>

                            {editError && (
                              <p className="error-message">
                                {editError}
                              </p>
                            )}

                            <div className="card-actions">

                              <button
                                type="submit"
                                className="primary-button"
                                disabled={editLoading}
                              >
                                {editLoading
                                  ? "Saving..."
                                  : "Save Changes"}
                              </button>

                              <button
                                type="button"
                                className="secondary-button"
                                onClick={handleCancelEdit}
                              >
                                Cancel
                              </button>

                            </div>

                          </form>

                        ) : (

                          /* PROJECT CARD */

                          <>

                            <div className="project-card-top">

                              <div className="project-card-icon">
                                <FolderKanban size={22} />
                              </div>

                              <span className="status-pill">
                                {project.status || "active"}
                              </span>

                            </div>

                            <div className="project-card-body">

                              <span className="project-id">
                                PROJECT #{project.id}
                              </span>

                              <h3>{project.name}</h3>

                              <p>
                                {project.description ||
                                  "No description provided."}
                              </p>

                            </div>

                            <div className="project-card-footer">

                              <button
                                className="open-project-button"
                                onClick={() => setSelectedProject(project)}
                              >
                                Open Project
                                <ChevronRight size={17} />
                              </button>

                              <div className="card-icon-actions">

                                <button
                                  className="icon-button"
                                  title="Edit Project"
                                  aria-label="Edit Project"
                                  onClick={() => handleEditClick(project)}
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  className="icon-button danger-icon"
                                  title="Delete Project"
                                  aria-label="Delete Project"
                                  onClick={() =>
                                    handleDeleteProject(project.id)
                                  }
                                >
                                  <Trash2 size={17} />
                                </button>

                              </div>

                            </div>

                          </>

                        )}

                      </article>

                    ))}

                  </div>

                </section>

                {/* ======================================
                    PROFILE SECTION
                ====================================== */}

                <section className="profile-strip">

                  <div className="profile-strip-icon">
                    <CircleUserRound size={22} />
                  </div>

                  <div>
                    <strong>{user.name}</strong>

                    <span>
                      {user.email} · User ID: {user.id}
                    </span>
                  </div>

                  <span className="profile-active">
                    Account Active
                  </span>

                </section>

              </>

            )}

          </main>

        </div>

      </div>
    );
  }

  // ==========================================
  // LOGIN PAGE
  // ==========================================

  return (

    <div className="login-container">

      <div className="login-card">

        <div className="brand">

          <div className="brand-icon login-brand-icon">
            A
          </div>

          <h1>ARTH</h1>

          <p>Project Management Platform</p>

        </div>

        <div className="login-heading">

          <h2>Welcome back</h2>

          <p>
            Sign in to continue to your workspace.
          </p>

        </div>

        <form onSubmit={handleLogin}>

          <label>Email Address</label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <p className="error-message">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>

        </form>

        <p className="register-link">

          Don't have an account?{" "}

          <button
            type="button"
            onClick={() => setShowRegister(true)}
          >
            Create account
          </button>

        </p>

      </div>

    </div>

  );
}

export default App;
