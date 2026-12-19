// 1. Grab the HTML elements we need
const form = document.getElementById("todo-form");
const input = document.getElementById("task-input");
const list = document.getElementById("task-list");
const countEl = document.getElementById("task-count");
const filtersEl = document.getElementById("filters");
const clearCompletedBtn = document.getElementById("clear-completed");

// 2. App state: a single array holding every task object
// (Temporary sample tasks just so we can test render() right now!)
const STORAGE_KEY = "tasks";

// Load tasks from localStorage safely
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    // First-time visitor: nothing saved yet
    if (!raw) return [];

    const parsed = JSON.parse(raw);

    // Make sure the saved JSON is actually an array (not "hello", 123, or {})
    if (!Array.isArray(parsed)) return [];

    // Keep only valid task objects matching { id, text, done }
    return parsed.filter(
      (task) =>
        task &&
        typeof task === "object" &&
        typeof task.id === "number" &&
        typeof task.text === "string" &&
        typeof task.done === "boolean"
    );
  } catch (error) {
    // Broken JSON (like "{oops") won't crash the page
    console.warn("Could not load tasks from localStorage:", error);
    return [];
  }
}

// Save the current tasks array to localStorage as a JSON string
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.warn("Could not save tasks to localStorage:", error);
  }
}

// Load saved tasks right when the app starts
let tasks = loadTasks();
let currentFilter = "all"; // "all" | "active" | "done"

// 3. Rebuild the displayed list from the tasks array
function render() {
  // Clear out the old <li> elements safely
list.replaceChildren();
const visibleTasks = tasks.filter((task) => {
    if (currentFilter === "active") return !task.done;
    if (currentFilter === "done") return task.done;
    return true; // "all"
  });
    if (visibleTasks.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "empty-message";
    emptyItem.textContent =
      currentFilter === "all"
        ? "No tasks yet. Add one above!"
        : `No ${currentFilter} tasks.`;
    list.append(emptyItem);
  }
  visibleTasks.forEach((task) => { 
    const li = document.createElement("li");
    li.dataset.id = task.id;
    li.className = "task-item";
    if (task.done) {
      li.classList.add("done");
    }

    // Checkbox to mark task complete / incomplete
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.dataset.action = "toggle";

    // Task text (MUST use textContent so HTML/scripts cannot be injected)
    const label = document.createElement("span");
    label.className = "task-text";
    label.textContent = task.text;

    // Delete button
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.dataset.action = "delete";

    li.append(checkbox, label, deleteBtn);
    list.append(li);
  });

  // Update the unfinished-tasks counter
  const remaining = tasks.filter((task) => !task.done).length;
  countEl.textContent = `${remaining} ${remaining === 1 ? "task" : "tasks"} left`;

}
// Handle adding a new task (works with both the Add button and the Enter key)
form.addEventListener("submit", (event) => {
  // Stop the browser from reloading the page when the form submits
  event.preventDefault();

  // Remove spaces from the start and end
  const text = input.value.trim();

  // Reject blank tasks (like "" or "   ")
  if (!text) {
    input.value = "";
    input.focus();
    return;
  }

  // Create a new task object matching { id, text, done }
  const newTask = {
    id: Date.now(),
    text: text,
    done: false
  };

  // Add to our state array, clear the input, and rebuild the list
  tasks.push(newTask);
  input.value = "";
  input.focus();
  saveTasks();
  render();
});
// Event delegation: one listener on the parent <ul> handles all task actions
list.addEventListener("click", (event) => {
  const action = event.target.dataset.action;

  // Ignore clicks on empty space or the task text
  if (action !== "toggle" && action !== "delete") {
    return;
  }

  // Find the <li> that contains the clicked checkbox or button
  const li = event.target.closest("li");
  if (!li) return;

  // Convert dataset.id from a string ("1766...") to a number (1766...)
  const id = Number(li.dataset.id);

  if (action === "delete") {
    // Keep every task except the one with the matching id
    tasks = tasks.filter((task) => task.id !== id);
  } else if (action === "toggle") {
    // Find the matching task and flip its done value (true <-> false)
    const task = tasks.find((t) => t.id === id);
    if (task) {
      task.done = !task.done;
    }
  }
  saveTasks();
  // Rebuild the list and counter from the updated array
  render();
    // Highlight the active filter button
  filtersEl.querySelectorAll(".filter-btn").forEach((btn) => {
    const isActive = btn.dataset.filter === currentFilter;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });

  // Disable "Clear completed" when there are no done tasks
  const hasCompleted = tasks.some((task) => task.done);
  clearCompletedBtn.disabled = !hasCompleted;
});
// Event delegation for filter buttons (All / Active / Done)
filtersEl.addEventListener("click", (event) => {
  const filter = event.target.dataset.filter;
  if (!filter) return;

  currentFilter = filter;
  render();
});

// Remove all completed tasks, save, and rebuild
clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.done);
  saveTasks();
  render();
});
// 4. Draw the initial list when the page loads
render();