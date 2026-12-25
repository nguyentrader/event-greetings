import { Routes, Route } from 'react-router-dom'

import LoginPage from './pages/LoginPage'
import ProtectedAdminPage from './pages/admin/AdminPage'
import HomePage from './pages/home/HomePage'
import OccasionPage from './pages/events/OccasionPage'

import { occasions } from './constants/occasions'

import './App.css'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route path="/admin/login" element={<LoginPage />} />

      <Route
        path="/admin/*"
        element={<ProtectedAdminPage />}
      />

      {occasions.map((occasion) => (
        <Route
          key={occasion.id}
          path={`/${occasion.id}`}
          element={<OccasionPage />}
        />
      ))}

      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}