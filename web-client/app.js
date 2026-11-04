// Клиент DayPlanner: все данные — через единую точку входа /graphql (API Gateway)
const API = window.DAYPLANNER_API || '/graphql';
const $ = (s) => document.querySelector(s);
let token = localStorage.getItem('token');
let mode = 'login';

const STATUS = { PLANNED: 'Запланирована', IN_PROGRESS: 'В работе', DONE: 'Выполнена', CANCELLED: 'Отменена' };
const PRIORITY = { LOW: 'низкий', MEDIUM: 'средний', HIGH: 'высокий' };
const MOOD = ['', '😞', '😕', '😐', '🙂', '😄'];

async function gql(query, variables = {}) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors?.length) {
    if (json.errors[0].extensions?.code === 'UNAUTHENTICATED' && token) logout();
    throw new Error(json.errors[0].message);
  }
  return json.data;
}

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const shift = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

// ---------- Аутентификация ----------
document.querySelectorAll('.tab').forEach((b) =>
  b.addEventListener('click', () => {
    mode = b.dataset.mode;
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === b));
    document.querySelector('.reg-only').classList.toggle('hidden', mode !== 'register');
    $('#authForm button').textContent = mode === 'login' ? 'Войти' : 'Зарегистрироваться';
  })
);

$('#authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  $('#authError').textContent = '';
  try {
    const data = mode === 'login'
      ? await gql('mutation($e:String!,$p:String!){login(email:$e,password:$p){token user{name}}}', { e: f.email, p: f.password })
      : await gql('mutation($e:String!,$p:String!,$n:String!){register(email:$e,password:$p,name:$n){token user{name}}}', { e: f.email, p: f.password, n: f.name });
    const payload = data.login || data.register;
    token = payload.token;
    localStorage.setItem('token', token);
    start();
  } catch (err) {
    $('#authError').textContent = err.message;
  }
});

function logout() {
  token = null;
  localStorage.removeItem('token');
  $('#app').classList.add('hidden');
  $('#auth').classList.remove('hidden');
}
$('#logout').addEventListener('click', logout);

// ---------- План дня ----------
const TASK_FIELDS = 'id title startTime priority status';
const ENTRY_FIELDS = 'id title content mood tags';

async function load() {
  const date = $('#date').value;
  const { daySummary: s, tasks } = await gql(
    `query($d:String!,$s:TaskSort){daySummary(date:$d){total done inProgress planned completionPercent entries{${ENTRY_FIELDS}}} tasks(date:$d,sort:$s){${TASK_FIELDS}}}`,
    { d: date, s: $('#sort').value }
  );
  $('#summary').innerHTML = `
    <div><b>${s.total}</b><span>задач</span></div>
    <div><b>${s.done}</b><span>выполнено</span></div>
    <div><b>${s.inProgress}</b><span>в работе</span></div>
    <div><b>${s.planned}</b><span>запланировано</span></div>
    <div class="progress"><span style="width:${s.completionPercent}%"></span><em>${s.completionPercent}% выполнено</em></div>`;

  $('#tasks').innerHTML = tasks.length ? tasks.map((t) => `
    <li class="task ${t.status === 'DONE' ? 'done' : ''} p-${t.priority}" data-id="${t.id}">
      <input type="checkbox" ${t.status === 'DONE' ? 'checked' : ''} data-act="toggle" aria-label="Выполнено">
      <span class="time">${t.startTime || '—'}</span>
      <span class="title">${esc(t.title)}<small>${PRIORITY[t.priority]} · ${STATUS[t.status]}</small></span>
      <button data-act="tomorrow" title="Перенести на завтра">→</button>
      <button data-act="del" title="Удалить">✕</button>
    </li>`).join('') : '<li class="muted">Задач на этот день нет</li>';

  $('#entries').innerHTML = s.entries.length ? s.entries.map((e) => `
    <li class="entry" data-id="${e.id}">
      <div><b>${MOOD[e.mood] || ''} ${esc(e.title)}</b><button data-act="del" title="Удалить">✕</button></div>
      <p>${esc(e.content)}</p>
      <div>${e.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join(' ')}</div>
    </li>`).join('') : '<li class="muted">Записей за этот день нет</li>';
}

$('#taskForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  await gql(`mutation($i:TaskInput!){createTask(input:$i){id}}`, {
    i: { date: $('#date').value, title: f.title, priority: f.priority, startTime: f.startTime || null },
  });
  e.target.reset();
  load();
});

$('#tasks').addEventListener('click', async (e) => {
  const act = e.target.dataset.act;
  const li = e.target.closest('li[data-id]');
  if (!act || !li) return;
  const id = li.dataset.id;
  if (act === 'toggle') await gql('mutation($id:ID!,$i:TaskUpdateInput!){updateTask(id:$id,input:$i){id}}', { id, i: { status: e.target.checked ? 'DONE' : 'PLANNED' } });
  if (act === 'tomorrow') await gql('mutation($id:ID!,$d:String!){moveTask(id:$id,date:$d){id}}', { id, d: shift($('#date').value, 1) });
  if (act === 'del') await gql('mutation($id:ID!){deleteTask(id:$id)}', { id });
  load();
});

$('#entryForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  await gql(`mutation($i:EntryInput!){createDiaryEntry(input:$i){id}}`, {
    i: { date: $('#date').value, title: f.title, content: f.content, mood: Number(f.mood), tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean) },
  });
  e.target.reset();
  load();
});

$('#entries').addEventListener('click', async (e) => {
  const li = e.target.closest('li[data-id]');
  if (e.target.dataset.act === 'del' && li) {
    await gql('mutation($id:ID!){deleteDiaryEntry(id:$id)}', { id: li.dataset.id });
    load();
  }
});

$('#date').addEventListener('change', load);
$('#sort').addEventListener('change', load);
$('#prevDay').addEventListener('click', () => { $('#date').value = shift($('#date').value, -1); load(); });
$('#nextDay').addEventListener('click', () => { $('#date').value = shift($('#date').value, 1); load(); });

async function start() {
  try {
    const { me } = await gql('{me{name}}');
    $('#userName').textContent = me.name;
    $('#auth').classList.add('hidden');
    $('#app').classList.remove('hidden');
    $('#date').value ||= today();
    await load();
  } catch {
    logout();
  }
}

token ? start() : logout();
