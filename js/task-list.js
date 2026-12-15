import { formatDateKey } from "./date.js";

function createTaskItem(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-complete" : ""}`;
  item.dataset.taskId = task.id;

  const main = document.createElement("div");
  main.className = "task-item-main";
  const completionLabel = document.createElement("label");
  completionLabel.className = "task-completion-control";
  const completion = document.createElement("input");
  completion.type = "checkbox";
  completion.checked = task.completed;
  completion.dataset.taskAction = "toggle";
  completion.dataset.taskId = task.id;
  completion.setAttribute("aria-label", `${task.completed ? "Mark pending" : "Mark completed"}: ${task.title}`);
  completionLabel.append(completion);

  const copy = document.createElement("div");
  copy.className = "task-item-copy";
  const title = document.createElement("h4");
  title.textContent = task.title;
  copy.append(title);
  if (task.description) {
    const description = document.createElement("p");
    description.textContent = task.description;
    copy.append(description);
  }
  main.append(completionLabel, copy);

  const metadata = document.createElement("div");
  metadata.className = "task-item-meta";
  const dueDate = document.createElement("time");
  dueDate.className = "task-example-due";
  dueDate.dateTime = task.dueDate;
  dueDate.textContent = `Due ${formatDateKey(task.dueDate, { month: "short", day: "numeric", year: "numeric" })}`;
  const priority = document.createElement("span");
  priority.className = `task-priority priority-${task.priority}`;
  priority.textContent = `${task.priority[0].toUpperCase()}${task.priority.slice(1)} priority`;
  const category = document.createElement("span");
  category.className = "task-category";
  category.textContent = `${task.category[0].toUpperCase()}${task.category.slice(1)}`;
  const state = document.createElement("span");
  state.className = `task-state${task.completed ? " is-complete" : ""}`;
  state.textContent = task.completed ? "Completed" : "Pending";
  metadata.append(dueDate, priority, category, state);

  const actions = document.createElement("div");
  actions.className = "task-item-actions";
  for (const action of ["edit", "delete"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button-secondary";
    button.dataset.taskAction = action;
    button.dataset.taskId = task.id;
    button.textContent = action === "edit" ? "Edit" : "Delete";
    button.setAttribute("aria-label", `${action === "edit" ? "Edit" : "Delete"} task: ${task.title}`);
    actions.append(button);
  }

  item.append(main, metadata, actions);
  return item;
}

/** Render the selected date after applying in-memory status and title filters. */
export function renderTaskList(records, selectedDate, options = {}) {
  const list = document.getElementById("task-list");
  const emptyState = document.getElementById("task-list-empty");
  if (!list || !emptyState) return;

  const dateTasks = records.filter((task) => task.dueDate === selectedDate);
  const query = (options.search ?? "").trim().toLocaleLowerCase();
  const filter = options.filter ?? "all";
  const visibleTasks = dateTasks.filter((task) => {
    const matchesStatus = filter === "all"
      || (filter === "pending" && !task.completed)
      || (filter === "completed" && task.completed);
    const matchesSearch = !query || task.title.toLocaleLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  list.replaceChildren(...visibleTasks.map(createTaskItem));
  list.hidden = visibleTasks.length === 0;
  emptyState.hidden = visibleTasks.length > 0;

  if (options.invalid) {
    emptyState.textContent = "Saved task data could not be read. Use the recovery button to remove only the damaged task data.";
  } else if (!dateTasks.length) {
    emptyState.textContent = `No tasks are due on ${formatDateKey(selectedDate)}. Add a task to get started.`;
  } else {
    emptyState.textContent = "No tasks match this search and filter.";
  }
}
