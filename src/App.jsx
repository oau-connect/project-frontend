
import { Routes, Route } from 'react-router'
import Tutorials from './pages/Tutorials'
import TutorialDetails from './pages/TutorialDetails'
import TutorProfile from './pages/TutorProfile'
import Week from './pages/Week'
import Pass from './pages/Pass'
import { StudentOnboarding, TutorSetup } from './pages/Auth'
import Profile from './pages/Profile'
import { Intro } from './pages/Auth'
import Payment from './pages/Payment'
import PaymentStatus from './pages/PaymentStatus'
import PaymentResult from './pages/PaymentResult'
import PaymentHandoff from './pages/PaymentHandoff'
import RequireAuth from './components/RequireAuth'
import { PublicOnly, RootRoute } from './components/AuthRedirects'

import {
  Splash,
  Welcome,
  Signup,
  Login,
  NotificationSetup,
} from './pages/Auth'
import {
  TutorDashboard,
  TutorTutorials,
  TutorCreate,
  TutorParticipants,
  TutorScanner,
  TutorManual,
  TutorResult,
  TutorNews,
  TutorAccount,
  TutorPayout
} from './pages/tutor/TutorPages'
import './App.css'


function App() {
  return (
    <Routes>
      {/* Authentication */}
      <Route path="/intro" element={<PublicOnly><Intro /></PublicOnly>} />
      <Route path="/splash" element={<PublicOnly><Splash /></PublicOnly>} />
      <Route path="/welcome" element={<PublicOnly><Welcome /></PublicOnly>} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/student-onboarding" element={<RequireAuth allowedRoles={['student']}><StudentOnboarding /></RequireAuth>} />
      <Route path="/tutor-setup" element={<RequireAuth allowedRoles={['tutor']}><TutorSetup /></RequireAuth>} />
      <Route path="/onboarding" element={<RequireAuth allowedRoles={['student']}><StudentOnboarding /></RequireAuth>} />
      <Route path="/tutor/setup" element={<RequireAuth allowedRoles={['tutor']}><TutorSetup /></RequireAuth>} />
      <Route path="/notifications-setup" element={<RequireAuth allowedRoles={['student', 'tutor']}><NotificationSetup /></RequireAuth>} />

      {/* Main app */}
      <Route path="/" element={<RootRoute />} />
      <Route path="/week" element={<RequireAuth allowedRoles={['student']}><Week /></RequireAuth>} />
      <Route path="/tutorials" element={<RequireAuth allowedRoles={['student', 'tutor']}><Tutorials /></RequireAuth>} />
      <Route path="/tutorials/details" element={<RequireAuth allowedRoles={['student', 'tutor']}><TutorialDetails /></RequireAuth>} />
      <Route path="/tutor/profile" element={<RequireAuth allowedRoles={['student']}><TutorProfile /></RequireAuth>} />
      <Route path="/profile" element={<RequireAuth allowedRoles={['student']}><Profile /></RequireAuth>} />
      <Route path="/pass" element={<RequireAuth allowedRoles={['student']}><Pass /></RequireAuth>} />
      <Route path="/payment" element={<RequireAuth allowedRoles={['student']}><Payment /></RequireAuth>} />
      <Route path="/payment/status" element={<RequireAuth allowedRoles={['student']}><PaymentStatus /></RequireAuth>} />
      <Route path="/payment/result" element={<RequireAuth allowedRoles={['student']}><PaymentResult /></RequireAuth>} />
      <Route path="/payment/handoff" element={<RequireAuth allowedRoles={['student']}><PaymentHandoff /></RequireAuth>} />

      {/* Tutor pages */}
      <Route path="/tutor/dashboard" element={<RequireAuth allowedRoles={['tutor']}><TutorDashboard /></RequireAuth>} />
      <Route path="/tutor/tutorials" element={<RequireAuth allowedRoles={['tutor']}><TutorTutorials /></RequireAuth>} />
      <Route path="/tutor/create" element={<RequireAuth allowedRoles={['tutor']}><TutorCreate /></RequireAuth>} />
      <Route path="/tutor/participants" element={<RequireAuth allowedRoles={['tutor']}><TutorParticipants /></RequireAuth>} />
      <Route path="/tutor/scanner" element={<RequireAuth allowedRoles={['tutor']}><TutorScanner /></RequireAuth>} />
      <Route path="/tutor/manual" element={<RequireAuth allowedRoles={['tutor']}><TutorManual /></RequireAuth>} />
      <Route path="/tutor/result" element={<RequireAuth allowedRoles={['tutor']}><TutorResult /></RequireAuth>} />
      <Route path="/tutor/news" element={<RequireAuth allowedRoles={['tutor']}><TutorNews /></RequireAuth>} />
      <Route path="/tutor/account" element={<RequireAuth allowedRoles={['tutor']}><TutorAccount /></RequireAuth>} />
      <Route path="/tutor/payout" element={<RequireAuth allowedRoles={['tutor']}><TutorPayout /></RequireAuth>} />
    </Routes>
  )
}

export default App
