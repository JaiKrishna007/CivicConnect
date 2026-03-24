import React from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

interface AnalyticsDashboardProps {
  onBack: () => void;
}

const CATEGORY_ICONS: Record<string, string> = {
  Pothole: "🕳️",
  Garbage: "🗑️",
  Streetlight: "💡",
  "Water Leak": "💧",
  Other: "⚠️",
};

const DEPT_ICONS: Record<string, string> = {
  "Roads & Infrastructure": "🛣️",
  "Sanitation & Waste": "🗑️",
  "Electrical & Lighting": "💡",
  "Water & Utilities": "💧",
  "Parks & Environment": "🌳",
  "Public Safety": "🚨",
  "General Administration": "🏛️",
};

function BarChart({ data, colorClass = "bg-primary" }: {
  data: { label: string; value: number; icon?: string }[];
  colorClass?: string;
}) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="space-y-4">
      {data.map((item) => (
        <div key={item.label}>
          <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider mb-1">
            <span className="text-white flex items-center gap-2">
              {item.icon && <span>{item.icon}</span>}
              {item.label}
            </span>
            <span className="text-primary">{item.value} %</span>
          </div>
          <div className="w-full bg-borderDark rounded-full h-3">
            <div
              className={`h-full ${colorClass} rounded-full transition-all duration-1000 relative`}
              style={{ width: `${(item.value / max) * 100}%` }}
            >
              <div className="absolute right-0 top-0 bottom-0 w-10 bg-white blur-[8px] opacity-40 rounded-full"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function TrendLineChart({ data }: { data: { date: string; count: number }[] }) {
  if (!data || data.length === 0) return <div className="h-40 flex items-center justify-center text-gray-500">No data</div>;
  const max = Math.max(...data.map(d => d.count), 1);
  
  // Create an SVG sparkline
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - ((d.count / max) * 100);
    return `${x},${y}`;
  }).join(" ");

  const capacityPoints = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - (((d.count * 0.8) / max) * 100); // simulate capacity line
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="h-48 w-full relative pt-4 pb-6">
      <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
        {/* Capacity Line (White/Gray) */}
        <polyline points={capacityPoints} fill="none" stroke="#6B7280" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={`M0,100 L${capacityPoints.split(" ").map(p => p.split(",").join(" ")).join(" L")} L100,100 Z`} fill="url(#capacityGradient)" opacity="0.3" />
        
        {/* Incidents Line (Red) */}
        <polyline points={points} fill="none" stroke="#EF4444" strokeWidth="2" strokeLinejoin="round" />
        <path d={`M0,100 L${points.split(" ").map(p => p.split(",").join(" ")).join(" L")} L100,100 Z`} fill="url(#incidentGradient)" opacity="0.2" />
        
        <defs>
          <linearGradient id="capacityGradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#6B7280" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#6B7280" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="incidentGradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute bottom-0 left-0 w-full flex justify-between text-[10px] text-gray-500 font-mono">
        {data.map(d => <span key={d.date}>{d.date}</span>)}
      </div>
    </div>
  );
}

export function AnalyticsDashboard({ onBack }: AnalyticsDashboardProps) {
  const stats = useQuery(api.complaints.getComplaintStats);

  if (stats === undefined) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary"></div>
      </div>
    );
  }

  const deptData = Object.entries(stats.byDepartment).map(([label, value]) => ({
    label,
    value,
  })).sort((a, b) => b.value - a.value).slice(0, 4);

  const resolutionRate = stats.total > 0
    ? ((stats.resolved / stats.total) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="max-w-7xl mx-auto pb-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-3">
             <button onClick={onBack} className="text-secondary hover:text-white transition-colors">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
             </button>
             Analytics Report
          </h1>
          <p className="text-secondary text-sm ml-9 tracking-wide">Comprehensive operational intelligence for District 01. Updated just now.</p>
        </div>
        <button className="glass-button gap-2 text-xs font-bold tracking-wider uppercase">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
          Export Data
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
        <div className="glass-card p-5">
          <p className="text-xs text-secondary font-bold tracking-wider uppercase mb-2">Total Incidents</p>
          <p className="text-3xl font-bold text-white">{stats.total}</p>
          <div className="mt-4 flex items-center text-xs text-red-400 font-medium">
             <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
             +12% vs last month
          </div>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-secondary font-bold tracking-wider uppercase mb-2">Avg Response Time</p>
          <p className="text-3xl font-bold text-white">14.2m</p>
          <div className="mt-4 flex items-center text-xs text-green-400 font-medium">
             <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" /></svg>
             -8% vs last month
          </div>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-secondary font-bold tracking-wider uppercase mb-2">Resolution Rate</p>
          <p className="text-3xl font-bold text-white">{resolutionRate}%</p>
          <div className="mt-4 flex items-center text-xs text-secondary font-medium">
             <span className="w-3 h-3 rounded-full border-2 border-green-500 mr-2"></span> Target Met
          </div>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-secondary font-bold tracking-wider uppercase mb-2">Active Fleet</p>
          <p className="text-3xl font-bold text-white">42</p>
          <div className="mt-4 flex items-center text-xs text-secondary font-medium">
             <span className="w-2 h-2 rounded-full bg-white mr-2"></span> Operational
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="glass-panel p-6 mb-6">
        <div className="flex justify-between items-start mb-6">
           <div>
             <h3 className="text-white font-bold text-lg mb-1">Incident Trends vs. Resolution Capacity</h3>
             <p className="text-secondary text-sm">Daily volume comparison over the last 30 days.</p>
           </div>
           <div className="flex items-center gap-4 text-xs font-bold tracking-wider text-secondary">
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500"></span> INCIDENTS</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-gray-400"></span> CAPACITY</div>
            </div>
        </div>
        <TrendLineChart data={stats.dailyTrend || []} />
      </div>

      {/* Lower Row: Dept Performance & Hotspots */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="glass-panel p-6">
           <h3 className="text-white font-bold text-lg mb-6">Departmental Performance</h3>
           <BarChart 
             data={deptData} 
             colorClass="bg-gradient-to-r from-gray-500 to-gray-200"
           />
        </div>
        <div className="glass-panel p-6">
           <h3 className="text-white font-bold text-lg mb-6">Geographic Hotspots</h3>
            <div className="space-y-6">
              {Object.entries((stats as any).byLocation || {})
                .sort((a, b) => (b[1] as number) - (a[1] as number))
                .slice(0, 4)
                .map(([loc, count], i) => {
                  const numCount = count as number;
                  const status = numCount > 5 ? 'CRITICAL' : numCount > 2 ? 'ELEVATED' : 'STABLE';
                  const color = numCount > 5 ? 'bg-red-500' : numCount > 2 ? 'bg-orange-400' : 'bg-gray-400';
                  const maxCount = Math.max(1, ...Object.values((stats as any).byLocation || {}).map(Number));
                  const width = `${Math.round((numCount / maxCount) * 100)}%`;
                  return { id: `0${i+1}`, name: loc, status, color, width };
                })
              .map(spot => (
                 <div key={spot.id} className="flex items-center gap-4">
                    <span className="text-2xl font-bold text-borderDark/80">{spot.id}</span>
                    <div className="flex-1">
                       <div className="flex justify-between items-center mb-1">
                          <h4 className="text-sm font-bold text-white">{spot.name}</h4>
                          <span className={`text-[10px] font-bold tracking-widest ${spot.status === 'CRITICAL' ? 'text-red-500' : 'text-secondary'}`}>{spot.status}</span>
                       </div>
                       <div className="h-2 w-full bg-borderDark rounded-full">
                          <div className={`h-full ${spot.color} rounded-full`} style={{width: spot.width}}></div>
                       </div>
                    </div>
                 </div>
              ))}
           </div>
        </div>
      </div>

    </div>
  );
}
