import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import Cockpit from './pages/Cockpit'
import Missions from './pages/Missions'
import Sortie from './pages/Sortie'
import Vigilance from './pages/Vigilance'
import QG from './pages/QG'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/cockpit" replace />} />
        <Route path="cockpit" element={<Cockpit />} />
        <Route path="missions" element={<Missions />} />
        <Route path="sortie" element={<Sortie />} />
        <Route path="vigilance" element={<Vigilance />} />
        <Route path="qg" element={<QG />} />
      </Route>
    </Routes>
  )
}
