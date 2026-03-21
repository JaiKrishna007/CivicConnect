import React, { useState, useRef, useEffect } from "react";
import { useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

interface ReportIssueProps {
  onBack: () => void;
}

const TEMPLATES: Record<string, { title: string; description: string }[]> = {
  Pothole: [
    { title: "Large pothole on road", description: "There is a large pothole on the road that is causing damage to vehicles and poses a safety hazard." },
  ],
  Garbage: [
    { title: "Illegal dumping of waste", description: "There is a large pile of illegally dumped garbage at this location attracting pests." },
  ],
  Streetlight: [
    { title: "Broken streetlight", description: "The streetlight at this location has been non-functional, creating a safety hazard at night." },
  ],
  "Water Leak": [
    { title: "Burst water pipe", description: "There is a burst water pipe at this location causing significant water loss onto the road." },
  ],
  Other: [
    { title: "General civic issue", description: "I would like to report the following civic issue at this location: [describe]." },
  ],
};

const CATEGORY_ICONS: Record<string, string> = {
  Pothole: "🕳️",
  Garbage: "🗑️",
  Streetlight: "💡",
  "Water Leak": "💧",
  Other: "⚠️",
};

export function ReportIssue({ onBack }: ReportIssueProps) {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<"Pothole" | "Garbage" | "Streetlight" | "Water Leak" | "Other">("Pothole");
  const [location, setLocation] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lat, setLat] = useState<number | undefined>();
  const [lng, setLng] = useState<number | undefined>();

  const [duplicates, setDuplicates] = useState<Array<{ id: string; title: string; location: string; similarity: string }>>([]);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const submitComplaint = useMutation(api.complaints.submitComplaint);
  const generateUploadUrl = useMutation(api.complaints.generateUploadUrl);
  const findSimilar = useAction(api.duplicateDetection.findSimilarComplaints);
  const analyzeImage = useAction(api.imageAnalysis.analyzeImageBase64);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [imageValidStatus, setImageValidStatus] = useState<'unverified' | 'valid' | 'invalid'>('unverified');

  useEffect(() => {
    setDuplicates([]);
    setShowDuplicateWarning(false);
  }, [title, category, location]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type === "image/jpeg" || file.type === "image/png") {
        setSelectedImage(file);
        setImageValidStatus('unverified'); // Reset status on new image
        const reader = new FileReader();
        reader.onload = (e) => setImagePreview(e.target?.result as string);
        reader.readAsDataURL(file);
      } else {
        toast.error("Please select a JPG or PNG image");
      }
    }
  };

  const handleAIAnalyze = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!imagePreview) return;
    
    setIsAnalyzing(true);
    try {
      const result = await analyzeImage({ imageBase64: imagePreview });
      if (!result.isValid) {
        setImageValidStatus('invalid');
        toast.error(`Not a valid civic issue: ${result.reasoning}`);
      } else {
        setImageValidStatus('valid');
        setCategory(result.category as any);
        setTitle(result.title);
        setDescription(result.description);
        toast.success("Problem detected! Issue template auto-filled in Step 3.");
      }
    } catch (e) {
      toast.error("AI Image Detection failed. Try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by this browser");
      return;
    }
    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLat(latitude);
        setLng(longitude);
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          if (response.ok) {
            const data = await response.json();
            setLocation(data.display_name || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
            toast.success("Location detected!");
          } else {
            setLocation(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          }
        } catch {
           setLocation(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
        }
        setIsGettingLocation(false);
      },
      (error) => {
        setIsGettingLocation(false);
        toast.error("Unable to get location");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const checkForDuplicates = async () => {
    if (!title.trim() || !description.trim() || !location.trim()) return;
    setIsCheckingDuplicates(true);
    try {
      const results = await findSimilar({
        title: title.trim(),
        description: description.trim(),
        category,
        location: location.trim(),
      });
      setDuplicates(results);
      if (results.length > 0) setShowDuplicateWarning(true);
    } catch {
      // ignore
    } finally {
      setIsCheckingDuplicates(false);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !location.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (selectedImage && imageValidStatus !== 'valid') {
      toast.error("Please analyze and verify the image first before submitting.");
      return;
    }
    setIsSubmitting(true);
    try {
      let imageId: string | undefined;
      if (selectedImage) {
        const uploadUrl = await generateUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": selectedImage.type },
          body: selectedImage,
        });
        if (!result.ok) throw new Error("Failed to upload image");
        const { storageId } = await result.json();
        imageId = storageId;
      }
      await submitComplaint({
        title: title.trim(),
        description: description.trim(),
        category,
        location: location.trim(),
        imageId: imageId as any,
        lat,
        lng,
      });
      toast.success("Complaint submitted successfully!");
      onBack();
    } catch (error) {
       toast.error("Failed to submit complaint. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => {
     if (step === 1 && selectedImage && imageValidStatus === 'invalid') {
        toast.error("This image has been identified as invalid. Please remove it or upload a valid civic issue.");
        return;
     }
     if (step === 1 && selectedImage && imageValidStatus === 'unverified') {
        toast.error("Please verify the image with AI before proceeding.");
        return;
     }
     if (step === 2 && !location.trim()) {
        toast.error("Please provide a location first");
        return;
     }
     if (step === 3) {
        handleSubmit();
     } else {
        setStep(step + 1);
     }
  };

  return (
    <div className="absolute inset-0 bg-background/90 backdrop-blur-3xl z-50 flex flex-col sm:p-6 text-white overflow-hidden">
       {/* Header */}
       <div className="p-4 sm:p-0 flex justify-between items-center mb-6 max-w-2xl mx-auto w-full">
          <button onClick={onBack} className="w-10 h-10 rounded-full glass-button flex items-center justify-center text-secondary hover:text-white transition-colors">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <div className="text-secondary font-bold tracking-widest text-xs uppercase">New Report</div>
          <div className="w-10"></div> {/* Spacer */}
       </div>

       {/* Stepper Dots */}
       <div className="flex justify-center gap-3 mb-8">
          {[1, 2, 3].map(i => (
             <div key={i} className={`h-1.5 rounded-full transition-all duration-500 ${step === i ? 'w-8 bg-primary shadow-[0_0_10px_#3B82F6]' : step > i ? 'w-4 bg-primary/50' : 'w-4 bg-white/10'}`}></div>
          ))}
       </div>

       {/* Form Wrapper */}
       <div className="flex-1 max-w-2xl mx-auto w-full flex flex-col px-4 sm:px-0 relative mb-20 overflow-y-auto custom-scrollbar">
          
          {/* STEP 1: Media */}
          <div className={`transition-all duration-500 absolute w-full inset-0 ${step === 1 ? 'opacity-100 translate-x-0' : step < 1 ? 'opacity-0 translate-x-full pointer-events-none' : 'opacity-0 -translate-x-full pointer-events-none'}`}>
             <h2 className="text-3xl font-extrabold mb-2">Add Photo (Optional)</h2>
             <p className="text-secondary mb-8">A picture is worth a thousand words and speeds up resolution.</p>
             
             {!selectedImage ? (
               <div 
                 onClick={() => fileInputRef.current?.click()}
                 className="glass-card border-dashed border-2 border-borderDark hover:border-primary/50 aspect-square sm:aspect-video w-full flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-white/5 rounded-3xl"
               >
                 <div className="w-20 h-20 rounded-full bg-surface shadow-glass flex items-center justify-center mb-4">
                    <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                 </div>
                 <p className="font-bold text-lg mb-1">Tap to Upload</p>
                 <p className="text-xs text-secondary font-mono">JPG or PNG</p>
               </div>
             ) : (
               <div className="relative aspect-square sm:aspect-video w-full rounded-3xl overflow-hidden shadow-glass border border-white/10 group">
                 <img src={imagePreview!} alt="Preview" className="w-full h-full object-cover" />
                 <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3">
                    <button 
                        onClick={handleAIAnalyze} 
                        disabled={isAnalyzing || imageValidStatus === 'valid'}
                        className={`glass-button px-6 py-2.5 font-bold min-w-[200px] flex justify-center items-center gap-2 rounded-xl transition-all border shadow-[0_4px_10px_rgba(0,0,0,0.5)] ${
                          imageValidStatus === 'valid' 
                            ? "bg-green-500/20 border-green-500/50 text-green-400" 
                            : imageValidStatus === 'invalid'
                            ? "bg-red-500/20 border-red-500/50 text-red-400"
                            : "bg-surface border-white/20 text-white hover:bg-white/10"
                        }`}
                      >
                         {isAnalyzing ? <span className="animate-spin text-lg">⏳</span> : imageValidStatus === 'valid' ? <span className="text-lg">✅</span> : imageValidStatus === 'invalid' ? <span className="text-lg">❌</span> : <span className="text-lg">✨</span>}
                         {isAnalyzing ? "Analyzing Request..." : imageValidStatus === 'valid' ? "Issue Verified" : imageValidStatus === 'invalid' ? "Invalid Issue" : "Auto-fill with AI"}
                    </button>
                    <button 
                      onClick={() => setSelectedImage(null)} 
                      disabled={isAnalyzing}
                      className="glass-button bg-surface border border-white/20 text-white hover:bg-white/10 hover:border-red-500/50 hover:text-red-400 px-6 py-2.5 min-w-[200px] rounded-xl transition-all shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
                    >
                       Remove Image
                    </button>
                 </div>
               </div>
             )}
             <input type="file" ref={fileInputRef} accept="image/jpeg,image/png" onChange={handleImageSelect} className="hidden" />
          </div>

          {/* STEP 2: Location */}
          <div className={`transition-all duration-500 absolute w-full inset-0 pb-10 ${step === 2 ? 'opacity-100 translate-x-0' : step < 2 ? 'opacity-0 translate-x-full pointer-events-none' : 'opacity-0 -translate-x-full pointer-events-none'}`}>
             <h2 className="text-3xl font-extrabold mb-2">Set Location</h2>
             <p className="text-secondary mb-8">Where did you spot this issue?</p>
             
             <div className="glass-card p-2 rounded-3xl mb-6 shadow-glass flex flex-col">
                <div className="relative w-full h-48 bg-surface rounded-2xl overflow-hidden mb-4 border border-borderDark flex items-center justify-center relative">
                   {/* Mini-map mock */}
                   <div className="absolute inset-0 bg-[url('https://maps.googleapis.com/maps/api/staticmap?center=40.7128,-74.0060&zoom=15&size=600x300&maptype=roadmap&style=feature:all|element:labels.text.fill|color:0x9ca3af&style=feature:all|element:labels.icon|visibility:off&style=feature:administrative|element:geometry.stroke|color:0x121212&style=feature:landscape|element:geometry|color:0x000000&style=feature:water|element:geometry|color:0x121212&sensor=false')] bg-cover opacity-50"></div>
                   <div className="absolute z-10 w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center animate-pulse">
                      <div className="text-3xl filter drop-shadow-[0_0_15px_rgba(59,130,246,1)]">📍</div>
                   </div>
                </div>
                
                <div className="px-4 pb-4">
                  <label className="text-xs font-bold tracking-widest text-secondary uppercase mb-2 block">Address</label>
                  <div className="flex gap-2">
                     <input
                       type="text"
                       value={location}
                       onChange={(e) => setLocation(e.target.value)}
                       className="flex-1 bg-surface border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-primary outline-none transition-colors"
                       placeholder="Enter street address"
                     />
                     <button
                       onClick={getCurrentLocation}
                       disabled={isGettingLocation}
                       className="glass-button bg-primary/20 hover:bg-primary/40 text-primary w-12 flex-shrink-0 flex items-center justify-center"
                     >
                       {isGettingLocation ? <span className="animate-spin text-xl">⏳</span> : <span className="text-xl">🎯</span>}
                     </button>
                  </div>
                </div>
             </div>
          </div>

          {/* STEP 3: Details */}
          <div className={`transition-all duration-500 absolute w-full pb-20 inset-0 ${step === 3 ? 'opacity-100 translate-x-0' : step < 3 ? 'opacity-0 translate-x-full pointer-events-none' : 'opacity-0 -translate-x-full pointer-events-none'}`}>
             <h2 className="text-3xl font-extrabold mb-2">The Details</h2>
             <p className="text-secondary mb-6">Categorize and describe what needs fixing.</p>
             
             <div className="space-y-6">
                <div>
                   <label className="text-xs font-bold tracking-widest text-secondary uppercase mb-3 block">Category</label>
                   <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-4">
                     {Object.entries(CATEGORY_ICONS).map(([cat, icon]) => (
                       <button
                         key={cat}
                         onClick={(e) => { e.preventDefault(); setCategory(cat as any); }}
                         className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all duration-300 border ${category === cat ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(255,255,255,0.2)]' : 'bg-surface border-white/5 hover:border-white/20'}`}
                       >
                         <span className="text-2xl">{icon}</span>
                         <span className="text-xs font-bold">{cat}</span>
                       </button>
                     ))}
                   </div>
                   
                   {TEMPLATES[category]?.length > 0 && (
                     <div className="flex flex-wrap items-center gap-2 bg-surface/50 border border-white/5 p-3 rounded-xl shadow-inner">
                       <span className="text-[10px] font-bold tracking-widest text-primary uppercase mr-1">Templates:</span>
                       {TEMPLATES[category].map((template, idx) => (
                         <button
                           key={idx}
                           onClick={(e) => {
                             e.preventDefault();
                             setTitle(template.title);
                             setDescription(template.description);
                             toast.success("Template applied!");
                           }}
                           className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:border-primary/50 text-xs font-medium text-gray-300 hover:text-white transition-all shadow-sm"
                         >
                           {template.title}
                         </button>
                       ))}
                     </div>
                   )}
                </div>

                <div>
                   <label className="text-xs font-bold tracking-widest text-secondary uppercase mb-2 block">Issue Title</label>
                   <input
                     type="text"
                     value={title}
                     onChange={(e) => setTitle(e.target.value)}
                     className="w-full bg-surface border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-primary outline-none transition-colors max-w-full"
                     placeholder="E.g. Large pothole on Main St."
                   />
                </div>

                <div>
                   <div className="flex justify-between items-center mb-2">
                     <label className="text-xs font-bold tracking-widest text-secondary uppercase block">Description</label>
                     <button 
                       type="button" 
                       className="w-8 h-8 rounded-full bg-surface border border-white/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors"
                     >
                        🎤
                     </button>
                   </div>
                   <textarea
                     value={description}
                     onChange={(e) => setDescription(e.target.value)}
                     rows={4}
                     className="w-full bg-surface border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-primary outline-none transition-colors max-w-full resize-none custom-scrollbar"
                     placeholder="Describe the issue in detail..."
                   />
                </div>

                {/* AI Duplicate Detection */}
                {!isCheckingDuplicates && duplicates.length === 0 && description.length > 20 && title.length > 5 && (
                   <button onClick={checkForDuplicates} className="w-full py-2 bg-gradient-to-r from-blue-900/40 to-purple-900/40 border border-blue-500/30 rounded-xl text-xs font-mono text-blue-300 flex items-center justify-center gap-2 hover:bg-blue-900/60 transition-colors">
                      <span className="text-base text-blue-400">✨</span> Run AI Duplicate Check
                   </button>
                )}

                {showDuplicateWarning && duplicates.length > 0 && (
                   <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-4">
                      <h4 className="text-sm font-bold text-red-400 mb-2">Similar Issue Detected</h4>
                      <p className="text-xs text-red-300/80 mb-3">We found a similar issue. Consider upvoting it instead.</p>
                      {duplicates.slice(0, 1).map(dup => (
                         <div key={dup.id} className="bg-black/50 p-3 rounded-lg border border-red-500/20">
                            <h5 className="text-sm font-bold truncate pr-3">{dup.title}</h5>
                            <p className="text-xs text-secondary truncate mt-1">{dup.location}</p>
                         </div>
                      ))}
                   </div>
                )}
             </div>
          </div>
       </div>

       {/* Floating Bottom Nav for Form */}
       <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-50">
          <div className="glass-panel rounded-full p-2 flex justify-between items-center shadow-heavy border border-white/10">
             <button 
               onClick={() => step > 1 ? setStep(step - 1) : onBack()}
               className="px-6 py-2.5 rounded-full text-secondary hover:text-white text-sm font-bold transition-colors"
             >
                {step > 1 ? "Back" : "Cancel"}
             </button>
             
             <button 
               onClick={nextStep}
               disabled={isSubmitting || isGettingLocation}
               className="px-8 py-2.5 rounded-full bg-primary hover:bg-primary-hover shadow-[0_0_15px_rgba(59,130,246,0.5)] text-black text-sm font-bold transition-all disabled:opacity-50 flex items-center gap-2"
             >
                {isSubmitting ? (
                   <><span className="animate-spin text-lg">⏳</span> Sending...</>
                ) : (
                   <>{step === 3 ? "Submit Report" : "Next Step"} <span>→</span></>
                )}
             </button>
          </div>
       </div>

    </div>
  );
}
