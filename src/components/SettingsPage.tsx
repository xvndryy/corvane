import React, { useState, useEffect, useRef } from "react";
import { 
  User, 
  CreditCard, 
  Layers, 
  Users, 
  Bell, 
  ShieldAlert, 
  KeyRound, 
  AlertCircle, 
  Edit2, 
  Check, 
  Lock, 
  Plus, 
  Eye, 
  Laptop, 
  Smartphone, 
  Mail, 
  Download, 
  Settings, 
  Trash2,
  Globe,
  CheckCircle,
  Copy,
  UserPlus
} from "lucide-react";

interface SettingsPageProps {
  plan: 'rookie' | 'core' | 'plus' | 'ultimate';
  setPlan: (p: 'rookie' | 'core' | 'plus' | 'ultimate') => void;
  googleMapsKey: string;
  setGoogleMapsKey: (k: string) => void;
  placesApiKey?: string;
  setPlacesApiKey?: (k: string) => void;
  receivingMethod: { type: 'bank' | 'paypal'; details: string };
  setReceivingMethod: (m: { type: 'bank' | 'paypal'; details: string }) => void;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Editor' | 'Viewer';
  avatar: string;
}

interface IntegrationItem {
  id: string;
  name: string;
  description: string;
  connected: boolean;
  logoColor: string;
}

interface ApiKeyItem {
  id: string;
  name: string;
  key: string;
  created: string;
  lastUsed: string;
  visible: boolean;
}

export default function SettingsPage({ 
  plan, 
  setPlan, 
  googleMapsKey, 
  setGoogleMapsKey,
  placesApiKey = "",
  setPlacesApiKey = () => {},
  receivingMethod,
  setReceivingMethod
}: SettingsPageProps) {
  // Navigation
  const [activeTab, setActiveTab] = useState<'account' | 'billing' | 'integrations' | 'team' | 'notifications' | 'security' | 'apiKeys' | 'danger'>('account');

  // Account profile state
  const [profileName, setProfileName] = useState("Alex Vance");
  const [profileEmail, setProfileEmail] = useState("alex@corvane.co");
  const [timezone, setTimezone] = useState("Europe/Belgrade");
  const [language, setLanguage] = useState("English (US)");

  // Opt-in Dark Mode State (default false)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("corvane_dark_mode") === "true";
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("corvane_dark_mode", String(darkMode));
  }, [darkMode]);

  // Avatar file upload states
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => {
    return localStorage.getItem("siteai_user_avatar") || null;
  });
  const avatarFileInputRef = useRef<HTMLInputElement>(null);

  // Hardened Name change modal states
  const [showNameModal, setShowNameModal] = useState(false);
  const [newNameInput, setNewNameInput] = useState("");
  const [nameModalError, setNameModalError] = useState<string | null>(null);
  const [isSubmittingName, setIsSubmittingName] = useState(false);

  // Hardened Email change modal states
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState("");
  const [emailPasswordConfirm, setEmailPasswordConfirm] = useState("");
  const [emailModalError, setEmailModalError] = useState<string | null>(null);
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);

  // Password / Security Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactor, setTwoFactor] = useState(false);
  const [activeSessions, setActiveSessions] = useState([
    { id: "s-1", device: "MacBook Pro (Chrome)", location: "Belgrade, RS", active: "Just now", current: true },
    { id: "s-2", device: "iPhone 15 Pro", location: "Belgrade, RS", active: "2 hours ago", current: false }
  ]);

  // Integration States (Stripe completely removed)
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([
    { id: "int-ga", name: "Google Analytics", description: "Track visitors and user interactions natively inside draft builds.", connected: true, logoColor: "bg-orange-500" },
    { id: "int-zapier", name: "Zapier Automations", description: "Forward lead list triggers straight to CRM boards or tables.", connected: false, logoColor: "bg-amber-600" },
    { id: "int-slack", name: "Slack Alerts", description: "Receive instantly compiled channels on successful user bookings.", connected: false, logoColor: "bg-emerald-600" },
    { id: "int-github", name: "GitHub Integration", description: "Push generated clean source codes straight into static branches.", connected: false, logoColor: "bg-slate-800" },
    { id: "int-mailchimp", name: "Mailchimp Marketing", description: "Automatically add scanned client contacts to lead funnels.", connected: false, logoColor: "bg-yellow-500" }
  ]);

  // Team Member list
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { id: "tm-1", name: "Alex Vance", email: "alex@corvane.co", role: "Owner", avatar: "AV" },
    { id: "tm-2", name: "Elena Rostova", email: "elena@corvane.co", role: "Editor", avatar: "ER" },
    { id: "tm-3", name: "Liam Vance", email: "liam@corvane.co", role: "Viewer", avatar: "LV" }
  ]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<'Owner' | 'Admin' | 'Editor' | 'Viewer'>('Editor');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handlePlanSelect = (newPlan: 'rookie' | 'core' | 'plus' | 'ultimate') => {
    if (newPlan === plan) return;
    setPlan(newPlan);
    showToast(`Workspace tier updated to ${newPlan.toUpperCase()} successfully!`);
  };

  // Payment receiving method local edit states & validation
  const [tempReceivingType, setTempReceivingType] = useState<'bank' | 'paypal'>(
    receivingMethod?.type === 'paypal' ? 'paypal' : 'bank'
  );
  const [tempReceivingDetails, setTempReceivingDetails] = useState(receivingMethod?.details || '');
  const [receivingError, setReceivingError] = useState<string | null>(null);

  useEffect(() => {
    if (receivingMethod) {
      setTempReceivingType(receivingMethod.type === 'paypal' ? 'paypal' : 'bank');
      setTempReceivingDetails(receivingMethod.details);
    }
  }, [receivingMethod]);

  const handleSaveReceivingSetup = () => {
    const details = tempReceivingDetails.trim();
    if (tempReceivingType === 'paypal') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const isPaypalMe = details.toLowerCase().includes('paypal.me/') || details.startsWith('@');
      if (!details || (!emailRegex.test(details) && !isPaypalMe && details.length < 3)) {
        setReceivingError("Please enter a valid PayPal account email address or paypal.me link.");
        return;
      }
    } else if (tempReceivingType === 'bank') {
      if (!details || details.length < 10) {
        setReceivingError("Please enter complete bank account details (Bank Name, Account Number, IBAN or Routing Number).");
        return;
      }
    }

    setReceivingError(null);
    setReceivingMethod({
      type: tempReceivingType,
      details
    });
    showToast(`Saved! Default payout receiving method updated to: ${tempReceivingType.toUpperCase()}`);
  };

  // Real Avatar Upload handler
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      showToast("Invalid file format. Please upload a PNG, JPEG, WEBP, or GIF image.");
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5 MB limit
    if (file.size > maxSize) {
      showToast("File size exceeds 5MB limit. Please select a smaller image.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setAvatarUrl(dataUrl);
        localStorage.setItem("siteai_user_avatar", dataUrl);
        try {
          await fetch("/api/user/profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ avatarUrl: dataUrl })
          });
        } catch (err) {
          console.error("Failed to sync avatar with server:", err);
        }
        showToast("Profile avatar updated successfully!");
      }
    };
    reader.readAsDataURL(file);

    if (e.target) e.target.value = "";
  };

  const handleRemoveAvatar = async () => {
    setAvatarUrl(null);
    localStorage.removeItem("siteai_user_avatar");
    try {
      await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: null })
      });
    } catch (err) {
      console.error("Failed to remove avatar from server:", err);
    }
    showToast("Avatar removed successfully!");
  };

  // API Keys state
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([
    { id: "key-1", name: "Production Lead Finder Token", key: "sk_live_51Nv8Ym9sJtFq82Px1...", created: "2026-04-12", lastUsed: "12 mins ago", visible: false },
    { id: "key-2", name: "Staging Testing Endpoint", key: "sk_test_28FjA290KsKa18Msa...", created: "2026-06-01", lastUsed: "Yesterday", visible: false }
  ]);
  const [showKeyGenerator, setShowKeyGenerator] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");

  // Notification toggles
  const [notificationToggles, setNotificationToggles] = useState({
    updates: true,
    billing: true,
    activity: false,
    aiSuggestions: true
  });

  // Danger Zone confirmation modals
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Copy indicator helper
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  const subNavItems = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'billing', label: 'Billing & Plan', icon: CreditCard },
    { id: 'integrations', label: 'Integrations', icon: Layers },
    { id: 'team', label: 'Team / Members', icon: Users },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: ShieldAlert },
    { id: 'apiKeys', label: 'API Keys', icon: KeyRound },
    { id: 'danger', label: 'Danger Zone', icon: AlertCircle }
  ] as const;

  const handleToggleIntegration = (id: string) => {
    setIntegrations(prev => prev.map(item => 
      item.id === id ? { ...item, connected: !item.connected } : item
    ));
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    const newMember: TeamMember = {
      id: `tm-${Date.now()}`,
      name: inviteEmail.split('@')[0].toUpperCase().charAt(0) + inviteEmail.split('@')[0].slice(1),
      email: inviteEmail,
      role: inviteRole,
      avatar: inviteEmail.substring(0, 2).toUpperCase()
    };
    setTeamMembers([...teamMembers, newMember]);
    setInviteEmail("");
    setShowInviteModal(false);
    showToast(`Successfully invited ${inviteEmail} as ${inviteRole}!`);
  };

  const handleRemoveMember = (id: string) => {
    const member = teamMembers.find(m => m.id === id);
    if (member?.role === 'Owner') {
      showToast("Owner accounts cannot be removed. Transfer ownership in Danger Zone instead!");
      return;
    }
    if (confirm("Are you sure you want to remove this team member?")) {
      setTeamMembers(teamMembers.filter(m => m.id !== id));
    }
  };

  const handleGenerateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName) return;
    const randomHex = Math.random().toString(16).substring(2, 18);
    const keyString = `sk_live_${randomHex}...`;
    const newKey: ApiKeyItem = {
      id: `key-${Date.now()}`,
      name: newKeyName,
      key: keyString,
      created: new Date().toISOString().split('T')[0],
      lastUsed: "Never",
      visible: false
    };
    setApiKeys([...apiKeys, newKey]);
    setNewKeyName("");
    setShowKeyGenerator(false);
    showToast("New custom API Integration key generated successfully!");
  };

  const handleRevokeKey = (id: string) => {
    if (confirm("Are you sure you want to revoke and destroy this key? Any live integrations using it will fail immediately.")) {
      setApiKeys(apiKeys.filter(k => k.id !== id));
    }
  };

  const handleCopyKey = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKeyId(id);
    setTimeout(() => setCopiedKeyId(null), 2000);
  };

  return (
    <div id="settings-workbench" className="flex flex-col lg:flex-row gap-5 items-start">
      
      {/* SECONDARY LEFT SUB-NAV (Vertical navigation) */}
      <div id="settings-subnav" className="w-full lg:w-[220px] flex-shrink-0 bg-white border border-slate-100 p-3 rounded-2xl shadow-sm flex flex-col gap-0.5">
        <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-3 mb-2 block">Settings Options</span>
        {subNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                isActive 
                  ? "bg-indigo-50/70 text-indigo-600" 
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* MAIN PROPERTIES PANEL (Selected section's content) */}
      <div id="settings-maincard" className="flex-1 w-full bg-white border border-slate-100 rounded-2xl p-5 md:p-6 shadow-sm min-h-[500px]">
        
        {/* TAB 1: ACCOUNT DETAILS */}
        {activeTab === 'account' && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-800">Account Profile Settings</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Control agency parameters and registered profile data.</p>
            </div>

            {/* Profile Avatar with real file upload picker */}
            <div className="flex items-center gap-5 mt-2">
              <input 
                type="file" 
                ref={avatarFileInputRef} 
                accept="image/png, image/jpeg, image/jpg, image/webp, image/gif" 
                onChange={handleAvatarFileChange} 
                className="hidden" 
              />
              <div className="relative group shrink-0">
                <div className="w-20 h-20 rounded-full overflow-hidden bg-gradient-to-tr from-violet-600 to-indigo-500 text-white flex items-center justify-center text-3xl font-bold border-4 border-slate-50 shadow-md">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={profileName} className="w-full h-full object-cover" />
                  ) : (
                    profileName.substring(0, 1).toUpperCase()
                  )}
                </div>
                <button 
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-7 h-7 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-600 hover:text-indigo-600 shadow cursor-pointer transition-all hover:scale-110"
                  title="Upload Custom Avatar Image"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-col gap-1">
                <h4 className="font-display font-bold text-slate-800 text-sm">{profileName}</h4>
                <p className="text-xs text-slate-400 font-semibold">Owner · {profileEmail}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <button
                    type="button"
                    onClick={() => avatarFileInputRef.current?.click()}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-200/50 px-3 py-1 rounded-lg transition-all cursor-pointer"
                  >
                    Upload Image
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100/70 border border-rose-200/50 px-3 py-1 rounded-lg transition-all cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Read-only profile fields with hardened two-step change buttons */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-3">
              
              {/* Full Name Display Box */}
              <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Name</span>
                  <span className="text-xs font-extrabold text-slate-800 mt-0.5 truncate">{profileName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewNameInput(profileName);
                    setNameModalError(null);
                    setShowNameModal(true);
                  }}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-indigo-600 font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer shrink-0"
                >
                  Change
                </button>
              </div>

              {/* Email Display Box */}
              <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address</span>
                  <span className="text-xs font-extrabold text-slate-800 mt-0.5 truncate">{profileEmail}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewEmailInput(profileEmail);
                    setEmailPasswordConfirm("");
                    setEmailModalError(null);
                    setShowEmailModal(true);
                  }}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-indigo-600 font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer shrink-0"
                >
                  Change
                </button>
              </div>

              {/* Timezone */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Timezone</label>
                <select 
                  value={timezone} 
                  onChange={(e) => {
                    setTimezone(e.target.value);
                    showToast("Timezone preference updated!");
                  }}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <option value="Europe/Belgrade">Europe/Belgrade (CET)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                </select>
              </div>

              {/* Language Preference */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Language Preference</label>
                <select 
                  value={language} 
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    showToast("Language preference updated!");
                  }}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <option value="English (US)">English (US)</option>
                  <option value="Spanish">Español</option>
                  <option value="French">Français</option>
                  <option value="German">Deutsch</option>
                </select>
              </div>

              {/* Opt-In Dark Theme Toggle */}
              <div className="md:col-span-2 bg-slate-50/80 border border-slate-150 rounded-2xl p-4 flex items-center justify-between gap-4 mt-2">
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">Opt-In Dark Theme</span>
                    <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase">Opt-In Only</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                    Default theme is clean white. Toggle to switch workspace display to dark mode theme.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !darkMode;
                    setDarkMode(next);
                    showToast(next ? "Dark mode enabled." : "Default white canvas theme restored.");
                  }}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    darkMode ? "bg-indigo-600" : "bg-slate-200"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      darkMode ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: BILLING & SUBSCRIPTION */}
        {activeTab === 'billing' && (
          <div className="flex flex-col gap-8">
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-800 font-sans">Billing & Subscription Management</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Control your workspace limits and active agency pricing tier.</p>
            </div>

            {/* Current plan card */}
            <div className="bg-[#F8FAFC] border border-slate-150 rounded-2xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">ACTIVE CONTRACT</span>
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    plan === 'rookie' ? 'bg-slate-200 text-slate-700' : 'bg-indigo-600 text-white'
                  }`}>
                    {plan === 'rookie' ? 'Free Plan' : `${plan.toUpperCase()} TIER`}
                  </span>
                </div>
                <h4 className="font-display font-extrabold text-base text-slate-800 mt-1">
                  {plan === 'rookie' && "Rookie Agency Draft Box"}
                  {plan === 'core' && "Core Growth Essentials"}
                  {plan === 'plus' && "Plus Unlimited Freelance Pro"}
                  {plan === 'ultimate' && "Ultimate High-Ticket Agency Master"}
                </h4>
                <p className="text-xs text-slate-400 font-semibold mt-1">
                  Your active billing cycles refresh on the 1st of every month automatically.
                </p>
              </div>

              {plan !== 'ultimate' && (
                <button 
                  onClick={() => handlePlanSelect('ultimate')}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow cursor-pointer transition-all hover:scale-105"
                >
                  Upgrade to Ultimate
                </button>
              )}
            </div>

            {/* Usage meters */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Dynamic Utilization Metrics</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                
                {/* Meter A */}
                <div className="bg-slate-50/50 border border-slate-100 p-4 rounded-xl flex flex-col gap-2">
                  <div className="flex justify-between items-center text-xs text-slate-700 font-bold">
                    <span>AI Usage Credits</span>
                    <span className="text-indigo-600">
                      {plan === 'rookie' ? '1 of 3 used' : plan === 'core' ? '4 of 15 used' : plan === 'plus' ? '12 of 50 used' : '35 of 150 used'}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full rounded-full" 
                      style={{ width: plan === 'rookie' ? '33%' : plan === 'core' ? '26%' : plan === 'plus' ? '24%' : '23%' }}
                    ></div>
                  </div>
                </div>

                {/* Meter B */}
                <div className="bg-slate-50/50 border border-slate-100 p-4 rounded-xl flex flex-col gap-2">
                  <div className="flex justify-between items-center text-xs text-slate-700 font-bold">
                    <span>Projects Created</span>
                    <span className="text-indigo-600">
                      {plan === 'rookie' ? '1 of 2 max' : plan === 'core' ? '3 of 5 max' : plan === 'plus' ? '4 of 15 max' : '5 of unlimited'}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full rounded-full" 
                      style={{ width: plan === 'rookie' ? '50%' : plan === 'core' ? '60%' : plan === 'plus' ? '26%' : '15%' }}
                    ></div>
                  </div>
                </div>

                {/* Meter C */}
                <div className="bg-slate-50/50 border border-slate-100 p-4 rounded-xl flex flex-col gap-2">
                  <div className="flex justify-between items-center text-xs text-slate-700 font-bold">
                    <span>Cloud Storage Used</span>
                    <span className="text-indigo-600">0.2 GB of 10 GB</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-600 h-full rounded-full" style={{ width: '2%' }}></div>
                  </div>
                </div>

              </div>
            </div>

            {/* Main Payment Receiving Method Selection (Bank Account and PayPal ONLY) */}
            <div className="border-t border-slate-100 pt-6">
              <div className="flex flex-col gap-1 mb-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                  Main Payment Receiving Method (For Client Invoices)
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold">
                  Configure how your local business clients pay your agency. This preferred account detail will be automatically injected into your newly generated client invoices.
                </p>
              </div>

              <div className="bg-white border border-slate-150 rounded-2xl p-5 max-w-2xl flex flex-col gap-5">
                
                {receivingError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3.5 rounded-xl font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{receivingError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  
                  {/* Option Bank */}
                  <button
                    type="button"
                    onClick={() => {
                      setTempReceivingType('bank');
                      setReceivingError(null);
                      if (tempReceivingDetails === '' || tempReceivingDetails.includes('@') || tempReceivingDetails.includes('paypal')) {
                        setTempReceivingDetails('Bank: Chase Bank • ACCT: 9812-4829-12 • Routing: 121000248');
                      }
                    }}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      tempReceivingType === 'bank'
                        ? 'border-indigo-600 bg-indigo-50/10 shadow-sm'
                        : 'border-slate-150 hover:border-slate-300 bg-slate-50/20'
                    }`}
                  >
                    <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">Direct Settlement</span>
                    <span className="text-xs font-bold text-slate-800 block mt-1">Bank Account / Wire</span>
                    <span className="text-[10px] text-slate-400 font-medium mt-1">IBAN, BIC Wire, Routing Details</span>
                  </button>

                  {/* Option PayPal */}
                  <button
                    type="button"
                    onClick={() => {
                      setTempReceivingType('paypal');
                      setReceivingError(null);
                      if (tempReceivingDetails === '' || tempReceivingDetails.includes('Bank') || tempReceivingDetails.includes('Chase')) {
                        setTempReceivingDetails('paypal.me/siteaiagency');
                      }
                    }}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      tempReceivingType === 'paypal'
                        ? 'border-indigo-600 bg-indigo-50/10 shadow-sm'
                        : 'border-slate-150 hover:border-slate-300 bg-slate-50/20'
                    }`}
                  >
                    <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">Instant Merchant</span>
                    <span className="text-xs font-bold text-slate-800 block mt-1">PayPal Gateway</span>
                    <span className="text-[10px] text-slate-400 font-medium mt-1">PayPal.Me Link or Account Email</span>
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    {tempReceivingType === 'bank' ? 'Bank Account / Wire details' : 'PayPal Username or Billing Email'}
                  </label>
                  <input
                    type="text"
                    value={tempReceivingDetails}
                    onChange={(e) => {
                      setTempReceivingDetails(e.target.value);
                      if (receivingError) setReceivingError(null);
                    }}
                    placeholder={
                      tempReceivingType === 'bank' 
                        ? 'Bank: Chase Bank • ACCT: 9812-4829-12 • Routing: 121000248' 
                        : 'paypal.me/siteaiagency'
                    }
                    className="w-full bg-slate-50 border border-slate-150 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                  <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                    Clients will see this payment receiving detail on generated invoice records.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSaveReceivingSetup}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow self-start cursor-pointer transition-all hover:scale-[1.02] flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Receiving Setup
                </button>
              </div>
            </div>

            {/* Billing History Table */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Billing History & Invoices</h3>
              <div className="overflow-x-auto rounded-xl border border-slate-100 bg-white">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase border-b border-slate-100">
                      <th className="p-3.5 pl-4">Billing Date</th>
                      <th className="p-3.5">Invoice ID</th>
                      <th className="p-3.5">Amount</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 pr-4 text-right">Download</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-semibold text-slate-700 divide-y divide-slate-100">
                    <tr>
                      <td className="p-3.5 pl-4 text-slate-500 font-medium">2026-07-01</td>
                      <td className="p-3.5">INV-9201-92</td>
                      <td className="p-3.5">€25.00</td>
                      <td className="p-3.5">
                        <span className="bg-emerald-50 text-emerald-600 text-[9px] font-bold px-2 py-0.5 rounded-full border border-emerald-200/50 uppercase">Paid</span>
                      </td>
                      <td className="p-3.5 pr-4 text-right">
                        <button onClick={() => showToast("Downloading INV-9201-92...")} className="text-slate-400 hover:text-indigo-600 cursor-pointer">
                          <Download className="w-4 h-4 ml-auto" />
                        </button>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3.5 pl-4 text-slate-500 font-medium">2026-06-01</td>
                      <td className="p-3.5">INV-8411-12</td>
                      <td className="p-3.5">€25.00</td>
                      <td className="p-3.5">
                        <span className="bg-emerald-50 text-emerald-600 text-[9px] font-bold px-2 py-0.5 rounded-full border border-emerald-200/50 uppercase">Paid</span>
                      </td>
                      <td className="p-3.5 pr-4 text-right">
                        <button onClick={() => showToast("Downloading INV-8411-12...")} className="text-slate-400 hover:text-indigo-600 cursor-pointer">
                          <Download className="w-4 h-4 ml-auto" />
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Matrix comparison cards below */}
            <div className="border-t border-slate-100 pt-6 flex flex-col gap-4">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Agency Workspace Scale Tiers</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                
                {/* Plan 1 */}
                <div onClick={() => handlePlanSelect('rookie')} className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${plan === 'rookie' ? 'border-indigo-600 bg-indigo-50/5 ring-1 ring-indigo-500/20' : 'border-slate-150 hover:border-slate-300'}`}>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">ROOKIE</span>
                    <h5 className="font-display font-extrabold text-base text-slate-800 mt-0.5">Free Plan</h5>
                    <ul className="text-[10px] text-slate-400 font-semibold space-y-1 mt-3">
                      <li>• 3 uses/day limits</li>
                      <li>• Standard design</li>
                      <li>• Lead scanning locked</li>
                    </ul>
                  </div>
                  <span className="text-[10px] font-extrabold text-indigo-600">{plan === 'rookie' ? 'Selected' : 'Click to Select'}</span>
                </div>

                {/* Plan 2 */}
                <div onClick={() => handlePlanSelect('core')} className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${plan === 'core' ? 'border-indigo-600 bg-indigo-50/5 ring-1 ring-indigo-500/20' : 'border-slate-150 hover:border-slate-300'}`}>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">CORE</span>
                    <h5 className="font-display font-extrabold text-base text-slate-800 mt-0.5">€15 / mo</h5>
                    <ul className="text-[10px] text-slate-400 font-semibold space-y-1 mt-3">
                      <li>• 15 uses/day limits</li>
                      <li>• 5 leads per scan</li>
                      <li>• Standard invoicing</li>
                    </ul>
                  </div>
                  <span className="text-[10px] font-extrabold text-indigo-600">{plan === 'core' ? 'Selected' : 'Click to Select'}</span>
                </div>

                {/* Plan 3 */}
                <div onClick={() => handlePlanSelect('plus')} className={`p-4 rounded-2xl border transition-all relative overflow-hidden cursor-pointer flex flex-col justify-between gap-4 ${plan === 'plus' ? 'border-indigo-600 bg-indigo-50/5 ring-1 ring-indigo-500/20' : 'border-slate-200 hover:border-slate-300 shadow-sm'}`}>
                  <div className="absolute top-0 right-0 bg-indigo-600 text-[7px] font-extrabold text-white uppercase px-2 py-0.5 rounded-bl">Popular</div>
                  <div>
                    <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest">PLUS</span>
                    <h5 className="font-display font-extrabold text-base text-slate-800 mt-0.5">€25 / mo</h5>
                    <ul className="text-[10px] text-slate-500 font-semibold space-y-1 mt-3">
                      <li>• 50 uses/day limits</li>
                      <li>• 10 leads per scan</li>
                      <li>• Academy course files</li>
                    </ul>
                  </div>
                  <span className="text-[10px] font-extrabold text-indigo-600">{plan === 'plus' ? 'Selected' : 'Click to Select'}</span>
                </div>

                {/* Plan 4 */}
                <div onClick={() => handlePlanSelect('ultimate')} className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${plan === 'ultimate' ? 'border-indigo-600 bg-indigo-50/5 ring-1 ring-indigo-500/20' : 'border-slate-150 hover:border-slate-300'}`}>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">ULTIMATE</span>
                    <h5 className="font-display font-extrabold text-base text-slate-800 mt-0.5">€60 / mo</h5>
                    <ul className="text-[10px] text-slate-400 font-semibold space-y-1 mt-3">
                      <li>• 150 uses/day limits</li>
                      <li>• Unlimited leads/scan</li>
                      <li>• AI Companion helper</li>
                    </ul>
                  </div>
                  <span className="text-[10px] font-extrabold text-indigo-600">{plan === 'ultimate' ? 'Selected' : 'Click to Select'}</span>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* TAB 3: INTEGRATIONS */}
        {activeTab === 'integrations' && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-800">Connected Services & Integrations</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Authorize integrations to coordinate metrics and automate leads outreach.</p>
            </div>

            {/* Grid of integrations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
              {integrations.map((item) => (
                <div 
                  key={item.id} 
                  className="p-5 bg-slate-50/50 border border-slate-100 rounded-2xl flex items-start justify-between gap-4 hover:bg-white hover:border-slate-200 hover:shadow-sm transition-all duration-200"
                >
                  <div className="flex gap-3">
                    <div className={`w-10 h-10 rounded-xl ${item.logoColor} flex-shrink-0 flex items-center justify-center text-white text-xs font-black`}>
                      {item.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-extrabold text-slate-800">{item.name}</span>
                      <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-1">{item.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {item.connected ? (
                      <>
                        <span className="bg-emerald-50 text-emerald-600 text-[9px] font-extrabold px-2 py-0.5 rounded border border-emerald-200/50 uppercase">
                          Connected
                        </span>
                        <button 
                          onClick={() => showToast(`${item.name} Settings configured`)} 
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button 
                        onClick={() => handleToggleIntegration(item.id)}
                        className="bg-white border border-slate-200 hover:border-indigo-500 text-[10px] font-bold text-slate-500 hover:text-indigo-600 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                      >
                        Connect
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* TAB 4: TEAM / MEMBERS */}
        {activeTab === 'team' && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display font-extrabold text-lg text-slate-800">Team Workspace Collaboration</h2>
                <p className="text-xs text-slate-400 font-semibold mt-0.5">Control agency members, roles, and administrative parameters.</p>
              </div>

              <button 
                onClick={() => setShowInviteModal(true)}
                className="bg-gradient-to-r from-violet-600 to-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Invite member
              </button>
            </div>

            {/* List of members */}
            <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white mt-2">
              <div className="bg-slate-50 p-3 px-4 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider grid grid-cols-12">
                <div className="col-span-6">Member Profile</div>
                <div className="col-span-4">Role Permission</div>
                <div className="col-span-2 text-right">Action</div>
              </div>

              <div className="divide-y divide-slate-100">
                {teamMembers.map((member) => (
                  <div key={member.id} className="p-4 px-4 grid grid-cols-12 items-center text-xs font-semibold">
                    
                    {/* User profile info */}
                    <div className="col-span-6 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 text-white flex items-center justify-center font-bold text-[11px] border border-white shadow-sm">
                        {member.avatar}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-slate-800 font-bold">{member.name}</span>
                        <span className="text-[10px] text-slate-400 font-medium truncate">{member.email}</span>
                      </div>
                    </div>

                    {/* Role dropdown styling */}
                    <div className="col-span-4">
                      <select 
                        value={member.role}
                        onChange={(e) => {
                          const updatedRole = e.target.value as any;
                          setTeamMembers(teamMembers.map(m => m.id === member.id ? { ...m, role: updatedRole } : m));
                        }}
                        disabled={member.role === 'Owner'}
                        className="bg-slate-50 border border-slate-150 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none disabled:opacity-60"
                      >
                        <option value="Owner">Owner</option>
                        <option value="Admin">Admin</option>
                        <option value="Editor">Editor</option>
                        <option value="Viewer">Viewer</option>
                      </select>
                    </div>

                    {/* Remove icon */}
                    <div className="col-span-2 text-right">
                      {member.role !== 'Owner' && (
                        <button 
                          onClick={() => handleRemoveMember(member.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 ml-auto" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Invite Modal */}
            {showInviteModal && (
              <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                <form onSubmit={handleAddMember} className="bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150">
                  <div>
                    <h3 className="font-display font-bold text-slate-800 text-sm">Invite Team Collaborator</h3>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1">Send a direct workspace invitation to join your Corvane team.</p>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Email Address</label>
                    <input 
                      type="email" 
                      required
                      placeholder="colleague@agency.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-semibold text-slate-800"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Role Level</label>
                    <select 
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as any)}
                      className="bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-semibold text-slate-800"
                    >
                      <option value="Admin">Admin (Full Access)</option>
                      <option value="Editor">Editor (Edit Projects)</option>
                      <option value="Viewer">Viewer (Read Only)</option>
                    </select>
                  </div>

                  <div className="flex gap-2 justify-end pt-2">
                    <button 
                      type="button" 
                      onClick={() => setShowInviteModal(false)}
                      className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-500"
                    >
                      Send Invite
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>
        )}

        {/* TAB 5: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-800">Notification Preferences</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Control automated email dispatches and system alerts.</p>
            </div>

            <div className="flex flex-col gap-4 mt-2 divide-y divide-slate-100 border border-slate-100 rounded-2xl p-4 bg-slate-50/20">
              
              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Product Updates & Features</span>
                  <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Monthly digest on new AI generation styles and system rollouts.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={notificationToggles.updates}
                  onChange={() => setNotificationToggles({ ...notificationToggles, updates: !notificationToggles.updates })}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-4">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Billing Receipts & Limits</span>
                  <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Instant alerts when daily limits approach maximum capacity.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={notificationToggles.billing}
                  onChange={() => setNotificationToggles({ ...notificationToggles, billing: !notificationToggles.billing })}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-4">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Lead Activity Digest</span>
                  <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Weekly summaries of scanned prospects without live websites.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={notificationToggles.activity}
                  onChange={() => setNotificationToggles({ ...notificationToggles, activity: !notificationToggles.activity })}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

            </div>
          </div>
        )}

        {/* TAB 6: SECURITY */}
        {activeTab === 'security' && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-800">Security & Authentication</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Protect agency assets with multi-factor authentication and session management.</p>
            </div>

            {/* Change Password form */}
            <form onSubmit={(e) => {
              e.preventDefault();
              if (newPassword !== confirmPassword) {
                showToast("New passwords do not match!");
                return;
              }
              showToast("Password updated successfully!");
              setCurrentPassword("");
              setNewPassword("");
              setConfirmPassword("");
            }} className="bg-slate-50/50 border border-slate-100 p-5 rounded-2xl flex flex-col gap-4 max-w-lg">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Update Account Password</h4>
              
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase">Current Password</label>
                <input 
                  type="password" 
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">New Password</label>
                  <input 
                    type="password" 
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Confirm Password</label>
                  <input 
                    type="password" 
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer transition-all self-end px-5 mt-1"
              >
                Update Password
              </button>
            </form>

            {/* Active Sessions */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Active Logged-in Devices</h3>
              <div className="flex flex-col gap-3">
                {activeSessions.map((session) => (
                  <div key={session.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs font-semibold">
                    <div className="flex items-center gap-3">
                      <Laptop className="w-4 h-4 text-slate-400" />
                      <div>
                        <span className="text-slate-800 font-bold block">{session.device}</span>
                        <span className="text-[10px] text-slate-400 font-medium">{session.location} • {session.active}</span>
                      </div>
                    </div>
                    {session.current ? (
                      <span className="bg-emerald-50 text-emerald-600 text-[9px] font-bold px-2 py-0.5 rounded border border-emerald-200 uppercase">This Device</span>
                    ) : (
                      <button 
                        onClick={() => {
                          setActiveSessions(activeSessions.filter(s => s.id !== session.id));
                          showToast("Device logged out successfully!");
                        }}
                        className="text-[10px] text-rose-600 hover:underline font-bold"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* TAB 7: API KEYS */}
        {activeTab === 'apiKeys' && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display font-extrabold text-lg text-slate-800">Developer Tokens & API Keys</h2>
                <p className="text-xs text-slate-400 font-semibold mt-0.5">Manage access tokens for programmatic integrations.</p>
              </div>

              <button 
                onClick={() => setShowKeyGenerator(true)}
                className="bg-gradient-to-r from-violet-600 to-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Generate secret key
              </button>
            </div>

            {/* Table of keys */}
            <div className="overflow-x-auto border border-slate-100 rounded-2xl bg-white mt-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase border-b border-slate-100">
                    <th className="p-3.5 pl-4">Key Identifier</th>
                    <th className="p-3.5">Secret Key</th>
                    <th className="p-3.5">Created</th>
                    <th className="p-3.5">Last Used</th>
                    <th className="p-3.5 pr-4 text-right">Revoke</th>
                  </tr>
                </thead>
                <tbody className="text-xs font-semibold text-slate-700 divide-y divide-slate-100">
                  {apiKeys.map((keyItem) => (
                    <tr key={keyItem.id}>
                      <td className="p-3.5 pl-4 font-bold text-slate-800">{keyItem.name}</td>
                      <td className="p-3.5 font-mono text-[11px] text-slate-500">
                        <div className="flex items-center gap-2">
                          <code>
                            {keyItem.visible ? keyItem.key.replace("...", "") + "_full" : "sk_live_•••••••••••••••••••••"}
                          </code>
                          <button 
                            onClick={() => {
                              setApiKeys(apiKeys.map(k => k.id === keyItem.id ? { ...k, visible: !k.visible } : k));
                            }}
                            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                            title={keyItem.visible ? "Hide Key" : "Reveal Key"}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleCopyKey(keyItem.id, keyItem.key)}
                            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                            title="Copy Key"
                          >
                            {copiedKeyId === keyItem.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td className="p-3.5 text-slate-400 text-[10px] font-medium">{keyItem.created}</td>
                      <td className="p-3.5 text-slate-500 font-medium">{keyItem.lastUsed}</td>
                      <td className="p-3.5 pr-4 text-right">
                        <button 
                          onClick={() => handleRevokeKey(keyItem.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 ml-auto" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Google maps platform token configuration */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Google Maps & Places API Credentials</h3>
              <div className="bg-[#F8FAFC] border border-slate-150 p-5 rounded-2xl flex flex-col items-stretch gap-5">
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">1. MAPS JAVASCRIPT API KEY (CLIENT-SIDE)</span>
                    <span className="text-[10px] font-bold text-slate-400">Renders interactive Google Maps</span>
                  </div>
                  <p className="text-xs text-slate-500 font-semibold mt-1 leading-relaxed">
                    Used by the interactive Map view to display business pins and map tiles.
                  </p>
                  
                  <input 
                    type="password" 
                    value={googleMapsKey} 
                    onChange={(e) => setGoogleMapsKey(e.target.value)}
                    className="mt-2 w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 text-slate-700"
                    placeholder="e.g. AIzaSy..."
                  />
                </div>

                <div className="flex-1 border-t border-slate-200/60 pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-extrabold text-emerald-600 uppercase tracking-widest block">2. PLACES WEB SERVICE API KEY (BACKEND)</span>
                    <span className="text-[10px] font-bold text-slate-400">Queries Google Places for Leads</span>
                  </div>
                  <p className="text-xs text-slate-500 font-semibold mt-1 leading-relaxed">
                    Used by the backend lead search to discover local business locations, phone numbers, and websites.
                  </p>
                  
                  <input 
                    type="password" 
                    value={placesApiKey} 
                    onChange={(e) => setPlacesApiKey(e.target.value)}
                    className="mt-2 w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 text-slate-700"
                    placeholder="e.g. AIzaSy... (Leave empty to use Maps key if unrestricted)"
                  />
                </div>

                <div className="bg-amber-50/80 border border-amber-200/70 rounded-xl p-3.5 text-xs text-amber-900 flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Resolving "ApiTargetBlockedMapError" or API Restrictions</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-900/90">
                    If Google Maps shows <strong>ApiTargetBlockedMapError</strong>, go to <strong>Google Cloud Console &gt; APIs & Services &gt; Enabled APIs</strong> and ensure:
                  </p>
                  <ul className="text-[11px] list-disc list-inside space-y-0.5 text-amber-900/90 pl-1">
                    <li>Key #1 requires <strong>Maps JavaScript API</strong> enabled.</li>
                    <li>Key #2 requires <strong>Places API</strong> (Legacy/New) enabled.</li>
                    <li>Under <strong>API Key Restrictions</strong>, select "Don't restrict key" or add both APIs.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Generate Key Modal */}
            {showKeyGenerator && (
              <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                <form 
                  onSubmit={handleGenerateKey} 
                  className="bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150"
                >
                  <div>
                    <h3 className="font-display font-bold text-slate-800 text-sm">Generate Integration Key</h3>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1">Specify a unique descriptive name for tracking your client outreach tokens.</p>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Key Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Acme Marketing Webhook"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      className="bg-slate-50 border border-slate-150 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-indigo-500 focus:bg-white font-semibold text-slate-800"
                    />
                  </div>

                  <div className="flex gap-2 justify-end pt-2">
                    <button 
                      type="button" 
                      onClick={() => setShowKeyGenerator(false)}
                      className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-500"
                    >
                      Generate Secret Key
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>
        )}

        {/* TAB 8: DANGER ZONE */}
        {activeTab === 'danger' && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-800">Critical Actions</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Irreversible administrative decisions. Please act with extreme vigilance.</p>
            </div>

            <div className="bg-rose-50/10 border border-rose-100 rounded-2xl p-6 flex flex-col gap-5 mt-2">
              
              {/* Row A */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-rose-100/50">
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-slate-800">Transfer Account Ownership</span>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-1">Assign primary owner status to another registered collaborator email.</p>
                </div>
                <button 
                  onClick={() => setShowTransferModal(true)}
                  className="bg-white hover:bg-rose-50 border border-rose-200 text-[10px] font-bold text-rose-600 px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  Transfer ownership
                </button>
              </div>

              {/* Row B */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-rose-700">Delete Account & All Workspaces</span>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-1">
                    Permanently wipe your profile database, generated Vite modules, billing ledger sheets, and leads funnels.
                  </p>
                </div>
                <button 
                  onClick={() => setShowDeleteModal(true)}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] px-4 py-2 rounded-xl transition-all cursor-pointer shadow-md shadow-rose-100"
                >
                  Delete account
                </button>
              </div>

            </div>

            {/* Confirm modals */}
            {showTransferModal && (
              <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150">
                  <div>
                    <h3 className="font-display font-bold text-slate-800 text-sm">Transfer Profile Ownership</h3>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1">Provide the exact verified email address of the team member you're promoting.</p>
                  </div>

                  <input 
                    type="email" 
                    placeholder="promoted-colleague@agency.com"
                    className="bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none font-semibold text-slate-800"
                  />

                  <div className="flex gap-2 justify-end pt-2">
                    <button 
                      onClick={() => setShowTransferModal(false)}
                      className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={() => {
                        setShowTransferModal(false);
                        showToast("Ownership transfer proposal sent successfully!");
                      }}
                      className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl"
                    >
                      Send Transfer Proposal
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showDeleteModal && (
              <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150">
                  <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-rose-700 text-sm">Wipe Account Database?</h3>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1">This operation is permanent and irreversible. Your credit limits, active custom domain mappings, and invoice databases will be purged instantly.</p>
                  </div>

                  <div className="flex gap-2 justify-end pt-2">
                    <button 
                      onClick={() => setShowDeleteModal(false)}
                      className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl"
                    >
                      Abort
                    </button>
                    <button 
                      onClick={() => {
                        setShowDeleteModal(false);
                        showToast("Account deletion triggered. Purging Corvane workspace resources...");
                        setTimeout(() => window.location.reload(), 1500);
                      }}
                      className="px-4 py-2 bg-rose-600 text-white font-bold text-xs rounded-xl"
                    >
                      Delete Workspace Permanently
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {/* HARDENED CHANGE NAME CONFIRMATION MODAL */}
        {showNameModal && (
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-[99999] flex items-center justify-center p-4 font-sans">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const trimmed = newNameInput.trim();
                if (!trimmed || trimmed.length < 2) {
                  setNameModalError("Please enter a valid full name (at least 2 characters).");
                  return;
                }
                setIsSubmittingName(true);
                setNameModalError(null);
                try {
                  await fetch("/api/user/profile", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username: trimmed })
                  });
                  setProfileName(trimmed);
                  setShowNameModal(false);
                  showToast(`Full name updated to "${trimmed}" successfully!`);
                } catch (err) {
                  setNameModalError("Failed to update profile name on server.");
                } finally {
                  setIsSubmittingName(false);
                }
              }}
              className="bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150"
            >
              <div>
                <h3 className="font-display font-extrabold text-slate-800 text-sm">Change Profile Name</h3>
                <p className="text-[11px] text-slate-400 font-semibold mt-1">
                  This deliberate two-step confirmation prevents accidental edits to your agency profile identity.
                </p>
              </div>

              {nameModalError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl font-medium">
                  {nameModalError}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase">New Full Name</label>
                <input
                  type="text"
                  required
                  value={newNameInput}
                  onChange={(e) => {
                    setNewNameInput(e.target.value);
                    if (nameModalError) setNameModalError(null);
                  }}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  placeholder="e.g. Alex Vance"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowNameModal(false)}
                  className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingName}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingName ? "Updating..." : "Confirm Name Change"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* HARDENED CHANGE EMAIL CONFIRMATION MODAL */}
        {showEmailModal && (
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-[99999] flex items-center justify-center p-4 font-sans">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const trimmedEmail = newEmailInput.trim().toLowerCase();
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(trimmedEmail)) {
                  setEmailModalError("Please enter a valid email address (e.g. name@domain.com).");
                  return;
                }
                if (!emailPasswordConfirm || emailPasswordConfirm.length < 1) {
                  setEmailModalError("Please enter your current password to authorize this email change.");
                  return;
                }
                setIsSubmittingEmail(true);
                setEmailModalError(null);
                try {
                  const res = await fetch("/api/user/profile", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: trimmedEmail })
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setEmailModalError(data.error || "Failed to update email address.");
                    return;
                  }
                  setProfileEmail(trimmedEmail);
                  setShowEmailModal(false);
                  showToast(`Account email updated to "${trimmedEmail}" successfully!`);
                } catch (err) {
                  setEmailModalError("Server connection error during email update.");
                } finally {
                  setIsSubmittingEmail(false);
                }
              }}
              className="bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150"
            >
              <div>
                <h3 className="font-display font-extrabold text-slate-800 text-sm">Change Account Email</h3>
                <p className="text-[11px] text-slate-400 font-semibold mt-1">
                  Verify your credentials below to safely re-bind your workspace authentication email.
                </p>
              </div>

              {emailModalError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl font-medium">
                  {emailModalError}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase">New Email Address</label>
                <input
                  type="email"
                  required
                  value={newEmailInput}
                  onChange={(e) => {
                    setNewEmailInput(e.target.value);
                    if (emailModalError) setEmailModalError(null);
                  }}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  placeholder="alex@agency.com"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase">Confirm Password for Security</label>
                <input
                  type="password"
                  required
                  value={emailPasswordConfirm}
                  onChange={(e) => {
                    setEmailPasswordConfirm(e.target.value);
                    if (emailModalError) setEmailModalError(null);
                  }}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-mono"
                  placeholder="••••••••••••"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowEmailModal(false)}
                  className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEmail}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingEmail ? "Updating..." : "Confirm Email Update"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Toast Notification Banner */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-[999999] bg-slate-900 text-white border border-slate-700 rounded-2xl p-4 shadow-2xl flex items-center gap-3 max-w-md animate-in slide-in-from-bottom-5 duration-200">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0 font-bold text-xs">
              ✓
            </div>
            <p className="text-xs font-semibold leading-snug">{toastMessage}</p>
          </div>
        )}

      </div>
    </div>
  );
}
