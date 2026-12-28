import { GoogleLogin } from '@react-oauth/google';
import axios from 'axios';

export default function GoogleSignInButton({ notify }) {
  const handleSuccess = async (res) => {
    try {
      const { data } = await axios.post(
        'https://task-management-app-m7ac.onrender.com/api/auth/google',
        { credential: res.credential }
      );
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.reload();
    } catch (err) {
      notify?.(err.response?.data?.message || 'Google Sign-In failed');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 10 }}>
      <div style={{ fontSize: 12, color: '#64748b' }}>— OR —</div>
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => notify?.('Google Sign-In cancelled')}
        width="280"
        text="continue_with"
        shape="pill"
      />
    </div>
  );
}
