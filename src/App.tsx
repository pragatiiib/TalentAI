import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Target, 
  BrainCircuit, 
  ClipboardCheck, 
  TrendingUp, 
  ChevronRight, 
  Loader2,
  CheckCircle2,
  AlertCircle,
  Code2,
  User,
  Zap,
  BarChart3,
  Lightbulb,
  Building2,
  GraduationCap,
  ArrowRight,
  Upload,
  File,
  X,
  ShieldAlert,
  Camera,
  Mic,
  ShieldCheck,
  Lock,
  Mail,
  Key,
  Globe,
  Cpu,
  Shield
} from 'lucide-react';
import { TalentAIService } from './services/geminiService';
import { ResumeAnalysis, TestData, EvaluationReport, CareerInsights, ExplodedAnalysis, DeepScanResult } from './types';
import { cn } from './lib/utils';
import { ProctoringSystem } from './components/ProctoringSystem';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell
} from 'recharts';

// --- Components ---

const StepIndicator = ({ currentStep }: { currentStep: number }) => {
  const steps = [
    { id: 1, name: 'Resume', icon: FileText },
    { id: 2, name: 'Analysis', icon: BrainCircuit },
    { id: 3, name: 'Assessment', icon: ClipboardCheck },
    { id: 4, name: 'Insights', icon: TrendingUp },
  ];

  return (
    <div className="flex items-center justify-between w-full max-w-3xl mx-auto mb-12">
      {steps.map((step, idx) => (
        <React.Fragment key={step.id}>
          <div className="flex flex-col items-center gap-2">
            <div className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300",
              currentStep >= step.id ? "bg-black text-white" : "bg-gray-200 text-gray-400"
            )}>
              <step.icon size={18} />
            </div>
            <span className={cn(
              "text-xs font-medium uppercase tracking-wider",
              currentStep >= step.id ? "text-black" : "text-gray-400"
            )}>
              {step.name}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div className={cn(
              "flex-1 h-[2px] mx-4 mb-6",
              currentStep > step.id ? "bg-black" : "bg-gray-200"
            )} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

export default function App() {
  const [appState, setAppState] = useState<'landing' | 'login' | 'assessment'>('landing');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data State
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeBase64, setResumeBase64] = useState<{ data: string, mimeType: string } | null>(null);
  const [targetRole, setTargetRole] = useState('');
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [explodedAnalysis, setExplodedAnalysis] = useState<ExplodedAnalysis | null>(null);
  const [deepScanResult, setDeepScanResult] = useState<DeepScanResult | null>(null);
  const [showExploded, setShowExploded] = useState(false);
  const [showDeepScan, setShowDeepScan] = useState(false);
  const [testData, setTestData] = useState<TestData | null>(null);
  const [timeLeft, setTimeLeft] = useState(1800); // 30 minutes in seconds
  const [userAnswers, setUserAnswers] = useState<Record<string, any>>({});
  const [codeExecutionResults, setCodeExecutionResults] = useState<Record<string, any>>({});
  const [runningCode, setRunningCode] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationReport | null>(null);
  const [careerInsights, setCareerInsights] = useState<CareerInsights | null>(null);
  const [violations, setViolations] = useState<{ type: string; timestamp: string; description: string }[]>([]);

  // Security: Full Screen Enforcement
  const enterFullScreen = () => {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(() => {
        setError("Full screen mode is required for the test. Please enable it.");
      });
    }
  };

  useEffect(() => {
    if (step === 3) {
      enterFullScreen();

      const handleVisibilityChange = () => {
        if (document.hidden) {
          const violation = {
            type: 'Tab Switch',
            timestamp: new Date().toLocaleTimeString(),
            description: 'User switched tabs or minimized the window.'
          };
          setViolations(prev => [...prev, violation]);
          setError(`Security Alert: Tab switching detected! This will be reported.`);
        }
      };

      const handleBlur = () => {
        const violation = {
          type: 'Window Focus Lost',
          timestamp: new Date().toLocaleTimeString(),
          description: 'User clicked outside the test window.'
        };
        setViolations(prev => [...prev, violation]);
        setError(`Security Alert: Window focus lost!`);
      };

      const handleCopyPaste = (e: Event) => {
        e.preventDefault();
        const violation = {
          type: 'Copy/Paste Attempt',
          timestamp: new Date().toLocaleTimeString(),
          description: `User attempted to ${e.type}.`
        };
        setViolations(prev => [...prev, violation]);
        setError(`Security Alert: Copy/Paste is disabled during the test.`);
      };

      const handleContextMenu = (e: MouseEvent) => {
        e.preventDefault();
      };

      const handleFullScreenChange = () => {
        if (!document.fullscreenElement && step === 3) {
          const violation = {
            type: 'Exit Full Screen',
            timestamp: new Date().toLocaleTimeString(),
            description: 'User exited full screen mode.'
          };
          setViolations(prev => [...prev, violation]);
          setError(`Security Alert: Full screen mode is required! Please re-enable it.`);
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('blur', handleBlur);
      document.addEventListener('copy', handleCopyPaste);
      document.addEventListener('paste', handleCopyPaste);
      document.addEventListener('contextmenu', handleContextMenu);
      document.addEventListener('fullscreenchange', handleFullScreenChange);

      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleEvaluate(); // Auto-submit
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('blur', handleBlur);
        document.removeEventListener('copy', handleCopyPaste);
        document.removeEventListener('paste', handleCopyPaste);
        document.removeEventListener('contextmenu', handleContextMenu);
        document.removeEventListener('fullscreenchange', handleFullScreenChange);
      };
    }
  }, [step]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRunCode = async (questionId: string, problem: string, code: string) => {
    setRunningCode(questionId);
    try {
      const result = await TalentAIService.runCode(problem, code);
      setCodeExecutionResults(prev => ({ ...prev, [questionId]: result }));
    } catch (err) {
      setError("Code execution failed.");
    } finally {
      setRunningCode(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setResumeFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setResumeBase64({
          data: base64String,
          mimeType: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  };

  // Stage 1: Analyze Resume
  const handleAnalyze = async () => {
    if (!resumeBase64 || !targetRole) return;
    setLoading(true);
    setError(null);
    try {
      const result = await TalentAIService.analyzeResume(resumeBase64, targetRole);
      const candidateId = crypto.randomUUID();
      
      // Save to backend
      await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: candidateId,
          name: 'Candidate', 
          resume_text: '[FILE UPLOADED]', 
          target_role: targetRole,
          analysis_json: result
        })
      });

      setAnalysis(result);
      setStep(2);
    } catch (err) {
      setError("Failed to analyze resume. Please ensure it's a valid PDF or Image.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExplode = async () => {
    if (!resumeBase64) return;
    setLoading(true);
    try {
      const result = await TalentAIService.explodeResume(resumeBase64);
      setExplodedAnalysis(result);
      setShowExploded(true);
    } catch (err) {
      setError("Failed to explode resume analysis.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeepScan = async () => {
    if (!resumeBase64) return;
    setLoading(true);
    try {
      const result = await TalentAIService.deepScanResume(resumeBase64);
      setDeepScanResult(result);
      setShowDeepScan(true);
    } catch (err) {
      setError("Failed to perform deep scan.");
    } finally {
      setLoading(false);
    }
  };

  // Stage 2: Generate Test
  const handleGenerateTest = async () => {
    if (!analysis) return;
    setLoading(true);
    try {
      const result = await TalentAIService.generateTest(
        analysis, 
        targetRole, 
        analysis.candidate_level, 
        analysis.suggested_test_difficulty
      );
      
      const testId = crypto.randomUUID();
      // Save to backend (optional but good practice)
      await fetch('/api/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: testId,
          candidate_id: 'current-candidate', // Simplified for demo
          test_json: result
        })
      });

      setTestData(result);
      setStep(3);
    } catch (err) {
      setError("Failed to generate assessment. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Stage 3: Evaluate Performance
  const handleEvaluate = async () => {
    if (!analysis || !testData) return;
    setLoading(true);
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }

      const evalResult = await TalentAIService.evaluatePerformance(
        analysis, 
        testData, 
        { answers: userAnswers, violations: violations }
      );
      const insightsResult = await TalentAIService.getCareerInsights(analysis, evalResult);
      
      const resultId = crypto.randomUUID();
      await fetch('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: resultId,
          test_id: 'current-test',
          user_answers_json: userAnswers,
          evaluation_json: { ...evalResult, violations },
          insights_json: insightsResult
        })
      });

      setEvaluation({ ...evalResult, violations });
      setCareerInsights(insightsResult);
      setStep(4);
    } catch (err) {
      setError("Failed to evaluate performance. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] selection:bg-black selection:text-white">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setAppState('landing')}>
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <Zap className="text-white" size={18} />
            </div>
            <h1 className="font-serif text-xl font-bold tracking-tight">TalentAI</h1>
          </div>
          <div className="flex items-center gap-4">
            <button className="text-sm font-medium text-gray-500 hover:text-black transition-colors">Documentation</button>
            <div className="h-4 w-[1px] bg-gray-200" />
            {appState === 'landing' ? (
              <button 
                onClick={() => setAppState('login')}
                className="text-sm font-medium px-4 py-2 bg-black text-white rounded-full hover:bg-gray-800 transition-all"
              >
                Sign In
              </button>
            ) : (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                    <User size={14} className="text-gray-500" />
                  </div>
                  <span className="text-sm font-medium">Candidate</span>
                </div>
                <button 
                  onClick={() => {
                    setAppState('landing');
                    setStep(1);
                  }}
                  className="text-xs font-bold uppercase tracking-widest text-rose-500 hover:text-rose-600 transition-colors"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {/* LANDING PAGE */}
          {appState === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-24 py-12"
            >
              <div className="text-center space-y-8 max-w-4xl mx-auto">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="inline-block px-4 py-1.5 bg-zinc-100 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 mb-4"
                >
                  The Future of Technical Hiring
                </motion.div>
                <h1 className="text-7xl md:text-8xl font-serif font-bold tracking-tight leading-[0.9]">
                  Hire with <span className="italic text-zinc-400">Precision</span>, Not Guesswork.
                </h1>
                <p className="text-xl text-gray-500 max-w-2xl mx-auto leading-relaxed">
                  TalentAI uses advanced multimodal reasoning to analyze resumes, verify claims, and generate personalized assessments that truly test a candidate's DNA.
                </p>
                <div className="flex items-center justify-center gap-4 pt-4">
                  <button 
                    onClick={() => setAppState('login')}
                    className="px-8 py-4 bg-black text-white rounded-2xl font-bold text-lg hover:bg-gray-800 transition-all shadow-2xl flex items-center gap-2"
                  >
                    Get Started <ArrowRight size={20} />
                  </button>
                  <button className="px-8 py-4 bg-white border border-gray-200 text-black rounded-2xl font-bold text-lg hover:bg-gray-50 transition-all">
                    View Demo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  { icon: BrainCircuit, title: "Deep Analysis", desc: "Our AI goes beyond keywords, understanding the context and complexity of every project." },
                  { icon: ShieldCheck, title: "AI Proctoring", desc: "Live camera and microphone monitoring with real-time violation detection." },
                  { icon: TrendingUp, title: "Career Insights", desc: "Comprehensive reports on market competitiveness and growth trajectories." }
                ].map((feature, i) => (
                  <div key={i} className="p-8 bg-white border border-gray-100 rounded-[32px] shadow-sm hover:shadow-md transition-all">
                    <div className="w-12 h-12 bg-zinc-100 rounded-2xl flex items-center justify-center mb-6">
                      <feature.icon size={24} className="text-black" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{feature.desc}</p>
                  </div>
                ))}
              </div>

              <div className="p-12 bg-zinc-900 rounded-[48px] text-white overflow-hidden relative">
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                  <div className="space-y-6">
                    <h2 className="text-4xl font-serif font-bold leading-tight">Line-by-Line Deep Scan Technology</h2>
                    <p className="text-zinc-400 leading-relaxed">
                      Our proprietary scanning engine validates every single claim on a resume, assigning authenticity scores and extracting hidden technical signals that traditional tools miss.
                    </p>
                    <ul className="space-y-4">
                      {['Multimodal Document Processing', 'Real-time Behavioral Analysis', 'Personalized Question Generation'].map((item, i) => (
                        <li key={i} className="flex items-center gap-3 text-sm font-medium">
                          <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center">
                            <CheckCircle2 size={12} className="text-white" />
                          </div>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-white/5 backdrop-blur-3xl rounded-3xl p-8 border border-white/10">
                    <div className="space-y-4">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-12 bg-white/5 rounded-xl animate-pulse" style={{ width: `${100 - (i * 15)}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/20 blur-[120px] rounded-full -mr-48 -mt-48" />
              </div>
            </motion.div>
          )}

          {/* LOGIN PAGE */}
          {appState === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-md mx-auto py-24"
            >
              <div className="bg-white p-10 rounded-[40px] border border-gray-100 shadow-2xl space-y-8">
                <div className="text-center space-y-2">
                  <button 
                    onClick={() => setAppState('landing')}
                    className="absolute top-8 left-8 text-gray-400 hover:text-black transition-colors"
                  >
                    <ArrowRight className="rotate-180" size={20} />
                  </button>
                  <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Lock className="text-white" size={32} />
                  </div>
                  <h2 className="text-3xl font-serif font-bold">Welcome Back</h2>
                  <p className="text-gray-400 text-sm">Sign in to access your assessment portal.</p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input 
                        type="email"
                        placeholder="name@company.com"
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-black focus:ring-1 focus:ring-black outline-none transition-all"
                        defaultValue="candidate@example.com"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Password</label>
                    <div className="relative">
                      <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input 
                        type="password"
                        placeholder="••••••••"
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-black focus:ring-1 focus:ring-black outline-none transition-all"
                        defaultValue="password123"
                      />
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => setAppState('assessment')}
                  className="w-full py-4 bg-black text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-800 transition-all shadow-lg"
                >
                  Sign In <ArrowRight size={20} />
                </button>

                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-100"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-400">Or continue with</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button className="flex items-center justify-center gap-2 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all text-sm font-medium">
                    <Globe size={16} /> Google
                  </button>
                  <button className="flex items-center justify-center gap-2 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all text-sm font-medium">
                    <Cpu size={16} /> GitHub
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ASSESSMENT FLOW */}
          {appState === 'assessment' && (
            <div className="space-y-8">
              <StepIndicator currentStep={step} />
              
              <AnimatePresence mode="wait">
                {/* STEP 1: RESUME INPUT */}
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="max-w-3xl mx-auto"
                  >
              <div className="mb-8">
                <h2 className="text-4xl font-serif font-bold mb-2">Start Your Assessment</h2>
                <p className="text-gray-500">Paste your resume and target role to generate a personalized evaluation.</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Target Role</label>
                  <input 
                    type="text"
                    placeholder="e.g. Senior Full Stack Engineer"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-black focus:ring-1 focus:ring-black outline-none transition-all"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Upload Resume (PDF or Image)</label>
                  {!resumeFile ? (
                    <div className="relative group">
                      <input 
                        type="file"
                        accept=".pdf,image/*"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className="w-full h-64 border-2 border-dashed border-gray-200 rounded-3xl flex flex-col items-center justify-center gap-4 group-hover:border-black group-hover:bg-gray-50 transition-all">
                        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-black group-hover:text-white transition-all">
                          <Upload size={32} />
                        </div>
                        <div className="text-center">
                          <p className="font-bold">Click to upload or drag and drop</p>
                          <p className="text-sm text-gray-400">PDF, PNG, or JPG (max 10MB)</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full p-6 bg-white border border-gray-200 rounded-3xl flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                          <File size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-sm truncate max-w-[200px]">{resumeFile.name}</p>
                          <p className="text-xs text-gray-400">{(resumeFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => { setResumeFile(null); setResumeBase64(null); }}
                        className="p-2 hover:bg-rose-50 text-rose-500 rounded-full transition-all"
                      >
                        <X size={20} />
                      </button>
                    </div>
                  )}
                </div>

                <button 
                  onClick={handleAnalyze}
                  disabled={loading || !resumeBase64 || !targetRole}
                  className="w-full py-4 bg-black text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <ChevronRight size={20} />}
                  Analyze Resume
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: ANALYSIS VIEW */}
          {step === 2 && analysis && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="max-w-5xl mx-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-3xl font-serif font-bold">Analysis Summary</h2>
                <div className="flex gap-3">
                  <button 
                    onClick={handleDeepScan}
                    disabled={loading}
                    className="px-4 py-2 bg-black text-white rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-all disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="animate-spin" size={14} /> : <FileText size={14} />} 
                    Deep Scan
                  </button>
                  <button 
                    onClick={handleExplode}
                    disabled={loading}
                    className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-black rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-all disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="animate-spin" size={14} /> : <Zap size={14} className="text-orange-500" />} 
                    Explode Analysis
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Column: Profile Summary */}
                <div className="md:col-span-1 space-y-6">
                  <div className="p-6 bg-white rounded-3xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                        <User size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">Candidate Profile</h3>
                        <p className="text-xs text-gray-400 uppercase tracking-wider">{analysis.candidate_level}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="flex justify-between items-center py-2 border-b border-gray-50">
                        <span className="text-sm text-gray-500">Experience</span>
                        <span className="text-sm font-bold">{analysis.years_of_experience} Years</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-50">
                        <span className="text-sm text-gray-500">Role Category</span>
                        <span className={cn(
                          "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full",
                          analysis.role_category === 'tech' ? "bg-indigo-100 text-indigo-600" : "bg-amber-100 text-amber-600"
                        )}>
                          {analysis.role_category}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-50">
                        <span className="text-sm text-gray-500">Difficulty</span>
                        <span className="text-sm font-bold text-orange-500">{analysis.suggested_test_difficulty}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-black text-white rounded-3xl shadow-xl">
                    <h4 className="text-sm font-bold uppercase tracking-widest mb-4 opacity-60">Recommended Focus</h4>
                    <ul className="space-y-3">
                      {analysis.recommended_focus_areas.map((area, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 size={16} className="text-emerald-400 mt-0.5 shrink-0" />
                          {area}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* System Check */}
                  <div className="p-6 bg-zinc-50 border border-zinc-200 rounded-3xl">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-4">System Readiness</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm">
                          <Camera size={14} />
                          <span>Camera Access</span>
                        </div>
                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm">
                          <Mic size={14} />
                          <span>Microphone Access</span>
                        </div>
                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm">
                          <ShieldCheck size={14} />
                          <span>AI Proctoring</span>
                        </div>
                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                      </div>
                    </div>
                    <p className="mt-4 text-[10px] text-zinc-400 leading-tight">
                      Permissions will be requested when you start the assessment. Ensure you are in a quiet, well-lit environment.
                    </p>
                    <button 
                      onClick={() => navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then(s => s.getTracks().forEach(t => t.stop()))}
                      className="mt-4 w-full py-2 border border-zinc-200 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-100 transition-all"
                    >
                      Verify Camera & Mic
                    </button>
                  </div>
                </div>

                {/* Right Column: Skills & Gaps */}
                <div className="md:col-span-2 space-y-8">
                  <div className="p-8 bg-white rounded-3xl border border-gray-100 shadow-sm">
                    <h3 className="text-2xl font-serif font-bold mb-6">Technical Landscape</h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Programming</h4>
                        <div className="flex flex-wrap gap-2">
                          {analysis.technical_skills.programming.map(s => (
                            <span key={s} className="px-3 py-1 bg-gray-100 rounded-full text-xs font-medium">{s}</span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Frameworks</h4>
                        <div className="flex flex-wrap gap-2">
                          {analysis.technical_skills.frameworks.map(s => (
                            <span key={s} className="px-3 py-1 bg-gray-100 rounded-full text-xs font-medium">{s}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl">
                    <h4 className="text-emerald-800 font-bold mb-3 flex items-center gap-2">
                      <TrendingUp size={18} /> Strong Areas
                    </h4>
                    <ul className="space-y-2">
                      {analysis.strong_areas.map((area, i) => (
                        <li key={i} className="text-sm text-emerald-700 flex items-center gap-2">
                          <div className="w-1 h-1 bg-emerald-400 rounded-full" /> {area}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button 
                    onClick={handleGenerateTest}
                    disabled={loading}
                    className="w-full py-4 bg-black text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-gray-800 transition-all shadow-lg"
                  >
                    {loading ? <Loader2 className="animate-spin" size={20} /> : <Zap size={20} />}
                    Generate Personalized Assessment
                  </button>
                </div>
              </div>

              {/* Exploded View Modal */}
              <AnimatePresence>
                {showExploded && explodedAnalysis && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md"
                  >
                    <motion.div 
                      initial={{ scale: 0.9, y: 20 }}
                      animate={{ scale: 1, y: 0 }}
                      exit={{ scale: 0.9, y: 20 }}
                      className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[40px] shadow-2xl p-10 relative"
                    >
                      <button 
                        onClick={() => setShowExploded(false)}
                        className="absolute top-8 right-8 w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-all"
                      >
                        ✕
                      </button>

                      <div className="mb-10">
                        <div className="flex items-center gap-3 mb-2">
                          <Zap size={24} className="text-orange-500" />
                          <h3 className="text-3xl font-serif font-bold">Exploded View</h3>
                        </div>
                        <p className="text-gray-500">Granular breakdown of your professional DNA.</p>
                      </div>

                      <div className="space-y-12">
                        {/* Project Deep Dives */}
                        <section>
                          <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400 mb-6">Project Deep Dives</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {explodedAnalysis.project_deep_dives.map((proj, i) => (
                              <div key={i} className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                                <div className="flex justify-between items-start mb-4">
                                  <h5 className="font-bold text-lg">{proj.project_name}</h5>
                                  <span className="px-2 py-1 bg-black text-white rounded text-[10px] font-bold">SCORE: {proj.complexity_score}</span>
                                </div>
                                <div className="flex flex-wrap gap-2 mb-4">
                                  {proj.tech_stack.map(t => (
                                    <span key={t} className="text-[10px] bg-white px-2 py-1 rounded border border-gray-100">{t}</span>
                                  ))}
                                </div>
                                <ul className="space-y-2">
                                  {proj.key_achievements.map((ach, j) => (
                                    <li key={j} className="text-xs text-gray-600 flex gap-2">
                                      <div className="w-1 h-1 bg-black rounded-full mt-1.5 shrink-0" /> {ach}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        </section>

                        {/* Skill Matrix */}
                        <section>
                          <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400 mb-6">Skill Proficiency Matrix</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {explodedAnalysis.skill_proficiency_matrix.map((item, i) => (
                              <div key={i} className="p-4 border border-gray-100 rounded-2xl">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="font-bold text-sm">{item.skill}</span>
                                  <span className="text-xs font-mono font-bold text-orange-500">{item.level}/10</span>
                                </div>
                                <p className="text-[10px] text-gray-400 uppercase tracking-wider">{item.context}</p>
                              </div>
                            ))}
                          </div>
                        </section>

                        {/* Trajectory & Education */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="p-8 bg-black text-white rounded-3xl">
                            <h4 className="text-xs font-bold uppercase tracking-widest opacity-50 mb-4">Career Trajectory</h4>
                            <p className="text-sm leading-relaxed">{explodedAnalysis.career_trajectory_analysis}</p>
                          </div>
                          <div className="p-8 bg-emerald-50 rounded-3xl border border-emerald-100">
                            <h4 className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-4">Education Impact</h4>
                            <p className="text-2xl font-serif font-bold text-emerald-900 mb-2">{explodedAnalysis.education_impact_score}/10</p>
                            <p className="text-xs text-emerald-700">Calculated based on institution prestige and relevance.</p>
                          </div>
                        </div>

                        {/* Entities */}
                        <section className="pb-6">
                          <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400 mb-6">Notable Entities</h4>
                          <div className="grid grid-cols-3 gap-8">
                            <div>
                              <p className="text-[10px] font-bold uppercase text-gray-400 mb-3">Companies</p>
                              <div className="space-y-1">
                                {explodedAnalysis.notable_entities.companies.map(c => <p key={c} className="text-sm font-medium">{c}</p>)}
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] font-bold uppercase text-gray-400 mb-3">Institutions</p>
                              <div className="space-y-1">
                                {explodedAnalysis.notable_entities.institutions.map(c => <p key={c} className="text-sm font-medium">{c}</p>)}
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] font-bold uppercase text-gray-400 mb-3">Certifications</p>
                              <div className="space-y-1">
                                {explodedAnalysis.notable_entities.certifications.map(c => <p key={c} className="text-sm font-medium">{c}</p>)}
                              </div>
                            </div>
                          </div>
                        </section>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Deep Scan View Modal */}
              <AnimatePresence>
                {showDeepScan && deepScanResult && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md"
                  >
                    <motion.div 
                      initial={{ scale: 0.9, y: 20 }}
                      animate={{ scale: 1, y: 0 }}
                      exit={{ scale: 0.9, y: 20 }}
                      className="bg-white w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-[40px] shadow-2xl p-10 relative"
                    >
                      <button 
                        onClick={() => setShowDeepScan(false)}
                        className="absolute top-8 right-8 w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-all"
                      >
                        ✕
                      </button>

                      <div className="mb-10 flex justify-between items-end">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <FileText size={24} className="text-black" />
                            <h3 className="text-3xl font-serif font-bold">Line-by-Line Deep Scan</h3>
                          </div>
                          <p className="text-gray-500">AI-powered verification of every professional claim.</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1">Authenticity Score</p>
                          <p className="text-4xl font-serif font-bold text-emerald-600">{deepScanResult.overall_authenticity_score}%</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {deepScanResult.scanned_lines.map((line, i) => (
                          <div key={i} className="group flex items-start gap-6 p-4 hover:bg-gray-50 rounded-2xl transition-all border border-transparent hover:border-gray-100">
                            <div className="w-12 text-xs font-mono text-gray-300 pt-1">
                              {String(i + 1).padStart(3, '0')}
                            </div>
                            <div className="flex-1 space-y-1">
                              <p className="text-sm font-medium text-gray-900">{line.line_text}</p>
                              <div className="flex items-center gap-3">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{line.category}</span>
                                <div className="w-1 h-1 bg-gray-200 rounded-full" />
                                <p className="text-[10px] text-gray-500 italic">{line.insight}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div 
                                  className={cn(
                                    "h-full rounded-full transition-all duration-1000",
                                    parseInt(line.validation_score) > 7 ? "bg-emerald-500" : 
                                    parseInt(line.validation_score) > 4 ? "bg-orange-500" : "bg-rose-500"
                                  )}
                                  style={{ width: `${parseInt(line.validation_score) * 10}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-bold w-8">{line.validation_score}/10</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-12 pt-8 border-t border-gray-100">
                        <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Detected Keywords</h4>
                        <div className="flex flex-wrap gap-2">
                          {deepScanResult.detected_keywords.map(kw => (
                            <span key={kw} className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-bold uppercase tracking-wider">{kw}</span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* STEP 3: TEST INTERFACE */}
          {step === 3 && testData && (
            <motion.div
              key="step3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-w-4xl mx-auto"
            >
              <ProctoringSystem 
                isActive={step === 3} 
                onViolation={(msg) => setError(`AI Proctoring Alert: ${msg}`)} 
              />
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-3xl font-serif font-bold">{testData.test_title}</h2>
                  <p className="text-gray-500">25 Questions • 30 Minutes • {analysis?.suggested_test_difficulty} Difficulty</p>
                </div>
                <div className={cn(
                  "px-6 py-3 rounded-full font-mono text-lg font-bold shadow-lg transition-all",
                  timeLeft < 300 ? "bg-rose-500 text-white animate-pulse" : "bg-black text-white"
                )}>
                  {formatTime(timeLeft)}
                </div>
              </div>

              <div className="space-y-12">
                {testData.sections.map((section, sIdx) => (
                  <div key={sIdx} className="space-y-6">
                    <div className="flex items-center gap-4">
                      <h3 className="text-lg font-bold uppercase tracking-widest text-gray-400">{section.section_name}</h3>
                      <div className="flex-1 h-[1px] bg-gray-200" />
                    </div>

                    <div className="space-y-8">
                      {section.questions.map((q, qIdx) => (
                        <div key={q.question_id} className="p-8 bg-white rounded-3xl border border-gray-100 shadow-sm">
                          <div className="flex items-start gap-4 mb-6">
                            <span className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold shrink-0">
                              {qIdx + 1}
                            </span>
                            <div className="space-y-4 w-full">
                              {section.section_name === 'DSA' ? (
                                <div className="space-y-4">
                                  <h4 className="font-bold text-lg">Coding Problem</h4>
                                  <div className="p-4 bg-gray-50 rounded-xl font-mono text-sm whitespace-pre-wrap">
                                    {q.problem_statement}
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <p className="text-xs font-bold uppercase text-gray-400">Sample Input</p>
                                      <pre className="p-3 bg-gray-100 rounded-lg text-xs">{q.sample_input}</pre>
                                    </div>
                                    <div className="space-y-2">
                                      <p className="text-xs font-bold uppercase text-gray-400">Sample Output</p>
                                      <pre className="p-3 bg-gray-100 rounded-lg text-xs">{q.sample_output}</pre>
                                    </div>
                                  </div>
                                  
                                  <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                      <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400">Code Editor</h4>
                                      <button 
                                        onClick={() => handleRunCode(q.question_id, q.problem_statement || '', userAnswers[q.question_id] || '')}
                                        disabled={runningCode === q.question_id}
                                        className="px-4 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-emerald-600 transition-all disabled:opacity-50"
                                      >
                                        {runningCode === q.question_id ? <Loader2 className="animate-spin" size={12} /> : <Zap size={12} />}
                                        Run Code
                                      </button>
                                    </div>
                                    
                                    <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900">
                                      <textarea
                                        value={userAnswers[q.question_id] || ''}
                                        onChange={e => setUserAnswers(prev => ({ ...prev, [q.question_id]: e.target.value }))}
                                        placeholder="// Write your code here..."
                                        spellCheck={false}
                                        className="w-full min-h-[250px] p-6 bg-transparent text-zinc-100 font-mono text-sm outline-none resize-none leading-relaxed"
                                        style={{
                                          fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                                        }}
                                      />
                                    </div>

                                    {codeExecutionResults[q.question_id] && (
                                      <div className={cn(
                                        "p-4 rounded-xl font-mono text-xs space-y-2",
                                        codeExecutionResults[q.question_id].status === 'success' ? "bg-emerald-900/20 border border-emerald-500/30 text-emerald-400" : "bg-rose-900/20 border border-rose-500/30 text-rose-400"
                                      )}>
                                        <div className="flex justify-between items-center border-b border-white/10 pb-2 mb-2">
                                          <span className="font-bold uppercase tracking-widest">Terminal Output</span>
                                          <div className="flex gap-3">
                                            <span>{codeExecutionResults[q.question_id].execution_time}</span>
                                            <span>{codeExecutionResults[q.question_id].memory_usage}</span>
                                          </div>
                                        </div>
                                        <pre className="whitespace-pre-wrap">{codeExecutionResults[q.question_id].output}</pre>
                                        {codeExecutionResults[q.question_id].status === 'success' && (
                                          <div className="pt-2 mt-2 border-t border-white/10 flex items-center gap-2">
                                            <CheckCircle2 size={12} />
                                            <span>Passed {codeExecutionResults[q.question_id].passed_test_cases}/{codeExecutionResults[q.question_id].total_test_cases} test cases</span>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <p className="text-lg font-medium">{q.question}</p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {q.options?.map((opt, oIdx) => (
                                      <button 
                                        key={oIdx}
                                        onClick={() => setUserAnswers(prev => ({ ...prev, [q.question_id]: opt }))}
                                        className={cn(
                                          "p-4 rounded-xl border text-left text-sm transition-all",
                                          userAnswers[q.question_id] === opt 
                                            ? "bg-black text-white border-black" 
                                            : "bg-white border-gray-200 hover:border-gray-400"
                                        )}
                                      >
                                        {opt}
                                      </button>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-12 p-8 bg-white rounded-3xl border border-gray-100 text-center">
                <p className="text-gray-500 mb-6">Review your answers carefully before submitting.</p>
                <button 
                  onClick={handleEvaluate}
                  disabled={loading}
                  className="px-12 py-4 bg-black text-white rounded-2xl font-bold hover:bg-gray-800 transition-all shadow-xl flex items-center gap-2 mx-auto"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <ClipboardCheck size={20} />}
                  Submit Assessment
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 4: RESULTS & INSIGHTS */}
          {step === 4 && evaluation && careerInsights && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-6xl mx-auto space-y-12"
            >
              {/* Hero Score Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 p-10 bg-white rounded-[40px] border border-gray-100 shadow-sm flex flex-col md:flex-row items-center gap-12">
                  <div className="relative w-48 h-48 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-gray-100" />
                      <circle 
                        cx="96" 
                        cy="96" 
                        r="88" 
                        stroke="currentColor" 
                        strokeWidth="12" 
                        fill="transparent" 
                        strokeDasharray={552}
                        strokeDashoffset={552 - (552 * parseInt(evaluation.overall_score_percentage)) / 100}
                        className="text-black transition-all duration-1000"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-5xl font-serif font-bold">{evaluation.overall_score_percentage}%</span>
                      <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Overall</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-6">
                    <div>
                      <h2 className="text-3xl font-serif font-bold mb-2">Performance Report</h2>
                      <p className="text-gray-500">Based on your assessment for {targetRole}.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-emerald-50 rounded-2xl">
                        <p className="text-xs font-bold text-emerald-600 uppercase mb-1">Hiring Prob.</p>
                        <p className="text-2xl font-bold text-emerald-900">{evaluation.hiring_probability_percentage}%</p>
                      </div>
                      <div className="p-4 bg-indigo-50 rounded-2xl">
                        <p className="text-xs font-bold text-indigo-600 uppercase mb-1">Role Readiness</p>
                        <p className="text-2xl font-bold text-indigo-900">{evaluation.role_readiness_score}/100</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-8 bg-black text-white rounded-[40px] shadow-2xl flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-widest opacity-60 mb-6">Market Competitiveness</h3>
                    <p className="text-4xl font-serif font-bold mb-4">{careerInsights.market_competitiveness_level}</p>
                    <p className="text-sm opacity-80">Expected Salary Range:</p>
                    <p className="text-xl font-bold text-emerald-400">{careerInsights.expected_salary_range}</p>
                  </div>
                  <div className="mt-8 pt-8 border-t border-white/10">
                    <button className="w-full py-4 bg-white text-black rounded-2xl font-bold hover:bg-gray-100 transition-all flex items-center justify-center gap-2">
                      Download Full PDF <FileText size={18} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Violations Section */}
              {evaluation.violations && evaluation.violations.length > 0 && (
                <div className="p-8 bg-rose-50 border border-rose-100 rounded-[40px]">
                  <h3 className="text-xl font-serif font-bold text-rose-900 mb-6 flex items-center gap-2">
                    <ShieldAlert size={24} /> Security Violations Detected
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {evaluation.violations.map((v, i) => (
                      <div key={i} className="p-4 bg-white rounded-2xl border border-rose-100 shadow-sm">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold uppercase tracking-widest text-rose-600">{v.type}</span>
                          <span className="text-[10px] text-gray-400">{v.timestamp}</span>
                        </div>
                        <p className="text-sm text-gray-700">{v.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Analytics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {/* Section Scores Radar */}
                <div className="p-8 bg-white rounded-3xl border border-gray-100 shadow-sm">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <BarChart3 size={20} /> Skill Breakdown
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={[
                        { subject: 'Logical', A: parseInt(evaluation.section_scores.logical) },
                        { subject: 'Quant', A: parseInt(evaluation.section_scores.quantitative) },
                        { subject: 'Verbal', A: parseInt(evaluation.section_scores.verbal) },
                        { subject: 'Personality', A: parseInt(evaluation.section_scores.personality) },
                        { subject: 'DSA', A: parseInt(evaluation.section_scores.dsa) },
                        { subject: 'Role', A: parseInt(evaluation.section_scores.role_based) },
                      ]}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="subject" fontSize={10} />
                        <Radar name="Score" dataKey="A" stroke="#000" fill="#000" fillOpacity={0.1} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Personality & DSA Analysis */}
                <div className="p-8 bg-white rounded-3xl border border-gray-100 shadow-sm space-y-6">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-3">Personality Analysis</h3>
                    <p className="text-sm text-gray-600 leading-relaxed italic">"{evaluation.personality_analysis}"</p>
                  </div>
                  <div className="pt-6 border-t border-gray-50">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-3">DSA Logic Quality</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">{evaluation.dsa_analysis}</p>
                  </div>
                </div>

                {/* Skill Gaps & Recommendations */}
                <div className="p-8 bg-zinc-900 text-white rounded-3xl shadow-xl space-y-8">
                  <div>
                    <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                      <AlertCircle size={20} className="text-rose-400" /> Identified Skill Gaps
                    </h3>
                    <div className="space-y-3">
                      {analysis.weak_or_missing_areas_for_target_role.map((gap, i) => (
                        <div key={i} className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center gap-3">
                          <div className="w-1.5 h-1.5 bg-rose-400 rounded-full" />
                          <p className="text-sm font-medium">{gap}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                      <Lightbulb size={20} className="text-yellow-400" /> AI Recommendations
                    </h3>
                    <div className="space-y-4">
                      {careerInsights.top_3_skill_gaps.map((gap, i) => (
                        <div key={i} className="p-3 bg-white/5 rounded-xl border border-white/10">
                          <p className="text-sm font-medium">{gap}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8">
                    <h4 className="text-xs font-bold uppercase tracking-widest opacity-40 mb-4">Recommended Projects</h4>
                    <ul className="space-y-2">
                      {careerInsights.project_recommendations.map((proj, i) => (
                        <li key={i} className="text-xs flex items-center gap-2 opacity-80">
                          <div className="w-1 h-1 bg-emerald-400 rounded-full" /> {proj}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Career Strategy */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="p-10 bg-white rounded-[40px] border border-gray-100 shadow-sm">
                  <h3 className="text-2xl font-serif font-bold mb-8 flex items-center gap-3">
                    <Building2 size={24} /> Target Companies
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {careerInsights.suggested_companies.map((company, i) => (
                      <div key={i} className="px-6 py-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-3">
                        <div className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center font-bold text-xs">
                          {company[0]}
                        </div>
                        <span className="font-bold">{company}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-10 bg-white rounded-[40px] border border-gray-100 shadow-sm">
                  <h3 className="text-2xl font-serif font-bold mb-8 flex items-center gap-3">
                    <GraduationCap size={24} /> 30-Day Improvement Plan
                  </h3>
                  <div className="space-y-4">
                    {evaluation.improvement_plan_30_days.map((step, i) => (
                      <div key={i} className="flex gap-4">
                        <span className="text-xl font-serif font-bold text-gray-200">0{i+1}</span>
                        <p className="text-sm text-gray-600 leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer Action */}
              <div className="text-center py-12">
                <button 
                  onClick={() => window.location.reload()}
                  className="px-8 py-3 bg-gray-100 text-black rounded-full font-bold hover:bg-gray-200 transition-all flex items-center gap-2 mx-auto"
                >
                  Start New Assessment <ArrowRight size={18} />
                </button>
              </div>
            </motion.div>
          )}
              </AnimatePresence>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Global Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-xl z-[200] flex flex-col items-center justify-center gap-8">
          <div className="relative w-64 h-1 bg-gray-100 rounded-full overflow-hidden">
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
              className="absolute inset-0 bg-black"
            />
          </div>
          <div className="flex flex-col items-center gap-2">
            <p className="font-serif text-2xl font-bold tracking-tight">AI Deep Scanning...</p>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-gray-400 animate-pulse">Analyzing every word & pixel</p>
          </div>
          
          <div className="flex gap-4">
            <div className="w-2 h-2 bg-black rounded-full animate-bounce [animation-delay:-0.3s]" />
            <div className="w-2 h-2 bg-black rounded-full animate-bounce [animation-delay:-0.15s]" />
            <div className="w-2 h-2 bg-black rounded-full animate-bounce" />
          </div>
        </div>
      )}

      {/* Error Toast */}
      {error && (
        <div className="fixed bottom-8 right-8 bg-rose-600 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-4">
          <AlertCircle size={20} />
          <p className="text-sm font-bold">{error}</p>
          <button onClick={() => setError(null)} className="ml-4 opacity-60 hover:opacity-100">✕</button>
        </div>
      )}
    </div>
  );
}
