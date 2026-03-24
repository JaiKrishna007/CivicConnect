import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { MapView } from "./MapView";

interface AdminDashboardProps {
  setCurrentPage: (page: string) => void;
  setSelectedComplaintId: (id: string) => void;
}

const ITEMS_PER_PAGE = 10;

export function AdminDashboard({ setCurrentPage, setSelectedComplaintId }: AdminDashboardProps) {
  const complaints = useQuery(api.complaints.getAllComplaints);
  const stats = useQuery(api.complaints.getComplaintStats);
  const myAssigned = useQuery(api.assignments.getMyAssignedComplaints) ?? [];
  const [activeTab, setActiveTab] = useState<"all" | "assigned">("all");
  const [currentPage, setPage] = useState(1);

  if (complaints === undefined || stats === undefined) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  const sortedComplaints = [...complaints].sort((a, b) => b._creationTime - a._creationTime);
  const displayComplaints = activeTab === "assigned" ? myAssigned : sortedComplaints;
  const urgentComplaints = sortedComplaints.filter(c => (c.priority === "Critical" || c.priority === "High") && c.status !== "Resolved").slice(0, 5);

  const getStatusPill = (status: string) => {
    switch (status) {
      case "Pending": return "status-pending";
      case "In Progress": return "status-progress";
      case "Resolved": return "status-resolved";
      default: return "bg-gray-800 text-gray-300 border-gray-700";
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-10">
      
      {/* Top Controls / Filters */}
      <div className="flex items-center justify-between">
        <div className="flex gap-4">
          <button className="glass-button bg-primary/20 text-primary border-primary/50">LIVE MONITOR</button>
        </div>
        <div className="flex gap-4">
          <button onClick={() => setCurrentPage("map")} className="glass-button">OPEN MAP</button>
          <button onClick={() => setCurrentPage("analytics")} className="glass-button">ANALYTICS</button>
        </div>
      </div>

      {/* Bento Grid Top Row - KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-secondary text-sm font-bold tracking-wider uppercase">Total Requests</h3>
            <span className="text-gray-400">📊</span>
          </div>
          <div>
            <div className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-primary bg-clip-text text-transparent">{stats.total}</div>
            <div className="text-xs text-green-400 mt-2 font-medium">+12% FROM LAST MONTH</div>
          </div>
        </div>

        <div className="glass-card p-6 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-secondary text-sm font-bold tracking-wider uppercase">Pending Approval</h3>
            <span className="text-gray-400">⏱️</span>
          </div>
          <div>
            <div className="text-4xl font-bold text-white">{stats.pending}</div>
            <div className="text-xs text-yellow-400 mt-2 font-medium">REQUIRING IMMEDIATE REVIEW</div>
          </div>
        </div>

        <div className="glass-card p-6 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-secondary text-sm font-bold tracking-wider uppercase">Resolved Cases</h3>
            <span className="text-gray-400">✅</span>
          </div>
          <div>
            <div className="text-4xl font-bold text-white">{stats.resolved}</div>
            <div className="text-xs text-secondary mt-2 font-medium">94% EFFICIENCY RATE</div>
          </div>
        </div>

        <div className="glass-card p-6 flex flex-col justify-between border-red-500/30 bg-red-500/5">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-red-400 text-sm font-bold tracking-wider uppercase">Overdue Escalations</h3>
            <span className="text-red-500">⚠️</span>
          </div>
          <div>
            <div className="text-4xl font-bold text-red-500">{(stats as any).overdue ?? 0}</div>
            <div className="text-xs text-red-500/70 mt-2 font-medium relative pl-3">
              <span className="absolute left-0 top-1 w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
              CRITICAL SYSTEM BREACH
            </div>
          </div>
        </div>
      </div>

      {/* Middle Grid - Map & Urgent Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Map Area (Placeholder for now, could integrate actual MapView) */}
        <div className="lg:col-span-2 glass-panel p-2 flex flex-col relative min-h-[400px] overflow-hidden group">
          <div className="absolute top-6 left-6 z-10 bg-black/80 backdrop-blur-md border border-borderDark rounded-lg p-3 shadow-glass">
            <h3 className="text-white font-bold text-sm">Live Fleet Distribution</h3>
            <p className="text-xs text-secondary mt-1 tracking-wider uppercase">DISTRICT: CENTRAL</p>
          </div>
          {/* Real Map Integration */}
          <div className="absolute inset-0 z-0">
             <MapView compact onSelectComplaint={(id) => { setSelectedComplaintId(id); setCurrentPage("complaint-details"); }} />
          </div>
          
          <div className="mt-auto relative z-10 flex gap-4 px-4 pb-4 w-full">
             <div className="glass-button w-1/2 justify-start gap-3">
               <span className="w-2 h-2 rounded-full bg-primary"></span>
               <span className="text-xs tracking-wider font-semibold">ACTIVE UNITS: 14</span>
             </div>
             <div className="glass-button w-1/2 justify-start gap-3 border-red-500/30 text-red-400">
               <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
               <span className="text-xs tracking-wider font-semibold">INCIDENT DENSITY: HIGH</span>
             </div>
          </div>
        </div>

        {/* Urgent Queue */}
        <div className="glass-panel p-6 flex flex-col h-[400px]">
          <div className="mb-4">
            <h3 className="text-white font-bold text-lg">Urgent Queue</h3>
            <p className="text-secondary text-sm">Priority dispatch required ({urgentComplaints.length})</p>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-4">
            {urgentComplaints.map(complaint => (
              <div key={complaint._id} onClick={() => { setSelectedComplaintId(complaint._id); setCurrentPage("complaint-details"); }} className="glass-card p-4 cursor-pointer hover:border-primary/50 group">
                <div className="flex justify-between items-center mb-2">
                  <span className={`status-pill ${complaint.priority === 'Critical' ? 'status-urgent' : 'status-pending'}`}>
                    {complaint.priority}
                  </span>
                  <span className="text-xs text-gray-500 uppercase">
                     {new Date(complaint._creationTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
                <h4 className="text-white font-semibold text-sm mb-1 group-hover:text-primary transition-colors">{complaint.title}</h4>
                <p className="text-secondary text-xs line-clamp-2">{complaint.aiSummary || complaint.description}</p>
              </div>
            ))}
            {urgentComplaints.length === 0 && (
              <div className="text-center text-gray-500 mt-10 text-sm">No urgent complaints.</div>
            )}
          </div>
          
          <div className="mt-4 pt-4 border-t border-borderDark">
             <button onClick={() => document.getElementById("triage-table")?.scrollIntoView({ behavior: "smooth" })} className="w-full text-xs font-bold tracking-widest text-secondary hover:text-white transition-colors uppercase">
               View All Tickets
             </button>
          </div>
        </div>
      </div>

      {/* Bottom Panel - Performance Metrics */}
      <div className="glass-panel p-6">
         <div className="flex justify-between items-end mb-6">
            <div>
              <h3 className="text-white font-bold text-lg mb-1">Performance Metrics</h3>
              <p className="text-secondary text-sm">Efficiency by operational department</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold tracking-wider text-secondary">
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-white"></span> CURRENT</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-borderDark"></span> BASELINE</div>
            </div>
         </div>
         
         <div className="space-y-6">
          {Object.entries((stats as any).byDepartment || {}).slice(0, 3).map(([dept, total]) => {
            const resolved = (stats as any).resolvedByDepartment?.[dept] || 0;
            const efficiency = Number(total) > 0 ? Math.round((resolved / Number(total)) * 100) : 0;
            return (
              <div key={dept}>
                <div className="flex justify-between text-xs font-bold uppercase tracking-wider mb-2">
                  <span className="text-white">{dept}</span>
                  <span className="text-primary">{efficiency}%</span>
                </div>
                <div className="w-full bg-borderDark rounded-full h-3">
                  <div className="bg-gradient-to-r from-gray-400 to-white h-3 rounded-full transition-all duration-1000 relative" style={{ width: `${Math.max(5, efficiency)}%` }}>
                     <div className="absolute right-0 top-0 bottom-0 w-10 bg-white blur-[8px] opacity-50 rounded-full"></div>
                  </div>
                </div>
              </div>
            );
          })}
         </div>
      </div>

      {/* Triage Table - Dense Grid */}
      <div id="triage-table" className="glass-panel overflow-hidden flex flex-col mt-4 scroll-mt-24">
        <div className="p-4 border-b border-borderDark flex justify-between items-center bg-black/20">
           <h3 className="text-white font-bold text-lg">Triage Table</h3>
           <div className="flex gap-2">
             <button onClick={() => setActiveTab('all')} className={`px-4 py-1 text-xs font-bold uppercase rounded-full ${activeTab==='all' ? 'bg-primary text-black' : 'bg-surface border border-borderDark text-gray-400'}`}>All</button>
             <button onClick={() => setActiveTab('assigned')} className={`px-4 py-1 text-xs font-bold uppercase rounded-full ${activeTab==='assigned' ? 'bg-primary text-black' : 'bg-surface border border-borderDark text-gray-400'}`}>Assigned</button>
           </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-black/40 text-xs uppercase tracking-wider text-secondary border-b border-borderDark">
              <tr>
                <th className="px-6 py-4 font-bold">ID / Timestamp</th>
                <th className="px-6 py-4 font-bold">Priority</th>
                <th className="px-6 py-4 font-bold">Title</th>
                <th className="px-6 py-4 font-bold">Department</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderDark/50">
              {displayComplaints.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((complaint, i) => (
                <tr key={complaint._id} className={`${i % 2 === 0 ? 'bg-transparent' : 'bg-black/20'} hover:bg-white/5 transition-colors cursor-pointer group`} onClick={() => { setSelectedComplaintId(complaint._id); setCurrentPage("complaint-details"); }}>
                  <td className="px-6 py-4 text-xs text-gray-400 font-mono">
                    #{complaint._id.slice(-6).toUpperCase()} <br/>
                    <span className="text-gray-600">{new Date(complaint._creationTime).toLocaleDateString()}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`status-pill ${complaint.priority === 'Critical' ? 'status-urgent' : complaint.priority === 'High' ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' : 'bg-surface text-gray-300 border-borderDark'}`}>
                      {complaint.priority || "Normal"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                     <div className="font-semibold text-white group-hover:text-primary transition-colors">{complaint.title}</div>
                     <div className="text-xs text-secondary truncate max-w-xs">{complaint.location}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-300">
                     {complaint.department || "Unassigned"}
                  </td>
                  <td className="px-6 py-4 relative group/status">
                     {/* "Dropdown trigger" style */}
                     <span className={`status-pill cursor-pointer border border-borderDark flex items-center justify-between w-28 ${getStatusPill(complaint.status)}`}>
                        {complaint.status} <span className="ml-1 opacity-50">▼</span>
                     </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-secondary hover:text-white p-2 bg-black/40 rounded-lg border border-borderDark transition-all hover:bg-white/10" aria-label="Quick View">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
              {displayComplaints.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-gray-500 font-medium">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
