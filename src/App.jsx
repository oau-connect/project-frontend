
import { Routes, Route } from 'react-router'
import Home from './pages/Home'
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
  TutorAccount
} from './pages/tutor/TutorPages'
import './App.css'


function App() {
  return (
    <Routes>
      {/* Authentication */}
      <Route path="/intro" element={<Intro />} />
      <Route path="/splash" element={<Splash />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/student-onboarding" element={<StudentOnboarding />} />
      <Route path="/tutor-setup" element={<TutorSetup />} />
      <Route path="/onboarding" element={<StudentOnboarding />} />
      <Route path="/tutor/setup" element={<TutorSetup />} />
      <Route path="/notifications-setup" element={<NotificationSetup />} />

      {/* Main app */}
      <Route path="/" element={<Home />} />
      <Route path="/week" element={<Week />} />
      <Route path="/tutorials" element={<Tutorials />} />
      <Route path="/tutorials/details" element={<TutorialDetails />} />
      <Route path="/tutor/profile" element={<TutorProfile />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/pass" element={<Pass />} />
      <Route path="/payment" element={<Payment />} />
      <Route path="/payment/status" element={<PaymentStatus />} />
      <Route path="/payment/result" element={<PaymentResult />} />
      <Route path="/payment/handoff" element={<PaymentHandoff />} />

      {/* Tutor pages */}
      <Route path="/tutor/dashboard" element={<TutorDashboard />} />
      <Route path="/tutor/tutorials" element={<TutorTutorials />} />
      <Route path="/tutor/create" element={<TutorCreate />} />
      <Route path="/tutor/participants" element={<TutorParticipants />} />
      <Route path="/tutor/scanner" element={<TutorScanner />} />
      <Route path="/tutor/manual" element={<TutorManual />} />
      <Route path="/tutor/result" element={<TutorResult />} />
      <Route path="/tutor/news" element={<TutorNews />} />
      <Route path="/tutor/account" element={<TutorAccount />} />
    </Routes>
  )
}

export default App
