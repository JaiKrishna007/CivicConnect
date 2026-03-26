import { Authenticated, Unauthenticated, useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster, toast } from "sonner";
import { HomePage } from "./components/HomePage";
import { CitizenDashboard } from "./components/CitizenDashboard";
import { AdminDashboard } from "./components/AdminDashboard";
import { ReportIssue } from "./components/ReportIssue";
import { ComplaintDetails } from "./components/ComplaintDetails";
import { NotificationBell } from "./components/NotificationBell";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { MapView } from "./components/MapView";
import { ChatbotWidget } from "./components/ChatbotWidget";
import { CommunityBoard } from "./components/CommunityBoard";
import { QueryErrorBoundary } from "./components/QueryErrorBoundary";
import { useState } from "react";

export default function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      <Authenticated>
        <AuthenticatedApp
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          selectedComplaintId={selectedComplaintId}
          setSelectedComplaintId={setSelectedComplaintId}
        />
      </Authenticated>
      <Unauthenticated>
        <UnauthenticatedApp currentPage={currentPage} setCurrentPage={setCurrentPage} />
      </Unauthenticated>
      <Toaster theme="dark" toastOptions={{ className: 'glass-card border-white/10' }} />
    </div>
  );
}

function AuthenticatedApp({
  currentPage,
  setCurrentPage,
  selectedComplaintId,
  setSelectedComplaintId
}: {
  currentPage: string;
  setCurrentPage: (page: string) => void;
  selectedComplaintId: string | null;
  setSelectedComplaintId: (id: string | null) => void;
}) {
  const userProfile = useQuery(api.auth.getUserProfile);

  if (userProfile === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!userProfile) {
    return <ProfileSetup />;
  }

  const isAdmin = userProfile.role === "admin";

  const handleNavigateToComplaint = (complaintId: string) => {
    setSelectedComplaintId(complaintId);
    setCurrentPage("complaint-details");
  };

  const renderPage = () => {
    if (currentPage === "report-issue") {
      return <ReportIssue onBack={() => setCurrentPage("dashboard")} />;
    }

    if (currentPage === "complaint-details" && selectedComplaintId) {
      return (
        <ComplaintDetails
          complaintId={selectedComplaintId}
          onBack={() => setCurrentPage("dashboard")}
          isAdmin={isAdmin}
        />
      );
    }

    if (currentPage === "analytics" && isAdmin) {
      return <AnalyticsDashboard onBack={() => setCurrentPage("dashboard")} />;
    }

    if (currentPage === "map" && isAdmin) {
      return <MapView onSelectComplaint={handleNavigateToComplaint} />;
    }

    if (currentPage === "community-board") {
      return <CommunityBoard onSelectComplaint={handleNavigateToComplaint} />;
    }

    if (isAdmin) {
      return <AdminDashboard setCurrentPage={setCurrentPage} setSelectedComplaintId={setSelectedComplaintId} />;
    } else {
      return <CitizenDashboard setCurrentPage={setCurrentPage} setSelectedComplaintId={setSelectedComplaintId} />;
    }
  };

  return (
    <div className="min-h-screen bg-background text-white flex">
      {/* Side Navigation Rail */}
      <aside className="w-16 md:w-20 bg-surface border-r border-borderDark flex flex-col items-center py-6 gap-6 z-50 fixed h-full shadow-glass">
        <div className="w-10 h-10 bg-primary/20 text-primary rounded-xl flex items-center justify-center font-bold text-xl mb-4 shadow-glass shadow-primary/20 border border-primary/30">
          C
        </div>
        <div className="flex flex-col gap-4 w-full px-2">
          <button
            onClick={() => setCurrentPage("dashboard")}
            className={`nav-rail-item ${currentPage === "dashboard" ? "active" : ""}`}
            title="Dashboard"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
          </button>
          
          {!isAdmin && (
            <button
              onClick={() => setCurrentPage("community-board")}
              className={`nav-rail-item ${currentPage === "community-board" ? "active" : ""}`}
              title="Community Board"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
            </button>
          )}

          {isAdmin && (
            <>
              <button
                onClick={() => setCurrentPage("analytics")}
                className={`nav-rail-item ${currentPage === "analytics" ? "active" : ""}`}
                title="Analytics"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
              </button>
              <button
                onClick={() => setCurrentPage("map")}
                className={`nav-rail-item ${currentPage === "map" ? "active" : ""}`}
                title="Global Map"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
              </button>
            </>
          )}
        </div>
        <div className="mt-auto mb-6">
          <button className="w-10 h-10 rounded-xl bg-surface hover:bg-white/5 border border-white/5 flex items-center justify-center text-secondary hover:text-white transition-colors cursor-pointer" title="Settings">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-h-screen transition-all ml-16 md:ml-20">
        {/* Top Header */}
        <header className="bg-surface/80 backdrop-blur-md border-b border-borderDark sticky top-0 z-40 transition-all">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
               {/* Search Bar matching image */}
               <div className="flex items-center gap-4 w-full max-w-md">
                 <div className="relative w-full hidden sm:block">
                   <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500">
                     <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                   </span>
                   <input type="text" className="w-full bg-black/40 border-1.5 border-borderDark rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all shadow-inner" placeholder="Search..." />
                 </div>
               </div>

               <div className="flex items-center space-x-4 ml-auto">
                 {isAdmin && (
                   <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-black/30 rounded-full border border-borderDark text-xs font-semibold tracking-wide mr-2">
                     <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                     <span className="text-gray-300">NOMINAL</span>
                   </div>
                 )}
                 
                 {/* Notification Bell matching image */}
                 <NotificationBell onNavigate={handleNavigateToComplaint} />
                 
                 {/* Profile Block matching image */}
                 <div className="relative group">
                   <div className="flex items-center gap-3 pl-4 border-l border-white/10 cursor-pointer hover:bg-white/5 p-1 rounded-lg transition-colors">
                     <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold shadow-glass border border-primary/30 shrink-0">
                       {userProfile.name.charAt(0)}
                     </div>
                     <div className="hidden sm:block text-right">
                        <p className="text-sm font-bold text-white leading-tight">{userProfile.name}</p>
                        <p className="text-[10px] text-gray-500 uppercase tracking-widest">{isAdmin ? "Admin" : "Citizen"}</p>
                     </div>
                     <svg className="w-4 h-4 text-gray-500 ml-1 hidden sm:block group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                   </div>
                   
                   {/* Dropdown Menu */}
                   <div className="absolute right-0 mt-2 w-56 rounded-xl bg-surface/95 backdrop-blur-xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.8)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top-right scale-95 group-hover:scale-100 z-50 overflow-hidden">
                      <div className="p-4 border-b border-borderDark text-xs text-secondary font-mono">
                         Signed in as<br/>
                         <span className="text-white font-bold text-sm block mt-1 truncate">{userProfile.name}</span>
                      </div>
                      <div className="p-2">
                         <SignOutButton />
                      </div>
                   </div>
                 </div>
               </div>
            </div>
          </div>
        </header>
        
        <main className="flex-1 p-4 sm:p-6 lg:p-8 animate-fade-in relative">
          <QueryErrorBoundary resetKey={`${currentPage}:${selectedComplaintId ?? ""}`}>
            {renderPage()}
          </QueryErrorBoundary>
        </main>
      </div>

      {/* Feature 4: AI Chatbot Widget */}
      <ChatbotWidget />
    </div>
  );
}

function UnauthenticatedApp({ currentPage, setCurrentPage }: {
  currentPage: string;
  setCurrentPage: (page: string) => void;
}) {
  if (currentPage === "community-board") {
    return (
      <div className="min-h-screen bg-background flex flex-col overflow-x-hidden">
        <header className="w-full bg-surface/80 backdrop-blur-md border-b border-borderDark sticky top-0 z-50 p-4 sm:px-8 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-xl sm:text-2xl">🏛️</span>
            <span className="text-lg sm:text-xl font-black text-white tracking-widest uppercase truncate hidden sm:block">Civic Connect</span>
          </div>
          <div className="flex gap-4">
            <button onClick={() => setCurrentPage("citizen-login")} className="glass-button bg-primary/20 text-primary border-primary/30 py-2 px-4 shadow-[0_0_15px_rgba(59,130,246,0.3)] hover:bg-primary hover:text-black font-bold text-[10px] uppercase tracking-widest transition-all">
               Sign In
            </button>
            <button onClick={() => setCurrentPage("home")} className="text-secondary hover:text-white font-bold text-[10px] uppercase tracking-widest transition-colors flex items-center gap-2">
              <svg className="w-4 h-4 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              Home
            </button>
          </div>
        </header>
        <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex-1 py-8 relative">
           <CommunityBoard onSelectComplaint={(id) => toast("Please sign in or create a free account to view detailed reports!")} />
        </main>
      </div>
    );
  }

  if (currentPage === "citizen-login" || currentPage === "admin-login") {
    return (
      <div className="min-h-screen bg-background flex p-4 sm:p-6 lg:p-10 relative overflow-hidden">
        {/* Ambient background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full max-w-2xl bg-primary/10 blur-[150px] rounded-full pointer-events-none"></div>

        <div className="w-full max-w-6xl mx-auto glass-panel border border-white/5 flex flex-col md:flex-row overflow-hidden relative z-10 animate-fade-in shadow-heavy rounded-2xl">
          
          {/* Left Side - Sidebar style branding */}
          <div className="w-full md:w-5/12 bg-surface/80 border-r border-white/5 p-8 lg:p-12 flex flex-col relative overflow-hidden">
            {/* Subtle glow on top left */}
            <div className="absolute -top-20 -left-20 w-64 h-64 bg-primary/20 blur-[80px] rounded-full pointer-events-none"></div>
            
            <div className="flex items-center gap-3 mb-10 relative z-10">
               <span className="text-3xl">🏛️</span>
               <span className="text-2xl font-black text-white tracking-widest uppercase">
                 Civic Connect
               </span>
            </div>

            <div className="my-auto space-y-6 relative z-10 hidden md:block">
               <h1 className="text-4xl lg:text-5xl font-extrabold text-white leading-tight">
                 Empower <br/>
                 <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Your City.</span>
               </h1>
               <p className="text-secondary text-sm leading-relaxed max-w-sm">
                 The modern operating system for municipal operations. Report issues seamlessly, track resolution timelines, and collaborate to build a better community.
               </p>

               <div className="grid grid-cols-2 gap-4 pt-8">
                 <div className="glass-card bg-primary/5 border border-primary/20 p-4 rounded-xl">
                    <div className="text-primary mb-2">
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    </div>
                    <p className="text-white font-bold text-lg mb-0.5">Real-time</p>
                    <p className="text-[10px] text-secondary font-bold tracking-widest uppercase">Issue Tracking</p>
                 </div>
                 <div className="glass-card bg-green-500/5 border border-green-500/20 p-4 rounded-xl">
                    <div className="text-green-400 mb-2">
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                    <p className="text-white font-bold text-lg mb-0.5">Automated</p>
                    <p className="text-[10px] text-secondary font-bold tracking-widest uppercase">AI Routing</p>
                 </div>
               </div>
            </div>

            <div className="mt-8 md:mt-auto relative z-10">
              <button
                onClick={() => setCurrentPage("home")}
                className="flex items-center text-secondary hover:text-white font-bold tracking-widest text-xs uppercase transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                RETURN HOME
              </button>
            </div>
          </div>

          {/* Right Side - Main Content (Login Flow) */}
          <div className="w-full md:w-7/12 p-8 lg:p-16 flex flex-col justify-center bg-black/40">
            <div className="max-w-md w-full mx-auto space-y-8">
              <div className="text-center md:text-left">
                <h2 className="text-3xl font-extrabold text-white mb-2">
                  {currentPage === "citizen-login" ? "Citizen Portal" : "Admin Portal"}
                </h2>
                <p className="text-secondary">
                  {currentPage === "citizen-login" 
                    ? "Log in or create an account to start reporting." 
                    : "Secure access for municipal staff."}
                </p>
              </div>

              <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-white/10 shadow-[0_0_40px_rgba(0,0,0,0.5)]">
                 <SignInForm mode={currentPage === "admin-login" ? "admin" : "citizen"} />
              </div>
            </div>
          </div>

        </div>
      </div>
    );
  }

  return <HomePage setCurrentPage={setCurrentPage} />;
}

function ProfileSetup() {
  const [name, setName] = useState("");
  const [role, setRole] = useState<"citizen" | "admin">("citizen");
  const createProfile = useMutation(api.users.createUserProfile);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await createProfile({ name: name.trim(), role });
    } catch (error) {
      console.error("Failed to create profile:", error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden">
      {/* Ambient background */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full max-w-2xl bg-primary/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="max-w-md w-full glass-panel shadow-heavy p-8 relative z-10 border-white/10">
        <h2 className="text-3xl font-extrabold text-center text-white mb-8">Complete Your Profile</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-xs font-bold tracking-widest text-secondary uppercase mb-2">Full Name</label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
              required
            />
          </div>
          <div>
            <label htmlFor="role" className="block text-xs font-bold tracking-widest text-secondary uppercase mb-2">Account Type</label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value as "citizen" | "admin")}
              className="mt-1 block w-full bg-surface border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
            >
              <option value="citizen">Citizen</option>
              <option value="admin">Government Admin</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full bg-primary hover:bg-primary-hover shadow-glass text-black py-3 rounded-lg text-sm font-bold transition-all mt-4"
          >
            Complete Setup
          </button>
        </form>
      </div>
    </div>
  );
}
