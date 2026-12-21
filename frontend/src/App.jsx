import { useEffect, useState } from 'react';
import axios from 'axios';

const BASE = 'https://task-management-app-m7ac.onrender.com/api';
const AUTH_API = `${BASE}/auth`;
const TASK_API = `${BASE}/tasks`;
const PROJ_API = `${BASE}/projects`;
const STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];
const PC = { Low: '#64748b', Medium: '#2563eb', High: '#ea580c', Urgent: '#dc2626' };
const SC = { 'To Do': '#64748b', 'In Progress': '#2563eb', 'In Review': '#9333ea', Completed: '#16a34a' };
const EMPTY = { title: '', description: '', priority: 'Medium', status: 'To Do', dueDate: '', project: '', assignedTo: '' };

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [dark, setDark] = useState(() => localStorage.getItem('dark') === 'true');
  const [isLogin, setIsLogin] = useState(true);
  const [auth, setAuth] = useState({ name: '', email: '', password: '', role: 'Member' });
  const [view, setView] = useState('list');
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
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
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [showNotif, setShowNotif] = useState(false);

  const notify = (text, type = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  const toggleDark = () => {
    setDark(d => { localStorage.setItem('dark', !d); return !d; });
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [t, p, u] = await Promise.all([axios.get(TASK_API), axios.get(PROJ_API), axios.get(`${AUTH_API}/users`)]);
      setTasks(t.data); setProjects(p.data); setUsers(u.data);
    } catch { notify('Failed to load data', 'err'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (user) { loadAll(); setProf({ name: user.name, profilePic: user.profilePic || '' }); }
  }, [user]);

  const submitAuth = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const r = await axios.post(AUTH_API + (isLogin ? '/login' : '/register'), auth);
      if (isLogin) {
        localStorage.setItem('token', r.data.token);
        localStorage.setItem('user', JSON.stringify(r.data.user));
        setUser(r.data.user);
        notify(`Welcome back, ${r.data.user.name}!`);
      } else {
        notify('Account created! Please login.');
        setIsLogin(true);
      }
    } catch (err) {
      notify(err.response?.data?.message || 'Auth failed', 'err');
    } finally { setLoading(false); }
  };

  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null); setTasks([]); };
  const overdue = (t) => t.dueDate && t.status !== 'Completed' && new Date(t.dueDate) < new Date().setHours(0, 0, 0, 0);
  const dueToday = (t) => t.dueDate && t.status !== 'Completed' && t.dueDate.slice(0, 10) === new Date().toISOString().slice(0, 10);
  const notifs = tasks.filter(t => overdue(t) || dueToday(t));

  const saveTask = async (e) => {
    e.preventDefault();
    const data = { ...form, createdBy: user.id };
    if (!data.dueDate) delete data.dueDate;
    try {
      if (editId) { await axios.put(`${TASK_API}/${editId}`, data); notify('Task updated!'); }
      else { await axios.post(TASK_API, data); notify('Task added!'); }
      setEditId(null); setForm(EMPTY); loadAll();
    } catch { notify('Could not save task', 'err'); }
  };

  const setStatus = async (id, status) => { await axios.put(`${TASK_API}/${id}`, { status }); notify(`Moved to ${status}`); loadAll(); };
  const delTask = async (id) => { if (confirm('Delete this task?')) { await axios.delete(`${TASK_API}/${id}`); notify('Task deleted'); loadAll(); } };
  const addSub = async (id) => { if (!subText.trim()) return; await axios.post(`${TASK_API}/${id}/subtasks`, { title: subText }); setSubText(''); loadAll(); };
  const toggleSub = async (id, sid) => { await axios.patch(`${TASK_API}/${id}/subtasks/${sid}`); loadAll(); };
  const addCmt = async (id) => { if (!cmtText.trim()) return; await axios.post(`${TASK_API}/${id}/comments`, { author: user.name, text: cmtText }); setCmtText(''); loadAll(); };

  const uploadFile = (id, file) => {
    if (!file) return;
    if (file.size > 1024 * 1024) return notify('Max file size is 1 MB', 'err');
    const reader = new FileReader();
    reader.onload = async () => {
      await axios.post(`${TASK_API}/${id}/attachments`, { name: file.name, dataUrl: reader.result });
      notify('File attached!'); loadAll();
    };
    reader.readAsDataURL(file);
  };

  const delFile = async (id, attId) => { await axios.delete(`${TASK_API}/${id}/attachments/${attId}`); notify('Attachment removed'); loadAll(); };
  const addProj = async (e) => { e.preventDefault(); await axios.post(PROJ_API, { ...projForm, createdBy: user.name }); setProjForm({ name: '', description: '' }); notify('Project created!'); loadAll(); };
  const delProj = async (id) => { if (confirm('Delete project?')) { await axios.delete(`${PROJ_API}/${id}`); notify('Project deleted'); loadAll(); } };
  const changeRole = async (id, role) => { await axios.patch(`${AUTH_API}/users/${id}/role`, { role }); notify('Role updated'); loadAll(); };
  const delUser = async (id) => { if (confirm('Delete user?')) { await axios.delete(`${AUTH_API}/users/${id}`); notify('User removed'); loadAll(); } };

  const saveProfile = async (e) => {
    e.preventDefault();
    const r = await axios.put(`${AUTH_API}/profile/${user.id}`, prof);
    localStorage.setItem('user', JSON.stringify(r.data)); setUser(r.data); notify('Profile updated!');
  };

  const changePwd = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${AUTH_API}/change-password/${user.id}`, pwd);
      setPwd({ currentPassword: '', newPassword: '' }); notify('Password changed!');
    } catch (err) { notify(err.response?.data?.message || 'Password update failed', 'err'); }
  };

  const T = dark
    ? { bg: '#0f172a', card: '#1e293b', soft: '#0f172a', text: '#f1f5f9', muted: '#94a3b8', border: '#334155', inputBg: '#0f172a' }
    : { bg: '#f1f5f9', card: '#ffffff', soft: '#f8fafc', text: '#0f172a', muted: '#64748b', border: '#e2e8f0', inputBg: '#ffffff' };

  const inStyle = { padding: '9px 11px', borderRadius: 8, border: `1px solid ${T.border}`, background: T.inputBg, color: T.text, fontSize: 14 };
  const cardStyle = { background: T.card, color: T.text, padding: 16, borderRadius: 12, boxShadow: dark ? '0 2px 10px rgba(0,0,0,0.4)' : '0 2px 10px rgba(0,0,0,0.06)', border: `1px solid ${T.border}` };
  const btnStyle = { padding: '9px 14px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer', fontSize: 13 };
  const tabStyle = (active) => ({ padding: '8px 12px', borderRadius: 8, border: 'none', background: active ? '#2563eb' : 'transparent', color: active ? '#fff' : T.text, fontWeight: 600, cursor: 'pointer', textAlign: 'left', fontSize: 13 });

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
  const tabs = [['list', 'Tasks & List'], ['projects', 'Projects'], ['kanban', 'Kanban Board'], ['calendar', 'Calendar'], ['reports', 'Reports'], ['profile', 'Profile'], ...(user?.role === 'Admin' ? [['admin', 'Admin Panel']] : [])];

  if (!user) return (
    <div style={{ minHeight: '100vh', background: T.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      {toast && <div style={{ position: 'fixed', bottom: 20, right: 20, background: toast.type === 'err' ? '#dc2626' : '#16a34a', color: '#fff', padding: '10px 16px', borderRadius: 8, fontWeight: 'bold', zIndex: 99 }}>{toast.text}</div>}
      <form onSubmit={submitAuth} style={{ ...cardStyle, width: 360, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, textAlign: 'center' }}>{isLogin ? 'Task Manager Login' : 'Create Account'}</h2>
        {!isLogin && <>
          <input style={inStyle} placeholder="Full Name" required value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} />
          <select style={inStyle} value={auth.role} onChange={e => setAuth({ ...auth, role: e.target.value })}><option>Member</option><option>Manager</option><option>Admin</option></select>
        </>}
        <input style={inStyle} type="email" placeholder="Email" required value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} />
        <input style={inStyle} type="password" placeholder="Password" required value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} />
        <button style={btnStyle} disabled={loading}>{loading ? 'Connecting...' : (isLogin ? 'Login' : 'Register')}</button>
        <small style={{ textAlign: 'center', color: T.muted }}>
          <span onClick={() => setIsLogin(!isLogin)} style={{ color: '#2563eb', cursor: 'pointer', fontWeight: 'bold' }}>{isLogin ? 'Create a new account' : 'Back to Login'}</span>
        </small>
      </form>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: T.bg, color: T.text, display: 'flex', flexWrap: 'wrap' }}>
      {toast && <div style={{ position: 'fixed', bottom: 20, right: 20, background: toast.type === 'err' ? '#dc2626' : '#16a34a', color: '#fff', padding: '10px 16px', borderRadius: 8, fontWeight: 'bold', zIndex: 99, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>{toast.text}</div>}

      <aside style={{ width: '220px', flexGrow: 1, maxWidth: '100%', background: T.card, borderRight: `1px solid ${T.border}`, padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          {user.profilePic ? <img src={user.profilePic} alt="" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover' }} /> : <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>{user.name?.[0]?.toUpperCase()}</div>}
          <div><b style={{ display: 'block', fontSize: 15 }}>Task Manager</b><small style={{ color: T.muted }}>{user.name} ({user.role})</small></div>
        </div>
        {tabs.map(([id, label]) => <button key={id} onClick={() => setView(id)} style={tabStyle(view === id)}>{label}</button>)}
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 12 }}>
          <button onClick={() => setShowNotif(!showNotif)} style={{ ...btnStyle, background: '#f59e0b' }}>Alerts ({notifs.length})</button>
          <button onClick={toggleDark} style={{ ...btnStyle, background: dark ? '#334155' : '#0f172a' }}>{dark ? 'Light Mode' : 'Dark Mode'}</button>
          <button onClick={logout} style={{ ...btnStyle, background: '#ef4444' }}>Logout</button>
        </div>
      </aside>

      <main style={{ flex: 999, minWidth: 300, padding: 18, maxWidth: 1200 }}>
        {loading && <div style={{ ...cardStyle, marginBottom: 12, color: '#2563eb', fontWeight: 'bold' }}>Syncing with cloud server...</div>}

        {showNotif && (
          <div style={{ ...cardStyle, marginBottom: 14, borderLeft: '4px solid #f59e0b' }}>
            <b>Notifications & Reminders</b>
            {notifs.length === 0 ? <div style={{ fontSize: 13, color: T.muted, marginTop: 4 }}>All caught up — no overdue or due-today tasks!</div> :
              notifs.map(t => <div key={t._id} style={{ fontSize: 13, marginTop: 4, color: overdue(t) ? '#dc2626' : '#ea580c' }}>• <b>{t.title}</b> — {overdue(t) ? 'Overdue' : 'Due Today'} ({t.dueDate.slice(0, 10)})</div>)}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 16 }}>
          {[['Total Tasks', tasks.length, '#2563eb', false], ['Completed', completed, '#16a34a', false], ['Pending', tasks.length - completed, '#ea580c', false], ['Overdue (Filter)', tasks.filter(overdue).length, '#dc2626', true]].map(([l, v, c, isOv]) => (
            <div key={l} onClick={() => { if (isOv) { setView('list'); setFilter({ ...filter, overdueOnly: !filter.overdueOnly }); } }} style={{ ...cardStyle, borderTop: `4px solid ${c}`, cursor: isOv ? 'pointer' : 'default', outline: isOv && filter.overdueOnly ? '2px solid #dc2626' : 'none' }}>
              <small style={{ color: T.muted }}>{l}</small><h2 style={{ margin: '4px 0 0', color: c }}>{v}</h2>
            </div>
          ))}
        </div>

        {view === 'list' && <>
          <form onSubmit={saveTask} style={{ ...cardStyle, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10, marginBottom: 16 }}>
            <input style={inStyle} required placeholder="Task Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input style={inStyle} placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            <select style={inStyle} value={form.project} onChange={e => setForm({ ...form, project: e.target.value })}><option value="">No Project</option>{projects.map(p => <option key={p._id} value={p.name}>{p.name}</option>)}</select>
            <select style={inStyle} value={form.assignedTo} onChange={e => setForm({ ...form, assignedTo: e.target.value })}><option value="">Unassigned</option>{users.map(u => <option key={u._id} value={u.name}>{u.name}</option>)}</select>
            <select style={inStyle} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{Object.keys(PC).map(p => <option key={p}>{p}</option>)}</select>
            <select style={inStyle} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
            <input style={inStyle} type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
            <button style={btnStyle}>{editId ? 'Update Task' : 'Add Task'}</button>
          </form>

          <div style={cardStyle}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <input style={{ ...inStyle, flex: 2, minWidth: 160 }} placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} />
              <select style={inStyle} value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}><option value="">All Status</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
              <select style={inStyle} value={filter.priority} onChange={e => setFilter({ ...filter, priority: e.target.value })}><option value="">All Priority</option>{Object.keys(PC).map(p => <option key={p}>{p}</option>)}</select>
              <select style={inStyle} value={filter.project} onChange={e => setFilter({ ...filter, project: e.target.value })}><option value="">All Projects</option>{projects.map(p => <option key={p._id} value={p.name}>{p.name}</option>)}</select>
              <select style={inStyle} value={filter.assignedTo} onChange={e => setFilter({ ...filter, assignedTo: e.target.value })}><option value="">All Members</option>{users.map(u => <option key={u._id} value={u.name}>{u.name}</option>)}</select>
              {filter.overdueOnly && <button style={{ ...btnStyle, background: '#dc2626' }} onClick={() => setFilter({ ...filter, overdueOnly: false })}>Clear Overdue</button>}
            </div>

            {list.length === 0 ? <p style={{ textAlign: 'center', color: T.muted }}>No tasks match your filters.</p> :
              list.map(t => (
                <div key={t._id} style={{ padding: 12, background: T.soft, border: `1px solid ${T.border}`, borderRadius: 10, marginBottom: 10, borderLeft: `5px solid ${overdue(t) ? '#dc2626' : PC[t.priority]}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <b>{t.title}</b>{' '}
                      <span style={{ color: '#fff', fontSize: 11, padding: '2px 7px', borderRadius: 99, background: PC[t.priority] }}>{t.priority}</span>{' '}
                      {overdue(t) && <span style={{ color: '#fff', fontSize: 11, padding: '2px 7px', borderRadius: 99, background: '#991b1b' }}>OVERDUE</span>}{' '}
                      {t.project && <span style={{ color: '#fff', fontSize: 11, padding: '2px 7px', borderRadius: 99, background: '#334155' }}>{t.project}</span>}
                      <div style={{ fontSize: 13, color: T.muted, marginTop: 3 }}>
                        {t.description} {t.assignedTo && `• ${t.assignedTo}`} {t.dueDate && `• Due: ${t.dueDate.slice(0, 10)}`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <select style={inStyle} value={t.status} onChange={e => setStatus(t._id, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
                      <button style={{ ...btnStyle, background: '#475569' }} onClick={() => setOpenId(openId === t._id ? null : t._id)}>{openId === t._id ? 'Hide' : 'Details'}</button>
                      <button style={{ ...btnStyle, background: '#0ea5e9' }} onClick={() => { setEditId(t._id); setForm({ title: t.title, description: t.description || '', priority: t.priority, status: t.status, dueDate: t.dueDate?.slice(0, 10) || '', project: t.project || '', assignedTo: t.assignedTo || '' }); }}>Edit</button>
                      <button style={{ ...btnStyle, background: '#ef4444' }} onClick={() => delTask(t._id)}>Delete</button>
                    </div>
                  </div>
                  {openId === t._id && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${T.border}`, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
                      <div>
                        <b>Subtasks ({t.subtasks?.length || 0})</b>
                        {(t.subtasks || []).map(s => <label key={s._id} style={{ display: 'block', fontSize: 13, marginTop: 4 }}><input type="checkbox" checked={s.done} onChange={() => toggleSub(t._id, s._id)} /> <span style={{ textDecoration: s.done ? 'line-through' : 'none' }}>{s.title}</span></label>)}
                        <div style={{ display: 'flex', gap: 4, marginTop: 6 }}><input style={{ ...inStyle, flex: 1 }} placeholder="Add subtask..." value={subText} onChange={e => setSubText(e.target.value)} /><button style={btnStyle} onClick={() => addSub(t._id)}>+</button></div>
                      </div>
                      <div>
                        <b>Comments ({t.comments?.length || 0})</b>
                        {(t.comments || []).map((c, i) => <div key={i} style={{ fontSize: 13, marginTop: 4 }}><b>{c.author}:</b> {c.text}</div>)}
                        <div style={{ display: 'flex', gap: 4, marginTop: 6 }}><input style={{ ...inStyle, flex: 1 }} placeholder="Write comment..." value={cmtText} onChange={e => setCmtText(e.target.value)} /><button style={btnStyle} onClick={() => addCmt(t._id)}>Send</button></div>
                      </div>
                      <div>
                        <b>Attachments ({t.attachments?.length || 0})</b>
                        {(t.attachments || []).map(a => (
                          <div key={a._id} style={{ fontSize: 13, marginTop: 4, display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                            <a href={a.dataUrl} download={a.name} style={{ color: '#2563eb' }}>{a.name}</a>
                            <span onClick={() => delFile(t._id, a._id)} style={{ color: '#ef4444', cursor: 'pointer' }}>×</span>
                          </div>
                        ))}
                        <input type="file" onChange={e => uploadFile(t._id, e.target.files[0])} style={{ marginTop: 8, fontSize: 12, maxWidth: '100%' }} />
                      </div>
                      <div>
                        <b>Activity History</b>
                        {(t.history || []).slice(-5).reverse().map((h, i) => <div key={i} style={{ fontSize: 12, color: T.muted, marginTop: 4 }}>• {h.action}</div>)}
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </>}

        {view === 'projects' && (
          <div style={cardStyle}>
            <form onSubmit={addProj} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <input style={{ ...inStyle, flex: 1 }} required placeholder="Project Name *" value={projForm.name} onChange={e => setProjForm({ ...projForm, name: e.target.value })} />
              <input style={{ ...inStyle, flex: 2 }} placeholder="Description" value={projForm.description} onChange={e => setProjForm({ ...projForm, description: e.target.value })} />
              <button style={btnStyle}>Create Project</button>
            </form>
            {projects.map(p => (
              <div key={p._id} style={{ padding: 12, background: T.soft, border: `1px solid ${T.border}`, borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><b>{p.name}</b> <small style={{ color: T.muted }}>({tasks.filter(t => t.project === p.name).length} tasks)</small><div style={{ fontSize: 13, color: T.muted }}>{p.description}</div></div>
                <button style={{ ...btnStyle, background: '#ef4444' }} onClick={() => delProj(p._id)}>Delete</button>
              </div>
            ))}
          </div>
        )}

        {view === 'kanban' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {STATUSES.map(st => (
              <div key={st} onDragOver={e => e.preventDefault()} onDrop={() => dragId && (setStatus(dragId, st), setDragId(null))} style={{ ...cardStyle, minHeight: 260, borderTop: `4px solid ${SC[st]}` }}>
                <b style={{ display: 'block', marginBottom: 10 }}>{st} ({tasks.filter(t => t.status === st).length})</b>
                {tasks.filter(t => t.status === st).map(t => (
                  <div key={t._id} draggable onDragStart={() => setDragId(t._id)} style={{ padding: 10, background: T.soft, border: `1px solid ${T.border}`, borderRadius: 8, marginBottom: 8, cursor: 'grab', borderLeft: `4px solid ${PC[t.priority]}` }}>
                    <b style={{ fontSize: 14 }}>{t.title}</b>
                    <div style={{ marginTop: 4 }}><span style={{ color: '#fff', fontSize: 11, padding: '2px 6px', borderRadius: 99, background: PC[t.priority] }}>{t.priority}</span></div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {view === 'calendar' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <button style={btnStyle} onClick={() => setCal(new Date(y, m - 1, 1))}>←</button>
              <b>{cal.toLocaleString('default', { month: 'long', year: 'numeric' })}</b>
              <button style={btnStyle} onClick={() => setCal(new Date(y, m + 1, 1))}>→</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <b key={d} style={{ textAlign: 'center', fontSize: 12, color: T.muted }}>{d}</b>)}
              {cells.map((d, i) => (
                <div key={i} style={{ minHeight: 68, padding: 4, border: `1px solid ${T.border}`, borderRadius: 6, background: d ? T.soft : 'transparent' }}>
                  {d && <><small><b>{d}</b></small>{dayTasks(d).map(t => <div key={t._id} style={{ color: '#fff', fontSize: 10, padding: '2px 4px', borderRadius: 4, marginTop: 2, background: PC[t.priority], overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>)}</>}
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'reports' && (
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Completion Rate: {rate}%</h3>
            <div style={{ background: T.border, borderRadius: 99, height: 18, overflow: 'hidden', marginBottom: 20 }}>
              <div style={{ background: '#16a34a', width: `${rate}%`, height: '100%', transition: 'width 0.3s' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
              <div>
                <b>By Status</b>
                {STATUSES.map(s => {
                  const c = tasks.filter(t => t.status === s).length;
                  const pct = tasks.length ? Math.round((c / tasks.length) * 100) : 0;
                  return <div key={s} style={{ marginTop: 8, fontSize: 13 }}>{s}: <b>{c}</b><div style={{ background: T.border, height: 8, borderRadius: 99, marginTop: 3 }}><div style={{ background: SC[s], width: `${pct}%`, height: '100%', borderRadius: 99 }} /></div></div>;
                })}
              </div>
              <div>
                <b>By Priority</b>
                {Object.keys(PC).map(p => {
                  const c = tasks.filter(t => t.priority === p).length;
                  const pct = tasks.length ? Math.round((c / tasks.length) * 100) : 0;
                  return <div key={p} style={{ marginTop: 8, fontSize: 13 }}>{p}: <b>{c}</b><div style={{ background: T.border, height: 8, borderRadius: 99, marginTop: 3 }}><div style={{ background: PC[p], width: `${pct}%`, height: '100%', borderRadius: 99 }} /></div></div>;
                })}
              </div>
              <div>
                <b>Team Productivity</b>
                {users.map(u => {
                  const done = tasks.filter(t => t.assignedTo === u.name && t.status === 'Completed').length;
                  return <div key={u._id} style={{ marginTop: 8, fontSize: 13 }}>{u.name}: <b>{done} completed</b></div>;
                })}
              </div>
            </div>
          </div>
        )}

        {view === 'profile' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            <form onSubmit={saveProfile} style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h3 style={{ margin: 0 }}>Update Profile</h3>
              <input style={inStyle} value={prof.name} onChange={e => setProf({ ...prof, name: e.target.value })} placeholder="Full Name" required />
              <input style={inStyle} value={prof.profilePic} onChange={e => setProf({ ...prof, profilePic: e.target.value })} placeholder="Profile Picture URL (optional)" />
              <button style={btnStyle}>Save Profile</button>
            </form>
            <form onSubmit={changePwd} style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h3 style={{ margin: 0 }}>Change Password</h3>
              <input style={inStyle} type="password" required value={pwd.currentPassword} onChange={e => setPwd({ ...pwd, currentPassword: e.target.value })} placeholder="Current Password" />
              <input style={inStyle} type="password" required value={pwd.newPassword} onChange={e => setPwd({ ...pwd, newPassword: e.target.value })} placeholder="New Password" />
              <button style={btnStyle}>Update Password</button>
            </form>
          </div>
        )}

        {view === 'admin' && user.role === 'Admin' && (
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Admin Panel ({users.length} Users • {projects.length} Projects • {tasks.length} Tasks)</h3>
            {users.map(u => (
              <div key={u._id} style={{ padding: 12, background: T.soft, border: `1px solid ${T.border}`, borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div><b>{u.name}</b> <small style={{ color: T.muted }}>({u.email})</small></div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <select style={inStyle} value={u.role} onChange={e => changeRole(u._id, e.target.value)}><option>Member</option><option>Manager</option><option>Admin</option></select>
                  {u._id !== user.id && <button style={{ ...btnStyle, background: '#ef4444' }} onClick={() => delUser(u._id)}>Delete</button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}