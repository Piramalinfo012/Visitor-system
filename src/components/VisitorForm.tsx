import React, { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCcw, CheckCircle2, User, Building2, MessageSquare, UserCheck, Image as ImageIcon, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';
import { VisitorFormData } from '../types';
import { cn } from '../lib/utils';

interface VisitorFormProps {
  onSubmit: (data: VisitorFormData) => Promise<void>;
  isLoading: boolean;
}

export default function VisitorForm({ onSubmit, isLoading }: VisitorFormProps) {
  const [formData, setFormData] = useState<Omit<VisitorFormData, 'photo'>>({
    visitorName: '',
    contactNo: '',
    company: '',
    purpose: 'Meeting',
    meetingPerson: '',
    remark: '',
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [stream, setStream] = useState<MediaStream | null>(null);

  const [isCameraLoading, setIsCameraLoading] = useState(false);

  const startCamera = async () => {
    try {
      setIsCameraLoading(true);
      // Request camera with flexible constraints for better compatibility
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };
      
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(newStream);
      setIsCameraActive(true);
      toast.success("Camera ready");
    } catch (err) {
      console.error("Error accessing camera:", err);
      toast.error("Could not access camera. Please check permissions.");
    } finally {
      setIsCameraLoading(false);
    }
  };

  // Attach stream to video element when it mounts
  useEffect(() => {
    if (isCameraActive && stream && videoRef.current) {
      const video = videoRef.current;
      video.srcObject = stream;
      
      video.onloadedmetadata = () => {
        video.play().catch(e => console.error("Error playing video:", e));
      };
    }
  }, [isCameraActive, stream]);

  const toggleCamera = () => {
    stopCamera();
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    // Small delay to ensure cleanup
    setTimeout(startCamera, 100);
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  const compressImage = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // Increased resolution for better clarity while staying within GAS limits
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Use better image smoothing
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
        }
        
        // JPEG at 0.6 quality provides a good balance of size and clarity
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
    });
  };

  const [isFlashing, setIsFlashing] = useState(false);

  const capturePhoto = async () => {
    console.log("Capture attempt started...");
    if (videoRef.current && canvasRef.current) {
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 150);
      
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (context) {
        // Use videoWidth/Height if available, fallback to client dimensions
        const width = video.videoWidth || 640;
        const height = video.videoHeight || 480;
        
        console.log(`Capturing at ${width}x${height}`);
        
        canvas.width = width;
        canvas.height = height;
        
        try {
          context.drawImage(video, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          const compressed = await compressImage(dataUrl);
          setPhoto(compressed);
          toast.success("Photo captured!");
          console.log("Photo captured and compressed successfully");
          stopCamera();
        } catch (err) {
          console.error("Error during capture/compression:", err);
        }
      } else {
        console.error("Could not get 2D context from canvas");
      }
    } else {
      console.error("Video or Canvas ref is missing", { video: !!videoRef.current, canvas: !!canvasRef.current });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressed = await compressImage(reader.result as string);
        setPhoto(compressed);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Photo is now optional
    await onSubmit({ ...formData, photo: photo || '' });
    // Reset form
    setFormData({
      visitorName: '',
      contactNo: '',
      company: '',
      purpose: 'Meeting',
      meetingPerson: '',
      remark: '',
    });
    setPhoto(null);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden"
    >
      <div className="bg-winter-dark px-6 py-4">
        <h2 className="text-white font-semibold text-lg flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-winter-light" />
          New Visitor Entry
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Form Fields */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                  ID (Auto)
                </label>
                <input
                  disabled
                  type="text"
                  className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
                  value="AUTO-GEN"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                  TIMESTAMP (Auto)
                </label>
                <input
                  disabled
                  type="text"
                  className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
                  value={new Date().toLocaleDateString()}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <User className="w-4 h-4" /> Visitor Name
              </label>
              <input
                required
                type="text"
                placeholder="Full name of visitor"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-winter-slate focus:border-transparent transition-all outline-none"
                value={formData.visitorName}
                onChange={e => setFormData({ ...formData, visitorName: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <User className="w-4 h-4" /> Contact Number
              </label>
              <input
                required
                type="tel"
                placeholder="Enter 10 digit number"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-winter-slate focus:border-transparent transition-all outline-none"
                value={formData.contactNo}
                onChange={e => setFormData({ ...formData, contactNo: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <Building2 className="w-4 h-4" /> Company / Address
              </label>
              <input
                required
                type="text"
                placeholder="Visitor's company name"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-winter-slate focus:border-transparent transition-all outline-none"
                value={formData.company}
                onChange={e => setFormData({ ...formData, company: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" /> Purpose of Visit
              </label>
              <select
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-winter-slate focus:border-transparent transition-all outline-none"
                value={formData.purpose}
                onChange={e => setFormData({ ...formData, purpose: e.target.value })}
              >
                <option value="Meeting">Meeting</option>
                <option value="Delivery">Delivery</option>
                <option value="Interview">Interview</option>
                <option value="Service / Repair">Service / Repair</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <User className="w-4 h-4" /> Meeting Person
              </label>
              <input
                required
                type="text"
                placeholder="Name of person to meet"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-winter-slate focus:border-transparent transition-all outline-none"
                value={formData.meetingPerson}
                onChange={e => setFormData({ ...formData, meetingPerson: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" /> Remark (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Any additional notes"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-winter-slate focus:border-transparent transition-all outline-none resize-none"
                value={formData.remark}
                onChange={e => setFormData({ ...formData, remark: e.target.value })}
              />
            </div>
          </div>

          {/* Right Column: Camera & Gallery Integration */}
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="relative w-full aspect-video max-w-sm bg-slate-100 rounded-xl border-2 border-dashed border-slate-300 overflow-hidden flex items-center justify-center group">
              {isCameraActive ? (
                <div className="relative w-full h-full">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted
                    className="w-full h-full object-cover"
                  />
                  <AnimatePresence>
                    {isFlashing && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-white z-20"
                      />
                    )}
                  </AnimatePresence>
                  
                  {/* Camera Switch Button */}
                  <button
                    type="button"
                    onClick={toggleCamera}
                    className="absolute top-4 right-4 bg-black/40 hover:bg-black/60 text-white p-2 rounded-full backdrop-blur-md transition-all z-30"
                    title="Switch Camera"
                  >
                    <RefreshCcw className="w-5 h-5" />
                  </button>
                </div>
              ) : photo ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full h-full"
                >
                  <img 
                    src={photo} 
                    alt="Captured" 
                    className="w-full h-full object-cover" 
                    referrerPolicy="no-referrer"
                  />
                </motion.div>
              ) : (
                <div className="text-center p-6">
                  <Camera className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">Add visitor photo (Optional)</p>
                </div>
              )}
              
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {!isCameraActive && (
                  <>
                    <button
                      type="button"
                      onClick={startCamera}
                      disabled={isCameraLoading}
                      className="bg-winter-slate text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-winter-dark transition-colors shadow-lg flex items-center gap-2 disabled:opacity-50"
                    >
                      {isCameraLoading ? (
                        <RefreshCcw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Camera className="w-4 h-4" />
                      )}
                      {isCameraLoading ? "Starting..." : "Camera"}
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-winter-muted text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-winter-slate transition-colors shadow-lg flex items-center gap-2"
                    >
                      <Upload className="w-4 h-4" /> Gallery
                    </button>
                  </>
                )}
                {isCameraActive && (
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="bg-winter-light text-winter-dark px-4 py-2 rounded-full text-sm font-medium hover:bg-white transition-colors shadow-lg flex items-center gap-2"
                  >
                    <div className="w-3 h-3 bg-winter-dark rounded-full animate-pulse" /> Capture
                  </button>
                )}
                {photo && !isCameraActive && (
                  <button
                    type="button"
                    onClick={() => setPhoto(null)}
                    className="bg-winter-dark text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-black transition-colors shadow-lg flex items-center gap-2"
                  >
                    <RefreshCcw className="w-4 h-4" /> Remove
                  </button>
                )}
              </div>
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileUpload}
            />
            <canvas ref={canvasRef} className="hidden" />
            <p className="text-xs text-slate-400 italic">Optional: Capture or upload a photo</p>
          </div>
        </div>

        <div className="pt-4">
          <button
            disabled={isLoading}
            type="submit"
            className={cn(
              "w-full py-3.5 rounded-xl font-semibold text-white transition-all shadow-lg flex items-center justify-center gap-2",
              isLoading 
                ? "bg-slate-300 cursor-not-allowed" 
                : "bg-winter-slate hover:bg-winter-dark active:scale-[0.98]"
            )}
          >
            {isLoading ? (
              <>
                <RefreshCcw className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                Submit Entry
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
