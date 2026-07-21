import React, { useState, useEffect } from "react";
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
  EyeOff, 
  Laptop, 
  Smartphone, 
  Mail, 
  Download, 
  Settings, 
  Trash2,
  Globe,
  CheckCircle,
  Copy,
  UserPlus,
  GraduationCap
} from "lucide-react";

interface SettingsPageProps {
  plan: 'rookie' | 'core' | 'plus' | 'ultimate';
  setPlan: (p: 'rookie' | 'core' | 'plus' | 'ultimate') => void;
  googleMapsKey: string;
  setGoogleMapsKey: (k: string) => void;
  receivingMethod: { type: 'stripe' | 'bank' | 'paypal'; details: string };
  setReceivingMethod: (m: { type: 'stripe' | 'bank' | 'paypal'; details: string }) => void;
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
  receivingMethod,
  setReceivingMethod
}: SettingsPageProps) {
  // Navigation
  const [activeTab, setActiveTab] = useState<'account' | 'billing' | 'integrations' | 'team' | 'notifications' | 'security' | 'apiKeys' | 'danger'>('account');

  // Account form state
  const [profileName, setProfileName] = useState("Alex Vance");
  const [profileEmail, setProfileEmail] = useState("alex@corvane.co");
  const [timezone, setTimezone] = useState("Europe/Belgrade");
  const [language, setLanguage] = useState("English (US)");
  const [hasProfileChanges, setHasProfileChanges] = useState(false);

  // Password / Security Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactor, setTwoFactor] = useState(false);
  const [activeSessions, setActiveSessions] = useState([
    { id: "s-1", device: "MacBook Pro (Chrome)", location: "Belgrade, RS", active: "Just now", current: true },
    { id: "s-2", device: "iPhone 15 Pro", location: "Belgrade, RS", active: "2 hours ago", current: false }
  ]);

  // Integration States
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([
    { id: "int-ga", name: "Google Analytics", description: "Track visitors and user interactions natively inside draft builds.", connected: true, logoColor: "bg-orange-500" },
    { id: "int-stripe", name: "Stripe Payment", description: "Direct checkout widgets and client proposals subscription logs.", connected: true, logoColor: "bg-indigo-600" },
    { id: "int-zapier", name: "Zapier Automations", description: "Forward lead list triggers straight to CRM boards or tables.", connected: false, logoColor: "bg-amber-600" },
    { id: "int-slack", name: "Slack Alerts", description: "Receive instantly compiled channels on successful user bookings.", connected: false, logoColor: "bg-emerald-600" },
    { id: "int-github", name: "GitHub Integration", description: "Push generated clean source codes straight into static branches.", connected: false, logoColor: "bg-slate-800" },
    { id: "int-mailchimp", name: "Mailchimp Marketing", description: "Automatically add scanned client contacts to lead funnels.", connected: false, logoColor: "bg-yellow-500" }
  ]);

  // Stripe Advanced Configuration Panel States
  const [showStripeDrawer, setShowStripeDrawer] = useState(false);
  const [stripePublishableKey, setStripePublishableKey] = useState("pk_test_51Nv8Ym9sJtFq82Px19283748281829");
  const [stripeSecretKey, setStripeSecretKey] = useState("sk_test_51Nv8Ym9sJtFq82Px29183747281919");
  const [stripeWebhookSecret, setStripeWebhookSecret] = useState("whsec_52108745c928b939...");
  const [stripeKeysVisible, setStripeKeysVisible] = useState(false);
  const [isStripeSaving, setIsStripeSaving] = useState(false);

  // Team Member list
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { id: "tm-1", name: "Alex Vance", email: "alex@corvane.co", role: "Owner", avatar: "AV" },
    { id: "tm-2", name: "Elena Rostova", email: "elena@corvane.co", role: "Editor", avatar: "ER" },
    { id: "tm-3", name: "Liam Vance", email: "liam@corvane.co", role: "Viewer", avatar: "LV" }
  ]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<'Owner' | 'Admin' | 'Editor' | 'Viewer'>('Editor');

  // Stripe subscription custom links states
  const [coreStripeLink, setCoreStripeLink] = useState(() => localStorage.getItem("siteai_core_stripe_link") || "");
  const [plusStripeLink, setPlusStripeLink] = useState(() => localStorage.getItem("siteai_plus_stripe_link") || "");
  const [ultimateStripeLink, setUltimateStripeLink] = useState(() => localStorage.getItem("siteai_ultimate_stripe_link") || "");

  // Stripe subscription plan checkout states
  const [activeCheckoutPlan, setActiveCheckoutPlan] = useState<'rookie' | 'core' | 'plus' | 'ultimate' | null>(null);
  const [subCard, setSubCard] = useState("");
  const [subExpiry, setSubExpiry] = useState("");
  const [subCvv, setSubCvv] = useState("");
  const [subName, setSubName] = useState("");
  const [isProcessingSub, setIsProcessingSub] = useState(false);
  const [subSuccess, setSubSuccess] = useState(false);

  const handlePlanSelect = (newPlan: 'rookie' | 'core' | 'plus' | 'ultimate') => {
    if (newPlan === plan) return;
    if (newPlan === 'rookie') {
      setPlan('rookie');
      alert("Successfully returned to Rookie Free plan!");
      return;
    }
    setSubCard("");
    setSubExpiry("");
    setSubCvv("");
    setSubName("");
    setSubSuccess(false);
    setIsProcessingSub(false);
    setActiveCheckoutPlan(newPlan);
  };

  const getActivePlanLink = () => {
    if (activeCheckoutPlan === 'core') return coreStripeLink;
    if (activeCheckoutPlan === 'plus') return plusStripeLink;
    if (activeCheckoutPlan === 'ultimate') return ultimateStripeLink;
    return "";
  };

  // Payment receiving method local edit states
  const [tempReceivingType, setTempReceivingType] = useState<'stripe' | 'bank' | 'paypal'>(receivingMethod?.type || 'stripe');
  const [tempReceivingDetails, setTempReceivingDetails] = useState(receivingMethod?.details || '');

  useEffect(() => {
    if (receivingMethod) {
      setTempReceivingType(receivingMethod.type);
      setTempReceivingDetails(receivingMethod.details);
    }
  }, [receivingMethod]);

  const handleSaveReceivingSetup = () => {
    setReceivingMethod({
      type: tempReceivingType,
      details: tempReceivingDetails
    });
    alert(`Successfully saved! Default payout method updated to: ${tempReceivingType.toUpperCase()}`);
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

  const handleFieldChange = (setter: (val: string) => void, val: string) => {
    setter(val);
    setHasProfileChanges(true);
  };

  const handleSaveProfile = () => {
    setHasProfileChanges(false);
    alert("Profile settings saved successfully!");
  };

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
    alert(`Successfully invited ${inviteEmail} as ${inviteRole}!`);
  };

  const handleRemoveMember = (id: string) => {
    const member = teamMembers.find(m => m.id === id);
    if (member?.role === 'Owner') {
      alert("Owner accounts cannot be removed. Transfer ownership in Danger Zone instead!");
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
    alert("New custom API Integration key generated successfully!");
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

            {/* Profile Avatar with Edit overlay */}
            <div className="flex items-center gap-5 mt-2">
              <div className="relative group">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-500 text-white flex items-center justify-center text-3xl font-bold border-4 border-slate-50 shadow-md">
                  {profileName.substring(0, 1).toUpperCase()}
                </div>
                <button 
                  onClick={() => alert("Upload custom avatar functionality coming soon!")}
                  className="absolute bottom-0 right-0 w-7 h-7 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-600 hover:text-indigo-600 shadow cursor-pointer transition-all hover:scale-110"
                  title="Edit Avatar"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <h4 className="font-display font-bold text-slate-800 text-sm">{profileName}</h4>
                <p className="text-xs text-slate-400 font-semibold mt-0.5">Owner · {profileEmail}</p>
              </div>
            </div>

            {/* Fields form */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                <input 
                  type="text" 
                  value={profileName} 
                  onChange={(e) => handleFieldChange(setProfileName, e.target.value)}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                <input 
                  type="email" 
                  value={profileEmail} 
                  onChange={(e) => handleFieldChange(setProfileEmail, e.target.value)}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Timezone</label>
                <select 
                  value={timezone} 
                  onChange={(e) => handleFieldChange(setTimezone, e.target.value)}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <option value="Europe/Belgrade">Europe/Belgrade (CET)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Language Preference</label>
                <select 
                  value={language} 
                  onChange={(e) => handleFieldChange(setLanguage, e.target.value)}
                  className="bg-slate-50 border border-slate-150 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <option value="English (US)">English (US)</option>
                  <option value="Spanish">Español</option>
                  <option value="French">Français</option>
                  <option value="German">Deutsch</option>
                </select>
              </div>
            </div>

            {hasProfileChanges && (
              <button 
                onClick={handleSaveProfile}
                className="self-start bg-gradient-to-r from-violet-600 to-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-indigo-100 hover:opacity-95 cursor-pointer mt-4 animate-in fade-in zoom-in-95 duration-150"
              >
                Save changes
              </button>
            )}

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

            {/* Payment method section */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Active Payment Method</h3>
              <div className="flex items-center justify-between border border-slate-150 p-4 rounded-xl max-w-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-7 bg-slate-100 rounded border border-slate-200 flex items-center justify-center font-bold text-slate-500 text-[10px] tracking-widest uppercase">
                    VISA
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-700">Visa ending in •••• 9812</span>
                    <span className="text-[10px] text-slate-400 font-semibold">Expires 08/2029</span>
                  </div>
                </div>

                <button 
                  onClick={() => alert("Redirecting to secured payment gateway portal...")}
                  className="text-xs text-indigo-600 hover:text-indigo-500 font-bold"
                >
                  Update payment method
                </button>
              </div>
            </div>

            {/* Main Payment Receiving Method Selection */}
            <div className="border-t border-slate-100 pt-6">
              <div className="flex flex-col gap-1 mb-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                  Main Payment Receiving Method (For Generated Invoices)
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold">
                  Configure how your customers pay your agency. This preferred receiving account detail will be automatically injected into your newly generated invoices, metadata logs, and the client payment simulation checkouts.
                </p>
              </div>

              <div className="bg-white border border-slate-150 rounded-2xl p-5 max-w-2xl flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Option Stripe */}
                  <button
                    type="button"
                    onClick={() => {
                      setTempReceivingType('stripe');
                      if (tempReceivingDetails === '' || tempReceivingDetails.includes('@') || tempReceivingDetails.includes('IBAN') || tempReceivingDetails.includes('Bank') || tempReceivingDetails.includes('Chase')) {
                        setTempReceivingDetails('connect.stripe.com/express/acct_1Nv8Ym9sJ');
                      }
                    }}
                    className={`p-3.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      tempReceivingType === 'stripe'
                        ? 'border-indigo-600 bg-indigo-50/10 shadow-sm'
                        : 'border-slate-150 hover:border-slate-300 bg-slate-50/20'
                    }`}
                  >
                    <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">Standard</span>
                    <span className="text-xs font-bold text-slate-800 block mt-1">Stripe Checkout</span>
                    <span className="text-[10px] text-slate-400 font-medium mt-1">Card, Apple Pay, Instant Payouts</span>
                  </button>

                  {/* Option Bank */}
                  <button
                    type="button"
                    onClick={() => {
                      setTempReceivingType('bank');
                      if (tempReceivingDetails === '' || tempReceivingDetails.includes('stripe') || tempReceivingDetails.includes('@') || tempReceivingDetails.includes('paypal')) {
                        setTempReceivingDetails('Bank: Chase Bank • ACCT: 9812-4829-12 • Routing: 121000248');
                      }
                    }}
                    className={`p-3.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      tempReceivingType === 'bank'
                        ? 'border-indigo-600 bg-indigo-50/10 shadow-sm'
                        : 'border-slate-150 hover:border-slate-300 bg-slate-50/20'
                    }`}
                  >
                    <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">Direct</span>
                    <span className="text-xs font-bold text-slate-800 block mt-1">Bank Transfer</span>
                    <span className="text-[10px] text-slate-400 font-medium mt-1">IBAN, BIC Wire, Routing Details</span>
                  </button>

                  {/* Option PayPal */}
                  <button
                    type="button"
                    onClick={() => {
                      setTempReceivingType('paypal');
                      if (tempReceivingDetails === '' || tempReceivingDetails.includes('stripe') || tempReceivingDetails.includes('Bank') || tempReceivingDetails.includes('Chase')) {
                        setTempReceivingDetails('paypal.me/siteaiagency');
                      }
                    }}
                    className={`p-3.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      tempReceivingType === 'paypal'
                        ? 'border-indigo-600 bg-indigo-50/10 shadow-sm'
                        : 'border-slate-150 hover:border-slate-300 bg-slate-50/20'
                    }`}
                  >
                    <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">Instant</span>
                    <span className="text-xs font-bold text-slate-800 block mt-1">PayPal Billing</span>
                    <span className="text-[10px] text-slate-400 font-medium mt-1">PayPal.Me Link or Account Email</span>
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    {tempReceivingType === 'stripe' ? 'Stripe Checkout / Account Link' : tempReceivingType === 'bank' ? 'Bank Account / Wire details' : 'PayPal Username or Billing Email'}
                  </label>
                  <input
                    type="text"
                    value={tempReceivingDetails}
                    onChange={(e) => setTempReceivingDetails(e.target.value)}
                    placeholder={
                      tempReceivingType === 'stripe' 
                        ? 'connect.stripe.com/express/acct_...' 
                        : tempReceivingType === 'bank' 
                          ? 'Bank: Chase Bank • ACCT: 9812-4829-12 • Routing: 121000248' 
                          : 'paypal.me/siteaiagency'
                    }
                    className="w-full bg-slate-50 border border-slate-150 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                  <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                    Clients will see this payment destination clearly on all generated invoice records and interactive simulator checkouts.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSaveReceivingSetup}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow self-start cursor-pointer transition-all hover:scale-[1.02] flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Setup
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
                        <button onClick={() => alert("Downloading INV-9201-92...")} className="text-slate-400 hover:text-indigo-600">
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
                        <button onClick={() => alert("Downloading INV-8411-12...")} className="text-slate-400 hover:text-indigo-600">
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
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Alternative Agency Scale Plans</h3>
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

              {/* Custom Upgrade Payment Links Settings */}
              <div className="bg-slate-50/50 border border-slate-150 rounded-2xl p-5 flex flex-col gap-4 mt-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                    Stripe Subscription Purchase Links Config (Real Money Upgrade)
                  </h4>
                  <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                    Paste live Stripe checkout payment links or buy-buttons. When you choose to upgrade your agency account, you can immediately pay real-world amounts via Stripe.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Core (€15) Link</label>
                    <input
                      type="text"
                      value={coreStripeLink}
                      onChange={(e) => {
                        setCoreStripeLink(e.target.value);
                        localStorage.setItem("siteai_core_stripe_link", e.target.value);
                      }}
                      placeholder="https://buy.stripe.com/..."
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Plus (€25) Link</label>
                    <input
                      type="text"
                      value={plusStripeLink}
                      onChange={(e) => {
                        setPlusStripeLink(e.target.value);
                        localStorage.setItem("siteai_plus_stripe_link", e.target.value);
                      }}
                      placeholder="https://buy.stripe.com/..."
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Ultimate (€60) Link</label>
                    <input
                      type="text"
                      value={ultimateStripeLink}
                      onChange={(e) => {
                        setUltimateStripeLink(e.target.value);
                        localStorage.setItem("siteai_ultimate_stripe_link", e.target.value);
                      }}
                      placeholder="https://buy.stripe.com/..."
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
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
                    {/* Logo illustration */}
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
                          onClick={() => {
                            if (item.id === "int-stripe") {
                              setShowStripeDrawer(true);
                            } else {
                              alert(`${item.name} Settings`);
                            }
                          }} 
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button 
                        onClick={() => {
                          if (item.id === "int-stripe") {
                            setShowStripeDrawer(true);
                            if (!item.connected) {
                              handleToggleIntegration(item.id);
                            }
                          } else {
                            handleToggleIntegration(item.id);
                          }
                        }}
                        className="bg-white border border-slate-200 hover:border-indigo-500 text-[10px] font-bold text-slate-500 hover:text-indigo-600 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                      >
                        Connect
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* STRIPE ADVANCED SETTINGS & TUTORIAL DRAWER (Suggestion 2 & Specific User Query Answer) */}
            {showStripeDrawer && (
              <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-[99999] flex justify-end">
                <div className="bg-white w-full max-w-xl h-full p-6 md:p-8 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200 font-sans">
                  
                  <div className="flex flex-col gap-6">
                    {/* Header */}
                    <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse"></span>
                          <h3 className="font-display font-extrabold text-slate-800 text-lg">Stripe Integration Hub</h3>
                        </div>
                        <p className="text-[11px] text-slate-400 font-semibold mt-1">Configure secure live key environments and review API tutorials.</p>
                      </div>
                      <button 
                        onClick={() => setShowStripeDrawer(false)}
                        className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 font-bold text-xs px-3 py-1.5 rounded-xl cursor-pointer"
                      >
                        Close Portal
                      </button>
                    </div>

                    {/* Key Config Form */}
                    <div className="bg-slate-50/50 border border-slate-100 p-5 rounded-2xl flex flex-col gap-4">
                      <div className="flex justify-between items-center">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Stripe Credentials</h4>
                        <button 
                          onClick={() => setStripeKeysVisible(!stripeKeysVisible)}
                          className="text-indigo-600 hover:text-indigo-500 text-[10px] font-bold"
                        >
                          {stripeKeysVisible ? "Hide secrets" : "Reveal secrets"}
                        </button>
                      </div>

                      {/* Publishable Key */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] text-slate-400 font-bold uppercase">Stripe Publishable Key</label>
                        <input 
                          type="text"
                          value={stripePublishableKey}
                          onChange={(e) => setStripePublishableKey(e.target.value)}
                          className="bg-white border border-slate-200 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs font-mono text-slate-700"
                        />
                      </div>

                      {/* Secret Key */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] text-slate-400 font-bold uppercase">Stripe Secret Key</label>
                        <input 
                          type={stripeKeysVisible ? "text" : "password"}
                          value={stripeSecretKey}
                          onChange={(e) => setStripeSecretKey(e.target.value)}
                          className="bg-white border border-slate-200 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs font-mono text-slate-700"
                        />
                      </div>

                      {/* Webhook Secret */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] text-slate-400 font-bold uppercase">Stripe Webhook Secret</label>
                        <input 
                          type={stripeKeysVisible ? "text" : "password"}
                          value={stripeWebhookSecret}
                          onChange={(e) => setStripeWebhookSecret(e.target.value)}
                          className="bg-white border border-slate-200 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs font-mono text-slate-700"
                        />
                      </div>

                      <button 
                        onClick={async () => {
                          setIsStripeSaving(true);
                          await new Promise(r => setTimeout(r, 1200));
                          setIsStripeSaving(false);
                          alert("Stripe credentials updated and synced to build-variables successfully!");
                        }}
                        disabled={isStripeSaving}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 rounded-xl cursor-pointer transition-all self-end px-5 shadow-sm shadow-indigo-150"
                      >
                        {isStripeSaving ? "Syncing parameters..." : "Save parameters"}
                      </button>
                    </div>

                    {/* Developer Tutorial Guide (Answers: how do i integrate stripe to the website?) */}
                    <div className="flex flex-col gap-3">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 text-indigo-600" />
                        Stripe Integration Guide & Code Blueprint
                      </h4>
                      <p className="text-[11.5px] text-slate-500 font-medium leading-relaxed">
                        To connect full checkout flows to your app, follow these steps to link our simulator to your real-world Stripe account:
                      </p>

                      <div className="space-y-4 text-xs">
                        
                        {/* Step 1 */}
                        <div className="border-l-2 border-indigo-100 pl-3.5">
                          <span className="font-extrabold text-indigo-600 block">Step 1: Install stripe dependencies</span>
                          <span className="text-[10px] text-slate-400 font-semibold mt-0.5 block">Run the command inside your project terminal context:</span>
                          <code className="bg-slate-900 text-slate-100 block px-3 py-1.5 rounded-lg font-mono text-[10px] mt-1.5 border border-slate-800">
                            npm install stripe @stripe/stripe-js
                          </code>
                        </div>

                        {/* Step 2 */}
                        <div className="border-l-2 border-indigo-100 pl-3.5">
                          <span className="font-extrabold text-indigo-600 block">Step 2: Define server-side Checkout API route</span>
                          <span className="text-[10px] text-slate-400 font-semibold mt-0.5 block">Configure this post handler inside your Express backend file (<code className="font-mono text-[9.5px]">server.ts</code>) to create checkout sessions:</span>
                          
                          <pre className="bg-slate-950 text-slate-200 block px-3.5 py-3 rounded-xl font-mono text-[10px] mt-2 border border-slate-800 overflow-x-auto whitespace-pre leading-relaxed">
{`import Stripe from 'stripe';
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// Checkout handler
app.post('/api/checkout', async (req, res) => {
  const { amount, client } = req.body;
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: 'usd',
        product_data: { name: \`Invoice payment for \${client}\` },
        unit_amount: amount * 100 // convert to cents
      },
      quantity: 1
    }],
    mode: 'payment',
    success_url: 'https://domain.com/success',
    cancel_url: 'https://domain.com/cancel'
  });
  res.json({ sessionId: session.id });
});`}
                          </pre>
                        </div>

                        {/* Step 3 */}
                        <div className="border-l-2 border-indigo-100 pl-3.5">
                          <span className="font-extrabold text-indigo-600 block">Step 3: Direct the Client to Stripe Checkout</span>
                          <span className="text-[10px] text-slate-400 font-semibold mt-0.5 block">Inside your React frontend component, trigger the session and redirect:</span>
                          
                          <pre className="bg-slate-950 text-slate-200 block px-3.5 py-3 rounded-xl font-mono text-[10px] mt-2 border border-slate-800 overflow-x-auto whitespace-pre leading-relaxed">
{`import { loadStripe } from '@stripe/stripe-js';

const handlePay = async (invoice) => {
  const stripe = await loadStripe(import.meta.env.VITE_STRIPE_PUB_KEY);
  
  const response = await fetch('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: invoice.amount, client: invoice.client })
  });
  const { sessionId } = await response.json();
  
  // Redirect to secure Stripe-hosted payment portal
  await stripe.redirectToCheckout({ sessionId });
};`}
                          </pre>
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* Footer message */}
                  <div className="text-[10px] text-slate-400 font-semibold border-t border-slate-100 pt-4 text-center">
                    🔒 All transaction tokens are secured via standard Stripe encryption layers.
                  </div>

                </div>
              </div>
            )}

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

                    {/* Action button */}
                    <div className="col-span-2 text-right">
                      {member.role !== 'Owner' ? (
                        <button 
                          onClick={() => handleRemoveMember(member.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 ml-auto" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold pr-2">Creator</span>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            </div>

            {/* Invite Modal overlay */}
            {showInviteModal && (
              <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                <form 
                  onSubmit={handleAddMember} 
                  className="bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-4 animate-in zoom-in-95 duration-150"
                >
                  <div>
                    <h3 className="font-display font-bold text-slate-800 text-sm">Invite New Team Collaborator</h3>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1">Send a local invite to add members straight to this design board.</p>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Email Address</label>
                    <input 
                      type="email" 
                      required
                      placeholder="colleague@agency.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 focus:bg-white font-semibold text-slate-800"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Role Access</label>
                    <select 
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as any)}
                      className="bg-slate-50 border border-slate-150 rounded-xl px-3 py-2 text-xs focus:outline-none font-semibold text-slate-700"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Editor">Editor</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                  </div>

                  <div className="flex gap-2 justify-end pt-2">
                    <button 
                      type="button" 
                      onClick={() => setShowInviteModal(false)}
                      className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-500"
                    >
                      Invite Member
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
              <h2 className="font-display font-extrabold text-lg text-slate-800">Email & Push Notifications</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Control when and how you are briefed regarding campaign clicks.</p>
            </div>

            <div className="flex flex-col gap-4 mt-2">
              
              {/* Toggle 1 */}
              <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-slate-800">Product and Feature Updates</span>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-1">Get brief logs when new website themes and visual modules compile live.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={notificationToggles.updates}
                  onChange={(e) => setNotificationToggles({ ...notificationToggles, updates: e.target.checked })}
                  className="w-9 h-5 rounded-full bg-slate-200 checked:bg-indigo-600 cursor-pointer appearance-none transition-all relative before:absolute before:top-[2px] before:left-[2px] before:w-4 before:h-4 before:rounded-full before:bg-white before:transition-all checked:before:translate-x-4 border border-slate-300"
                />
              </div>

              {/* Toggle 2 */}
              <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-slate-800">Billing and Ledger Alerts</span>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-1">Receive invoice transaction statements, payment status pills, and plan usage notes.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={notificationToggles.billing}
                  onChange={(e) => setNotificationToggles({ ...notificationToggles, billing: e.target.checked })}
                  className="w-9 h-5 rounded-full bg-slate-200 checked:bg-indigo-600 cursor-pointer appearance-none transition-all relative before:absolute before:top-[2px] before:left-[2px] before:w-4 before:h-4 before:rounded-full before:bg-white before:transition-all checked:before:translate-x-4 border border-slate-300"
                />
              </div>

              {/* Toggle 3 */}
              <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-slate-800">Collaborator Workspace Activity</span>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-1">Brief notification triggers when team members change section texts inside editor boards.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={notificationToggles.activity}
                  onChange={(e) => setNotificationToggles({ ...notificationToggles, activity: e.target.checked })}
                  className="w-9 h-5 rounded-full bg-slate-200 checked:bg-indigo-600 cursor-pointer appearance-none transition-all relative before:absolute before:top-[2px] before:left-[2px] before:w-4 before:h-4 before:rounded-full before:bg-white before:transition-all checked:before:translate-x-4 border border-slate-300"
                />
              </div>

              {/* Toggle 4 */}
              <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-slate-800">Real-Time AI Layout Suggestions</span>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed mt-1">Enable intelligent automated conversion audits and copywriting feedback notifications.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={notificationToggles.aiSuggestions}
                  onChange={(e) => setNotificationToggles({ ...notificationToggles, aiSuggestions: e.target.checked })}
                  className="w-9 h-5 rounded-full bg-slate-200 checked:bg-indigo-600 cursor-pointer appearance-none transition-all relative before:absolute before:top-[2px] before:left-[2px] before:w-4 before:h-4 before:rounded-full before:bg-white before:transition-all checked:before:translate-x-4 border border-slate-300"
                />
              </div>

            </div>
          </div>
        )}

        {/* TAB 6: SECURITY */}
        {activeTab === 'security' && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-800 font-sans">Account Passwords & Security</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Audit active sessions, enforce double authentications, or update passwords.</p>
            </div>

            {/* Password form */}
            <div className="bg-slate-50/50 border border-slate-100 p-5 rounded-2xl flex flex-col gap-4">
              <h3 className="text-xs font-bold text-slate-700">Update Account Password</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Current Password</label>
                  <input 
                    type="password" 
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-800"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">New Password</label>
                  <input 
                    type="password" 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-800"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Confirm Password</label>
                  <input 
                    type="password" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-800"
                  />
                </div>
              </div>

              <button 
                onClick={() => {
                  if(!currentPassword || !newPassword) return;
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                  alert("Password changed successfully!");
                }}
                className="self-start bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Change password
              </button>
            </div>

            {/* 2FA Section */}
            <div className="border-t border-slate-100 pt-6">
              <div className="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-2xl">
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-slate-800">Two-Factor Authentication (2FA)</span>
                  <p className="text-[11px] text-slate-400 font-semibold mt-1">Enforce strict authentication pins when signing in from external locations.</p>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    checked={twoFactor}
                    onChange={(e) => setTwoFactor(e.target.checked)}
                    className="w-9 h-5 rounded-full bg-slate-200 checked:bg-indigo-600 cursor-pointer appearance-none transition-all relative before:absolute before:top-[2px] before:left-[2px] before:w-4 before:h-4 before:rounded-full before:bg-white before:transition-all checked:before:translate-x-4 border border-slate-300"
                  />
                </div>
              </div>
            </div>

            {/* Active sessions */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Active Workspace Sessions</h3>
              <div className="flex flex-col gap-3">
                {activeSessions.map((session) => (
                  <div key={session.id} className="p-3.5 border border-slate-150 rounded-xl flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                        <Laptop className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-800">{session.device}</span>
                          {session.current && <span className="bg-emerald-50 text-emerald-600 text-[8px] font-extrabold px-1.5 py-0.5 rounded border border-emerald-100 uppercase">Current Session</span>}
                        </div>
                        <span className="text-[10px] text-slate-400 font-semibold">{session.location} · {session.active}</span>
                      </div>
                    </div>

                    {!session.current && (
                      <button 
                        onClick={() => {
                          setActiveSessions(activeSessions.filter(s => s.id !== session.id));
                          alert(`Logged session on ${session.device} out successfully!`);
                        }}
                        className="text-[10px] text-rose-500 hover:text-rose-600 font-bold"
                      >
                        Log out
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
                <h2 className="font-display font-extrabold text-lg text-slate-800">Integration API Access Keys</h2>
                <p className="text-xs text-slate-400 font-semibold mt-0.5">Interact with external clients, leads finder webhooks, or models.</p>
              </div>

              <button 
                onClick={() => setShowKeyGenerator(true)}
                className="bg-gradient-to-r from-violet-600 to-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Generate new key
              </button>
            </div>

            {/* Keys Table list */}
            <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white mt-2">
              <table className="w-full text-left border-collapse text-xs font-semibold">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase border-b border-slate-100">
                    <th className="p-3.5 pl-4">Key Name</th>
                    <th className="p-3.5">API Token Value</th>
                    <th className="p-3.5">Created</th>
                    <th className="p-3.5">Last Active</th>
                    <th className="p-3.5 pr-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="text-slate-700 divide-y divide-slate-100">
                  {apiKeys.map((keyItem) => (
                    <tr key={keyItem.id}>
                      <td className="p-3.5 pl-4 font-bold text-slate-800">{keyItem.name}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <code className="font-mono text-[11px] bg-slate-50 p-1 rounded border border-slate-100 font-medium">
                            {keyItem.visible ? keyItem.key.replace("...", "") + "_full" : "sk_live_•••••••••••••••••••••"}
                          </code>
                          <button 
                            onClick={() => {
                              setApiKeys(apiKeys.map(k => k.id === keyItem.id ? { ...k, visible: !k.visible } : k));
                            }}
                            className="text-slate-400 hover:text-slate-600 p-1"
                            title={keyItem.visible ? "Hide Key" : "Reveal Key"}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleCopyKey(keyItem.id, keyItem.key)}
                            className="text-slate-400 hover:text-slate-600 p-1 relative"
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
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Google Maps Platform Key</h3>
              <div className="bg-[#F8FAFC] border border-slate-150 p-5 rounded-2xl flex flex-col items-stretch justify-between gap-5">
                <div className="flex-1">
                  <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">MAPS & COORDS INTEGRATION</span>
                  <p className="text-xs text-slate-500 font-semibold mt-1 leading-relaxed">
                    Set your own Maps Token here. We safely utilize this key on your client searches to render fully responsive advanced marking maps.
                  </p>
                  
                  <input 
                    type="password" 
                    value={googleMapsKey} 
                    onChange={(e) => setGoogleMapsKey(e.target.value)}
                    className="mt-3 w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 text-slate-700"
                    placeholder="AI Studio Secret GOOGLE_MAPS_PLATFORM_KEY"
                  />

                  <div className="mt-4 border-t border-slate-200/60 pt-4 text-[11px] text-slate-400 font-medium space-y-2 leading-relaxed">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block mb-1">🗺️ Step-by-Step Activation Guide</span>
                    <ol className="list-decimal pl-4 space-y-1.5 text-slate-500 font-semibold">
                      <li>
                        Go to the <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">Google Cloud Console</a> and sign in.
                      </li>
                      <li>
                        Create a new project (e.g., <code className="bg-slate-100 px-1 rounded">Corvane</code>) or select an existing one from the top toolbar.
                      </li>
                      <li>
                        Navigate to the <strong className="text-slate-700">API Library</strong> and search for and <strong className="text-indigo-600">Enable</strong> the following APIs:
                        <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-400">
                          <li>• Maps JavaScript API</li>
                          <li>• Places API (New)</li>
                          <li>• Geocoding API</li>
                        </ul>
                      </li>
                      <li>
                        Go to <strong className="text-slate-700">APIs & Services &gt; Credentials</strong>, click <strong className="text-indigo-600">+ Create Credentials</strong>, and select <strong className="text-slate-700">API Key</strong>.
                      </li>
                      <li>
                        Copy the generated key and paste it in the field above. The dynamic map inside the Lead Finder will activate instantly!
                      </li>
                    </ol>
                  </div>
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

            {/* Bordered red-tinted card */}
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
                        alert("Ownership transfer proposal sent successfully!");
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
                        alert("Account deletion triggered. Purging Corvane workspace resources...");
                        window.location.reload();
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

        {/* STRIPE SUBSCRIPTION PLAN CHECKOUT MODAL */}
        {activeCheckoutPlan && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4 font-sans">
            <div className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-md w-full border border-slate-100 flex flex-col relative animate-in fade-in zoom-in-95 duration-200">
              
              {/* Header Banner */}
              <div className="bg-indigo-600 text-white p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-8 -mr-8 w-24 h-24 bg-indigo-500/30 rounded-full blur-xl"></div>
                <div className="flex justify-between items-center mb-4 relative z-10">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-90">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Stripe Secure Subscription
                  </div>
                  <button 
                    onClick={() => setActiveCheckoutPlan(null)}
                    className="text-white hover:text-indigo-200 transition-colors cursor-pointer text-sm font-semibold bg-white/10 px-2.5 py-1 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>

                <div className="relative z-10">
                  <span className="text-[10px] text-indigo-200 font-bold block uppercase tracking-wider">UPGRADING SITEAI WORKSPACE TO</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-extrabold">
                      {activeCheckoutPlan === 'core' ? '€15.00' : activeCheckoutPlan === 'plus' ? '€25.00' : '€60.00'}
                    </span>
                    <span className="text-xs text-indigo-200 font-bold">/ month</span>
                  </div>
                  <p className="text-xs text-indigo-100/80 font-medium mt-1 truncate">
                    Tier: {activeCheckoutPlan.toUpperCase()} • {activeCheckoutPlan === 'core' && 'Core growth assets'}{activeCheckoutPlan === 'plus' && 'Plus unlimited freelance'}{activeCheckoutPlan === 'ultimate' && 'Ultimate agency scaling masterclass'}
                  </p>
                </div>
              </div>

              {/* Success Screen */}
              {subSuccess ? (
                <div className="p-8 text-center flex flex-col items-center justify-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500 animate-bounce">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-slate-800 text-base">Payment Securely Processed!</h3>
                    <p className="text-xs text-slate-400 font-semibold mt-1">
                      Your subscription has been successfully provisioned. Your workspace limits have been updated instantly via the Stripe API.
                    </p>
                  </div>
                  
                  <div className="w-full bg-slate-50 p-4 rounded-xl border border-slate-100 text-left mt-2">
                    <span className="text-[9px] font-extrabold text-slate-400 block uppercase">TRANSACTION RECEIPTS</span>
                    <div className="flex justify-between items-center text-xs text-slate-700 font-bold mt-1">
                      <span>Invoice Status</span>
                      <span className="text-emerald-600">PAID</span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-slate-700 font-bold mt-1">
                      <span>Stripe Ref</span>
                      <span className="font-mono text-[10px] text-slate-500">ch_sub_{Math.random().toString(36).substr(2, 9)}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setPlan(activeCheckoutPlan);
                      setActiveCheckoutPlan(null);
                    }}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all mt-2 cursor-pointer"
                  >
                    Activate {activeCheckoutPlan.toUpperCase()} Workspace
                  </button>
                </div>
              ) : (
                <>
                  {/* Live Card Graphic */}
                  <div className="px-6 pt-6 pb-2">
                    <div className="w-full h-44 bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 text-white flex flex-col justify-between shadow-lg relative overflow-hidden">
                      <div className="absolute -right-12 -bottom-12 w-36 h-36 bg-indigo-600/10 rounded-full blur-2xl"></div>
                      
                      <div className="flex justify-between items-center">
                        <div className="w-10 h-7 bg-amber-400/30 border border-amber-300/20 rounded-md flex items-center justify-center p-1">
                          <div className="w-full h-full bg-amber-400/40 rounded flex flex-col gap-0.5 justify-around">
                            <div className="h-px bg-amber-500/40 w-full"></div>
                            <div className="h-px bg-amber-500/40 w-full"></div>
                          </div>
                        </div>

                        {subCard.replace(/\s/g, '').startsWith('4') ? (
                          <span className="font-display italic font-black text-indigo-400 tracking-wide text-lg">VISA</span>
                        ) : subCard.replace(/\s/g, '').startsWith('5') ? (
                          <span className="font-display italic font-black text-amber-500 tracking-wide text-lg">Mastercard</span>
                        ) : (
                          <span className="font-display font-bold text-slate-400 text-xs tracking-widest uppercase">STRIPE PAY</span>
                        )}
                      </div>

                      <div className="font-mono text-base tracking-widest text-slate-100 mt-2">
                        {subCard || "•••• •••• •••• ••••"}
                      </div>

                      <div className="flex justify-between items-end mt-2">
                        <div>
                          <span className="text-[7px] text-slate-500 uppercase font-bold block">Subscriber</span>
                          <span className="text-xs font-bold tracking-wide text-slate-200 truncate max-w-[200px] block">
                            {subName.toUpperCase() || "ALEX VANCE"}
                          </span>
                        </div>
                        <div className="flex gap-4">
                          <div>
                            <span className="text-[7px] text-slate-500 uppercase font-bold block">Expires</span>
                            <span className="text-xs font-bold tracking-wide text-slate-200 block">
                              {subExpiry || "MM/YY"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[7px] text-slate-500 uppercase font-bold block">CVV</span>
                            <span className="text-xs font-bold tracking-wide text-slate-200 block">
                              {subCvv || "•••"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {getActivePlanLink() && (
                    <div className="px-6 pt-2">
                      <a
                        href={getActivePlanLink().startsWith('http') ? getActivePlanLink() : `https://${getActivePlanLink()}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl text-center shadow-sm cursor-pointer transition-all flex items-center justify-center gap-1.5"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Go to Secure Live Checkout Page
                      </a>
                      <div className="flex items-center my-3 text-slate-350">
                        <div className="flex-grow h-px bg-slate-100"></div>
                        <span className="px-2 text-[9px] uppercase tracking-wider font-extrabold text-slate-400">or use card simulator</span>
                        <div className="flex-grow h-px bg-slate-100"></div>
                      </div>
                    </div>
                  )}

                  {/* Payment Input Fields */}
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      setIsProcessingSub(true);
                      setTimeout(() => {
                        setIsProcessingSub(false);
                        setSubSuccess(true);
                      }, 1800);
                    }}
                    className="p-6 flex flex-col gap-4"
                  >
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Cardholder Name</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Alex Vance" 
                        value={subName}
                        onChange={(e) => setSubName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Card Number</label>
                      <input 
                        type="text" 
                        required
                        maxLength={19}
                        placeholder="4242 4242 4242 4242" 
                        value={subCard}
                        onChange={(e) => {
                          let val = e.target.value.replace(/\D/g, '');
                          let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
                          setSubCard(formatted);
                        }}
                        className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Expiration</label>
                        <input 
                          type="text" 
                          required
                          maxLength={5}
                          placeholder="MM/YY" 
                          value={subExpiry}
                          onChange={(e) => {
                            let val = e.target.value.replace(/\D/g, '');
                            if (val.length > 2) {
                              val = val.substring(0, 2) + '/' + val.substring(2);
                            }
                            setSubExpiry(val);
                          }}
                          className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">CVV / CVC</label>
                        <input 
                          type="password" 
                          required
                          maxLength={3}
                          placeholder="•••" 
                          value={subCvv}
                          onChange={(e) => setSubCvv(e.target.value.replace(/\D/g, ''))}
                          className="w-full bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium font-mono"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isProcessingSub}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white font-bold text-xs py-3 rounded-xl shadow-md cursor-pointer flex justify-center items-center gap-2 transition-all mt-2"
                    >
                      {isProcessingSub ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          Processing Payment...
                        </>
                      ) : (
                        `Confirm & Pay ${activeCheckoutPlan === 'core' ? '€15.00' : activeCheckoutPlan === 'plus' ? '€25.00' : '€60.00'}`
                      )}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
