import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import { sessionAdapter } from './auth/session-adapter.js'
import './styles/tokens.css'
import './styles/components.css'
import './styles/motion.css'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider sessionAdapter={sessionAdapter}>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)