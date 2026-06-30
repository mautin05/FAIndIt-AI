import { Bell, Search, User } from 'lucide-react';

export default function TopHeader() {
  const username = localStorage.getItem('username') || 'Admin';

  return (
    <header className="h-20 glass-card border-x-0 border-t-0 flex items-center justify-between px-8 sticky top-0 z-10">
      <div className="relative w-96">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input 
          type="text" 
          placeholder="Search modules, datasets..." 
          className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-primary transition-colors placeholder:text-gray-500"
        />
      </div>

      <div className="flex items-center gap-6">
        <button className="relative text-gray-400 hover:text-white transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-0 right-0 w-2 h-2 bg-accent rounded-full border border-background"></span>
        </button>
        
        <div className="flex items-center gap-3 pl-6 border-l border-white/10">
          <div className="w-9 h-9 rounded-full bg-secondary/20 flex items-center justify-center border border-secondary/50">
            <User className="w-4 h-4 text-secondary" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium">{username}</span>
            <span className="text-xs text-gray-400">System Admin</span>
          </div>
        </div>
      </div>
    </header>
  );
}
