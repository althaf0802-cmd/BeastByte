
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, Upload, AlertCircle, X, ZoomIn, ZoomOut, Maximize, Target, Info, Crown } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageSrc: string) => void;
  onClose?: () => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Zoom State
  const [zoom, setZoom] = useState(1);
  const [zoomRange, setZoomRange] = useState({ min: 1, max: 1, step: 0.1 });
  const [isZoomSupported, setIsZoomSupported] = useState(false);
  const lastTouchDistance = useRef<number | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          zoom: true 
        } as any,
        audio: false,
      });
      
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      const track = mediaStream.getVideoTracks()[0];
      const capabilities = (track as any).getCapabilities?.();

      if (capabilities && capabilities.zoom) {
        setZoomRange({
         min: capabilities.zoom.min || 1,
         max: capabilities.zoom.max || 1,
         step: capabilities.zoom.step || 0.1
        });
        setZoom(capabilities.zoom.min || 1);
        setIsZoomSupported(true);
      }
      
      setError(null);
    } catch (err) {
      console.error("Camera access denied:", err);
      setError("Camera access denied or unavailable. Please use file upload.");
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [startCamera]);

  const applyZoom = useCallback((value: number) => {
    if (!stream) return;
    const track = stream.getVideoTracks()[0];
    if (track && (track as any).applyConstraints) {
      (track as any).applyConstraints({
        advanced: [{ zoom: value }]
      }).catch((e: any) => console.error("Zoom apply error", e));
    }
  }, [stream]);

  const handleZoomChange = (value: number) => {
    const clampedValue = Math.min(Math.max(value, zoomRange.min), zoomRange.max);
    setZoom(clampedValue);
    applyZoom(clampedValue);
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas && video.readyState === 4) {
      const context = canvas.getContext('2d');
      if (context) {
        // Capture at full video resolution
        const width = video.videoWidth;
        const height = video.videoHeight;
        canvas.width = width;
        canvas.height = height;
        
        context.drawImage(video, 0, 0, width, height);
        
        try {
          const imageSrc = canvas.toDataURL('image/jpeg', 0.85);
          if (imageSrc && imageSrc !== 'data:,') {
            onCapture(imageSrc);
          } else {
            console.error("Captured image is empty");
          }
        } catch (e) {
          console.error("Canvas toDataURL failed", e);
        }
      }
    } else {
      console.warn("Video not ready for capture. Current state:", video?.readyState);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onCapture(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col items-center justify-center touch-none select-none">
      {/* ✅ PRO HEADER */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center space-x-2 bg-emerald-500/20 border border-emerald-500/30 px-4 py-2 rounded-full backdrop-blur-xl">
        <Crown className="w-4 h-4 text-emerald-400" />
        <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300">AI Scanner Ready</span>
      </div>

      <div className="relative w-full h-full max-w-2xl mx-auto overflow-hidden">
        {!error ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-200"
            />
            
            {/* Visual Guide Overlay */}
            <div className="absolute inset-0 z-10 pointer-events-none flex flex-col items-center justify-center">
              {/* Accuracy Hint */}
              <div className="absolute top-24 left-1/2 -translate-x-1/2 w-full max-w-xs text-center space-y-2 animate-in slide-in-from-top-4 duration-700">
                <div className="bg-black/40 backdrop-blur-xl border border-white/10 px-4 py-3 rounded-2xl inline-flex items-center space-x-2">
                  <Target size={14} className="text-emerald-400" />
                  <p className="text-[9px] text-white/80 font-black uppercase tracking-widest leading-none">
                    Center the entire plate for 98% macro accuracy
                  </p>
                </div>
              </div>

              {/* Perspective Guide */}
              <div className="w-72 h-72 border border-white/5 bg-white/5 rounded-[48px] relative">
                 <div className="w-full h-0.5 bg-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.5)] absolute animate-scan"></div>
                 <div className="absolute top-4 right-4 opacity-30 flex items-center space-x-1">
                   <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                   <span className="text-[8px] font-black text-white uppercase tracking-tighter">AI Volume Scan</span>
                 </div>
              </div>

              <div className="mt-8">
                  <span className="bg-emerald-500/10 text-emerald-400 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-md border border-emerald-500/20">
                    {isZoomSupported ? `Auto-Focus • ${zoom.toFixed(1)}x` : 'Portion Estimation Active'}
                  </span>
              </div>
            </div>

            {/* Close Button */}
            <div className="absolute top-0 w-full p-6 z-20 flex justify-end">
                {onClose && (
                    <button 
                        onClick={onClose}
                        className="p-3 bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-md border border-white/10 transition active:scale-90"
                    >
                    <X size={24} />
                    </button>
                )}
            </div>

            {/* Zoom Slider */}
            {isZoomSupported && (
                <div className="absolute right-6 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center bg-black/40 backdrop-blur-md p-2 rounded-full border border-white/10">
                    <button onClick={() => handleZoomChange(zoom + 0.5)} className="p-2 text-white/70 hover:text-white"><ZoomIn size={20} /></button>
                    <div className="h-32 w-1.5 bg-white/10 rounded-full my-2 relative overflow-hidden">
                        <div className="absolute bottom-0 w-full bg-emerald-500 transition-all" style={{ height: `${((zoom - zoomRange.min) / (zoomRange.max - zoomRange.min)) * 100}%` }}></div>
                    </div>
                    <button onClick={() => handleZoomChange(zoom - 0.5)} className="p-2 text-white/70 hover:text-white"><ZoomOut size={20} /></button>
                </div>
            )}
            
            {/* Capture Bar */}
            <div className="absolute bottom-0 w-full p-10 z-20 bg-gradient-to-t from-black via-black/40 to-transparent flex justify-between items-center px-12">
               <button onClick={() => fileInputRef.current?.click()} className="p-4 rounded-full bg-white/10 text-white hover:bg-white/20 transition backdrop-blur-md border border-white/10">
                 <Upload size={24} />
               </button>

               <div className="relative flex items-center justify-center">
                 <button 
                    onClick={handleCapture} 
                    className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-transparent active:scale-95 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                    aria-label="Capture photo"
                 >
                    <div className="w-16 h-16 bg-white rounded-full shadow-2xl"></div>
                 </button>
                 <div className="absolute w-24 h-24 border border-emerald-500/30 rounded-full animate-ping pointer-events-none"></div>
               </div>

               <div className="w-14"></div>
            </div>
          </>
        ) : (
        <div className="flex flex-col items-center justify-center h-full text-center p-8 space-y-6">
            <AlertCircle size={48} className="text-red-500" />
            <p className="text-white font-bold">{error}</p>
            <button onClick={() => fileInputRef.current?.click()} className="px-8 py-4 bg-emerald-600 rounded-2xl font-black">Open Gallery</button>
          </div>
        )}
      </div>

      <input type="file" ref={fileInputRef} accept="image/*" className="hidden" onChange={handleFileUpload} />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default CameraCapture;
