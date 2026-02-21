import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { Camera, Mic, ShieldAlert, ShieldCheck } from 'lucide-react';

interface ProctoringSystemProps {
  isActive: boolean;
  onViolation?: (message: string) => void;
}

export const ProctoringSystem: React.FC<ProctoringSystemProps> = ({ isActive, onViolation }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'idle' | 'active' | 'error'>('idle');
  const [isProctored, setIsProctored] = useState(false);
  const sessionRef = useRef<any>(null);

  useEffect(() => {
    if (!isActive) {
      stopProctoring();
      return;
    }

    startProctoring();

    return () => {
      stopProctoring();
    };
  }, [isActive]);

  const startProctoring = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
      
      const session = await ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: "You are an AI proctor. Monitor the video and audio for any signs of cheating, such as multiple people in frame, looking away from the screen excessively, or suspicious background noise. If you detect anything, report it briefly.",
        },
        callbacks: {
          onopen: () => {
            setStatus('active');
            setIsProctored(true);
            startStreaming(session, stream);
          },
          onmessage: (message: LiveServerMessage) => {
            if (message.serverContent?.modelTurn?.parts[0]?.text) {
              const text = message.serverContent.modelTurn.parts[0].text;
              if (text.toLowerCase().includes('suspicious') || text.toLowerCase().includes('cheating')) {
                onViolation?.(text);
              }
            }
          },
          onerror: (err) => {
            console.error("Proctoring Error:", err);
            setStatus('error');
          }
        }
      });

      sessionRef.current = session;
    } catch (err) {
      console.error("Failed to start proctoring:", err);
      setStatus('error');
    }
  };

  const startStreaming = (session: any, stream: MediaStream) => {
    const sendFrame = async () => {
      if (!sessionRef.current || !isActive) return;
      try {
        if (videoRef.current && canvasRef.current) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          
          // Only draw if video is ready
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = 320;
            canvas.height = 240;
            ctx?.drawImage(video, 0, 0, 320, 240);
            const base64Data = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
            session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'image/jpeg' } });
          }
        }
      } catch (e) {
        console.error("Frame capture failed", e);
      }
      setTimeout(sendFrame, 2000); // Send frame every 2 seconds
    };

    sendFrame();
  };

  const stopProctoring = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }
    setStatus('idle');
    setIsProctored(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[120] flex flex-col items-end gap-3">
      <div className="relative w-48 h-36 bg-black rounded-2xl overflow-hidden shadow-2xl border-2 border-white/10">
        <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
        <canvas ref={canvasRef} className="hidden" />
        
        <div className="absolute top-2 right-2 flex gap-1">
          <div className={`w-2 h-2 rounded-full ${status === 'active' ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`} />
        </div>

        <div className="absolute bottom-2 left-2 flex items-center gap-2 px-2 py-1 bg-black/40 backdrop-blur-md rounded-lg">
          {status === 'active' ? <ShieldCheck size={12} className="text-emerald-400" /> : <ShieldAlert size={12} className="text-rose-400" />}
          <span className="text-[10px] font-bold text-white uppercase tracking-widest">
            {status === 'active' ? 'AI Proctored' : 'Inactive'}
          </span>
        </div>
      </div>
      
      <div className="flex gap-2">
        <div className="p-2 bg-white rounded-full shadow-lg border border-gray-100">
          <Camera size={16} className={status === 'active' ? 'text-black' : 'text-gray-300'} />
        </div>
        <div className="p-2 bg-white rounded-full shadow-lg border border-gray-100">
          <Mic size={16} className={status === 'active' ? 'text-black' : 'text-gray-300'} />
        </div>
      </div>
    </div>
  );
};
