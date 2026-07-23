import { 
  LayoutDashboard, 
  Paintbrush, 
  Search, 
  CreditCard, 
  GraduationCap, 
  HelpCircle, 
  Settings, 
  LogOut, 
  Sparkles,
  User,
  Zap,
  X,
  Shield,
  ShieldAlert
} from "lucide-react";

export type SidebarTab = 'dashboard' | 'builder' | 'leads' | 'finance' | 'university' | 'settings';

interface SidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  userEmail: string;
  plan: 'rookie' | 'core' | 'plus' | 'ultimate';
  usesUsedToday: number;
  maxUses: number;
  onLogout?: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ activeTab, onTabChange, userEmail, plan, usesUsedToday, maxUses, onLogout, isOpen = false, onClose }: SidebarProps) {
  const username = userEmail.split('@')[0];
  const capitalizedUsername = username.charAt(0).toUpperCase() + username.slice(1);

  const planNames = {
    rookie: "Rookie Plan",
    core: "Core Plan",
    plus: "Plus Plan",
    ultimate: "Ultimate Plan"
  };

  const planTitle = planNames[plan] || "Rookie Plan";
  const progressPercent = Math.min(100, Math.round((usesUsedToday / maxUses) * 100));
  const remainingUses = Math.max(0, maxUses - usesUsedToday);

  const menuItems = [
    { id: 'dashboard' as SidebarTab, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'builder' as SidebarTab, label: 'Web Builder', icon: Paintbrush },
    { id: 'leads' as SidebarTab, label: 'Lead Finder', icon: Search },
    { id: 'finance' as SidebarTab, label: 'Finance', icon: CreditCard },
    { id: 'university' as SidebarTab, label: 'University', icon: GraduationCap },
    { id: 'settings' as SidebarTab, label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden transition-all duration-300"
        />
      )}

      <aside 
        id="sidebar" 
        className={`fixed md:sticky top-0 left-0 h-screen w-[260px] flex-shrink-0 bg-[#F7F8FA] border-r border-[#E2E8F0] flex flex-col justify-between p-5 select-none font-sans transition-transform duration-300 z-50 md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Top Brand Logo */}
        <div className="flex flex-col gap-5">
          <div id="brand-logo" className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="font-display font-bold text-lg text-slate-800 tracking-tight">Corvane</span>
            </div>

            {/* Mobile close button */}
            <button 
              onClick={onClose}
              className="md:hidden p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-500 hover:text-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Menu */}
          <div className="flex flex-col gap-4 mt-3">
            <div>
              <span className="text-[9px] font-bold text-slate-400 tracking-wider uppercase block px-2.5 mb-1.5">
                Menu
              </span>
              <nav className="flex flex-col gap-0.5">
                {menuItems.slice(0, 5).map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      id={`sidebar-item-${item.id}`}
                      onClick={() => {
                        onTabChange(item.id);
                        if (onClose) onClose();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl font-medium text-xs transition-all duration-200 group ${
                        isActive 
                          ? "bg-indigo-50/70 text-indigo-600 shadow-sm shadow-indigo-50" 
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-105 ${
                        isActive ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600"
                      }`} />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Account Label */}
            <div>
              <span className="text-[9px] font-bold text-slate-400 tracking-wider uppercase block px-2.5 mb-1.5">
                Account
              </span>
              <button
                id="sidebar-item-settings"
                onClick={() => {
                  onTabChange('settings');
                  if (onClose) onClose();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl font-medium text-xs transition-all duration-200 group ${
                  activeTab === 'settings' 
                    ? "bg-indigo-50/70 text-indigo-600 shadow-sm shadow-indigo-50" 
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                }`}
              >
                <Settings className={`w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-105 ${
                  activeTab === 'settings' ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600"
                }`} />
                Settings
              </button>
              <button
                id="sidebar-item-admin"
                onClick={() => {
                  window.history.pushState({}, "", "/admin");
                  window.dispatchEvent(new Event("popstate"));
                  if (onClose) onClose();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1 rounded-lg font-medium text-[11px] text-slate-400 hover:text-slate-600 transition-all duration-200 cursor-pointer"
              >
                <Shield className="w-3 h-3 text-slate-400" />
                <span>Admin</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom of Sidebar */}
        <div className="flex flex-col gap-3 mt-auto">
          {/* Usage Credits Card */}
          <div 
            id="credits-card" 
            className="bg-white rounded-xl border border-slate-100 p-3.5 shadow-sm relative overflow-hidden group hover:border-slate-200 transition-all duration-300"
          >
            {/* Subtle decoration gradient blur */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-indigo-100 to-violet-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6"></div>
            
            <div className="flex items-center gap-2.5 mb-1.5 relative">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center">
                <Zap className="w-3.5 h-3.5 text-white fill-white/10" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Usage Limit</span>
                <span className="text-xs font-bold text-slate-800 leading-none mt-0.5">{planTitle}</span>
              </div>
            </div>
            
            <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden mt-2.5 mb-1.5">
              <div 
                className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
            <span className="text-[10px] font-medium text-slate-500 flex items-center justify-between">
              <span>{usesUsedToday}/{maxUses} used</span>
              <span className="font-bold text-indigo-600">{remainingUses} left</span>
            </span>
          </div>

          {/* Divider */}
          <div className="h-[1px] bg-slate-200/60 w-full"></div>

          {/* User Profile Banner */}
          <div id="user-profile" className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex-shrink-0 flex items-center justify-center border border-white shadow-sm overflow-hidden bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-700 font-bold text-xs select-none">
                {capitalizedUsername.charAt(0)}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-slate-800 truncate leading-tight">
                  {capitalizedUsername}
                </span>
                <span className="text-[9px] font-semibold text-slate-400 tracking-wide uppercase leading-tight mt-0.5">
                  {planTitle}
                </span>
              </div>
            </div>
            
            <button 
              id="btn-logout"
              onClick={onLogout}
              className="w-7 h-7 rounded-lg hover:bg-slate-200/70 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer group"
              title="Log out"
            >
              <LogOut className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
