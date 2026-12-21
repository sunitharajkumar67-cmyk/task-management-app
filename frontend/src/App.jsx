import { useEffect, useState } from 'react';
import axios from 'axios';

const AUTH_API = 'https://task-management-app-m7ac.onrender.com/api/auth';
const TASK_API = 'https://task-management-app-m7ac.onrender.com/api/tasks';
const PROJ_API = 'https://task-management-app-m7ac.onrender.com/api/projects';
const STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];
const PC = { Low: '#64748b', Medium: '#2563eb', High: '#ea580c', Urgent: '#dc2626' };
const EMPTY = { title: '', description: '', priority: 'Medium', status: 'To Do', dueDate: '', project: '', assignedTo: '' };

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [isLogin, setIsLogin] = useState(true);
  const [auth, setAuth] = useState({ name: '', email: '', password: '', role: 'Member' });
  const [msg, setMsg] = useState('');
  const [view, setView] = useState('list');
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState({ status: '', priority: '', project: '', assignedTo: '', overdueOnly: false });
  const [dragId, setDragId] = useState(null);
  const [cal, setCal] = useState(() => new Date());
  const [openId, setOpenId] = useState(null);
  const [subText, setSubText] = useState('');
  const [cmtText, setCmtText] = useState('');
  const [projForm, setProjForm] = useState({ name: '', description: '' });
  const [prof, setProf] = useState({ name: user?.name || '', profilePic: user?.profilePic || '' });
  const [showNotif, setShowNotif] = useState(false);

  const loadAll = async () => {
    const [t, p, u] = await Promise.all([axios.get(TASK_API), axios.get(PROJ_API), axios.get(`${AUTH_API}/users`)]);
    setTasks(t.data); setProjects(p.data); setUsers(u.data);
  };
  useEffect(() => { if (user) { loadAll(); setProf({ name: user.name, profilePic: user.profilePic || '' }); } }, [user]);

  const submitAuth = async (e) => {
    e.preventDefault(); setMsg('');
    try {
      const r = await axios.post(AUTH_API + (isLogin ? '/login' : '/register'), auth);
      if (isLogin) { localStorage.setItem('token', r.data.token); localStorage.setItem('user', JSON.stringify(r.data.user)); setUser(r.data.user); }
      else { setMsg('Account created! Login pannunga.'); setIsLogin(true); }
    } catch (err) { setMsg(err.response?.data?.message || 'Error'); }
  };

  const logout = () => { localStorage.clear(); setUser(null); setTasks([]); };
  const overdue = (t) => t.dueDate && t.status !== 'Completed' && new Date(t.dueDate) < new Date().setHours(0, 0, 0, 0);
  const dueToday = (t) => t.dueDate && t.status !== 'Completed' && t.dueDate.slice(0, 10) === new Date().toISOString().slice(0, 10);
  const notifs = tasks.filter(t => overdue(t) || dueToday(t));

  const saveTask = async (e) => {
    e.preventDefault();
    const data = { ...form, createdBy: user.id };
    if (!data.dueDate) delete data.dueDate;
    editId ? await axios.put(`${TASK_API}/${editId}`, data) : await axios.post(TASK_API, data);
    setEditId(null); setForm(EMPTY); loadAll();
  };

  const setStatus = async (id, status) => { await axios.put(`${TASK_API}/${id}`, { status }); loadAll(); };
  const delTask = async (id) => { if (confirm('Delete?')) { await axios.delete(`${TASK_API}/${id}`); loadAll(); } };
  const addSub = async (id) => { if (!subText.trim()) return; await axios.post(`${TASK_API}/${id}/subtasks`, { title: subText }); setSubText(''); loadAll(); };
  const toggleSub = async (id, sid) => { await axios.patch(`${TASK_API}/${id}/subtasks/${sid}`); loadAll(); };
  const addCmt = async (id) => { if (!cmtText.trim()) return; await axios.post(`${TASK_API}/${id}/comments`, { author: user.name, text: cmtText }); setCmtText(''); loadAll(); };
  const addProj = async (e) => { e.preventDefault(); await axios.post(PROJ_API, { ...projForm, createdBy: user.name }); setProjForm({ name: '', description: '' }); loadAll(); };
  const delProj = async (id) => { if (confirm('Delete project?')) { await axios.delete(`${PROJ_API}/${id}`); loadAll(); } };
  const changeRole = async (id, role) => { await axios.patch(`${AUTH_API}/users/${id}/role`, { role }); loadAll(); };
  const delUser = async (id) => { if (confirm('Delete user?')) { await axios.delete(`${AUTH_API}/users/${id}`); loadAll(); } };
  const saveProfile = async (e) => {
    e.preventDefault();
    const r = await axios.put(`${AUTH_API}/profile/${user.id}`, prof);
    localStorage.setItem('user', JSON.stringify(r.data)); setUser(r.data); alert('Profile updated!');
  };

  const list = tasks.filter(t =>
    t.title.toLowerCase().includes(search.toLowerCase()) &&
    (!filter.status || t.status === filter.status) &&
    (!filter.priority || t.priority === filter.priority) &&
    (!filter.project || t.project === filter.project) &&
    (!filter.assignedTo || t.assignedTo === filter.assignedTo) &&
    (!filter.overdueOnly || overdue(t))
  );

  const completed = tasks.filter(t => t.status === 'Completed').length;
  const rate = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const y = cal.getFullYear(), m = cal.getMonth();
  const cells = [...Array(new Date(y, m, 1).getDay()).fill(null), ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => i + 1)];
  const dayTasks = (d) => d ? tasks.filter(t => t.dueDate?.slice(0, 10) === `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`) : [];
  const tabs = ['list', 'projects', 'kanban', 'calendar', 'reports', 'profile', ...(user?.role === 'Admin' ? ['admin'] : [])];

  if (!user) return (
    <div style={S.center}>
      <form onSubmit={submitAuth} style={{ ...S.card, width: 340, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ margin: 0, textAlign: 'center' }}>{isLogin ? 'Login' : 'Register'}</h2>
        {!isLogin && <>
          <input style={S.in} placeholder="Name" required value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} />
          <select style={S.in} value={auth.role} onChange={e => setAuth({ ...auth, role: e.target.value })}><option>Member</option><option>Manager</option><option>Admin</option></select>
        </>}
        <input style={S.in} type="email" placeholder="Email" required value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} />
        <input style={S.in} type="password" placeholder="Password" required value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} />
        <button style={S.btn}>{isLogin ? 'Login' : 'Register'}</button>
        {msg && <p style={{ color: '#2563eb', textAlign: 'center', margin: 0 }}>{msg}</p>}
        <small style={{ textAlign: 'center' }}><span onClick={() => setIsLogin(!isLogin)} style={{ color: '#2563eb', cursor: 'pointer', fontWeight: 'bold' }}>{isLogin ? 'Create Account' : 'Back to Login'}</span></small>
      </form>
    </div>
  );

  return (
    <div style={{ maxWidth: 1150, margin: 'auto', padding: 16 }}>
      <div style={S.row}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {user.profilePic && <img src={user.profilePic} alt="" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover' }} />}
          <div><h2 style={{ margin: 0 }}>Task Manager</h2><small>{user.name} ({user.role})</small></div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {tabs.map(v => (
            <button key={v} onClick={() => setView(v)} style={{ ...S.tab, background: view === v ? '#2563eb' : '#e2e8f0', color: view === v ? '#fff' : '#0f172a' }}>{v.toUpperCase()}</button>
          ))}
          <button onClick={() => setShowNotif(!showNotif)} style={{ ...S.tab, background: '#f59e0b', color: '#fff' }}>Alerts ({notifs.length})</button>
          <button onClick={logout} style={{ ...S.btn, background: '#ef4444' }}>Logout</button>
        </div>
      </div>

      {showNotif && (
        <div style={{ ...S.card, marginBottom: 14, borderLeft: '4px solid #f59e0b' }}>
          <b>Notifications & Reminders</b>
          {notifs.length === 0 ? <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>No overdue or due-today tasks!</div> :
            notifs.map(t => <div key={t._id} style={{ fontSize: 13, marginTop: 4, color: overdue(t) ? '#dc2626' : '#ea580c' }}>• <b>{t.title}</b> — {overdue(t) ? 'Overdue' : 'Due Today'} ({t.dueDate.slice(0, 10)})</div>)}
        </div>
      )}

      <div style={S.grid4}>
        {[['Total', tasks.length, '#2563eb', false], ['Completed', completed, '#16a34a', false], ['Pending', tasks.length - completed, '#ea580c', false], ['Overdue (Click to Filter)', tasks.filter(overdue).length, '#dc2626', true]].map(([l, v, c, isOv]) => (
          <div key={l} onClick={() => { if (isOv) { setView('list'); setFilter({ ...filter, overdueOnly: !filter.overdueOnly }); } }} style={{ ...S.card, borderTop: `4px solid ${c}`, cursor: isOv ? 'pointer' : 'default', outline: isOv && filter.overdueOnly ? '2px solid #dc2626' : 'none' }}>
            <small>{l}</small><h2 style={{ margin: 0, color: c }}>{v}</h2>
          </div>
        ))}
      </div>

      {view === 'list' && <>
        <form onSubmit={saveTask} style={{ ...S.card, ...S.grid4, marginBottom: 14 }}>
          <input style={S.in} required placeholder="Task Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          <input style={S.in} placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <select style={S.in} value={form.project} onChange={e => setForm({ ...form, project: e.target.value })}><option value="">No Project</option>{projects.map(p => <option key={p._id} value={p.name}>{p.name}</option>)}</select>
          <select style={S.in} value={form.assignedTo} onChange={e => setForm({ ...form, assignedTo: e.target.value })}><option value="">Unassigned</option>{users.map(u => <option key={u._id} value={u.name}>{u.name}</option>)}</select>
          <select style={S.in} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{Object.keys(PC).map(p => <option key={p}>{p}</option>)}</select>
          <select style={S.in} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
          <input style={S.in} type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
          <button style={S.btn}>{editId ? 'Update' : 'Add Task'}</button>
        </form>

        <div style={S.card}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <input style={{ ...S.in, flex: 2 }} placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
            <select style={S.in} value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}><option value="">All Status</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
            <select style={S.in} value={filter.priority} onChange={e => setFilter({ ...filter, priority: e.target.value })}><option value="">All Priority</option>{Object.keys(PC).map(p => <option key={p}>{p}</option>)}</select>
            <select style={S.in} value={filter.project} onChange={e => setFilter({ ...filter, project: e.target.value })}><option value="">All Projects</option>{projects.map(p => <option key={p._id} value={p.name}>{p.name}</option>)}</select>
            <select style={S.in} value={filter.assignedTo} onChange={e => setFilter({ ...filter, assignedTo: e.target.value })}><option value="">All Members</option>{users.map(u => <option key={u._id} value={u.name}>{u.name}</option>)}</select>
            {filter.overdueOnly && <button style={{ ...S.tab, background: '#dc2626', color: '#fff' }} onClick={() => setFilter({ ...filter, overdueOnly: false })}>Clear Overdue</button>}
          </div>
          {list.map(t => (
            <div key={t._id} style={{ ...S.taskBox, borderLeft: `5px solid ${overdue(t) ? '#dc2626' : PC[t.priority]}` }}>
              <div style={S.row}>
                <div>
                  <b>{t.title}</b> <span style={{ ...S.tag, background: PC[t.priority] }}>{t.priority}</span> {overdue(t) && <span style={{ ...S.tag, background: '#991b1b' }}>OVERDUE</span>} {t.project && <span style={{ ...S.tag, background: '#0f172a' }}>{t.project}</span>}
                  <div style={{ fontSize: 13, color: '#64748b' }}>{t.description} {t.assignedTo && `• Assigned: ${t.assignedTo}`} {t.dueDate && `• Due: ${t.dueDate.slice(0, 10)}`}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <select style={S.in} value={t.status} onChange={e => setStatus(t._id, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
                  <button style={S.tab} onClick={() => setOpenId(openId === t._id ? null : t._id)}>{openId === t._id ? 'Hide' : 'Details'}</button>
                  <button style={{ ...S.tab, background: '#0ea5e9', color: '#fff' }} onClick={() => { setEditId(t._id); setForm({ title: t.title, description: t.description || '', priority: t.priority, status: t.status, dueDate: t.dueDate?.slice(0, 10) || '', project: t.project || '', assignedTo: t.assignedTo || '' }); }}>Edit</button>
                  <button style={{ ...S.tab, background: '#ef4444', color: '#fff' }} onClick={() => delTask(t._id)}>Delete</button>
                </div>
              </div>
              {openId === t._id && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
                  <div>
                    <b>Subtasks ({t.subtasks?.length || 0})</b>
                    {(t.subtasks || []).map(s => <label key={s._id} style={{ display: 'block', fontSize: 13, marginTop: 4 }}><input type="checkbox" checked={s.done} onChange={() => toggleSub(t._id, s._id)} /> <span style={{ textDecoration: s.done ? 'line-through' : 'none' }}>{s.title}</span></label>)}
                    <div style={{ display: 'flex', gap: 4, marginTop: 6 }}><input style={{ ...S.in, flex: 1 }} placeholder="Add subtask..." value={subText} onChange={e => setSubText(e.target.value)} /><button style={S.btn} onClick={() => addSub(t._id)}>+</button></div>
                  </div>
                  <div>
                    <b>Comments ({t.comments?.length || 0})</b>
                    {(t.comments || []).map((c, i) => <div key={i} style={{ fontSize: 13, marginTop: 4 }}><b>{c.author}:</b> {c.text}</div>)}
                    <div style={{ display: 'flex', gap: 4, marginTop: 6 }}><input style={{ ...S.in, flex: 1 }} placeholder="Write comment..." value={cmtText} onChange={e => setCmtText(e.target.value)} /><button style={S.btn} onClick={() => addCmt(t._id)}>Send</button></div>
                  </div>
                  <div>
                    <b>Activity History</b>
                    {(t.history || []).slice(-5).reverse().map((h, i) => <div key={i} style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>• {h.action}</div>)}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </>}

      {view === 'projects' && (
        <div style={S.card}>
          <form onSubmit={addProj} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <input style={{ ...S.in, flex: 1 }} required placeholder="Project Name *" value={projForm.name} onChange={e => setProjForm({ ...projForm, name: e.target.value })} />
            <input style={{ ...S.in, flex: 2 }} placeholder="Description" value={projForm.description} onChange={e => setProjForm({ ...projForm, description: e.target.value })} />
            <button style={S.btn}>Create Project</button>
          </form>
          {projects.map(p => (
            <div key={p._id} style={{ ...S.taskBox, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><b>{p.name}</b> <small style={{ color: '#64748b' }}>({tasks.filter(t => t.project === p.name).length} tasks)</small><div style={{ fontSize: 13, color: '#64748b' }}>{p.description}</div></div>
              <button style={{ ...S.tab, background: '#ef4444', color: '#fff' }} onClick={() => delProj(p._id)}>Delete</button>
            </div>
          ))}
        </div>
      )}

      {view === 'kanban' && (
        <div style={S.grid4}>
          {STATUSES.map(st => (
            <div key={st} onDragOver={e => e.preventDefault()} onDrop={() => dragId && (setStatus(dragId, st), setDragId(null))} style={{ ...S.card, minHeight: 240 }}>
              <b style={{ display: 'block', marginBottom: 8 }}>{st} ({tasks.filter(t => t.status === st).length})</b>
              {tasks.filter(t => t.status === st).map(t => (
                <div key={t._id} draggable onDragStart={() => setDragId(t._id)} style={{ ...S.taskBox, cursor: 'grab', borderLeft: `4px solid ${PC[t.priority]}` }}>
                  <b>{t.title}</b> <span style={{ ...S.tag, background: PC[t.priority] }}>{t.priority}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {view === 'calendar' && (
        <div style={S.card}>
          <div style={S.row}><button style={S.tab} onClick={() => setCal(new Date(y, m - 1, 1))}>←</button><b>{cal.toLocaleString('default', { month: 'long', year: 'numeric' })}</b><button style={S.tab} onClick={() => setCal(new Date(y, m + 1, 1))}>→</button></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4 }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <b key={d} style={{ textAlign: 'center', fontSize: 12 }}>{d}</b>)}
            {cells.map((d, i) => (
              <div key={i} style={{ minHeight: 65, padding: 4, border: '1px solid #e2e8f0', borderRadius: 6, background: d ? '#f8fafc' : 'transparent' }}>
                {d && <><small><b>{d}</b></small>{dayTasks(d).map(t => <div key={t._id} style={{ ...S.tag, display: 'block', marginTop: 2, background: PC[t.priority] }}>{t.title}</div>)}</>}
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'reports' && (
        <div style={S.card}>
          <h3 style={{ marginTop: 0 }}>Completion Rate: {rate}%</h3>
          <div style={{ background: '#e2e8f0', borderRadius: 99, height: 18, overflow: 'hidden', marginBottom: 16 }}><div style={{ background: '#16a34a', width: `${rate}%`, height: '100%' }} /></div>
          <div style={S.grid4}>
            <div><b>By Status</b>{STATUSES.map(s => <div key={s} style={{ fontSize: 13, marginTop: 6 }}>{s}: <b>{tasks.filter(t => t.status === s).length}</b></div>)}</div>
            <div><b>By Priority</b>{Object.keys(PC).map(p => <div key={p} style={{ fontSize: 13, marginTop: 6, color: PC[p] }}>{p}: <b>{tasks.filter(t => t.priority === p).length}</b></div>)}</div>
            <div><b>Team Productivity</b>{users.map(u => <div key={u._id} style={{ fontSize: 13, marginTop: 6 }}>{u.name}: <b>{tasks.filter(t => t.assignedTo === u.name && t.status === 'Completed').length} done</b></div>)}</div>
          </div>
        </div>
      )}

      {view === 'profile' && (
        <form onSubmit={saveProfile} style={{ ...S.card, maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 style={{ margin: 0 }}>User Profile</h3>
          <input style={S.in} value={prof.name} onChange={e => setProf({ ...prof, name: e.target.value })} placeholder="Full Name" />
          <input style={S.in} value={prof.profilePic} onChange={e => setProf({ ...prof, profilePic: e.target.value })} placeholder="Profile Picture URL (optional)" />
          <button style={S.btn}>Save Profile</button>
        </form>
      )}

      {view === 'admin' && user.role === 'Admin' && (
        <div style={S.card}>
          <h3 style={{ marginTop: 0 }}>Admin Panel ({users.length} Users • {projects.length} Projects • {tasks.length} Tasks)</h3>
          {users.map(u => (
            <div key={u._id} style={{ ...S.taskBox, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div><b>{u.name}</b> <small style={{ color: '#64748b' }}>({u.email})</small></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <select style={S.in} value={u.role} onChange={e => changeRole(u._id, e.target.value)}><option>Member</option><option>Manager</option><option>Admin</option></select>
                {u._id !== user.id && <button style={{ ...S.tab, background: '#ef4444', color: '#fff' }} onClick={() => delUser(u._id)}>Delete</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const S = {
  center: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { background: '#fff', padding: 14, borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 14 },
  taskBox: { padding: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 8 },
  in: { padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a' },
  btn: { padding: '8px 14px', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' },
  tab: { padding: '7px 12px', borderRadius: 6, border: 'none', background: '#e2e8f0', color: '#0f172a', fontWeight: 'bold', cursor: 'pointer' },
  tag: { color: '#fff', fontSize: 11, padding: '2px 6px', borderRadius: 4 },
};
