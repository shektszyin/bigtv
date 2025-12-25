
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  GameScreen, 
  GameSettings, 
  Team, 
  RoundResult, 
  Word,
  WordPack 
} from './types';
import { DEFAULT_WORD_PACKS, I18N } from './constants';
import { 
  Trophy, 
  Play, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Check, 
  X, 
  RotateCcw,
  Users,
  Clock,
  Globe,
  LogOut,
  Sparkles,
  Zap,
  Star,
  Smartphone
} from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const App: React.FC = () => {
  const [screen, setScreen] = useState<GameScreen>(GameScreen.Home);
  const [settings, setSettings] = useState<GameSettings>({
    teamCount: 2,
    roundsPerTeam: 3,
    secondsPerRound: 60,
    difficulty: 'Medium',
    selectedPacks: ['general'],
    language: 'zh',
    vibration: true
  });
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [currentTeamIndex, setCurrentTeamIndex] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [gameDeck, setGameDeck] = useState<Word[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [timer, setTimer] = useState(60);
  const [countdown, setCountdown] = useState(3);
  const [roundResults, setRoundResults] = useState<RoundResult[]>([]);
  const [currentRoundCorrect, setCurrentRoundCorrect] = useState<Word[]>([]);
  const [currentRoundSkipped, setCurrentRoundSkipped] = useState<Word[]>([]);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [isMotionActive, setIsMotionActive] = useState(false);

  const currentWordIndexRef = useRef(0);
  const isCooldownRef = useRef(false);

  const t = I18N[settings.language];

  const shuffle = <T,>(array: T[]): T[] => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const generateAIWords = async (themes: string[]) => {
    try {
      const prompt = `Generate 30 unique and challenging charades words for themes: ${themes.join(', ')}. Difficulty: ${settings.difficulty}. Output a JSON array of objects with "en" and "zh" strings. Keep it fun and interactive.`;
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                en: { type: Type.STRING },
                zh: { type: Type.STRING }
              },
              required: ["en", "zh"]
            }
          }
        }
      });
      return JSON.parse(response.text || "[]") as Word[];
    } catch (e) {
      console.error("AI Error:", e);
      return [];
    }
  };

  const fetchAndStart = async () => {
    setScreen(GameScreen.LoadingAI);
    let baseWords = DEFAULT_WORD_PACKS
      .filter(p => settings.selectedPacks.includes(p.id))
      .flatMap(p => p.words);

    if (settings.selectedPacks.includes('magic')) {
      const aiWords = await generateAIWords(settings.selectedPacks.filter(id => id !== 'magic'));
      baseWords = [...baseWords, ...aiWords];
    }

    if (baseWords.length === 0) baseWords = DEFAULT_WORD_PACKS[0].words;
    setGameDeck(shuffle(baseWords));
    setScreen(GameScreen.PrepareRound);
  };

  const initGame = async (custom: boolean) => {
    const initialTeams: Team[] = Array.from({ length: settings.teamCount }, (_, i) => ({
      id: i,
      name: `${t.team} ${i + 1}`,
      score: 0
    }));
    setTeams(initialTeams);
    setCurrentTeamIndex(0);
    setCurrentRound(1);
    setRoundResults([]);
    if (custom) setScreen(GameScreen.Setup);
    else await fetchAndStart();
  };

  const triggerHaptic = useCallback(() => {
    if (settings.vibration && window.navigator.vibrate) {
      window.navigator.vibrate(50);
    }
  }, [settings.vibration]);

  const finishRound = useCallback(() => {
    const score = currentRoundCorrect.length;
    setTeams(prev => prev.map((team, idx) => 
      idx === currentTeamIndex ? { ...team, score: team.score + score } : team
    ));
    setRoundResults(prev => [...prev, {
      teamId: teams[currentTeamIndex].id,
      roundNumber: currentRound,
      correctWords: currentRoundCorrect,
      skippedWords: currentRoundSkipped,
      score: score
    }]);
    setScreen(GameScreen.RoundSummary);
    setIsMotionActive(false);
  }, [currentRoundCorrect, currentRoundSkipped, currentTeamIndex, currentRound, teams]);

  const nextWord = useCallback((correct: boolean) => {
    if (isCooldownRef.current) return;
    isCooldownRef.current = true;
    setTimeout(() => { isCooldownRef.current = false; }, 800);

    const word = gameDeck[currentWordIndexRef.current];
    if (correct) {
      setCurrentRoundCorrect(prev => [...prev, word]);
      triggerHaptic();
    } else {
      setCurrentRoundSkipped(prev => [...prev, word]);
    }
    
    if (currentWordIndexRef.current + 1 >= gameDeck.length) {
      setGameDeck(shuffle(gameDeck));
      currentWordIndexRef.current = 0;
      setCurrentWordIndex(0);
    } else {
      currentWordIndexRef.current += 1;
      setCurrentWordIndex(currentWordIndexRef.current);
    }
  }, [gameDeck, triggerHaptic]);

  useEffect(() => {
    if (screen !== GameScreen.ActiveGame) return;
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (isCooldownRef.current) return;
      const { beta } = event;
      if (beta === null) return;
      const TILT_THRESHOLD = 35; 
      if (beta < (90 - TILT_THRESHOLD)) nextWord(true);
      else if (beta > (90 + TILT_THRESHOLD)) nextWord(false);
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [screen, nextWord]);

  useEffect(() => {
    let interval: any;
    if (screen === GameScreen.Countdown) {
      interval = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            setScreen(GameScreen.ActiveGame);
            setTimer(settings.secondsPerRound);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [screen, settings.secondsPerRound]);

  useEffect(() => {
    let interval: any;
    if (screen === GameScreen.ActiveGame && !showExitDialog) {
      interval = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            finishRound();
            return 0;
          }
          if (prev <= 6) triggerHaptic();
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [screen, finishRound, triggerHaptic, showExitDialog]);

  const requestMotionPermission = async () => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permission = await (DeviceOrientationEvent as any).requestPermission();
        if (permission === 'granted') setIsMotionActive(true);
      } catch (e) { console.error(e); }
    } else {
      setIsMotionActive(true);
    }
    currentWordIndexRef.current = 0;
    setCurrentWordIndex(0);
    setCountdown(3); 
    setScreen(GameScreen.Countdown);
  };

  const togglePack = (packId: string) => {
    setSettings(s => ({
      ...s,
      selectedPacks: s.selectedPacks.includes(packId)
        ? (s.selectedPacks.length > 1 ? s.selectedPacks.filter(id => id !== packId) : s.selectedPacks)
        : [...s.selectedPacks, packId]
    }));
  };

  // --- Components ---
  const Home = () => (
    <div className="min-h-screen relative flex flex-col overflow-hidden bg-[#F1F5F9]">
      <div className="absolute top-[-20%] left-[-20%] w-[140%] h-[140%] bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.15),transparent_40%),radial-gradient(circle_at_80%_20%,rgba(244,63,94,0.1),transparent_40%),radial-gradient(circle_at_50%_80%,rgba(245,158,11,0.1),transparent_50%)] -z-10 animate-pulse"></div>
      
      <div className="flex-1 flex flex-col pt-12">
        {/* Header */}
        <div className="flex flex-col items-center justify-center px-8 mb-10">
          <div className="relative group mb-6">
            <div className="absolute inset-0 bg-indigo-500/20 blur-[50px] rounded-full scale-150 group-hover:scale-175 transition-transform"></div>
            <div className="relative w-32 h-32 bg-gradient-to-br from-indigo-500 via-purple-600 to-fuchsia-600 rounded-[2.5rem] flex items-center justify-center shadow-[0_30px_60px_-15px_rgba(79,70,229,0.4)] rotate-6 transition-all duration-500 border border-white/20">
              <Zap className="text-white fill-current ml-2" size={64} />
            </div>
          </div>
          <div className="text-center space-y-2">
            <h1 className="text-6xl font-black text-slate-900 tracking-tighter uppercase italic drop-shadow-sm">{t.title}</h1>
            <p className="text-slate-400 font-black tracking-[0.3em] uppercase text-[10px] opacity-70">The Party Choice</p>
          </div>
        </div>

        {/* Topics Quick Access */}
        <div className="px-8 space-y-4 mb-8">
          <div className="flex items-center justify-between px-2">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{t.topics}</span>
            <button onClick={() => setScreen(GameScreen.WordPacks)} className="text-[10px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-1 hover:opacity-70 transition-opacity">
              {t.wordPacks} <ChevronRight size={12} strokeWidth={4} />
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-4 px-1 -mx-1 no-scrollbar scroll-smooth">
            {DEFAULT_WORD_PACKS.map(pack => (
              <button
                key={pack.id}
                onClick={() => togglePack(pack.id)}
                className={`flex-shrink-0 w-24 aspect-square rounded-3xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${
                  settings.selectedPacks.includes(pack.id)
                    ? 'bg-white border-indigo-500 shadow-xl shadow-indigo-100 scale-105'
                    : 'bg-white/40 backdrop-blur-md border-white/50 opacity-60'
                }`}
              >
                <span className="text-3xl">{pack.icon}</span>
                <span className="text-[9px] font-black text-slate-900 uppercase tracking-tighter text-center px-1 truncate w-full">
                  {pack.name[settings.language]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Actions */}
      <div className="p-8 pb-12 space-y-4 max-w-sm mx-auto w-full relative z-10">
        <button 
          onClick={() => initGame(false)}
          className="group relative w-full py-6 bg-slate-950 text-white rounded-[2.2rem] font-black text-2xl shadow-2xl transition-all active:scale-[0.98] overflow-hidden border border-white/10"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <span className="relative z-10 flex items-center justify-center gap-3">
            <Play size={22} fill="currentColor" strokeWidth={0} /> {t.play}
          </span>
        </button>
        
        <button 
          onClick={() => initGame(true)}
          className="w-full py-6 bg-white/40 backdrop-blur-xl border border-white text-slate-800 rounded-[2.2rem] font-black text-2xl shadow-sm transition-all active:scale-[0.98] flex items-center justify-center gap-3"
        >
          <Settings size={22} strokeWidth={3} /> {t.custom}
        </button>

        <div className="flex justify-center pt-2">
           <button 
             onClick={() => setSettings(s => ({ ...s, language: s.language === 'en' ? 'zh' : 'en' }))}
             className="px-6 py-2 bg-white/40 backdrop-blur-xl border border-white rounded-full text-xs font-black text-slate-500 flex items-center gap-2 active:scale-95 transition-all"
           >
             <Globe size={14} /> {settings.language === 'en' ? '繁體中文' : 'ENGLISH'}
           </button>
        </div>
      </div>
    </div>
  );

  const Setup = () => (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col relative overflow-hidden">
      <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[40%] bg-indigo-100 blur-[100px] rounded-full -z-10"></div>
      
      <div className="p-8 pt-12 flex items-center justify-between">
        <button onClick={() => setScreen(GameScreen.Home)} className="p-4 bg-white/60 backdrop-blur-xl rounded-[1.8rem] text-slate-500 border border-white shadow-xl active:scale-90 transition-all">
          <ChevronLeft size={24} strokeWidth={3} />
        </button>
        <h2 className="text-3xl font-black text-slate-900 tracking-tight italic uppercase">{t.custom}</h2>
        <div className="w-16"></div>
      </div>

      <div className="flex-1 overflow-y-auto px-8 space-y-10 pb-32 pt-4">
        <section className="space-y-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 bg-indigo-500 text-white rounded-xl flex items-center justify-center shadow-lg"><Users size={18} /></div>
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{t.team}</label>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[2, 3, 4].map(n => (
              <button key={n} onClick={() => setSettings(s => ({ ...s, teamCount: n }))} className={`py-6 rounded-[2rem] font-black text-2xl transition-all border-2 ${settings.teamCount === n ? 'bg-indigo-600 text-white border-indigo-600 shadow-xl scale-105' : 'bg-white/60 backdrop-blur-xl text-slate-400 border-white shadow-sm'}`}>{n}</button>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 bg-fuchsia-500 text-white rounded-xl flex items-center justify-center shadow-lg"><RotateCcw size={18} /></div>
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{t.rounds}</label>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[1, 3, 5].map(n => (
              <button key={n} onClick={() => setSettings(s => ({ ...s, roundsPerTeam: n }))} className={`py-6 rounded-[2rem] font-black text-2xl transition-all border-2 ${settings.roundsPerTeam === n ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-xl scale-105' : 'bg-white/60 backdrop-blur-xl text-slate-400 border-white shadow-sm'}`}>{n}</button>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 bg-amber-500 text-white rounded-xl flex items-center justify-center shadow-lg"><Clock size={18} /></div>
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{t.timeLimit}</label>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[30, 60, 90].map(n => (
              <button key={n} onClick={() => setSettings(s => ({ ...s, secondsPerRound: n }))} className={`py-6 rounded-[2rem] font-black text-2xl transition-all border-2 ${settings.secondsPerRound === n ? 'bg-amber-500 text-white border-amber-500 shadow-xl scale-105' : 'bg-white/60 backdrop-blur-xl text-slate-400 border-white shadow-sm'}`}>{n}<span className="text-xs ml-0.5 opacity-60">{t.sec}</span></button>
            ))}
          </div>
        </section>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-8 pb-12 bg-gradient-to-t from-[#F1F5F9] via-[#F1F5F9]/90 to-transparent">
        <button onClick={() => setScreen(GameScreen.WordPacks)} className="w-full max-w-md mx-auto py-7 bg-slate-950 text-white rounded-[2.2rem] font-black text-2xl shadow-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-4">{t.next} <ChevronRight size={24} strokeWidth={3} /></button>
      </div>
    </div>
  );

  const Scoreboard = () => (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(99,102,241,0.05),transparent_50%)] -z-10"></div>
      
      <div className="text-center space-y-2 pt-20 pb-12">
        <h2 className="text-6xl font-black text-slate-900 tracking-tighter italic uppercase">{t.scoreboard}</h2>
        <p className="text-slate-400 font-black tracking-[0.4em] text-[10px] uppercase">Official Standings</p>
      </div>

      <div className="flex-1 px-8 space-y-4 overflow-y-auto pb-32">
        {[...teams].sort((a,b) => b.score - a.score).map((team, idx) => (
          <div key={team.id} className={`relative overflow-hidden p-7 rounded-[2.8rem] flex items-center justify-between border transition-all duration-500 ${idx === 0 ? 'bg-white border-indigo-200 ring-8 ring-indigo-50 shadow-2xl scale-[1.02]' : 'bg-white/40 backdrop-blur-xl border-white shadow-sm'}`}>
            <div className="flex items-center gap-6 relative z-10">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl shadow-inner ${idx === 0 ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                {idx + 1}
              </div>
              <div className="space-y-1">
                <span className="text-2xl font-black text-slate-900 tracking-tight leading-none block">{team.name}</span>
                {idx === 0 && <div className="text-amber-500 font-black uppercase text-[8px] tracking-[0.2em] flex items-center gap-1"><Star size={10} fill="currentColor" /> Champion Tier</div>}
              </div>
            </div>
            <span className={`text-4xl font-black tabular-nums tracking-tighter italic ${idx === 0 ? 'text-indigo-600' : 'text-slate-300'}`}>
              {team.score}
            </span>
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-8 pb-12 bg-gradient-to-t from-[#F1F5F9] via-[#F1F5F9]/90 to-transparent">
        <button onClick={() => { setCurrentRound(r => r + 1); setCurrentTeamIndex(0); setScreen(GameScreen.PrepareRound); }} className="w-full max-w-md mx-auto py-7 bg-slate-950 text-white rounded-[2.2rem] font-black text-2xl shadow-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-3">{t.next} Round <ChevronRight size={24} strokeWidth={3} /></button>
      </div>
    </div>
  );

  const ActiveGame = () => {
    const word = gameDeck[currentWordIndex] || { en: '...', zh: '...' };
    const isUrgent = timer <= 5;
    const activePackId = settings.selectedPacks[0] || 'general';
    const activePack = DEFAULT_WORD_PACKS.find(p => p.id === activePackId) || DEFAULT_WORD_PACKS[0];

    return (
      <div className={`fixed inset-0 flex flex-col z-40 bg-gradient-to-br ${activePack.color} transition-colors duration-700`}>
        {/* Layered Background Effects */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.2),transparent_60%)]"></div>
        <div className="absolute top-[10%] left-[-10%] w-[50%] h-[30%] bg-white/10 blur-[100px] rounded-full animate-pulse"></div>
        <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[30%] bg-black/5 blur-[100px] rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>

        <div className="relative z-10 flex-1 flex flex-col p-6 safe-area-bottom">
          {/* Enhanced Glass Header */}
          <div className="flex justify-between items-center mb-6">
            <div className="bg-white/20 backdrop-blur-2xl px-6 py-3 rounded-full flex items-center gap-4 border border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.1)]">
              <div className={`p-1.5 rounded-full ${isUrgent ? 'bg-rose-500 animate-ping' : 'bg-white/40'}`}>
                <Clock size={20} className="text-white" strokeWidth={3} />
              </div>
              <span className={`text-4xl font-black text-white tabular-nums tracking-tighter ${isUrgent ? 'text-rose-100' : ''}`}>
                {timer}
              </span>
            </div>
            
            <div className="flex gap-4">
              {isMotionActive && (
                <div className="bg-emerald-500/30 backdrop-blur-2xl p-4 rounded-full text-white border border-white/30 shadow-xl flex items-center justify-center">
                  <Smartphone size={22} className="animate-bounce" strokeWidth={3} />
                </div>
              )}
              <button 
                onClick={() => setShowExitDialog(true)}
                className="w-14 h-14 bg-white/20 backdrop-blur-2xl rounded-full flex items-center justify-center text-white active:scale-90 transition-all border border-white/40 shadow-xl"
              >
                <LogOut size={24} strokeWidth={3} />
              </button>
            </div>
          </div>

          {/* Floating Glass Word Card */}
          <div className="flex-1 flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-sm aspect-[4/5] bg-white/10 backdrop-blur-[40px] rounded-[4rem] border border-white/30 shadow-[0_32px_120px_rgba(0,0,0,0.25)] flex flex-col items-center justify-center text-center p-8 relative overflow-hidden group">
              {/* Internal decorative glass flares */}
              <div className="absolute top-0 left-0 w-32 h-32 bg-white/20 blur-[60px] rounded-full -translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-black/10 blur-[60px] rounded-full translate-x-1/2 translate-y-1/2"></div>

              <div className="relative z-10 w-full space-y-12">
                <div className="space-y-4">
                  <p className="text-white/40 font-black uppercase tracking-[0.5em] text-[10px] animate-pulse">
                    GUESS THE WORD
                  </p>
                  <h2 className="text-7xl font-black text-white leading-[1.05] tracking-tighter italic break-words drop-shadow-[0_4px_24px_rgba(0,0,0,0.3)] uppercase">
                    {word[settings.language]}
                  </h2>
                </div>
                
                <div className="w-24 h-1 bg-white/20 mx-auto rounded-full"></div>
                
                <p className="text-4xl text-white/60 font-black uppercase tracking-[0.2em] leading-tight drop-shadow-md">
                  {word[settings.language === 'en' ? 'zh' : 'en']}
                </p>
              </div>

              {/* Tilt Instructions overlay */}
              {isMotionActive && (
                <div className="absolute bottom-12 left-0 right-0 flex justify-center gap-16 text-white/30 font-black uppercase text-[10px] tracking-[0.5em]">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-2 rounded-full border border-white/20"><RotateCcw size={14} className="rotate-180" strokeWidth={3} /></div>
                    SKIP
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-2 rounded-full border border-white/20"><RotateCcw size={14} strokeWidth={3} /></div>
                    CORRECT
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons Container */}
          <div className="h-40 flex items-center gap-6 pt-6">
            <button
              onClick={() => nextWord(false)}
              className="w-24 h-24 bg-white/10 backdrop-blur-2xl text-white active:scale-95 transition-all rounded-[2.5rem] flex flex-col items-center justify-center gap-1 border border-white/20 shadow-[0_12px_40px_rgba(0,0,0,0.1)] group"
            >
              <div className="p-2 rounded-2xl bg-white/10 group-active:bg-rose-500/20 transition-colors">
                <X size={28} strokeWidth={4} />
              </div>
              <span className="font-black text-[9px] uppercase tracking-widest opacity-60 group-active:opacity-100">{t.skip}</span>
            </button>
            
            <button
              onClick={() => nextWord(true)}
              className="flex-1 h-24 bg-white/90 backdrop-blur-2xl text-indigo-700 active:scale-95 transition-all rounded-[3rem] flex flex-col items-center justify-center gap-0.5 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.3)] relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-white to-white/0 opacity-50"></div>
              <Check size={48} strokeWidth={4} className="relative z-10 filter drop-shadow-sm" />
              <span className="font-black text-xl uppercase tracking-[0.1em] relative z-10">{t.correct}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ExitConfirmation component to handle session quitting
  const ExitConfirmation = () => (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-8 bg-slate-950/60 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-white/90 backdrop-blur-3xl w-full max-w-xs rounded-[3rem] p-10 space-y-10 shadow-[0_32px_128px_rgba(0,0,0,0.4)] border border-white/50 animate-in zoom-in-95 duration-300">
        <div className="w-24 h-24 bg-rose-500/10 rounded-[2.5rem] flex items-center justify-center mx-auto text-rose-500 border border-rose-100">
          <LogOut size={48} strokeWidth={3} />
        </div>
        <div className="text-center space-y-3">
          <h3 className="text-3xl font-black text-slate-900 leading-tight italic tracking-tighter">{t.exitConfirm}</h3>
        </div>
        <div className="grid grid-cols-1 gap-4">
          <button 
            onClick={() => {
              setShowExitDialog(false);
              setScreen(GameScreen.Home);
              setIsMotionActive(false);
            }}
            className="py-6 bg-rose-600 text-white rounded-[1.8rem] font-black text-lg uppercase tracking-widest shadow-xl shadow-rose-200 active:scale-95 transition-all"
          >
            {t.confirm}
          </button>
          <button 
            onClick={() => setShowExitDialog(false)}
            className="py-5 bg-slate-100 text-slate-500 rounded-[1.8rem] font-black text-xs uppercase tracking-widest active:scale-95 transition-all"
          >
            {t.cancel}
          </button>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (screen) {
      case GameScreen.Home: return <Home />;
      case GameScreen.Setup: return <Setup />;
      case GameScreen.WordPacks: return (
        <div className="min-h-screen bg-[#F1F5F9] flex flex-col">
          <div className="p-8 pt-12 flex items-center justify-between">
            <button onClick={() => setScreen(GameScreen.Setup)} className="p-4 bg-white rounded-[1.8rem] text-slate-500 border border-slate-100 shadow-xl active:scale-90 transition-all"><ChevronLeft size={24} strokeWidth={3} /></button>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight italic uppercase">{t.wordPacks}</h2>
            <div className="w-16"></div>
          </div>
          <div className="flex-1 overflow-y-auto px-8 space-y-4 pb-36 pt-4">
            {DEFAULT_WORD_PACKS.map(pack => (
              <button key={pack.id} onClick={() => togglePack(pack.id)} className={`w-full group relative overflow-hidden p-7 rounded-[2.5rem] border-2 transition-all flex items-center justify-between ${settings.selectedPacks.includes(pack.id) ? 'bg-white border-indigo-500 ring-8 ring-indigo-50 shadow-2xl scale-[1.02]' : 'bg-white/40 border-white opacity-60'}`}>
                <div className="flex items-center gap-6 relative z-10">
                  <div className="w-16 h-16 rounded-[1.8rem] flex items-center justify-center text-4xl shadow-inner bg-slate-50/80 border border-slate-100">{pack.icon}</div>
                  <div className="text-left">
                    <p className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">{pack.name[settings.language]}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{pack.id === 'magic' ? 'AI Magic' : `${pack.words.length} Items`}</p>
                  </div>
                </div>
                {settings.selectedPacks.includes(pack.id) && <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-lg"><Check size={22} strokeWidth={4} /></div>}
              </button>
            ))}
          </div>
          <div className="fixed bottom-0 left-0 right-0 p-8 pb-12 bg-gradient-to-t from-[#F1F5F9] via-[#F1F5F9] to-transparent">
            <button onClick={fetchAndStart} className="w-full py-7 bg-indigo-600 text-white rounded-[2.5rem] font-black text-2xl shadow-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-3">{t.start} <Zap size={22} fill="currentColor" /></button>
          </div>
        </div>
      );
      case GameScreen.LoadingAI: return (
        <div className="min-h-screen bg-indigo-600 flex flex-col items-center justify-center p-8 text-center space-y-8 animate-in fade-in">
          <div className="w-24 h-24 border-[10px] border-white/20 border-t-white rounded-full animate-spin"></div>
          <h2 className="text-4xl font-black text-white italic tracking-tighter">{t.loadingAI}</h2>
        </div>
      );
      case GameScreen.PrepareRound: return (
        <div className="min-h-screen bg-indigo-600 flex flex-col items-center justify-center p-12 text-center text-white space-y-16 animate-in fade-in">
          <div className="space-y-4">
            <div className="inline-block px-5 py-2 bg-white/10 rounded-full text-xs font-black uppercase tracking-widest border border-white/20">Round {currentRound} / {settings.roundsPerTeam}</div>
            <h2 className="text-7xl font-black tracking-tighter italic uppercase drop-shadow-2xl">{teams[currentTeamIndex]?.name}</h2>
          </div>
          <button onClick={requestMotionPermission} className="w-full max-w-sm py-8 bg-white text-indigo-600 rounded-[3rem] font-black text-4xl shadow-2xl active:scale-95 transition-all">{t.tapToStart}</button>
          <button onClick={() => setShowExitDialog(true)} className="flex items-center gap-3 text-indigo-200 font-black uppercase text-xs tracking-[0.2em]"><LogOut size={16} /> {t.exit}</button>
        </div>
      );
      case GameScreen.Countdown: return (
        <div className="fixed inset-0 bg-indigo-600 flex items-center justify-center z-[100] animate-in fade-in duration-300">
          <span className="text-[18rem] font-black text-white italic drop-shadow-2xl animate-ping-slow">{countdown}</span>
        </div>
      );
      case GameScreen.ActiveGame: return <ActiveGame />;
      case GameScreen.RoundSummary: return (
        <div className="min-h-screen p-6 space-y-6 flex flex-col bg-[#F1F5F9]">
          <div className="text-center py-12 space-y-3">
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">{t.summary}</h2>
            <p className="inline-block px-5 py-1.5 bg-indigo-100 text-indigo-600 rounded-full font-black text-[11px] uppercase tracking-widest">{teams[currentTeamIndex]?.name}</p>
          </div>
          <div className="bg-white/80 backdrop-blur-xl rounded-[4rem] p-10 shadow-2xl border border-white text-center flex-1 flex flex-col items-center justify-center">
            <p className="text-slate-400 font-black uppercase tracking-widest text-[11px] mb-4">Round Result</p>
            <p className="text-[13rem] font-black text-indigo-600 leading-none tracking-tighter italic">{roundResults[roundResults.length - 1]?.score}</p>
          </div>
          <button onClick={() => {
            setCurrentRoundCorrect([]); setCurrentRoundSkipped([]);
            if (currentTeamIndex + 1 < teams.length) { setCurrentTeamIndex(prev => prev + 1); setScreen(GameScreen.PrepareRound); }
            else if (currentRound < settings.roundsPerTeam) setScreen(GameScreen.Scoreboard);
            else setScreen(GameScreen.GameOver);
          }} className="w-full py-7 bg-slate-950 text-white rounded-[2.5rem] font-black text-2xl shadow-2xl active:scale-[0.98]">{t.next}</button>
        </div>
      );
      case GameScreen.Scoreboard: return <Scoreboard />;
      case GameScreen.GameOver: return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-700 via-violet-800 to-fuchsia-900 flex flex-col items-center justify-center p-8 text-center text-white space-y-16 animate-in fade-in duration-1000">
          <div className="relative scale-110">
             <div className="absolute inset-0 bg-white/20 blur-[100px] rounded-full scale-150 animate-pulse"></div>
             <Trophy size={160} className="relative z-10 mx-auto text-amber-400 animate-bounce" />
          </div>
          <div className="space-y-4">
             <h2 className="text-4xl font-black italic tracking-tighter uppercase text-white/50">{t.winner}</h2>
             <p className="text-8xl font-black tracking-tighter drop-shadow-2xl italic leading-none animate-in zoom-in-50 duration-700">{[...teams].sort((a,b) => b.score - a.score)[0].name}</p>
          </div>
          <button onClick={() => setScreen(GameScreen.Home)} className="w-full max-w-sm py-8 bg-white text-indigo-600 rounded-[3.5rem] font-black text-3xl shadow-2xl active:scale-95 transition-all">{t.restart}</button>
        </div>
      );
      default: return <Home />;
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto relative bg-white shadow-2xl overflow-hidden font-sans antialiased text-slate-900">
      {renderContent()}
      {showExitDialog && <ExitConfirmation />}
      
      <style>{`
        @keyframes ping-slow {
          0% { transform: scale(1); opacity: 1; }
          70%, 100% { transform: scale(1.5); opacity: 0; }
        }
        .animate-ping-slow { animation: ping-slow 1s cubic-bezier(0, 0, 0.2, 1) infinite; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default App;
