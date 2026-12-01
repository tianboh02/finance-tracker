import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'
import { HomeCurrencyProvider } from './lib/homeCurrency'
import { ToastProvider } from './lib/toast'
import { TravelProvider } from './lib/travel'
import CurrencyGate from './components/CurrencyGate'
import Layout from './components/Layout'
import Login from './pages/Login'
import Home from './pages/Home'
import Calendar from './pages/Calendar'
import History from './pages/History'
import Presets from './pages/Presets'
import Recurring from './pages/Recurring'
import Settings from './pages/Settings'
import Trips from './pages/Trips'
import TripLayout from './pages/TripLayout'
import TripOverview from './pages/TripOverview'
import TripExpenses from './pages/TripExpenses'
import TripPlans from './pages/TripPlans'
import Groups from './pages/Groups'
import GroupDetail from './pages/GroupDetail'
import JoinGroup from './pages/JoinGroup'
import Friends from './pages/Friends'
import FriendView from './pages/FriendView'
import FriendInvite from './pages/FriendInvite'
import FriendTrip from './pages/FriendTrip'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ToastProvider>
        <AuthProvider>
          <HomeCurrencyProvider>
            <TravelProvider>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route
                  element={
                    <ProtectedRoute>
                      <CurrencyGate>
                        <Layout />
                      </CurrencyGate>
                    </ProtectedRoute>
                  }
                >
                  <Route path="/" element={<Home />} />
                  <Route path="/calendar" element={<Calendar />} />
                  <Route path="/history" element={<History />} />
                  <Route path="/presets" element={<Presets />} />
                  <Route path="/recurring" element={<Recurring />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/trips" element={<Trips />} />
                  <Route path="/trips/:id" element={<TripLayout />}>
                    <Route index element={<TripOverview />} />
                    <Route path="expenses" element={<TripExpenses />} />
                    <Route path="plans" element={<TripPlans />} />
                  </Route>
                  <Route path="/groups" element={<Groups />} />
                  <Route path="/groups/:id" element={<GroupDetail />} />
                  <Route path="/join/:code" element={<JoinGroup />} />
                  <Route path="/friends" element={<Friends />} />
                  <Route path="/friends/:id" element={<FriendView />} />
                  <Route path="/friend-invite/:code" element={<FriendInvite />} />
                  <Route path="/friend-trips/:id" element={<FriendTrip />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </TravelProvider>
          </HomeCurrencyProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}