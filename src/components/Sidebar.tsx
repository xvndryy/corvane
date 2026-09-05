import React from "react";
import { 
  LayoutDashboard, 
  Paintbrush, 
  Search, 
  CreditCard, 
  GraduationCap, 
  Settings, 
  LogOut, 
  Sparkles,
  User,
  Zap,
  X,
  Shield,
  ArrowLeft,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

export type SidebarTab = 'dashboard' | 'builder' | 'leads' | 'finance' | 'university' | 'settings';
export type SettingsSubTab = 'account' | 'billing' | 'security';

interface SidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  settingsSubTab?: SettingsSubTab;
  onSettingsSubTabChange?: (subTab: SettingsSubTab) => void;
  userEmail: string;
  plan: 'free' | 'starter' | 'pro' | 'agency';
  usesUsedToday: number;
  maxUses: number;
  onLogout?: () => void;
  isOpen?: boolean;
  onClose?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export default function Sidebar({ 
  activeTab, 
  onTabChange, 
  settingsSubTab = 'account',
  onSettingsSubTabChange,
  userEmail, 
  plan, 
  usesUsedToday, 
  maxUses, 
  onLogout, 
  isOpen = false, 
  onClose,
  isCollapsed = false,
  onToggleCollapse
}: SidebarProps) {
  const username = userEmail ? userEmail.split('@')[0] : "User";
  const capitalizedUsername = username.charAt(0).toUpperCase() + username.slice(1);

  const planNames = {
    free: "Free Tier",
    starter: "Starter",
    pro: "Pro Plan",
    agency: "Agency"
  };

  const planTitle = planNames[plan] || "Free Tier";
  const progressPercent = Math.min(100, Math.round((usesUsedToday / maxUses) * 100));
  const remainingUses = Math.max(0, maxUses - usesUsedToday);

  const [showAdvancedTools, setShowAdvancedTools] = React.useState(activeTab === 'finance' || activeTab === 'university');

  const primaryMenuItems = [
    { id: 'builder' as SidebarTab, label: 'Web Builder', icon: Paintbrush, isHero: true, tag: 'Create' },
    { id: 'dashboard' as SidebarTab, label: 'Client Sites', icon: LayoutDashboard },
    { id: 'leads' as SidebarTab, label: 'Lead Finder', icon: Search },
  ];

  const advancedMenuItems = [
    { id: 'finance' as SidebarTab, label: 'Finance & Invoicing', icon: CreditCard },
    { id: 'university' as SidebarTab, label: 'University Guides', icon: GraduationCap },
  ];

  const settingsMenuItems = [
    { id: 'account' as SettingsSubTab, label: 'Account', icon: User },
    { id: 'billing' as SettingsSubTab, label: 'Billing & Plan', icon: CreditCard },
    { id: 'security' as SettingsSubTab, label: 'Security', icon: Shield },
  ];

  const isSettingsMode = activeTab === 'settings';

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      <aside 
        id="sidebar" 
        className={`fixed md:sticky top-0 left-0 h-screen ${
          isCollapsed ? "w-72 md:w-20 md:min-w-[5rem]" : "w-72 md:w-64 md:min-w-[16rem]"
        } flex-shrink-0 bg-white border-r border-slate-200/80 flex flex-col justify-between ${
          isCollapsed ? "p-4 md:p-3" : "p-4 md:p-5"
        } select-none font-sans transition-all duration-300 z-50 md:translate-x-0 overflow-y-auto overflow-x-hidden ${
          isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full md:translate-x-0 shadow-none"
        }`}
      >
        {isSettingsMode ? (
          /* SETTINGS SIDEBAR LAYOUT */
          <div className="flex flex-col h-full justify-between w-full">
            <div className="flex flex-col gap-5 w-full">
              {/* Settings Header with Exit Button */}
              <div id="brand-logo" className={`flex items-center ${isCollapsed ? "justify-between md:justify-center" : "justify-between"} pb-3 border-b border-slate-200/80 w-full`}>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-sm shrink-0">
                    <Settings className="w-4 h-4" />
                  </div>
                  <span className={`font-display font-bold text-base text-slate-900 tracking-tight truncate ${isCollapsed ? "block md:hidden" : "block"}`}>
                    Settings
                  </span>
                </div>

                {/* Mobile close button */}
                <button 
                  onClick={onClose}
                  className="md:hidden p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors shrink-0 cursor-pointer"
                  aria-label="Close navigation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Back to App CTA */}
              <button
                onClick={() => {
                  onTabChange('dashboard');
                  if (onClose) onClose();
                }}
                className={`w-full flex items-center ${isCollapsed ? "justify-start md:justify-center px-3 md:px-0" : "gap-2 px-3"} py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all group cursor-pointer overflow-hidden`}
                title="Back to App"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 shrink-0" />
                <span className={`truncate ${isCollapsed ? "block md:hidden ml-2" : "ml-2"}`}>← Back to App</span>
              </button>

              {/* 3 Settings Tabs */}
              <div className="flex flex-col gap-1 mt-2 w-full">
                <span className={`text-[9px] font-bold text-slate-400 tracking-wider uppercase px-2.5 mb-1 ${isCollapsed ? "block md:hidden" : "block"}`}>
                  Settings Menu
                </span>
                <nav className="flex flex-col gap-0.5 w-full">
                  {settingsMenuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = settingsSubTab === item.id;
                    return (
                      <button
                        key={item.id}
                        id={`settings-tab-${item.id}`}
                        onClick={() => {
                          if (onSettingsSubTabChange) onSettingsSubTabChange(item.id);
                          if (onClose) onClose();
                        }}
                        className={`w-full flex items-center ${
                          isCollapsed ? "justify-start md:justify-center px-3 md:px-0" : "gap-2.5 px-3"
                        } py-2.5 rounded-xl font-bold text-xs transition-all duration-200 group cursor-pointer overflow-hidden ${
                          isActive 
                            ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/10" 
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                        title={item.label}
                      >
                        <Icon className={`w-4 h-4 transition-transform group-hover:scale-105 shrink-0 ${
                          isActive ? "text-white" : "text-slate-400 group-hover:text-slate-600"
                        }`} />
                        <span className={`truncate min-w-0 ${isCollapsed ? "block md:hidden ml-2.5" : "ml-2.5"}`}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Bottom Profile / Exit */}
            <div className="flex flex-col gap-3 mt-auto pt-4 border-t border-slate-200/80 w-full">
              <div id="user-profile" className={`flex items-center ${isCollapsed ? "justify-between md:flex-col md:gap-2.5" : "justify-between gap-2"} px-1 w-full overflow-hidden`}>
                <div className={`flex items-center ${isCollapsed ? "gap-2 md:flex-col" : "gap-2"} min-w-0 overflow-hidden`}>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0 border border-white shadow-sm select-none">
                    {capitalizedUsername.charAt(0) || "U"}
                  </div>
                  <div className={`flex flex-col min-w-0 overflow-hidden ${isCollapsed ? "block md:hidden" : "block"}`}>
                    <span className="text-xs font-bold text-slate-800 truncate leading-tight block">
                      {capitalizedUsername}
                    </span>
                    <span className="text-[9px] font-semibold text-slate-400 tracking-wide uppercase leading-tight mt-0.5 truncate block">
                      {planTitle}
                    </span>
                  </div>
                </div>
                
                <button 
                  id="btn-logout"
                  onClick={onLogout}
                  className="w-7 h-7 rounded-lg hover:bg-slate-200/70 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer group shrink-0"
                  title="Log out"
                >
                  <LogOut className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* STANDARD MAIN APP SIDEBAR LAYOUT */
          <>
            {/* Top Brand Logo */}
            <div className="flex flex-col gap-5 w-full">
              <div id="brand-logo" className={`flex items-center ${isCollapsed ? "justify-between md:justify-center" : "justify-between"} pb-1 w-full`}>
                <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? "flex md:hidden" : "flex"}`}>
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-sm shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="font-display font-bold text-lg text-slate-800 tracking-tight truncate">Corvane</span>
                </div>

                {/* Collapsed desktop icon badge */}
                {isCollapsed && (
                  <div className="hidden md:flex w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 items-center justify-center text-white shadow-sm shrink-0 mb-1">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  {/* Desktop collapse toggle */}
                  <button
                    onClick={onToggleCollapse}
                    className="hidden md:flex p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                  >
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                  </button>

                  {/* Mobile close button */}
                  <button 
                    onClick={onClose}
                    className="md:hidden p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    aria-label="Close navigation"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Navigation Menu */}
              <div className="flex flex-col gap-3.5 mt-2 w-full">
                <div>
                  <span className={`text-[9px] font-bold text-slate-400 tracking-wider uppercase px-2.5 mb-1.5 ${isCollapsed ? "block md:hidden" : "block"}`}>
                    Core Tools
                  </span>
                  <nav className="flex flex-col gap-1 w-full">
                    {primaryMenuItems.map((item) => {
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
                          className={`w-full flex items-center ${
                            isCollapsed ? "justify-start md:justify-center px-3 md:px-0" : "justify-between px-3"
                          } py-2.5 rounded-xl font-bold text-xs transition-all duration-200 group cursor-pointer overflow-hidden ${
                            isActive 
                              ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/15" 
                              : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                          }`}
                          title={item.label}
                        >
                          <div className="flex items-center min-w-0">
                            <Icon className={`w-4 h-4 transition-transform duration-200 group-hover:scale-105 shrink-0 ${
                              isActive ? "text-white" : item.isHero ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600"
                            }`} />
                            <span className={`truncate min-w-0 ${isCollapsed ? "block md:hidden ml-2.5" : "ml-2.5"}`}>
                              {item.label}
                            </span>
                          </div>
                          {item.tag && !isCollapsed && (
                            <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md shrink-0 ml-1.5 ${
                              isActive ? "bg-white/20 text-white" : "bg-indigo-50 text-indigo-700"
                            }`}>
                              {item.tag}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Secondary Menu: Advanced Tools (Finance & University) */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowAdvancedTools(!showAdvancedTools)}
                    className={`w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold text-slate-400 hover:text-slate-600 uppercase tracking-wider transition-colors cursor-pointer ${
                      isCollapsed ? "justify-center" : ""
                    }`}
                    title="Toggle Advanced Features"
                  >
                    <span className={isCollapsed ? "hidden" : "block"}>Advanced Tools</span>
                    <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      showAdvancedTools ? "rotate-90 text-indigo-600" : ""
                    }`} />
                  </button>

                  {showAdvancedTools && (
                    <nav className="flex flex-col gap-0.5 mt-1 w-full pl-0">
                      {advancedMenuItems.map((item) => {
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
                            className={`w-full flex items-center ${
                              isCollapsed ? "justify-start md:justify-center px-3 md:px-0" : "gap-2.5 px-3"
                            } py-2 rounded-xl font-bold text-xs transition-all duration-200 group cursor-pointer overflow-hidden ${
                              isActive 
                                ? "bg-slate-900 text-white shadow-sm" 
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                            }`}
                            title={item.label}
                          >
                            <Icon className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? "text-white" : "text-slate-400 group-hover:text-slate-600"
                            }`} />
                            <span className={`truncate min-w-0 ${isCollapsed ? "block md:hidden ml-2" : "ml-2"}`}>
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </nav>
                  )}
                </div>

                {/* Account & Settings */}
                <div>
                  <span className={`text-[9px] font-bold text-slate-400 tracking-wider uppercase px-2.5 mb-1 ${isCollapsed ? "block md:hidden" : "block"}`}>
                    System
                  </span>
                  <button
                    id="sidebar-item-settings"
                    onClick={() => {
                      onTabChange('settings');
                      if (onClose) onClose();
                    }}
                    className={`w-full flex items-center ${
                      isCollapsed ? "justify-start md:justify-center px-3 md:px-0" : "gap-2.5 px-3"
                    } py-2.5 rounded-xl font-bold text-xs transition-all duration-200 group cursor-pointer overflow-hidden text-slate-600 hover:bg-slate-100 hover:text-slate-900`}
                    title="Settings"
                  >
                    <Settings className="w-4 h-4 transition-transform duration-200 group-hover:scale-105 shrink-0 text-slate-400 group-hover:text-slate-600" />
                    <span className={`truncate min-w-0 ${isCollapsed ? "block md:hidden ml-2.5" : "ml-2.5"}`}>
                      Settings
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom of Sidebar */}
            <div className="flex flex-col gap-3 mt-auto w-full pt-4">
              {/* Usage Credits Card */}
              <div className={`${isCollapsed ? "block md:hidden" : "block"} w-full`}>
                <div 
                  id="credits-card" 
                  className="bg-white rounded-xl border border-slate-100 p-3.5 shadow-sm relative overflow-hidden group hover:border-slate-200 transition-all duration-300 w-full"
                >
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-indigo-100 to-violet-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none"></div>
                  
                  <div className="flex items-center gap-2.5 mb-1.5 relative min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center shrink-0">
                      <Zap className="w-3.5 h-3.5 text-white fill-white/10" />
                    </div>
                    <div className="flex flex-col min-w-0 overflow-hidden">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide truncate">Usage Limit</span>
                      <span className="text-xs font-bold text-slate-800 leading-none mt-0.5 truncate">{planTitle}</span>
                    </div>
                  </div>
                  
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-2.5 mb-1.5">
                    <div 
                      className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    ></div>
                  </div>
                  <span className="text-[10px] font-medium text-slate-500 flex items-center justify-between gap-2 overflow-hidden">
                    <span className="truncate">{usesUsedToday}/{maxUses} used</span>
                    <span className="font-bold text-indigo-600 whitespace-nowrap shrink-0">{remainingUses} left</span>
                  </span>
                </div>
              </div>

              {/* Collapsed desktop icon-only usage */}
              {isCollapsed && (
                <div className="hidden md:flex justify-center w-full" title={`${usesUsedToday}/${maxUses} used`}>
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center relative group shrink-0">
                    <Zap className="w-4 h-4" />
                    <div className="absolute left-12 bg-slate-900 text-white text-[10px] rounded px-2 py-1 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity font-sans font-bold whitespace-nowrap shadow-md z-50">
                      {usesUsedToday}/{maxUses} Credits ({planTitle})
                    </div>
                  </div>
                </div>
              )}

              {/* Divider */}
              <div className="h-[1px] bg-slate-200/60 w-full shrink-0"></div>

              {/* User Profile Banner */}
              <div id="user-profile" className={`flex items-center ${isCollapsed ? "justify-between md:flex-col md:gap-2.5" : "justify-between gap-2"} px-1 w-full overflow-hidden`}>
                <div className={`flex items-center ${isCollapsed ? "gap-2 md:flex-col" : "gap-2"} min-w-0 overflow-hidden`}>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-700 font-bold text-xs flex-shrink-0 flex items-center justify-center border border-white shadow-sm overflow-hidden select-none">
                    {capitalizedUsername.charAt(0) || "U"}
                  </div>
                  <div className={`flex flex-col min-w-0 overflow-hidden ${isCollapsed ? "block md:hidden" : "block"}`}>
                    <span className="text-xs font-bold text-slate-800 truncate leading-tight block">
                      {capitalizedUsername}
                    </span>
                    <span className="text-[9px] font-semibold text-slate-400 tracking-wide uppercase leading-tight mt-0.5 truncate block">
                      {planTitle}
                    </span>
                  </div>
                </div>
                
                <button 
                  id="btn-logout"
                  onClick={onLogout}
                  className="w-7 h-7 rounded-lg hover:bg-slate-200/70 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer group shrink-0"
                  title="Log out"
                >
                  <LogOut className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
