import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './hooks/auth';
import { ToastProvider } from './hooks/toast';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './components/MainLayout';

import LoginPage from './pages/LoginPage';
import CampsPage from './pages/CampsPage';
import ArchivePage from './pages/ArchivePage';
import CoordinatorsPage from './pages/CoordinatorsPage';
import AdminPage from './pages/AdminPage';
import WelcomePage from './pages/WelcomePage';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path='/public-camps' element={<WelcomePage />} />
          <Route path='/public-camps/:accessCode' element={<WelcomePage />} />
          <Route path='/login' element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path='/' element={<MainLayout />}>
              <Route index element={<CampsPage />} />
              <Route path="camps" element={<CampsPage />} />
              <Route path="archive" element={<ArchivePage />} />
              <Route path="coordinators" element={<CoordinatorsPage />} />
              <Route path="admin" element={<AdminPage />} />
            </Route>
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
