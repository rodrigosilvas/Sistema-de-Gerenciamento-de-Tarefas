'use strict';

const select = selector => document.querySelector(selector);
const list = select('#tasks');
const template = select('#task-template');
const editor = select('#editor');
const confirmDialog = select('#confirm');
const form = select('#task-form');
const search = select('#search');
const feedback = select('#feedback');
const importButton = select('#import');
const themeButton = select('#theme');
const newButton = select('#new-task');
const exportButton = select('#export');
const priorities = { low: 'Baixa', normal: 'Média', high: 'Alta' };
const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const dateFormat = new Intl.DateTimeFormat('pt-BR');

let state = { tasks: [], theme: 'light' };
let filter = 'all';
let editingId = null;
let deletingId = null;
let draggedId = null;
let dialogTrigger = null;

function announce(message, isError = false) {
  feedback.textContent = message;
  feedback.classList.toggle('is-error', isError);
}

function save(nextState, errorTarget = feedback) {
  try {
    storage.write(nextState);
    state = nextState;
    return true;
  } catch {
    const message = 'Não foi possível salvar no navegador. Verifique o armazenamento e tente novamente.';
    if (errorTarget === feedback) announce(message, true);
    else errorTarget.textContent = message;
    return false;
  }
}

function todayKey() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

function renderTask(task, index, count, today) {
  const item = template.content.firstElementChild.cloneNode(true);
  item.dataset.id = task.id;
  item.classList.toggle('is-done', task.completed);
  item.querySelector('h3').textContent = task.title;
  const description = item.querySelector('.task-content p');
  description.textContent = task.description;
  description.hidden = !task.description;

  const checkbox = item.querySelector('.check');
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', task.completed ? `Reabrir ${task.title}` : `Concluir ${task.title}`);

  const category = item.querySelector('.category');
  category.dataset.color = normalize(task.category);
  category.textContent = task.category;

  const priority = item.querySelector('.priority');
  priority.dataset.level = task.priority;
  priority.textContent = `Prioridade ${priorities[task.priority].toLowerCase()}`;

  const due = item.querySelector('time');
  due.hidden = !task.due;
  if (task.due) {
    const overdue = !task.completed && task.due < today;
    due.dateTime = task.due;
    due.classList.toggle('overdue', overdue);
    due.textContent = `${overdue ? 'Atrasada desde' : 'Vence em'} ${dateFormat.format(new Date(`${task.due}T12:00:00`))}`;
  }

  item.querySelector('[data-action="up"]').disabled = index === 0;
  item.querySelector('[data-action="down"]').disabled = index === count - 1;
  item.querySelector('.handle').classList.toggle('handle-inactive', count < 2);
  const actionLabels = { up: 'Mover para cima', down: 'Mover para baixo', edit: 'Editar', delete: 'Excluir' };
  item.querySelectorAll('[data-action]').forEach(button => {
    button.setAttribute('aria-label', `${actionLabels[button.dataset.action]} · ${task.title}`);
  });
  return item;
}

function visibleTasks() {
  const words = normalize(search.value).trim().split(/\s+/);
  return state.tasks.filter(task => {
    const matchingStatus = filter === 'all' || task.completed === (filter === 'done');
    const content = normalize([task.title, task.description, task.category].join(' '));
    return matchingStatus && words.every(word => content.includes(word));
  });
}

function focusTask(id, control) {
  const item = [...list.children].find(row => row.dataset.id === id);
  item?.querySelector(control + ':not(:disabled)')?.focus();
  if (!list.contains(document.activeElement)) {
    (item?.querySelector('.check') ?? search).focus();
  }
}

function render() {
  const completed = state.tasks.filter(task => task.completed).length;
  select('#total').textContent = state.tasks.length;
  select('#completed').textContent = completed;
  select('#pending').textContent = state.tasks.length - completed;
  exportButton.disabled = !state.tasks.length;

  const tasks = visibleTasks();
  const today = todayKey();
  list.replaceChildren(...tasks.map((task, index) => renderTask(task, index, tasks.length, today)));

  select('#empty').hidden = tasks.length > 0;
  select('#empty-title').textContent = state.tasks.length ? 'Nenhuma tarefa encontrada' : 'Nenhuma tarefa ainda';
  select('#empty-text').textContent = state.tasks.length
    ? 'Altere a busca ou selecione outro filtro.'
    : 'Crie sua primeira tarefa ou carregue exemplos para explorar o sistema.';
}

function applyTheme() {
  const dark = state.theme === 'dark';
  document.documentElement.dataset.theme = state.theme;
  themeButton.setAttribute('aria-pressed', String(dark));
}

themeButton.addEventListener('click', () => {
  const theme = state.theme === 'dark' ? 'light' : 'dark';
  if (save({ ...state, theme })) applyTheme();
});

search.addEventListener('input', render);
select('.filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(option => {
    option.setAttribute('aria-pressed', String(option === button));
  });
  render();
});

function openEditor(task, trigger) {
  editingId = task?.id ?? null;
  dialogTrigger = trigger;
  form.reset();
  form.elements.title.setCustomValidity('');
  select('#form-error').textContent = '';
  select('#editor-title').textContent = task ? 'Editar tarefa' : 'Nova tarefa';
  if (task) {
    for (const field of ['title', 'description', 'category', 'priority', 'due']) {
      form.elements[field].value = task[field];
    }
  }
  editor.showModal();
  form.elements.title.focus();
}

newButton.addEventListener('click', () => openEditor(null, newButton));
form.elements.title.addEventListener('input', () => form.elements.title.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  fields.title = fields.title.trim();
  fields.description = fields.description.trim();
  if (!fields.title) {
    form.elements.title.setCustomValidity('Digite um título para a tarefa.');
    form.reportValidity();
    return;
  }

  const previous = state.tasks.find(task => task.id === editingId);
  const id = previous?.id ?? globalThis.crypto?.randomUUID?.() ?? `task-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const task = { ...fields, id, completed: previous?.completed ?? false };
  const tasks = previous
    ? state.tasks.map(item => item.id === id ? task : item)
    : [...state.tasks, task];
  if (!save({ ...state, tasks }, select('#form-error'))) return;

  editor.close();
  render();
  if (previous) focusTask(id, '[data-action="edit"]');
  else newButton.focus();
  announce(previous ? 'Tarefa atualizada.' : 'Tarefa adicionada.');
});

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (dialogTrigger?.isConnected && document.activeElement === document.body) dialogTrigger.focus();
  });
});

list.addEventListener('change', event => {
  const checkbox = event.target;
  if (!checkbox.matches('.check')) return;
  const id = checkbox.closest('.task').dataset.id;
  const tasks = state.tasks.map(task => task.id === id ? { ...task, completed: checkbox.checked } : task);
  if (!save({ ...state, tasks })) {
    checkbox.checked = !checkbox.checked;
    return;
  }
  render();
  focusTask(id, '.check');
  announce(checkbox.checked ? 'Tarefa concluída.' : 'Tarefa reaberta.');
});

list.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const id = button.closest('.task').dataset.id;
  const task = state.tasks.find(item => item.id === id);
  const action = button.dataset.action;
  if (action === 'edit') {
    openEditor(task, button);
  } else if (action === 'delete') {
    deletingId = id;
    dialogTrigger = button;
    select('#confirm-text').textContent = `A tarefa “${task.title}” será excluída.`;
    select('#delete-error').textContent = '';
    confirmDialog.showModal();
  } else {
    const visible = visibleTasks();
    const index = visible.findIndex(item => item.id === id);
    const target = visible[index + (action === 'up' ? -1 : 1)];
    if (target && moveTask(id, target.id, action === 'down')) focusTask(id, `[data-action="${action}"]`);
  }
});

select('#delete-form').addEventListener('submit', event => {
  event.preventDefault();
  const tasks = state.tasks.filter(task => task.id !== deletingId);
  if (!save({ ...state, tasks }, select('#delete-error'))) return;
  confirmDialog.close();
  render();
  search.focus();
  announce('Tarefa excluída.');
});

function moveTask(id, targetId, after) {
  if (id === targetId) return false;
  // Reordena somente as posições visíveis, preservando os itens ocultos pelo filtro.
  const visible = visibleTasks();
  const from = visible.findIndex(task => task.id === id);
  if (from < 0 || !visible.some(task => task.id === targetId)) return false;
  const visibleIds = new Set(visible.map(task => task.id));
  const [task] = visible.splice(from, 1);
  const target = visible.findIndex(item => item.id === targetId);
  visible.splice(target + Number(after), 0, task);
  let index = 0;
  const tasks = state.tasks.map(item => visibleIds.has(item.id) ? visible[index++] : item);
  if (!save({ ...state, tasks })) return false;
  render();
  announce('Ordem das tarefas atualizada.');
  return true;
}

function clearDropIndicators() {
  list.querySelectorAll('.drop-before, .drop-after').forEach(item => item.classList.remove('drop-before', 'drop-after'));
}

function isAfter(event, item) {
  const { top, height } = item.getBoundingClientRect();
  return event.clientY > top + height / 2;
}

list.addEventListener('dragstart', event => {
  if (!event.target.closest('.handle')) return;
  const item = event.target.closest('.task');
  draggedId = item.dataset.id;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', draggedId);
  item.classList.add('dragging');
});

list.addEventListener('dragover', event => {
  if (!draggedId) return;
  const item = event.target.closest('.task');
  clearDropIndicators();
  if (!item || item.dataset.id === draggedId) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  item.classList.add(isAfter(event, item) ? 'drop-after' : 'drop-before');
});

list.addEventListener('dragleave', event => {
  if (!list.contains(event.relatedTarget)) clearDropIndicators();
});

function endDrag() {
  draggedId = null;
  clearDropIndicators();
  list.querySelector('.dragging')?.classList.remove('dragging');
}

list.addEventListener('dragend', endDrag);
list.addEventListener('drop', event => {
  const item = event.target.closest('.task');
  if (!draggedId || !item) return;
  event.preventDefault();
  const id = draggedId;
  endDrag();
  moveTask(id, item.dataset.id, isAfter(event, item));
});

importButton.addEventListener('click', async () => {
  const spinner = importButton.querySelector('.spinner');
  const label = select('#import-label');
  importButton.disabled = true;
  spinner.hidden = false;
  label.textContent = 'Carregando…';
  announce('Buscando tarefas de exemplo…');

  try {
    const examples = await fetchExampleTasks();
    const ids = new Set(state.tasks.map(task => task.id));
    const newTasks = examples.filter(task => !ids.has(task.id));
    if (!newTasks.length) {
      announce('Os exemplos já estão na sua lista.');
      return;
    }
    if (!save({ ...state, tasks: [...state.tasks, ...newTasks] })) return;
    render();
    announce(newTasks.length === 1 ? '1 exemplo adicionado.' : `${newTasks.length} exemplos adicionados.`);
  } catch {
    announce('Não foi possível carregar os exemplos. Verifique sua conexão e tente novamente.', true);
  } finally {
    importButton.disabled = false;
    spinner.hidden = true;
    label.textContent = 'Carregar exemplos';
  }
});

exportButton.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state.tasks, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tarefas-${todayKey()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  announce('Download do arquivo JSON solicitado.');
});

try {
  state = storage.read();
} catch {
  announce('Não foi possível recuperar as tarefas salvas neste navegador.', true);
}
applyTheme();
render();
