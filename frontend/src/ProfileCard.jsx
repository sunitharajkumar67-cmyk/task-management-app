import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'https://task-management-app-m7ac.onrender.com/api/auth';

export default function ProfileCard({ user, setUser, notify, cardStyle, inStyle, btnStyle }) {
  const [form, setForm] = useState({
    name: user?.name || '',
    avatar: user?.avatar || '',
    phone: user?.phone || '',
    address: user?.address || '',
    department: user?.department || '',
    bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      name: user?.name || '',
      avatar: user?.avatar || '',
      phone: user?.phone || '',
      address: user?.address || '',
      department: user?.department || '',
      bio: user?.bio || '',
    });
  }, [user]);

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify?.('Please choose an image smaller than 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, avatar: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const uid = user?.id || user?._id;
      const { data } = await axios.put(`${API_BASE}/profile/${uid}`, form);
      const updated = { ...user, ...data, id: data._id || uid };
      setUser(updated);
      localStorage.setItem('user', JSON.stringify(updated));
      notify?.('Profile updated successfully!');
    } catch (err) {
      notify?.(err.response?.data?.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h3 style={{ margin: 0 }}>Personal Details</h3>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        {form.avatar ? (
          <img src={form.avatar} alt="Profile" style={{ width: 72, height: 72, borderRadius: '50%', objectFit: 'cover', border: '2px solid #4f46e5' }} />
        ) : (
          <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#4f46e5', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700 }}>
            {(form.name || 'U')[0].toUpperCase()}
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ ...btnStyle, background: '#4f46e5', cursor: 'pointer', display: 'inline-block', textAlign: 'center' }}>
            Upload Photo
            <input type="file" accept="image/*" onChange={handlePhoto} style={{ display: 'none' }} />
          </label>
          {form.avatar && (
            <button type="button" onClick={() => setForm((f) => ({ ...f, avatar: '' }))} style={{ ...btnStyle, background: '#ef4444', fontSize: 12, padding: '4px 10px' }}>
              Remove Photo
            </button>
          )}
        </div>
      </div>

      <input style={inStyle} placeholder="Full Name *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <input style={{ ...inStyle, opacity: 0.7 }} value={`${user?.email || ''} (${user?.role || 'User'})`} disabled />
      <input style={inStyle} placeholder="Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      <input style={inStyle} placeholder="Department / Job Title" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
      <input style={inStyle} placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
      <textarea style={{ ...inStyle, minHeight: 68, resize: 'vertical' }} placeholder="Short Bio / About Me" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      <button type="submit" disabled={saving} style={{ ...btnStyle, background: '#2563eb' }}>
        {saving ? 'Saving...' : 'Save Personal Details'}
      </button>
    </form>
  );
}
