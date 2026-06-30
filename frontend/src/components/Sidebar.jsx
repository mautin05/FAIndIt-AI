import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Activity, Database, FolderSearch, LogOut, Cpu } from 'lucide-react';

export default function Sidebar() {
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = '/';
  };

  const navItems = [
    { name: 'Dashboard',      icon: LayoutDashboard, path: '/dashboard'    },
    { name: 'Predict',        icon: Activity,        path: '/predict'       },
    { name: 'Project Scan',   icon: FolderSearch,    path: '/project-scan'  },
    { name: 'Datasets',       icon: Database,        path: '/datasets'      },
  ];

  return (
    <div className="w-64 h-screen glass-card border-l-0 border-y-0 fixed left-0 top-0 flex flex-col pt-6 pb-6 z-20">
      <div className="px-6 flex items-center gap-3 mb-10">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/30">
          <Cpu className="w-5 h-5 text-white" />
        </div>
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
          FAIndIt <span className="text-primary">AI</span>
        </h1>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                isActive 
                  ? 'bg-primary/20 text-white shadow-inner border border-primary/30' 
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-4 mt-auto">
        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all duration-300 group"
        >
          <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
}
