import React, { useEffect, useRef, useState } from "react";

function FadeInOnScroll({ children, delay = 0, className = "" }: { children: React.ReactNode, delay?: number, className?: string }) {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setIsVisible(true);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

    if (domRef.current) observer.observe(domRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={domRef}
      className={`transition-all duration-1000 ease-out ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-16"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

interface HomePageProps {
  setCurrentPage: (page: string) => void;
}

export function HomePage({ setCurrentPage }: HomePageProps) {
  return (
    <div className="min-h-screen bg-background text-white relative overflow-hidden flex flex-col font-sans">
      
      {/* Background Ambience */}
      <div className="absolute top-0 left-[-10%] w-[50%] h-[50%] bg-primary/20 blur-[150px] rounded-full pointer-events-none fixed animate-pulse" style={{ animationDuration: '4s' }}></div>
      <div className="absolute top-[40%] right-[-10%] w-[50%] h-[50%] bg-accent/10 blur-[150px] rounded-full pointer-events-none fixed animate-pulse" style={{ animationDuration: '6s' }}></div>

      {/* Header */}
      <header className="bg-surface/50 backdrop-blur-md border-b border-white/5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/20 text-primary rounded-xl flex items-center justify-center font-bold text-xl shadow-glass border border-primary/30">
                🏛️
              </div>
              <h1 className="text-2xl font-black tracking-widest uppercase text-white hidden sm:block">
                Civic Connect
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setCurrentPage("citizen-login")}
                style={{ position: 'relative', zIndex: 100 }}
                className="text-secondary hover:text-white font-bold px-4 py-2 transition-all tracking-widest text-xs uppercase cursor-pointer relative z-50"
              >
                Sign In
              </button>
              <button
                onClick={() => setCurrentPage("admin-login")}
                style={{ position: 'relative', zIndex: 100 }}
                className="glass-button bg-primary/20 hover:bg-primary/40 text-primary border-primary/30 px-6 py-2.5 shadow-glass whitespace-nowrap text-xs font-bold uppercase tracking-widest cursor-pointer relative z-50"
              >
                Admin Portal
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full z-10">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32 flex flex-col lg:flex-row items-center justify-between gap-16 relative">
          <div className="lg:w-1/2 text-left space-y-8">
            <FadeInOnScroll delay={0}>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-black text-primary tracking-widest uppercase mb-4 shadow-glass">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                Next-Gen Civic Platform
              </div>
            </FadeInOnScroll>
            
            <FadeInOnScroll delay={100}>
              <h2 className="text-5xl md:text-7xl font-extrabold text-white leading-[1.1] tracking-tight">
                Report Issues. <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                  Shape Your City.
                </span>
              </h2>
            </FadeInOnScroll>
            
            <FadeInOnScroll delay={200}>
              <p className="text-xl text-secondary leading-relaxed max-w-xl font-light">
                A real-time, AI-driven action hub connecting citizens with rapid-response municipal teams. Track, vote, and resolve issues instantly.
              </p>
            </FadeInOnScroll>
            
            <FadeInOnScroll delay={300}>
              <div className="flex flex-col sm:flex-row gap-5 pt-6 relative z-50">
                <button
                  onClick={() => setCurrentPage("citizen-login")}
                  className="bg-primary hover:bg-primary-hover text-black px-8 py-4 rounded-xl text-lg font-bold shadow-glass hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3 group border border-primary/50 relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                  Citizen Login
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </button>
                <button
                  onClick={() => setCurrentPage("admin-login")}
                  className="glass-panel px-8 py-4 rounded-xl text-lg font-bold hover:bg-white/10 transition-all duration-300 flex items-center justify-center gap-3 text-white border-white/10 cursor-pointer relative z-50"
                >
                  Admin Login
                </button>
              </div>
            </FadeInOnScroll>
          </div>

          {/* Hero Visual */}
          <div className="lg:w-1/2 relative w-full h-[500px]">
            <FadeInOnScroll delay={400} className="w-full h-full">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/10 rounded-3xl blur-[40px]"></div>
              <div className="relative w-full h-full glass-panel border border-white/10 rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.8)] flex flex-col p-2">
                <div className="flex justify-between items-center p-3 border-b border-borderDark/50 mb-4">
                    <div className="flex gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-500/80 border border-white/10"></div>
                      <div className="w-3 h-3 rounded-full bg-yellow-500/80 border border-white/10"></div>
                      <div className="w-3 h-3 rounded-full bg-green-500/80 border border-white/10"></div>
                    </div>
                    <div className="text-[10px] text-secondary font-bold tracking-widest uppercase">Action Hub Preview</div>
                </div>
                
                <div className="flex-1 relative bg-black/40 rounded-2xl overflow-hidden border border-borderDark shadow-inner">
                    <div className="absolute inset-0 bg-[url('https://maps.googleapis.com/maps/api/staticmap?center=40.7128,-74.0060&zoom=14&size=800x600&maptype=roadmap&style=feature:all|element:labels.text.fill|color:0x9ca3af&style=feature:all|element:labels.icon|visibility:off&style=feature:administrative|element:geometry.stroke|color:0x121212&style=feature:landscape|element:geometry|color:0x000000&style=feature:water|element:geometry|color:0x121212&sensor=false')] bg-cover opacity-50 filter grayscale mix-blend-screen"></div>
                    
                    <button onClick={() => setCurrentPage("community-board")} className="absolute top-[30%] left-[40%] text-2xl drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] filter transition-transform hover:scale-125 cursor-pointer animate-pulse">⚪</button>
                    <button onClick={() => setCurrentPage("community-board")} className="absolute top-[50%] left-[60%] text-2xl drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] filter transition-transform hover:scale-125 cursor-pointer animate-bounce">⚪</button>

                    <div className="absolute bottom-0 w-full glass-panel border-b-0 rounded-b-none p-4 rounded-t-3xl border border-white/10 flex flex-col items-center backdrop-blur-3xl bg-surface/80">
                      <div className="w-16 h-1 bg-white/20 rounded-full mb-6 relative">
                        <div className="absolute inset-0 bg-white/40 w-1/2 rounded-full animate-pulse"></div>
                      </div>
                      
                      <button 
                        onClick={() => setCurrentPage("citizen-login")}
                        className="w-20 h-20 rounded-full bg-primary/20 text-primary shadow-[0_0_30px_rgba(255,255,255,0.3)] -mt-16 mb-6 flex items-center justify-center border border-primary/50 relative group cursor-pointer hover:bg-primary/40 hover:shadow-[0_0_50px_rgba(59,130,246,0.5)] transition-all z-10"
                      >
                          <div className="absolute inset-0 rounded-full border border-primary animate-ping opacity-50"></div>
                          <span className="text-3xl font-bold group-hover:scale-125 transition-transform">+</span>
                      </button>

                      <div className="w-full flex justify-between px-8 text-secondary text-[10px] font-bold uppercase tracking-widest relative z-10">
                          <button onClick={() => setCurrentPage("community-board")} className="flex flex-col items-center gap-2 hover:text-white hover:-translate-y-1 transition-all cursor-pointer"><span className="text-xl drop-shadow-md">📍</span> MAP</button>
                          <button onClick={() => setCurrentPage("community-board")} className="flex flex-col items-center gap-2 hover:text-white hover:-translate-y-1 transition-all cursor-pointer"><span className="text-xl drop-shadow-md">📋</span> LIST</button>
                          <button onClick={() => setCurrentPage("citizen-login")} className="flex flex-col items-center gap-2 hover:text-white hover:-translate-y-1 transition-all cursor-pointer"><span className="text-xl drop-shadow-md">👤</span> PRFL</button>
                      </div>
                    </div>
                </div>
              </div>
            </FadeInOnScroll>
          </div>
        </section>

        {/* Features Section */}
        <section className="border-t border-white/5 bg-black/40 py-24 sm:py-32 relative">
           <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <FadeInOnScroll>
                 <div className="text-center mb-16">
                    <h3 className="text-xs font-black text-primary tracking-widest uppercase mb-3">Core Features</h3>
                    <h2 className="text-4xl md:text-5xl font-extrabold text-white">Automating Urban Repair</h2>
                 </div>
              </FadeInOnScroll>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                 {[
                   { icon: "🤖", title: "AI Routing", desc: "Our intelligent engine analyzes the issue description and automatically routes it to the correct municipal department." },
                   { icon: "📍", title: "Smart Geolocation", desc: "No need to type addresses. Reports are instantly mapped with GPS metadata, helping crews find issues fast." },
                   { icon: "شف", title: "Hyper Transparency", desc: "Track your report's status in real-time. Know exactly when crews are assigned and see photo evidence upon resolution." },
                   { icon: "⏱️", title: "SLA Tracking", desc: "Admin dashboards automatically flag overdue reports, ensuring critical infrastructure is repaired on time." },
                   { icon: "📊", title: "Open Data Analytics", desc: "Citizens and officials can view live bento-grid dashboards tracking resolution metrics directly from the platform." },
                   { icon: "💬", title: "Direct Dialog", desc: "Discuss updates directly on the report thread. Government officials can leave sticky official notes for clarity." }
                 ].map((feature, i) => (
                    <FadeInOnScroll key={i} delay={i * 100}>
                       <div className="glass-card p-8 rounded-2xl border border-white/5 hover:border-white/20 hover:bg-white/5 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(59,130,246,0.15)] transition-all duration-300 group cursor-default">
                          <div className="w-14 h-14 bg-surface rounded-xl flex items-center justify-center text-3xl mb-6 shadow-glass border border-borderDark group-hover:scale-110 group-hover:-rotate-3 transition-transform">
                             {feature.icon}
                          </div>
                          <h4 className="text-xl font-bold text-white mb-3">{feature.title}</h4>
                          <p className="text-secondary leading-relaxed text-sm">{feature.desc}</p>
                       </div>
                    </FadeInOnScroll>
                 ))}
              </div>
           </div>
        </section>

        {/* CTA Section */}
        <section className="py-24 sm:py-32 relative text-center px-4">
           <FadeInOnScroll>
             <div className="max-w-3xl mx-auto glass-panel p-12 md:p-16 rounded-3xl border border-primary/20 bg-primary/5 shadow-[0_0_60px_rgba(255,255,255,0.05)]">
                <h2 className="text-4xl font-extrabold text-white mb-6">Ready to make an impact?</h2>
                <p className="text-secondary text-lg mb-10">Join thousands of citizens actively improving their neighborhoods. It takes 30 seconds to report your first issue.</p>
                <button
                  onClick={() => setCurrentPage("citizen-login")}
                  className="bg-white text-black px-10 py-4 rounded-xl text-lg font-bold shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-105 transition-all duration-300"
                >
                  Create Free Account
                </button>
             </div>
           </FadeInOnScroll>
        </section>
      </main>
      
      {/* Decorative Bottom Gradient */}
      <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary opacity-50 w-full mt-auto"></div>
    </div>
  );
}
