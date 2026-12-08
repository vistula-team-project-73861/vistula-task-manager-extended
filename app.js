let config = null;
let editingId = null;
let categories = [];

const form = document.getElementById("task-form");
const titleInput = document.getElementById("task-title");
const descriptionInput = document.getElementById("task-description");
const categorySelect = document.getElementById("task-category");
const submitButton = document.getElementById("task-submit");
const cancelButton = document.getElementById("task-cancel");
const taskList = document.getElementById("task-list");
const statusMessage = document.getElementById("status-message");
const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");
const filterCategory = document.getElementById("filter-category");
const filterStatus = document.getElementById("filter-status");

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.className = isError ? "error" : "ok";
}

async function loadConfig() {
  const response = await fetch("config.json");
  if (!response.ok) throw new Error("Could not load config.json");
  config = await response.json();
}

async function api(path, options = {}) {
  const response = await fetch(`${config.supabaseUrl}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: config.supabasePublishableKey,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Request failed (${response.status}): ${text}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

/* ---------- Categories ---------- */

async function loadCategories() {
  categories = await api("categories?select=*&order=id.asc");
  renderCategoryOptions();
}

function renderCategoryOptions() {
  const selectedForm = categorySelect.value;
  const selectedFilter = filterCategory.value;

  categorySelect.innerHTML = "";
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    categorySelect.appendChild(option);
  });
  if (selectedForm) categorySelect.value = selectedForm;

  filterCategory.innerHTML = "";
  const all = document.createElement("option");
  all.value = "all";
  all.textContent = "All categories";
  filterCategory.appendChild(all);
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    filterCategory.appendChild(option);
  });
  filterCategory.value = selectedFilter || "all";
}

categoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) {
    showStatus("Enter a category name.", true);
    return;
  }
  try {
    await api("categories", {
      method: "POST",
      body: JSON.stringify({ name })
    });
    categoryForm.reset();
    showStatus("Category added.");
    await loadCategories();
  } catch (error) {
    showStatus("Could not add the category. " + error.message, true);
  }
});

/* ---------- Tasks ---------- */

async function loadTasks() {
  try {
    let query = `${config.tableName}?select=*,categories(name)&order=id.asc`;
    if (filterCategory.value !== "all") {
      query += `&category_id=eq.${filterCategory.value}`;
    }
    if (filterStatus.value === "incomplete") query += "&completed=eq.false";
    if (filterStatus.value === "completed") query += "&completed=eq.true";
    const tasks = await api(query);
    renderTasks(tasks);
  } catch (error) {
    showStatus("Could not load tasks. " + error.message, true);
  }
}

function renderTasks(tasks) {
  taskList.innerHTML = "";
  if (tasks.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No tasks match the current filters.";
    taskList.appendChild(empty);
    return;
  }
  tasks.forEach((task) => taskList.appendChild(createTaskElement(task)));
}

function createTaskElement(task) {
  const item = document.createElement("div");
  item.className = "task-item" + (task.completed ? " done" : "");
  item.dataset.id = task.id;

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;

  const category = document.createElement("p");
  category.className = "task-category";
  category.textContent = "Category: " + (task.categories ? task.categories.name : "None");

  const description = document.createElement("p");
  description.className = "task-description";
  description.textContent = task.description || "";

  const status = document.createElement("p");
  status.className = "task-status";
  status.textContent = task.completed ? "Completed" : "Not completed";

  const toggle = document.createElement("button");
  toggle.className = "toggle-task";
  toggle.textContent = task.completed ? "Mark incomplete" : "Mark complete";
  toggle.addEventListener("click", () => toggleTask(task));

  const edit = document.createElement("button");
  edit.className = "edit-task";
  edit.textContent = "Edit";
  edit.addEventListener("click", () => startEdit(task));

  const remove = document.createElement("button");
  remove.className = "delete-task";
  remove.textContent = "Delete";
  remove.addEventListener("click", () => deleteTask(task.id));

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(toggle, edit, remove);

  item.append(title, category, description, status, actions);
  return item;
}

function resetForm() {
  editingId = null;
  form.reset();
  submitButton.textContent = "Add task";
  cancelButton.hidden = true;
}

function startEdit(task) {
  editingId = task.id;
  titleInput.value = task.title;
  descriptionInput.value = task.description || "";
  if (task.category_id) categorySelect.value = task.category_id;
  submitButton.textContent = "Save changes";
  cancelButton.hidden = false;
  titleInput.focus();
}

async function toggleTask(task) {
  try {
    await api(`${config.tableName}?id=eq.${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ completed: !task.completed })
    });
    showStatus("Task updated.");
    await loadTasks();
  } catch (error) {
    showStatus("Could not update the task. " + error.message, true);
  }
}

async function deleteTask(id) {
  try {
    await api(`${config.tableName}?id=eq.${id}`, { method: "DELETE" });
    if (editingId === id) resetForm();
    showStatus("Task deleted.");
    await loadTasks();
  } catch (error) {
    showStatus("Could not delete the task. " + error.message, true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const category_id = Number(categorySelect.value);
  if (!title) {
    showStatus("Enter a title for the task.", true);
    return;
  }
  if (!category_id) {
    showStatus("Choose a category (add one first if the list is empty).", true);
    return;
  }
  try {
    if (editingId === null) {
      await api(config.tableName, {
        method: "POST",
        body: JSON.stringify({ title, description, category_id })
      });
      showStatus("Task added.");
    } else {
      await api(`${config.tableName}?id=eq.${editingId}`, {
        method: "PATCH",
        body: JSON.stringify({ title, description, category_id })
      });
      showStatus("Task saved.");
    }
    resetForm();
    await loadTasks();
  } catch (error) {
    showStatus("Could not save the task. " + error.message, true);
  }
});

cancelButton.addEventListener("click", resetForm);
filterCategory.addEventListener("change", loadTasks);
filterStatus.addEventListener("change", loadTasks);

(async function init() {
  try {
    await loadConfig();
    await loadCategories();
    await loadTasks();
  } catch (error) {
    showStatus("Could not start the app. " + error.message, true);
  }
})();
