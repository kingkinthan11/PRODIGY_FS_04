import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('Welcome back! 👋')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed')
    } finally { setLoading(false) }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', padding: 24
    }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>💬</div>
          <h1 style={{ fontSize: 30, fontWeight: 800, color: 'white', marginBottom: 6 }}>ChatWave</h1>
          <p style={{ color: '#64748b', fontSize: 14 }}>Sign in to start chatting</p>
        </div>

        <div style={{ background: '#1e293b', borderRadius: 16, padding: 32, border: '1px solid #334155' }}>
          <form onSubmit={handleSubmit}>
            {[
              { key: 'email', label: 'Email', type: 'email', placeholder: 'alice@chat.com' },
              { key: 'password', label: 'Password', type: 'password', placeholder: '••••••••' },
            ].map(({ key, label, type, placeholder }) => (
              <div key={key} style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#94a3b8' }}>{label}</label>
                <input className="input" type={type} placeholder={placeholder}
                  value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} required />
              </div>
            ))}
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: 8 }} disabled={loading}>
              {loading ? 'Signing in...' : '🔐 Sign In'}
            </button>
          </form>

          <div style={{ marginTop: 20, padding: 14, background: '#0f172a', borderRadius: 8, fontSize: 13, color: '#64748b', textAlign: 'center' }}>
            <strong style={{ color: '#94a3b8' }}>Demo accounts</strong> (password: chat123)<br />
            alice@chat.com · bob@chat.com · carol@chat.com
          </div>

          <p style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: '#64748b' }}>
            New here?{' '}
            <Link to="/register" style={{ color: '#6366f1', fontWeight: 600 }}>Create account</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
