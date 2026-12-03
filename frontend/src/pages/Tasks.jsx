
import { useEffect, useState } from "react";
import {
  Plus,
  ClipboardList,
  CheckCircle2,
  Clock3,
  Pencil,
  Trash2,
  CalendarDays,
  UserRound,
  X,
  Check,
  ListTodo,
  Flag,
  Search,
} from "lucide-react";

import api from "../services/api";

function Tasks({ projectId }) {
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);

  // Create task
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueDate, setDueDate] = useState("");

  // Edit task
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState("medium");
  const [editAssignedTo, setEditAssignedTo] = useState("");
  const [editDueDate, setEditDueDate] = useState("");

  // Search and filters
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [hasNextPage, setHasNextPage] = useState(false);

  // Loading and messages
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Format date
  const formatDate = (value) => {
    if (!value) return "";

    const date = new Date(value);
    const localDate = new Date(
      date.getTime() - date.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
  };

  // Fetch project members
  const fetchMembers = async () => {
    try {
      const response = await api.get(
        `/projects/${projectId}/members`
      );

      setMembers(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load project members."
      );
    }
  };

  // Display member name instead of ID
  const getMemberName = (userId) => {
    if (!userId) return "Unassigned";

    const member = members.find(
      (item) => item.id === Number(userId)
    );

    return member ? member.name : `User #${userId}`;
  };

  // Fetch tasks
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/projects/${projectId}/tasks`,
        {
          params: {
            search: search || undefined,
            status: statusFilter || undefined,
            priority: priorityFilter || undefined,
            page,
            page_size: pageSize,
          },
        }
      );

      setTasks(response.data);
      setHasNextPage(response.data.length === pageSize);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load tasks."
      );
    } finally {
      setLoading(false);
    }
  };

  // Load tasks when project or filters change
  useEffect(() => {
    if (projectId) {
      fetchTasks();
    }
  }, [projectId, search, statusFilter, priorityFilter, page]);

  // Load project members
  useEffect(() => {
    if (projectId) {
      fetchMembers();
    }
  }, [projectId]);

  // Create task
  const handleCreateTask = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setCreating(true);

    const taskData = {
      title,
      description,
      priority,
      assigned_to: assignedTo ? Number(assignedTo) : null,
      due_date: dueDate
        ? new Date(dueDate).toISOString()
        : null,
    };

    try {
      await api.post(
        `/projects/${projectId}/tasks`,
        taskData
      );

      setSuccess("Task created successfully!");

      setTitle("");
      setDescription("");
      setPriority("medium");
      setAssignedTo("");
      setDueDate("");

      if (page !== 1) {
        setPage(1);
      } else {
        await fetchTasks();
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to create task."
      );
    } finally {
      setCreating(false);
    }
  };

  // Edit task
  const handleEditTask = (task) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description || "");
    setEditPriority(task.priority || "medium");

    setEditAssignedTo(
      task.assigned_to != null
        ? String(task.assigned_to)
        : ""
    );

    setEditDueDate(formatDate(task.due_date));

    setError("");
    setSuccess("");
  };

  // Update task
  const handleUpdateTask = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const updatedTask = {
      title: editTitle,
      description: editDescription,
      priority: editPriority,
      assigned_to: editAssignedTo
        ? Number(editAssignedTo)
        : null,
      due_date: editDueDate
        ? new Date(editDueDate).toISOString()
        : null,
    };

    try {
      await api.put(
        `/tasks/${editingTaskId}`,
        updatedTask
      );

      setSuccess("Task updated successfully!");
      setEditingTaskId(null);

      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update task."
      );
    }
  };

  // Cancel edit
  const handleCancelEdit = () => {
    setEditingTaskId(null);
    setError("");
  };

  // Delete task
  const handleDeleteTask = async (taskId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/tasks/${taskId}`);

      setSuccess("Task deleted successfully!");

      if (tasks.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchTasks();
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to delete task."
      );
    }
  };

  // Complete task
  const handleCompleteTask = async (taskId) => {
    setError("");
    setSuccess("");

    try {
      await api.patch(
        `/tasks/${taskId}/complete`,
        {
          status: "completed",
        }
      );

      setSuccess("Task completed successfully!");
      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to complete task."
      );
    }
  };

  // Search
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    setPage(1);
  };

  // Statistics for current page
  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status !== "completed"
  ).length;

  const getPriorityClass = (value) => {
    return `task-priority ${(value || "medium").toLowerCase()}`;
  };

  const getStatusClass = (value) => {
    return `task-status ${(value || "pending")
      .toLowerCase()
      .replaceAll("_", "-")}`;
  };

  const formatStatus = (value) => {
    return (value || "pending")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  const formatPriority = (value) => {
    const priorityValue = value || "medium";

    return (
      priorityValue.charAt(0).toUpperCase() +
      priorityValue.slice(1)
    );
  };

  return (
    <div className="tasks-container">

      {/* Heading */}
      <div className="tasks-page-heading">
        <div>
          <div className="eyebrow">PROJECT MANAGEMENT</div>
          <h2>Tasks</h2>
          <p>Organize work, track progress and manage deadlines.</p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="task-alert error">{error}</div>
      )}

      {success && (
        <div className="task-alert success">{success}</div>
      )}

      {/* Statistics */}
      <section className="task-stats-grid">
        <div className="task-stat-card">
          <div className="task-stat-icon total">
            <ClipboardList size={21} />
          </div>
          <div>
            <span>Tasks on This Page</span>
            <strong>{loading ? "—" : tasks.length}</strong>
          </div>
        </div>

        <div className="task-stat-card">
          <div className="task-stat-icon pending">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Pending on This Page</span>
            <strong>{loading ? "—" : pendingTasks}</strong>
          </div>
        </div>

        <div className="task-stat-card">
          <div className="task-stat-icon completed">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Completed on This Page</span>
            <strong>{loading ? "—" : completedTasks}</strong>
          </div>
        </div>
      </section>

      {/* Create Task */}
      <section className="task-content-card">
        <div className="task-section-heading">
          <div className="task-section-icon">
            <Plus size={20} />
          </div>
          <div>
            <h3>Create New Task</h3>
            <p>Add a task to this project workspace.</p>
          </div>
        </div>

        <form
          className="modern-task-form"
          onSubmit={handleCreateTask}
        >
          <div className="task-form-field full">
            <label>Task Title</label>
            <input
              type="text"
              placeholder="e.g. Build user authentication page"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="task-form-field full">
            <label>Description</label>
            <textarea
              placeholder="Describe what needs to be completed..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows="3"
            />
          </div>

          <div className="task-form-field">
            <label>Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="task-form-field">
            <label>Assign To</label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <div className="task-form-field">
            <label>Due Date</label>
            <input
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="task-form-submit">
            <button
              type="submit"
              className="primary-button"
              disabled={creating}
            >
              <Plus size={17} />
              {creating ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </section>

      {/* Edit Task */}
      {editingTaskId !== null && (
        <section className="task-content-card edit-task-panel">
          <div className="task-section-heading">
            <div className="task-section-icon">
              <Pencil size={19} />
            </div>
            <div>
              <h3>Edit Task</h3>
              <p>Update the task information.</p>
            </div>
            <button
              type="button"
              className="icon-button task-close-button"
              onClick={handleCancelEdit}
              aria-label="Close edit form"
            >
              <X size={18} />
            </button>
          </div>

          <form
            className="modern-task-form"
            onSubmit={handleUpdateTask}
          >
            <div className="task-form-field full">
              <label>Task Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </div>

            <div className="task-form-field full">
              <label>Description</label>
              <textarea
                rows="3"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>

            <div className="task-form-field">
              <label>Priority</label>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="task-form-field">
              <label>Assign To</label>
              <select
                value={editAssignedTo}
                onChange={(e) => setEditAssignedTo(e.target.value)}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="task-form-field">
              <label>Due Date</label>
              <input
                type="datetime-local"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
              />
            </div>

            <div className="task-form-submit edit-submit">
              <button type="submit" className="primary-button">
                <Check size={17} />
                Save Changes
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
        </section>
      )}

      {/* Search and Filters */}
      <section className="task-content-card">
        <div className="task-section-heading">
          <div className="task-section-icon">
            <Search size={20} />
          </div>
          <div>
            <h3>Search and Filter Tasks</h3>
            <p>Find tasks using keywords, status or priority.</p>
          </div>
        </div>

        <form
          className="modern-task-form"
          onSubmit={handleSearch}
        >
          <div className="task-form-field">
            <label>Search</label>
            <input
              type="text"
              placeholder="Search task title or description"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="task-form-field">
            <label>Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="todo">Todo</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="task-form-field">
            <label>Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="task-form-submit">
            <button type="submit" className="primary-button">
              Search
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          </div>
        </form>
      </section>

      {/* Task List */}
      <section className="task-list-section">
        <div className="task-list-heading">
          <div>
            <h3>Project Tasks</h3>
            <p>Tasks on page {page}.</p>
          </div>

          <span className="project-count">
            {tasks.length} Tasks
          </span>
        </div>

        {loading && (
          <div className="task-empty-state">
            Loading tasks...
          </div>
        )}

        {!loading && tasks.length === 0 && (
          <div className="task-empty-state">
            <div className="task-empty-icon">
              <ListTodo size={30} />
            </div>
            <h3>No tasks found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        )}

        {!loading && tasks.length > 0 && (
          <div className="modern-task-list">
            {tasks.map((task) => (
              <article
                className="modern-task-card"
                key={task.id}
              >
                <div className="modern-task-main">
                  <div className="modern-task-title-row">
                    <div className="modern-task-title">
                      <div className="task-list-icon">
                        <ClipboardList size={19} />
                      </div>
                      <div>
                        <span className="task-id-label">
                          TASK #{task.id}
                        </span>
                        <h4>{task.title}</h4>
                      </div>
                    </div>

                    <span className={getStatusClass(task.status)}>
                      {formatStatus(task.status)}
                    </span>
                  </div>

                  <p className="modern-task-description">
                    {task.description ||
                      "No description provided."}
                  </p>

                  <div className="modern-task-meta">
                    <span className={getPriorityClass(task.priority)}>
                      <Flag size={13} />
                      {formatPriority(task.priority)}
                    </span>

                    <span className="task-meta-item">
                      <UserRound size={14} />
                      {getMemberName(task.assigned_to)}
                    </span>

                    <span className="task-meta-item">
                      <CalendarDays size={14} />
                      {task.due_date
                        ? new Date(task.due_date).toLocaleString()
                        : "No due date"}
                    </span>
                  </div>
                </div>

                <div className="modern-task-actions">
                  {task.status !== "completed" && (
                    <button
                      type="button"
                      className="complete-task-button"
                      onClick={() => handleCompleteTask(task.id)}
                    >
                      <CheckCircle2 size={16} />
                      Complete
                    </button>
                  )}

                  {task.status === "completed" && (
                    <span className="completed-label">
                      <CheckCircle2 size={16} />
                      Completed
                    </span>
                  )}

                  <button
                    type="button"
                    className="icon-button"
                    title="Edit Task"
                    aria-label="Edit Task"
                    onClick={() => handleEditTask(task)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="icon-button danger-icon"
                    title="Delete Task"
                    aria-label="Delete Task"
                    onClick={() => handleDeleteTask(task.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}
        <div className="task-form-submit">
          <button
            type="button"
            className="secondary-button"
            disabled={page === 1 || loading}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>

          <span>Page {page}</span>

          <button
            type="button"
            className="secondary-button"
            disabled={!hasNextPage || loading}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}

export default Tasks;
