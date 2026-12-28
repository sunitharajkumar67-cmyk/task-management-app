import { useEffect, useState } from 'react';
import axios from 'axios';

const BASE = 'https://task-management-app-m7ac.onrender.com/api';
const AUTH_API = `${BASE}/auth`;
const TASK_API = `${BASE}/tasks`;
const PROJ_API = `${BASE}/projects`;
const STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];
const PC = { Low: '#64748b', Medium: '#3b82f6', High: '#f97316', Urgent: '#ef4444' };
const SC = { 'To Do': '#64748b', 'In Progress': '#3b82f6', 'In Review': '#8b5cf6', Completed: '#10b981' };
const EMPTY = { title: '', description: '', priority: 'Medium', status: 'To Do', dueDate: '', project: '', assignedTo: '' };

const PAGE_TITLES = {
  list: ['Dashboard', 'Manage, assign, and track all your team tasks in one place'],
  projects: ['Projects', 'Organize related tasks into focused workspaces'],
  kanban: ['Kanban Board', 'Drag and drop tasks across stages to update progress'],
  calendar: ['Calendar View', 'Visualize deadlines across the month'],
  reports: ['Reports & Analytics', 'Track completion rates and team productivity'],
  profile: ['Profile Settings', 'Update your personal details and password'],
  admin: ['Admin Panel', 'Manage users, roles, and workspace overview'],
};

const GRAD = 'linear-gradient(135deg, #6366f1 0%, #2563eb 100%)';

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
  const [projForm, setProjForm] = useState({ name: '', description: '', date: '' });
  const [prof, setProf] = useState({ name: user?.name || '', profilePic: user?.profilePic || '' });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [showNotif, setShowNotif] = useState(false);

  const notify = (text, type = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };
  const toggleDark = () => setDark(d => { localStorage.setItem('dark', !d); return !d; });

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
        notify(`Welcome to TaskFlow, ${r.data.user.name}!`);
      } else { notify('Account created! Please login.'); setIsLogin(true); }
    } catch (err) { notify(err.response?.data?.message || 'Auth failed', 'err'); }
    finally { setLoading(false); }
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
      else { await axios.post(TASK_API, data); notify('Task created!'); }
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
  const addProj = async (e) => { e.preventDefault(); await axios.post(PROJ_API, { ...projForm, createdBy: user.name }); setProjForm({ name: '', description: '', date: '' }); notify('Project created!'); loadAll(); };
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
    ? { bg: '#0b1120', card: '#111827', soft: '#1e293b', text: '#f8fafc', muted: '#94a3b8', border: '#1f2937', inputBg: '#0f172a' }
    : { bg: '#f4f6fb', card: '#ffffff', soft: '#f8fafc', text: '#0f172a', muted: '#64748b', border: '#e2e8f0', inputBg: '#f8fafc' };

  const inStyle = { padding: '10px 12px', borderRadius: 10, border: `1px solid ${T.border}`, background: T.inputBg, color: T.text, fontSize: 14, outline: 'none' };
  const cardStyle = { background: T.card, color: T.text, padding: 18, borderRadius: 16, boxShadow: dark ? '0 8px 24px rgba(0,0,0,0.4)' : '0 4px 20px rgba(15,23,42,0.06)', border: `1px solid ${T.border}` };
  const btnStyle = { padding: '10px 16px', borderRadius: 10, border: 'none', background: GRAD, color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: 13 };
  const navBtn = (active) => ({
    padding: '10px 14px', borderRadius: 10, border: 'none',
    background: active ? GRAD : 'transparent',
    color: active ? '#fff' : T.muted,
    fontWeight: active ? 700 : 500, cursor: 'pointer', textAlign: 'left', fontSize: 14,
    display: 'flex', alignItems: 'center', gap: 10,
  });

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
  const tabs = [['list', 'Dashboard'], ['projects', 'Projects'], ['kanban', 'Kanban Board'], ['calendar', 'Calendar'], ['reports', 'Reports'], ['profile', 'Profile'], ...(user?.role === 'Admin' ? [['admin', 'Admin Panel']] : [])];
  const [pageTitle, pageSub] = PAGE_TITLES[view] || PAGE_TITLES.list;
  const todayStr = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  if (!user) return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #1d4ed8 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      {toast && <div style={{ position: 'fixed', bottom: 20, right: 20, background: toast.type === 'err' ? '#ef4444' : '#10b981', color: '#fff', padding: '12px 18px', borderRadius: 10, fontWeight: 600, zIndex: 99 }}>{toast.text}</div>}
      <form onSubmit={submitAuth} style={{ background: '#ffffff', color: '#0f172a', padding: 32, borderRadius: 20, width: 380, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 12, boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: GRAD, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 22 }}>TF</div>
          <h2 style={{ margin: 0, fontSize: 24, letterSpacing: '-0.5px' }}>TaskFlow</h2>
          <small style={{ color: '#64748b' }}>Smart Team Task & Project Workspace</small>
        </div>
        {!isLogin && <>
          <input style={{ ...inStyle, background: '#f8fafc', color: '#0f172a', borderColor: '#cbd5e1' }} placeholder="Full Name" required value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} />
          <select style={{ ...inStyle, background: '#f8fafc', color: '#0f172a', borderColor: '#cbd5e1' }} value={auth.role} onChange={e => setAuth({ ...auth, role: e.target.value })}><option>Member</option><option>Manager</option><option>Admin</option></select>
        </>}
        <input style={{ ...inStyle, background: '#f8fafc', color: '#0f172a', borderColor: '#cbd5e1' }} type="email" placeholder="Email Address" required value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} />
        <input style={{ ...inStyle, background: '#f8fafc', color: '#0f172a', borderColor: '#cbd5e1' }} type="password" placeholder="Password" required value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} />
        <button style={{ ...btnStyle, padding: 12, fontSize: 15 }} disabled={loading}>{loading ? 'Signing in...' : (isLogin ? 'Sign In to TaskFlow' : 'Create Account')}</button>
        <small style={{ textAlign: 'center', color: '#64748b', marginTop: 4 }}>
          {isLogin ? 'New here? ' : 'Already have an account? '}
          <span onClick={() => setIsLogin(!isLogin)} style={{ color: '#4f46e5', cursor: 'pointer', fontWeight: 700 }}>{isLogin ? 'Create account' : 'Sign in'}</span>
        </small>
      </form>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: T.bg, color: T.text, display: 'flex', flexWrap: 'wrap' }}>
      {toast && <div style={{ position: 'fixed', bottom: 20, right: 20, background: toast.type === 'err' ? '#ef4444' : '#10b981', color: '#fff', padding: '12px 18px', borderRadius: 10, fontWeight: 600, zIndex: 99, boxShadow: '0 8px 24px rgba(0,0,0,0.25)' }}>{toast.text}</div>}

      <aside style={{ width: 240, flexGrow: 1, maxWidth: '100%', background: T.card, borderRight: `1px solid ${T.border}`, padding: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18, paddingBottom: 14, borderBottom: `1px solid ${T.border}` }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: GRAD, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 17 }}>TF</div>
          <div>
            <b style={{ fontSize: 18, letterSpacing: '-0.3px', display: 'block' }}>TaskFlow</b>
            <small style={{ color: T.muted, fontSize: 11 }}>Team Workspace</small>
          </div>
        </div>

        {tabs.map(([id, label]) => <button key={id} onClick={() => setView(id)} style={navBtn(view === id)}>{label}</button>)}

        <div style={{ marginTop: 'auto', paddingTop: 18, borderTop: `1px solid ${T.border}`, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 2px' }}>
            {user.profilePic ? <img src={user.profilePic} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} /> : <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#6366f1', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{user.name?.[0]?.toUpperCase()}</div>}
            <div><b style={{ fontSize: 13, display: 'block' }}>{user.name}</b><small style={{ color: T.muted, fontSize: 11 }}>{user.role}</small></div>
          </div>
          <button onClick={toggleDark} style={{ ...btnStyle, background: dark ? '#334155' : '#0f172a' }}>{dark ? 'Light Mode' : 'Dark Mode'}</button>
          <button onClick={logout} style={{ ...btnStyle, background: '#ef4444' }}>Logout</button>
        </div>
      </aside>

      <main style={{ flex: 999, minWidth: 300, padding: 24, maxWidth: 1240 }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 28, letterSpacing: '-0.6px' }}>{pageTitle}</h1>
            <p style={{ margin: '4px 0 0', color: T.muted, fontSize: 14 }}>{pageSub}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ padding: '7px 12px', borderRadius: 99, background: T.card, border: `1px solid ${T.border}`, fontSize: 12, color: T.muted, fontWeight: 600 }}>{todayStr}</span>
            <button onClick={() => setShowNotif(!showNotif)} style={{ ...btnStyle, background: '#f59e0b' }}>Alerts ({notifs.length})</button>
          </div>
        </header>

        {loading && <div style={{ ...cardStyle, marginBottom: 14, color: '#6366f1', fontWeight: 600 }}>Syncing with cloud server...</div>}

        {showNotif && (
          <div style={{ ...cardStyle, marginBottom: 16, borderLeft: '4px solid #f59e0b' }}>
            <b>Notifications & Reminders</b>
            {notifs.length === 0 ? <div style={{ fontSize: 13, color: T.muted, marginTop: 4 }}>All caught up — no overdue or due-today tasks!</div> :
              notifs.map(t => <div key={t._id} style={{ fontSize: 13, marginTop: 5, color: overdue(t) ? '#ef4444' : '#f97316' }}>• <b>{t.title}</b> — {overdue(t) ? 'Overdue' : 'Due Today'} ({t.dueDate.slice(0, 10)})</div>)}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 14, marginBottom: 20 }}>
          {[
            ['Total Tasks', tasks.length, '#6366f1', 'linear-gradient(135deg, rgba(99,102,241,0.14), rgba(37,99,235,0.04))', false],
            ['Completed', completed, '#10b981', 'linear-gradient(135deg, rgba(16,185,129,0.14), rgba(16,185,129,0.03))', false],
            ['Pending', tasks.length - completed, '#f97316', 'linear-gradient(135deg, rgba(249,115,22,0.14), rgba(249,115,22,0.03))', false],
            ['Overdue (Click)', tasks.filter(overdue).length, '#ef4444', 'linear-gradient(135deg, rgba(239,68,68,0.14), rgba(239,68,68,0.03))', true],
          ].map(([l, v, c, bg, isOv]) => (
            <div key={l} onClick={() => { if (isOv) { setView('list'); setFilter({ ...filter, overdueOnly: !filter.overdueOnly }); } }} style={{ ...cardStyle, background: bg, borderLeft: `5px solid ${c}`, cursor: isOv ? 'pointer' : 'default', outline: isOv && filter.overdueOnly ? `2px solid ${c}` : 'none' }}>
              <small style={{ color: T.muted, fontWeight: 600 }}>{l}</small>
              <h2 style={{ margin: '6px 0 0', fontSize: 32, color: c }}>{v}</h2>
            </div>
          ))}
        </div>

        {view === 'list' && <>
          <form onSubmit={saveTask} style={{ ...cardStyle, marginBottom: 18 }}>
            <b style={{ display: 'block', marginBottom: 12, fontSize: 15 }}>{editId ? 'Update Task' : 'Create New Task'}</b>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10 }}>
              <input style={inStyle} required placeholder="Task Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              <input style={inStyle} placeholder="Short description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <select style={inStyle} value={form.project} onChange={e => setForm({ ...form, project: e.target.value })}><option value="">No Project</option>{projects.map(p => <option key={p._id} value={p.name}>{p.name}</option>)}</select>
              <select style={inStyle} value={form.assignedTo} onChange={e => setForm({ ...form, assignedTo: e.target.value })}><option value="">Unassigned</option>{users.map(u => <option key={u._id} value={u.name}>{u.name}</option>)}</select>
              <select style={inStyle} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{Object.keys(PC).map(p => <option key={p}>{p}</option>)}</select>
              <select style={inStyle} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
              <input style={inStyle} type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
              <button style={btnStyle}>{editId ? 'Save Changes' : '+ Add Task'}</button>
            </div>
          </form>

          <div style={cardStyle}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <input style={{ ...inStyle, flex: 2, minWidth: 170 }} placeholder="Search tasks by title..." value={search} onChange={e => setSearch(e.target.value)} />
              <select style={inStyle} value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}><option value="">All Status</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
              <select style={inStyle} value={filter.priority} onChange={e => setFilter({ ...filter, priority: e.target.value })}><option value="">All Priority</option>{Object.keys(PC).map(p => <option key={p}>{p}</option>)}</select>
              <select style={inStyle} value={filter.project} onChange={e => setFilter({ ...filter, project: e.target.value })}><option value="">All Projects</option>{projects.map(p => <option key={p._id} value={p.name}>{p.name}</option>)}</select>
              <select style={inStyle} value={filter.assignedTo} onChange={e => setFilter({ ...filter, assignedTo: e.target.value })}><option value="">All Members</option>{users.map(u => <option key={u._id} value={u.name}>{u.name}</option>)}</select>
              {filter.overdueOnly && <button style={{ ...btnStyle, background: '#ef4444' }} onClick={() => setFilter({ ...filter, overdueOnly: false })}>Clear Overdue</button>}
            </div>

            {list.length === 0 ? <p style={{ textAlign: 'center', color: T.muted, padding: '20px 0' }}>No tasks yet — create your first task above!</p> :
              list.map(t => (
                <div key={t._id} style={{ padding: 14, background: T.soft, border: `1px solid ${T.border}`, borderRadius: 12, marginBottom: 10, borderLeft: `5px solid ${overdue(t) ? '#ef4444' : PC[t.priority]}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <b style={{ fontSize: 15 }}>{t.title}</b>{' '}
                      <span style={{ color: '#fff', fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 99, background: PC[t.priority] }}>{t.priority}</span>{' '}
                      {overdue(t) && <span style={{ color: '#fff', fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 99, background: '#991b1b' }}>OVERDUE</span>}{' '}
                      {t.project && <span style={{ color: '#fff', fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 99, background: '#475569' }}>{t.project}</span>}
                      <div style={{ fontSize: 13, color: T.muted, marginTop: 4 }}>{t.description} {t.assignedTo && `• ${t.assignedTo}`} {t.dueDate && `• Due: ${t.dueDate.slice(0, 10)}`}</div>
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
                            <a href={a.dataUrl} download={a.name} style={{ color: '#6366f1' }}>{a.name}</a>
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
              <input style={inStyle} type="date" value={projForm.date || ''} onChange={e => setProjForm({ ...projForm, date: e.target.value })} /><button style={btnStyle}>+ Create Project</button>
            </form>
            {projects.map(p => (
              <div key={p._id} style={{ padding: 14, background: T.soft, border: `1px solid ${T.border}`, borderRadius: 12, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><b>{p.name}</b> <small style={{ color: T.muted }}>({tasks.filter(t => t.project === p.name).length} tasks)</small><div style={{ fontSize: 13, color: T.muted }}>{p.description}{p.date && <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Date: {p.date}</div>}</div></div>
                <button style={{ ...btnStyle, background: '#ef4444' }} onClick={() => delProj(p._id)}>Delete</button>
              </div>
            ))}
          </div>
        )}

        {view === 'kanban' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {STATUSES.map(st => (
              <div key={st} onDragOver={e => e.preventDefault()} onDrop={() => dragId && (setStatus(dragId, st), setDragId(null))} style={{ ...cardStyle, minHeight: 280, borderTop: `4px solid ${SC[st]}` }}>
                <b style={{ display: 'block', marginBottom: 12 }}>{st} ({tasks.filter(t => t.status === st).length})</b>
                {tasks.filter(t => t.status === st).map(t => (
                  <div key={t._id} draggable onDragStart={() => setDragId(t._id)} style={{ padding: 12, background: T.soft, border: `1px solid ${T.border}`, borderRadius: 10, marginBottom: 8, cursor: 'grab', borderLeft: `4px solid ${PC[t.priority]}` }}>
                    <b style={{ fontSize: 14 }}>{t.title}</b>
                    <div style={{ marginTop: 6 }}><span style={{ color: '#fff', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 99, background: PC[t.priority] }}>{t.priority}</span></div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {view === 'calendar' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <button style={btnStyle} onClick={() => setCal(new Date(y, m - 1, 1))}>← Prev</button>
              <b style={{ fontSize: 16 }}>{cal.toLocaleString('default', { month: 'long', year: 'numeric' })}</b>
              <button style={btnStyle} onClick={() => setCal(new Date(y, m + 1, 1))}>Next →</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5 }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <b key={d} style={{ textAlign: 'center', fontSize: 12, color: T.muted }}>{d}</b>)}
              {cells.map((d, i) => (
                <div key={i} style={{ minHeight: 72, padding: 6, border: `1px solid ${T.border}`, borderRadius: 8, background: d ? T.soft : 'transparent' }}>
                  {d && <><small><b>{d}</b></small>{dayTasks(d).map(t => <div key={t._id} style={{ color: '#fff', fontSize: 10, padding: '2px 5px', borderRadius: 4, marginTop: 3, background: PC[t.priority], overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>)}</>}
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'reports' && (
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Overall Completion Rate: {rate}%</h3>
            <div style={{ background: T.border, borderRadius: 99, height: 18, overflow: 'hidden', marginBottom: 22 }}>
              <div style={{ background: GRAD, width: `${rate}%`, height: '100%', transition: 'width 0.3s' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
              <div>
                <b>By Status</b>
                {STATUSES.map(s => {
                  const c = tasks.filter(t => t.status === s).length;
                  const pct = tasks.length ? Math.round((c / tasks.length) * 100) : 0;
                  return <div key={s} style={{ marginTop: 10, fontSize: 13 }}>{s}: <b>{c}</b><div style={{ background: T.border, height: 8, borderRadius: 99, marginTop: 4 }}><div style={{ background: SC[s], width: `${pct}%`, height: '100%', borderRadius: 99 }} /></div></div>;
                })}
              </div>
              <div>
                <b>By Priority</b>
                {Object.keys(PC).map(p => {
                  const c = tasks.filter(t => t.priority === p).length;
                  const pct = tasks.length ? Math.round((c / tasks.length) * 100) : 0;
                  return <div key={p} style={{ marginTop: 10, fontSize: 13 }}>{p}: <b>{c}</b><div style={{ background: T.border, height: 8, borderRadius: 99, marginTop: 4 }}><div style={{ background: PC[p], width: `${pct}%`, height: '100%', borderRadius: 99 }} /></div></div>;
                })}
              </div>
              <div>
                <b>Team Productivity</b>
                {users.map(u => {
                  const done = tasks.filter(t => t.assignedTo === u.name && t.status === 'Completed').length;
                  return <div key={u._id} style={{ marginTop: 10, fontSize: 13 }}>{u.name}: <b>{done} completed</b></div>;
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
            <h3 style={{ marginTop: 0 }}>Admin Panel</h3><div style={{ display: 'flex', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}><div style={{ flex: 1, minWidth: 120, padding: 12, borderRadius: 12, background: '#eef2ff' }}><div style={{ fontSize: 12, color: '#475569' }}>Total Members</div><div style={{ fontSize: 22, fontWeight: 700, color: '#4f46e5' }}>{users.length}</div></div><div style={{ flex: 1, minWidth: 120, padding: 12, borderRadius: 12, background: '#fef3c7' }}><div style={{ fontSize: 12, color: '#475569' }}>Admin</div><div style={{ fontSize: 22, fontWeight: 700, color: '#d97706' }}>{users.filter(u => u.role === 'Admin').length}</div></div><div style={{ flex: 1, minWidth: 120, padding: 12, borderRadius: 12, background: '#dcfce7' }}><div style={{ fontSize: 12, color: '#475569' }}>Users</div><div style={{ fontSize: 22, fontWeight: 700, color: '#16a34a' }}>{users.filter(u => u.role !== 'Admin').length}</div></div></div>
            {users.map(u => (
              <div key={u._id} style={{ padding: 12, background: T.soft, border: `1px solid ${T.border}`, borderRadius: 10, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div><b>{u.name}</b> <small style={{ color: T.muted }}>({u.email})</small></div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {u.role === 'Admin' ? <span style={{ padding: '4px 10px', borderRadius: 99, background: '#fef3c7', color: '#b45309', fontWeight: 600, fontSize: 12 }}>Admin (Only 1)</span> : <span style={{ padding: '4px 10px', borderRadius: 99, background: '#dcfce7', color: '#15803d', fontWeight: 600, fontSize: 12 }}>User</span>}
                  {u._id !== user.id && <button style={{ ...btnStyle, background: '#7e1d1d' }} onClick={() => delUser(u._id)}>Delete</button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
