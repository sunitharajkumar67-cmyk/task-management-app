import { useState, useEffect } from 'react';
import axios from 'axios';

const PROJ_API = 'https://task-management-app-m7ac.onrender.com/api/projects';
const USERS_API = 'https://task-management-app-m7ac.onrender.com/api/auth/users';

export default function ProjectsPanel({ user, cardStyle, inStyle, btnStyle, notify, onChanged }) {
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', date: '', assignedEmail: '' });
  const isAdmin = user?.role === 'Admin';

  const load = async () => {
    try {
      const [pRes, uRes] = await Promise.all([axios.get(PROJ_API), axios.get(USERS_API)]);
      setProjects(pRes.data || []);
      setMembers(uRes.data || []);
    } catch {
      notify?.('Could not load projects');
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const chosen = members.find((m) => m.email === form.assignedEmail);
    try {
      await axios.post(PROJ_API, {
        name: form.name.trim(),
        description: form.description,
        date: form.date,
        assignedEmail: form.assignedEmail === 'ALL' ? 'ALL' : (chosen?.email || ''),
        assignedTo: form.assignedEmail === 'ALL' ? 'All Members' : (chosen?.name || ''),
        createdBy: user?.name || '',
      });
      setForm({ name: '', description: '', date: '', assignedEmail: '' });
      notify?.('Project created!');
      load();
      onChanged?.();
    } catch (err) {
      notify?.(err.response?.data?.message || 'Create failed');
    }
  };

  const handleReassign = async (projectId, email) => {
    const chosen = members.find((m) => m.email === email);
    try {
      await axios.patch(`${PROJ_API}/${projectId}`, {
        assignedEmail: form.assignedEmail === 'ALL' ? 'ALL' : (chosen?.email || ''),
        assignedTo: form.assignedEmail === 'ALL' ? 'All Members' : (chosen?.name || ''),
      });
      notify?.('Project assignment updated!');
      load();
      onChanged?.();
    } catch {
      notify?.('Could not update assignment');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${PROJ_API}/${id}`);
      notify?.('Project deleted');
      load();
      onChanged?.();
    } catch {
      notify?.('Delete failed');
    }
  };

  const visibleProjects = isAdmin
    ? projects
    : projects.filter(
        (p) =>
          p.assignedEmail === 'ALL' ||
          (p.assignedEmail && p.assignedEmail.toLowerCase() === (user?.email || '').toLowerCase()) ||
          (p.assignedTo && p.assignedTo.toLowerCase() === (user?.name || '').toLowerCase())
      );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {isAdmin && (
        <form onSubmit={handleCreate} style={{ ...cardStyle, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input style={{ ...inStyle, flex: '1 1 160px' }} placeholder="Project Name *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input style={{ ...inStyle, flex: '1 1 180px' }} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <input style={{ ...inStyle, flex: '0 1 155px' }} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <select style={{ ...inStyle, flex: '0 1 180px' }} value={form.assignedEmail} onChange={(e) => setForm({ ...form, assignedEmail: e.target.value })}>
            <option value="">Assign to Member</option><option value="ALL">All Members (Everyone)</option>
            {members.map((m) => (
              <option key={m._id} value={m.email}>{m.name} ({m.role})</option>
            ))}
          </select>
          <button type="submit" style={{ ...btnStyle, background: '#2563eb' }}>+ Create Project</button>
        </form>
      )}

      <div style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>
          {isAdmin ? `All Projects (${visibleProjects.length})` : `My Assigned Projects (${visibleProjects.length})`}
        </h3>
        {visibleProjects.length === 0 ? (
          <p style={{ color: '#64748b', margin: 0 }}>
            {isAdmin ? 'No projects yet. Create one above!' : 'No projects have been assigned to you yet.'}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {visibleProjects.map((p) => (
              <div key={p._id} style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.72)', border: '1px solid rgba(148,163,184,0.35)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{p.name}</div>
                  {p.description && <div style={{ fontSize: 13, color: '#475569', marginTop: 2 }}>{p.description}</div>}
                  <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                    {p.date && (
                      <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 99, background: '#e0f2fe', color: '#0369a1' }}>
                        Date: {p.date}
                      </span>
                    )}
                    <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 99, background: p.assignedTo ? '#ede9fe' : '#f1f5f9', color: p.assignedTo ? '#6d28d9' : '#64748b' }}>
                      {p.assignedTo ? `Assigned to: ${p.assignedTo}` : 'Unassigned'}
                    </span>
                  </div>
                </div>
                {isAdmin && (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <select style={inStyle} value={p.assignedEmail || ''} onChange={(e) => handleReassign(p._id, e.target.value)}>
                      <option value="">Unassigned</option><option value="ALL">All Members (Everyone)</option>
                      {members.map((m) => (
                        <option key={m._id} value={m.email}>{m.name}</option>
                      ))}
                    </select>
                    <button onClick={() => handleDelete(p._id)} style={{ ...btnStyle, background: '#ef4444' }}>Delete</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
