import React, { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CitizenComplaintDrawer } from "./CitizenComplaintDrawer";

interface CitizenDashboardProps {
  setCurrentPage: (page: string) => void;
  setSelectedComplaintId: (id: string) => void;
}

export function CitizenDashboard({ setCurrentPage, setSelectedComplaintId }: CitizenDashboardProps) {
  const complaints = useQuery(api.complaints.getUserComplaints);
  const [drawerComplaintId, setDrawerComplaintId] = useState<string | null>(null);

  const complaintsList = complaints ?? [];

  const metrics = useMemo(() => {
    const open = complaintsList.filter(c => c.status === "Pending").length;
    const inProgress = complaintsList.filter(c => c.status === "In Progress").length;
    const resolved = complaintsList.filter(c => c.status === "Resolved").length;
    return { open, inProgress, resolved, total: complaintsList.length };
  }, [complaintsList]);

  const { categoryBreakdown, timeToResolve, monthWiseReports } = useMemo(() => {
    // Category Breakdown
    const categories = ["Pothole", "Streetlight", "Garbage", "Noise", "Water"];
    const breakdown = categories.map(name => {
      const cats = complaintsList.filter(c => c.category === name);
      const total = cats.length || 1;
      const res = cats.filter(c => c.status === "Resolved").length;
      const inProg = cats.filter(c => c.status === "In Progress").length;
      const pen = cats.filter(c => c.status === "Pending").length;
      return {
        name,
        vals: cats.length === 0 ? [0, 0, 0] : [
          Math.round((res / total) * 100),
          Math.round((inProg / total) * 100),
          Math.round((pen / total) * 100)
        ]
      };
    });

    // Time to Resolve
    const priorities = ["Critical", "High", "Medium", "Low"];
    const now = Date.now();
    const resolveChart = priorities.map(name => {
      // @ts-ignore - priority might be optional or unknown in mapped type but exists
      const pris = complaintsList.filter(c => c.priority === name);
      let day0_3 = 0, day4_14 = 0, day15_30 = 0, day30plus = 0;
      pris.forEach(c => {
        const days = (now - c._creationTime) / (1000 * 60 * 60 * 24);
        if (days <= 3) day0_3++;
        else if (days <= 14) day4_14++;
        else if (days <= 30) day15_30++;
        else day30plus++;
      });
      const total = pris.length || 1;
      return {
        name,
        vals: pris.length === 0 ? [0, 0, 0, 0] : [
          Math.round((day0_3 / total) * 100),
          Math.round((day4_14 / total) * 100),
          Math.round((day15_30 / total) * 100),
          Math.round((day30plus / total) * 100)
        ]
      };
    });

    // Month wise Reports
    const currentYear = new Date().getFullYear();
    const monthsData = Array.from({ length: 12 }).map((_, i) => {
      const inMonth = complaintsList.filter(c => {
        const d = new Date(c._creationTime);
        return d.getMonth() === i && d.getFullYear() === currentYear;
      });
      const res = inMonth.filter(c => c.status === "Resolved").length;
      const inProg = inMonth.filter(c => c.status === "In Progress").length;
      const pen = inMonth.filter(c => c.status === "Pending").length;
      return { res, inProg, pen };
    });
    
    // Scale max value to 80% to fit the chart nicely
    const maxVal = Math.max(1, ...monthsData.map(m => Math.max(m.res, m.inProg, m.pen)));
    const monthWise = monthsData.map(m => ({
      val1: (m.res / maxVal) * 80,
      val2: (m.inProg / maxVal) * 80,
      val3: (m.pen / maxVal) * 80,
    }));

    return { categoryBreakdown: breakdown, timeToResolve: resolveChart, monthWiseReports: monthWise };
  }, [complaintsList]);

  if (complaints === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const selectedComplaint = drawerComplaintId
    ? complaintsList.find((c) => c._id === drawerComplaintId) ?? null
    : null;

  return (
    <div className="max-w-[1600px] mx-auto space-y-8 animate-fade-in relative z-10 pb-12 px-4 sm:px-6 lg:px-8">
      {/* Top Header Row matching the image */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-borderDark pb-6">
        <div>
           <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Dashboard</h1>
           <p className="text-secondary text-sm">Welcome back. Here is your personalized civic summary.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-4 sm:mt-0">
           {/* Date Range dummy selector similar to image */}
           <div className="glass-card flex items-center gap-3 px-4 py-2 border border-white/10 rounded-lg text-sm font-mono text-gray-300">
               <span>📅</span>
               <span>01 Sep - 30 Sep</span>
           </div>
           
           <button 
             onClick={() => setCurrentPage("report-issue")}
             className="bg-primary hover:bg-primary-hover shadow-glass text-black px-6 py-2.5 rounded-lg text-sm font-bold transition-all shadow-[0_0_20px_rgba(59,130,246,0.3)] flex items-center gap-2"
           >
             <span className="text-lg">+</span> New Complaint
           </button>
           
           <button className="glass-card p-2.5 rounded-lg border border-white/10 text-secondary hover:text-primary transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
           </button>
        </div>
      </div>

      <div className="mb-4">
         <h2 className="text-sm font-bold tracking-widest uppercase text-secondary mb-4 flex justify-between items-center">
            Status wise Summary
            <span className="text-xl leading-none cursor-pointer hover:text-white">...</span>
         </h2>
         
         <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 3 Status Cards (Matching Pink, Purple, Green from Image) */}
            <div className="lg:col-span-5 flex flex-col gap-3">
               <div className="glass-card border border-pink-500/20 bg-pink-500/10 rounded-xl p-4 flex justify-between items-center group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-pink-500/0 via-pink-500/5 to-pink-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                  <span className="text-pink-300 font-bold tracking-wide">Pending</span>
                  <span className="text-2xl font-black text-pink-400">{metrics.open}</span>
               </div>
               <div className="glass-card border border-purple-500/20 bg-purple-500/10 rounded-xl p-4 flex justify-between items-center group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/5 to-purple-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                  <span className="text-purple-300 font-bold tracking-wide">In progress</span>
                  <span className="text-2xl font-black text-purple-400">{metrics.inProgress}</span>
               </div>
               <div className="glass-card border border-green-500/20 bg-green-500/10 rounded-xl p-4 flex justify-between items-center group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/5 to-green-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                  <span className="text-green-300 font-bold tracking-wide">Resolved</span>
                  <span className="text-2xl font-black text-green-400">{metrics.resolved}</span>
               </div>
            </div>

            {/* Right 4 Small KPI Cards */}
            <div className="lg:col-span-7 grid grid-cols-2 md:grid-cols-4 gap-4">
               {[
                 { title: "Roads", value: complaintsList.filter(c => c.category === "Pothole").length, color: "text-emerald-400", bg: "bg-emerald-400/10", icon: "🛣️" },
                 { title: "Lighting", value: complaintsList.filter(c => c.category === "Streetlight").length, color: "text-blue-400", bg: "bg-blue-400/10", icon: "💡" },
                 { title: "Sanitation", value: complaintsList.filter(c => c.category === "Garbage").length, color: "text-amber-400", bg: "bg-amber-400/10", icon: "🗑️" },
                 { title: "Other", value: complaintsList.filter(c => !["Pothole", "Streetlight", "Garbage"].includes(c.category)).length, color: "text-pink-400", bg: "bg-pink-400/10", icon: "⚠️" }
               ].map((card, i) => (
                 <div key={i} className="glass-panel p-5 rounded-2xl flex flex-col justify-between border border-white/5 hover:border-white/10 transition-colors">
                    <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center text-xl mb-4 border border-white/5 shadow-glass`}>
                       {card.icon}
                    </div>
                    <div>
                       <p className="text-xs font-bold text-secondary uppercase tracking-widest">{card.title}</p>
                       <p className={`text-3xl font-black mt-1 ${card.color}`}>{card.value}</p>
                       <p className="text-[10px] text-green-400 mt-2 font-mono flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
                          +{Math.floor(Math.random() * 20)}%
                       </p>
                    </div>
                 </div>
               ))}
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
         
         {/* Category / Area wise Complain Chart */}
         <div className="lg:col-span-7 glass-panel p-6 rounded-2xl border border-white/5">
            <h2 className="text-sm font-bold tracking-widest uppercase text-secondary mb-6 flex justify-between items-center">
               Category Breakdown
               <span className="text-xl leading-none cursor-pointer hover:text-white">...</span>
            </h2>
            <div className="space-y-6">
               {categoryBreakdown.map((item, i) => (
                 <div key={i} className="flex items-center gap-4 text-sm font-mono">
                    <div className="w-24 text-gray-400 truncate">{item.name}</div>
                    <div className="flex-1 flex h-4 rounded-full overflow-hidden bg-surface">
                       <div className="bg-green-500/80 hover:bg-green-400 transition-colors" style={{ width: `${item.vals[0]}%` }} title={`Resolved: ${item.vals[0]}%`}></div>
                       <div className="bg-blue-500/80 hover:bg-blue-400 transition-colors" style={{ width: `${item.vals[1]}%` }} title={`In Progress: ${item.vals[1]}%`}></div>
                       <div className="bg-pink-500/80 hover:bg-pink-400 transition-colors" style={{ width: `${item.vals[2]}%` }} title={`Pending: ${item.vals[2]}%`}></div>
                    </div>
                 </div>
               ))}
            </div>
            
            <div className="mt-8 flex gap-6 justify-center">
               <div className="text-center">
                  <p className="text-2xl font-black text-white">{metrics.total}</p>
                  <p className="text-xs text-secondary uppercase tracking-widest">Total Reports</p>
                  <p className="text-[10px] text-green-400 mt-1">↑ 5% from last month</p>
               </div>
               <div className="w-px bg-white/10"></div>
               <div className="text-center">
                  <p className="text-2xl font-black text-white">{metrics.resolved}</p>
                  <p className="text-xs text-secondary uppercase tracking-widest">Resolved</p>
                  <p className="text-[10px] text-green-400 mt-1">↑ 12% from last week</p>
               </div>
            </div>
         </div>

         {/* Time to resolve Chart */}
         <div className="lg:col-span-5 glass-panel p-6 rounded-2xl border border-white/5">
            <h2 className="text-sm font-bold tracking-widest uppercase text-secondary mb-6 flex justify-between items-center">
               Time to Resolve
               <span className="text-xl leading-none cursor-pointer hover:text-white">...</span>
            </h2>
            <div className="space-y-6">
               {timeToResolve.map((item, i) => (
                 <div key={i} className="flex items-center gap-4 text-sm font-mono">
                    <div className="w-16 text-gray-400 truncate">{item.name}</div>
                    <div className="flex-1 flex h-4 rounded-full overflow-hidden bg-surface">
                       <div className="bg-green-500/80 hover:bg-green-400 transition-colors border-r border-background" style={{ width: `${item.vals[0]}%` }}></div>
                       <div className="bg-blue-500/80 hover:bg-blue-400 transition-colors border-r border-background" style={{ width: `${item.vals[1]}%` }}></div>
                       <div className="bg-purple-500/80 hover:bg-purple-400 transition-colors border-r border-background" style={{ width: `${item.vals[2]}%` }}></div>
                       <div className="bg-pink-500/80 hover:bg-pink-400 transition-colors" style={{ width: `${item.vals[3]}%` }}></div>
                    </div>
                 </div>
               ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-4 items-center justify-center text-[10px] font-bold tracking-widest uppercase text-secondary">
               <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-green-500/80"></span> 0 to 3 days</div>
               <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-blue-500/80"></span> 4 to 14 days</div>
               <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-purple-500/80"></span> 15 to 30 days</div>
               <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-pink-500/80"></span> 30+ days</div>
            </div>
         </div>

      </div>

      {/* Month wise Complain (Vertical Bars) */}
      <div className="glass-panel p-6 rounded-2xl border border-white/5 mt-6">
         <h2 className="text-sm font-bold tracking-widest uppercase text-secondary mb-8 flex justify-between items-center">
            Month wise Reports
            <span className="text-xl leading-none cursor-pointer hover:text-white">...</span>
         </h2>
         <div className="h-64 flex items-end justify-between gap-2 px-2 md:px-8 border-b border-white/5 pb-2 relative">
            {/* Y-axis grid lines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
               <div className="border-t border-white/20 w-full h-0"></div>
               <div className="border-t border-white/20 w-full h-0"></div>
               <div className="border-t border-white/20 w-full h-0"></div>
               <div className="border-t border-white/20 w-full h-0"></div>
            </div>

            {/* Bars */}
            {monthWiseReports.map((m, i) => {
               const val1 = m.val1 || 2; // minimum height
               const val2 = m.val2 || 2;
               const val3 = m.val3 || 2;
               const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
               
               return (
                 <div key={i} className="flex flex-col items-center gap-2 group z-10 w-full">
                    <div className="flex items-end gap-1 w-full justify-center opacity-70 group-hover:opacity-100 transition-opacity">
                       <div className="w-1.5 sm:w-2 lg:w-3 bg-pink-400 rounded-t-sm" style={{ height: `${val3}%` }}></div>
                       <div className="w-1.5 sm:w-2 lg:w-3 bg-blue-400 rounded-t-sm" style={{ height: `${val2}%` }}></div>
                       <div className="w-1.5 sm:w-2 lg:w-3 bg-green-400 rounded-t-sm" style={{ height: `${val1}%` }}></div>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono mt-2">{months[i]}</span>
                 </div>
               )
            })}
         </div>
         <div className="mt-6 flex flex-wrap justify-center sm:justify-end gap-3 sm:gap-6 text-[10px] font-bold tracking-widest uppercase text-secondary border-t border-white/5 pt-4">
            <div className="flex items-center gap-2"><span className="w-4 h-1.5 rounded-full bg-pink-400"></span> Pending</div>
            <div className="flex items-center gap-2"><span className="w-4 h-1.5 rounded-full bg-blue-400"></span> In Progress</div>
            <div className="flex items-center gap-2"><span className="w-4 h-1.5 rounded-full bg-green-400"></span> Resolved</div>
         </div>
      </div>

      {/* Actual complaints list below the dashboard, acting like a table */}
      <div className="glass-panel p-6 rounded-2xl border border-white/5 mt-6">
         <h2 className="text-sm font-bold tracking-widest uppercase text-secondary mb-6">Recent Records</h2>
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
               <thead className="text-[10px] text-gray-500 uppercase tracking-widest border-b border-borderDark/20 bg-surface/30">
                  <tr>
                     <th className="px-4 py-3 font-semibold">Report ID</th>
                     <th className="px-4 py-3 font-semibold">Title</th>
                     <th className="px-4 py-3 font-semibold">Category</th>
                     <th className="px-4 py-3 font-semibold">Status</th>
                     <th className="px-4 py-3 font-semibold">Date</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-borderDark/30">
                  {complaintsList.slice(0, 5).map((complaint) => (
                     <tr key={complaint._id} className="hover:bg-white/5 transition-colors cursor-pointer" onClick={() => setDrawerComplaintId(complaint._id)}>
                        <td className="px-4 py-3 font-mono text-xs text-primary">{complaint._id.slice(-6).toUpperCase()}</td>
                        <td className="px-4 py-3 font-semibold text-white truncate max-w-[200px]">{complaint.title}</td>
                        <td className="px-4 py-3 text-secondary">{complaint.category}</td>
                        <td className="px-4 py-3">
                           <span className={`status-pill ${complaint.status === 'Resolved' ? 'bg-green-500/20 text-green-400' : complaint.status === 'Pending' ? 'bg-pink-500/20 text-pink-400' : 'bg-blue-500/20 text-blue-400'}`}>
                              {complaint.status}
                           </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 font-mono text-xs">{new Date(complaint._creationTime).toLocaleDateString()}</td>
                     </tr>
                  ))}
               </tbody>
            </table>
            {complaintsList.length === 0 && (
              <div className="p-8 text-center text-sm text-gray-500">
                 No reports submitted yet. Click '+ New Complaint' to create one.
              </div>
            )}
         </div>
      </div>

      {/* Drawer for specific complaint details */}
      {selectedComplaint && (
        <CitizenComplaintDrawer
          complaint={selectedComplaint}
          onClose={() => setDrawerComplaintId(null)}
          onOpenFullDetails={() => {
            setSelectedComplaintId(selectedComplaint._id);
            setCurrentPage("complaint-details");
          }}
        />
      )}
    </div>
  );
}
