import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Prediction from './pages/Prediction';
import Datasets from './pages/Datasets';
import ProjectScan from './pages/ProjectScan';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';

const PrivateRoute = () => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  
  return (
    <div className="flex h-screen bg-[#0a0f1c] text-white overflow-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col h-screen overflow-hidden">
        <TopHeader />
        <main className="flex-1 overflow-y-auto p-8 custom-scrollbar relative">
           {/* Background glow effects for dashboard */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
          <Outlet />
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<PrivateRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/predict" element={<Prediction />} />
          <Route path="/datasets" element={<Datasets />} />
          <Route path="/project-scan" element={<ProjectScan />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
