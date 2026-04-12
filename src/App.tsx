import { useEffect, useState } from 'react'
import './App.css'

const BOLO_API = import.meta.env.VITE_BOLO_API || '/bolo'
const API_BASE = import.meta.env.VITE_MARS_API || 'http://mars-the-38th.local:8080'
const DEMO_MODE = !import.meta.env.VITE_MARS_API

// Demo data
const DEMO = {
  score: 87,
  level: 'great' as const,
  message: "Ruby's doing great",
  color: 'green' as const,
  location: 'Kitchen',
  time: '4:45pm',
  inFrame: true,
  components: { eye: 82, volume: 75, speed: 90 },
  history: [
    { time: '9:15', score: 92, level: 'great', note: 'smiling, animated' },
    { time: '10:30', score: 85, level: 'great', note: 'relaxed posture' },
    { time: '11:45', score: 52, level: 'quiet', note: 'slower responses' },
    { time: '1:00', score: 68, level: 'okay', note: 'steady but subdued' },
    { time: '2:15', score: 35, level: 'withdrawn', note: 'motor difficulty, low response' },
    { time: '3:30', score: 78, level: 'okay', note: 'recovering, eye contact back' },
    { time: '4:00', score: 91, level: 'great', note: 'laughing, loud, fast replies' },
    { time: '4:45', score: 87, level: 'great', note: 'calm, engaged' },
  ],
  summary: "Ruby scored 87 average today. She dipped to 35 around 2:15pm (motor difficulty, not emotional distress — eye contact stayed partial). Recovered to 78 by 3:30pm and peaked at 91 at 4:00pm. Currently at 87.",
  grants: [
    { name: 'Mom', initials: 'M', scopes: '@rubys_mom · Full access', badge: 'owner', color: '#7c3aed' },
    { name: 'PCA Jane', initials: 'J', scopes: '@pca_jane · mood, location', badge: 'active', color: '#3b82f6' },
    { name: 'MARS Robot', initials: 'R', scopes: '@mars_ruby · operational', badge: 'active', color: '#22c55e' },
  ],
  permissions: [
    { name: 'Order food', detail: 'Up to $25 · Approved vendors only', on: true },
    { name: 'Text Mom', detail: 'Score drops · Distress alerts', on: true },
    { name: 'Play music', detail: 'Spotify · Apple Music', on: true },
    { name: 'Unlock front door', detail: "Requires Mom's approval each time", on: false },
  ],
  activity: [
    { time: '4:52pm', icon: '\u{270F}\u{FE0F}', action: 'Picked up pen from desk', type: 'manipulation' },
    { time: '4:48pm', icon: '\u{1F6B6}', action: 'Navigated to kitchen', type: 'navigation' },
    { time: '4:45pm', icon: '\u{1F7E2}', action: 'Ruby Score: 87 — doing great', type: 'score' },
    { time: '4:30pm', icon: '\u{1F48A}', action: 'Delivered medication to Ruby', type: 'manipulation' },
    { time: '4:15pm', icon: '\u{26A0}\u{FE0F}', action: 'Frustration detected (motor, not emotional)', type: 'alert' },
    { time: '4:00pm', icon: '\u{1F7E2}', action: 'Ruby Score: 91 — doing great', type: 'score' },
    { time: '3:45pm', icon: '\u{1F6B6}', action: 'Navigated to living room', type: 'navigation' },
    { time: '3:30pm', icon: '\u{1F4F1}', action: 'Sent update to Mom', type: 'notification' },
    { time: '3:15pm', icon: '\u{1F50D}', action: 'Found Ruby\'s cup on coffee table', type: 'observation' },
    { time: '2:15pm', icon: '\u{1F7E1}', action: 'Ruby Score dropped to 35 — motor difficulty', type: 'alert' },
    { time: '1:00pm', icon: '\u{1F3B5}', action: 'Playing Ruby\'s playlist', type: 'action' },
    { time: '12:45pm', icon: '\u{1F6B6}', action: 'Navigated to dining room', type: 'navigation' },
  ],
}

type View = 'home' | 'today' | 'activity' | 'access' | 'settings'

// Fallback color mapping (used in demo mode or when API hasn't responded yet)
function scoreToHex(score: number): string {
  if (score >= 80) return '#22c55e'
  if (score >= 60) return '#3b82f6'
  if (score >= 40) return '#eab308'
  if (score >= 20) return '#a855f7'
  return '#ef4444'
}

function scoreToMessage(score: number): string {
  if (score >= 80) return "Ruby's doing great"
  if (score >= 60) return "Ruby's okay"
  if (score >= 40) return 'Quieter than usual'
  if (score >= 20) return 'Ruby seems withdrawn'
  return 'Check on Ruby now'
}

function scoreToLevel(score: number): string {
  if (score >= 80) return 'doing great'
  if (score >= 60) return 'okay'
  if (score >= 40) return 'quieter than usual'
  if (score >= 20) return 'withdrawn'
  return 'alert'
}

// CSS class for hero gradient (mapped from hex)
function hexToColorClass(hex: string): string {
  const map: Record<string, string> = {
    '#22c55e': 'green', '#3b82f6': 'blue', '#eab308': 'yellow',
    '#a855f7': 'purple', '#ef4444': 'red',
  }
  return map[hex] || 'green'
}

function App() {
  const [user, setUser] = useState<{ handle: string; name: string; token: string } | null>(null)
  const [loginHandle, setLoginHandle] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  const [view, setView] = useState<View>('home')
  const [score, setScore] = useState(DEMO.score)
  const [hex, setHex] = useState(scoreToHex(DEMO.score))
  const [components, setComponents] = useState(DEMO.components)
  const [connected, setConnected] = useState(DEMO_MODE)
  const [beaconActive, setBeaconActive] = useState(false)
  const [privateMode, setPrivateMode] = useState(true)
  const [permissions, setPermissions] = useState(DEMO.permissions)
  const [showStatus, setShowStatus] = useState(false)

  const login = async () => {
    setLoginLoading(true)
    setLoginError('')
    try {
      const res = await fetch(`${BOLO_API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginHandle.toLowerCase().trim(), password: loginPassword }),
      })
      if (!res.ok) {
        const err = await res.json()
        setLoginError(err.message || 'Login failed')
        return
      }
      const data = await res.json()
      setUser({ handle: data.user.handle, name: data.user.name, token: data.accessToken })
    } catch {
      setLoginError('Cannot reach Bolo')
    } finally {
      setLoginLoading(false)
    }
  }

  const logout = () => {
    setUser(null)
    setLoginHandle('')
    setLoginPassword('')
    setView('home')
  }

  const color = hexToColorClass(hex)
  const message = scoreToMessage(score)

  // Fetch from MARS API — color comes from the robot
  useEffect(() => {
    if (DEMO_MODE || !user) return
    const fetchScore = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/score`)
        const data = await res.json()
        if (data.score != null) setScore(data.score)
        if (data.hex) setHex(data.hex)
        if (data.components) setComponents(data.components)
        setConnected(true)
      } catch { setConnected(false) }
    }
    fetchScore()
    const interval = setInterval(fetchScore, 10000)
    return () => clearInterval(interval)
  }, [user])

  // Login screen
  if (!user) {
    return (
      <div className="app">
        <div className="login-screen">
          <div className="login-logo">
            <img src="/ruby.jpg" alt="Ruby" className="login-photo"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
          </div>
          <h1 className="login-title">Red Rover</h1>
          <p className="login-subtitle">Ruby's companion</p>

          <div className="login-form">
            <input
              type="email"
              placeholder="Email"
              value={loginHandle}
              onChange={(e) => setLoginHandle(e.target.value)}
              className="login-input"
              onKeyDown={(e) => e.key === 'Enter' && login()}
            />
            <input
              type="password"
              placeholder="Password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="login-input login-password"
              onKeyDown={(e) => e.key === 'Enter' && login()}
            />
            {loginError && <p className="login-error">{loginError}</p>}
            <button className="login-btn" onClick={login} disabled={loginLoading || !loginHandle || !loginPassword}>
              {loginLoading ? 'Signing in...' : 'Sign in with Bolo'}
            </button>
          </div>

          <p className="login-footer">Powered by Bolospot</p>
        </div>
      </div>
    )
  }

  const triggerBeacon = async () => {
    setBeaconActive(true)
    if (!DEMO_MODE) {
      try { await fetch(`${API_BASE}/api/beacon`, { method: 'POST' }) } catch {}
    }
    setTimeout(() => setBeaconActive(false), 15000)
  }

  const togglePermission = (i: number) => {
    setPermissions(p => p.map((item, idx) => idx === i ? { ...item, on: !item.on } : item))
  }

  return (
    <div className="app">
      {/* Hero */}
      <div className={`hero hero-${color}`}>
        <div className="status-bar">
          <div className="conn-dot" />
          <span>{connected ? 'MARS Online' : 'Connecting...'}</span>
          <span className="mars-id">mars-38</span>
        </div>

        <div className="avatar-container">
          <div className="avatar-glow" />
          <div className="avatar-ring">
            <img src="/ruby.jpg" alt="Ruby" className="avatar-photo"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
          </div>
        </div>

        <div className="hero-info">
          <div className="hero-score">{score}</div>
          <div className="hero-message">{message}</div>
          <div className="hero-location">{DEMO.location} · {DEMO.time}</div>
        </div>
      </div>

      {/* Content */}
      <div className="content">
        {view === 'home' && (
          <>
            <div className="actions">
              <button className="action-card beacon-card" onClick={triggerBeacon} disabled={beaconActive}>
                <span className="action-icon">{beaconActive ? '\u{1F4E1}' : '\u{1F514}'}</span>
                <span className="action-title">{beaconActive ? 'Beacon Active' : 'Find Ruby'}</span>
                <span className="action-desc">Light up MARS</span>
              </button>
              <button className="action-card" onClick={() => setShowStatus(!showStatus)}>
                <span className="action-icon">{'\u{1F4AC}'}</span>
                <span className="action-title">Ask MARS</span>
                <span className="action-desc">Talk to Ruby</span>
              </button>
              <button className="action-card" onClick={() => setView('today')}>
                <span className="action-icon">{'\u{1F4CB}'}</span>
                <span className="action-title">Day Report</span>
                <span className="action-desc">Today's summary</span>
              </button>
              <button className="action-card kill-card" onClick={() => { if(confirm('Stop all MARS actions?')) { setBeaconActive(false); alert('MARS stopped.') }}}>
                <span className="action-icon">{'\u{1F6D1}'}</span>
                <span className="action-title">Stop MARS</span>
                <span className="action-desc">Cancel all actions</span>
              </button>
            </div>

            <div className="section-label">Ruby Score Components</div>
            <div className="components-card">
              <ComponentBar label="Eye Contact" value={components.eye} color={hex} />
              <ComponentBar label="Volume" value={components.volume} color={hex} />
              <ComponentBar label="Response Speed" value={components.speed} color={hex} />
              <div className="components-footer">On-device · Calibrated to Ruby's baseline</div>
            </div>
          </>
        )}

        {view === 'today' && (
          <>
            <div className="summary-card">
              <div className="summary-header">{'\u{1F4DD}'} Day Summary</div>
              <p>{DEMO.summary}</p>
            </div>

            <div className="section-label">Timeline</div>
            <div className="timeline">
              {DEMO.history.map((entry, i) => (
                <div key={i} className="tl-row">
                  <span className="tl-time">{entry.time}</span>
                  <div className="tl-dot" style={{ background: scoreToHex(entry.score) }} />
                  <div className="tl-content">
                    <span className="tl-score"><strong>{entry.score}</strong> — {scoreToLevel(entry.score)}</span>
                    <span className="tl-note">{entry.note}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {view === 'access' && (
          <>
            <div className="section-label">Who can check on Ruby</div>
            {DEMO.grants.map((g, i) => (
              <div key={i} className="grant-item">
                <div className="grant-avatar" style={{ background: g.color }}>{g.initials}</div>
                <div className="grant-info">
                  <span className="grant-name">{g.name}</span>
                  <span className="grant-scopes">{g.scopes}</span>
                </div>
                <span className={`grant-badge badge-${g.badge}`}>{g.badge}</span>
              </div>
            ))}
            <button className="add-btn">+ Add someone</button>

            <div className="section-label" style={{ marginTop: '1.2rem' }}>What MARS can do</div>
            {permissions.map((p, i) => (
              <div key={i} className="perm-item">
                <div className="perm-info">
                  <span className="perm-name">{p.name}</span>
                  <span className="perm-detail">{p.detail}</span>
                </div>
                <button className={`toggle ${p.on ? 'on' : 'off'}`} onClick={() => togglePermission(i)} />
              </div>
            ))}
            <div className="bolo-footer">Powered by Bolo · bolospot.com</div>
          </>
        )}

        {view === 'settings' && (
          <>
            <div className={`privacy-card ${privateMode ? 'private' : 'cloud'}`}>
              <div className="privacy-bar" style={{ background: privateMode ? '#22c55e' : '#3b82f6' }} />
              <div className="privacy-header">
                <div>
                  <span className="privacy-title">{privateMode ? 'Private Mode' : 'Cloud Mode'}</span>
                  <span className="privacy-sub">{privateMode ? 'All data stays on-device' : 'Gemini API for deep analysis'}</span>
                </div>
                <button className={`toggle ${privateMode ? 'on' : 'off'}`} onClick={() => setPrivateMode(!privateMode)} />
              </div>
              <div className="privacy-detail" style={{
                background: privateMode ? 'rgba(34,197,94,0.06)' : 'rgba(59,130,246,0.06)',
                borderColor: privateMode ? 'rgba(34,197,94,0.15)' : 'rgba(59,130,246,0.15)',
              }}>
                <div className="privacy-badge" style={{ color: privateMode ? '#22c55e' : '#3b82f6' }}>
                  {privateMode ? 'SOVEREIGN MODE' : 'CLOUD MODE'}
                </div>
                <p>{privateMode
                  ? 'Everything runs on the Jetson. No data leaves your home. Face recognition and Ruby Score via inspireface. Zero cloud calls. Zero bandwidth.'
                  : 'Face recognition stays on-device. Emotion analysis uses Google Gemini Vision API for CP-aware nuance. Camera frames sent to cloud.'
                }</p>
              </div>
            </div>

            <div className="section-label">Alerts</div>
            <div className="perm-item">
              <div className="perm-info">
                <span className="perm-name">Distress alerts</span>
                <span className="perm-detail">Notify when score drops below 20</span>
              </div>
              <button className="toggle on" />
            </div>
            <div className="perm-item">
              <div className="perm-info">
                <span className="perm-name">Score change alerts</span>
                <span className="perm-detail">Notify on significant shifts</span>
              </div>
              <button className="toggle off" />
            </div>

            <div className="section-label" style={{ marginTop: '0.8rem' }}>Mood Ring LEDs</div>
            <div className="perm-item">
              <div className="perm-info">
                <span className="perm-name">Mood ring active</span>
                <span className="perm-detail">Reachy Mini eye lights show score color</span>
              </div>
              <button className="toggle on" />
            </div>
            <div className="perm-item">
              <div className="perm-info">
                <span className="perm-name">Blink on distress</span>
                <span className="perm-detail">LEDs blink when score drops below 20</span>
              </div>
              <button className="toggle on" />
            </div>

            <div className="section-label" style={{ marginTop: '0.8rem' }}>Account</div>
            <div className="perm-item">
              <div className="perm-info">
                <span className="perm-name">@{user.handle}</span>
                <span className="perm-detail">Signed in as {user.name}</span>
              </div>
              <button className="logout-btn" onClick={logout}>Sign out</button>
            </div>
          </>
        )}
      </div>

      {/* Bottom Nav */}
      <nav className="bottom-nav">
        <NavItem icon={'\u{1F3E0}'} label="Home" active={view === 'home'} onClick={() => setView('home')} />
        <NavItem icon={'\u{1F4CA}'} label="Today" active={view === 'today'} onClick={() => setView('today')} />
        <NavItem icon={'\u{1F4DD}'} label="Activity" active={view === 'activity'} onClick={() => setView('activity')} />
        <NavItem icon={'\u{1F512}'} label="Access" active={view === 'access'} onClick={() => setView('access')} />
      </nav>
    </div>
  )
}

function ComponentBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="comp-row">
      <div className="comp-header">
        <span className="comp-label">{label}</span>
        <span className="comp-value">{value}%</span>
      </div>
      <div className="comp-track">
        <div className="comp-fill" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  )
}

function NavItem({ icon, label, active, onClick }: { icon: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}>
      <span className="nav-icon">{icon}</span>
      <span className="nav-label">{label}</span>
    </button>
  )
}

export default App
