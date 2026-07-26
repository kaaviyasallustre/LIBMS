import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import api from '../api';

function Register() {
  const [formData, setFormData] = useState({
    username: '', password: '', role: 'student', department: '', year_of_study: 1
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/register', formData);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="app-container items-center justify-center" style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh', display: 'flex' }}>
      <div className="card" style={{ width: '100%', maxWidth: '500px' }}>
        <div className="card-header text-center" style={{ padding: '2rem 2rem 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: 'var(--primary-color)' }}>
            <BookOpen size={48} />
          </div>
          <h2 style={{ margin: 0 }}>Create Account</h2>
          <p className="text-muted text-sm mt-4">Join the Smart Library Analytics System.</p>
        </div>
        <div className="card-body">
          {error && <div className="badge badge-danger mb-4 text-center" style={{ width: '100%', display: 'block' }}>{error}</div>}
          <form onSubmit={handleRegister}>
            <div className="grid grid-cols-2 gap-4">
               <div className="form-group">
                <label className="form-label">Username</label>
                <input type="text" required onChange={e => setFormData({...formData, username: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" required onChange={e => setFormData({...formData, password: e.target.value})} />
              </div>
            </div>
            
            <div className="form-group mt-4">
              <label className="form-label">Role</label>
              <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                <option value="student">Student</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {formData.role === 'student' && (
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input type="text" onChange={e => setFormData({...formData, department: e.target.value})} placeholder="e.g. CS" />
                </div>
                <div className="form-group">
                  <label className="form-label">Year of Study</label>
                  <input type="number" min="1" max="4" value={formData.year_of_study} onChange={e => setFormData({...formData, year_of_study: Number(e.target.value)})} />
                </div>
              </div>
            )}

            <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '1.5rem' }}>Register</button>
          </form>
          <div className="text-center mt-4 text-sm text-muted">
             Already have an account? <Link to="/login">Login here</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
