import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DrumSpecs, TuningSide, MusicalGenre, DrumType } from './types';
import { AudioProcessor } from './services/audioProcessor';
import { getTuningExpertAdvice } from './services/geminiService';
import DrumVisualizer from './components/DrumVisualizer';
import PitchMeter from './components/PitchMeter';
import { 
  Music, Settings2, Mic, CheckCircle2, Sparkles, 
  CircleDot, Layers, Guitar, Drum, Radio, Volume2, Globe, Laptop, User, ShieldCheck, Zap, Loader2, Info, ChevronRight, PenTool, Box, ListChecks
} from 'lucide-react';

const BRANDS = ['DW', 'Ludwig', 'Tama', 'Pearl', 'Gretsch', 'Mapex', 'Sonor', 'Yamaha', 'Canopus', 'Rogers', 'Pork Pie', 'PDP'];
const MATERIALS = [
  { id: 'WOOD', label: 'Madera (Maple/Birch)', icon: Box },
  { id: 'METAL', label: 'Metal (Steel/Brass)', icon: Zap },
  { id: 'ACRYLIC', label: 'Acrílico', icon: Layers }
];
const HEAD_BRANDS = ['Remo', 'Evans', 'Aquarian', 'Attack'];

const DIAMETERS: Record<DrumType, number[]> = {
  SNARE: [10, 12, 13, 14, 15],
  TOM: [8, 10, 12, 13, 14, 15],
  FLOOR_TOM: [14, 16, 18],
  KICK: [18, 20, 22, 24, 26]
};

const GENRES = [
  { id: 'NORTENO' as MusicalGenre, label: 'Norteño / Sierrero', icon: Guitar },
  { id: 'ROCK_POP' as MusicalGenre, label: 'Rock / Pop', icon: Music },
  { id: 'METAL' as MusicalGenre, label: 'Metal / Extreme', icon: Zap },
  { id: 'VERSATILE' as MusicalGenre, label: 'Versátil / Latino', icon: Globe },
  { id: 'JAZZ' as MusicalGenre, label: 'Jazz / Fusion', icon: Laptop },
];

const App: React.FC = () => {
  const [step, setStep] = useState<'SETUP' | 'AI_ADVICE' | 'TUNING' | 'DONE'>('SETUP');
  const [activeSide, setActiveSide] = useState<TuningSide>('BATTER');
  const [specs, setSpecs] = useState<DrumSpecs>({
    brand: 'DW', model: 'Collector\'s', material: 'WOOD', diameter: 14, depth: 5.5, lugs: 10,
    type: 'SNARE', genre: 'NORTENO', strategy: 'RESO_HIGHER',
    batterBrand: 'Remo', batterModel: 'Ambassador Coated', resonantBrand: 'Remo', resonantModel: 'Ambassador Hazy',
    targetPitchBatter: 0, targetPitchReso: 0
  });
  
  const [aiAdvice, setAiAdvice] = useState<any>(null);
  const [currentSequenceIndex, setCurrentSequenceIndex] = useState(0);
  const [currentFreq, setCurrentFreq] = useState(0);
  const [signalLevel, setSignalLevel] = useState(0);
  const [lugStatus, setLugStatus] = useState<Record<string, 'tuned' | 'flat' | 'sharp' | 'pending'>>({});
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const audioRef = useRef<AudioProcessor | null>(null);
  const requestRef = useRef<number>(0);

  const activeLug = aiAdvice?.tuningSequence ? aiAdvice.tuningSequence[currentSequenceIndex] - 1 : 0;

  const analyze = useCallback(() => {
    if (audioRef.current && isListening) {
      setSignalLevel(audioRef.current.getSignalLevel());
      const freq = audioRef.current.getFrequency();
      
      if (freq > 0) {
        setCurrentFreq(freq);
        const target = activeSide === 'BATTER' ? specs.targetPitchBatter : specs.targetPitchReso;
        const diff = freq - target;
        const statusKey = `${activeSide}_${activeLug}`;
        
        if (Math.abs(diff) < 0.8) setLugStatus(prev => ({ ...prev, [statusKey]: 'tuned' }));
        else if (diff > 0) setLugStatus(prev => ({ ...prev, [statusKey]: 'sharp' }));
        else setLugStatus(prev => ({ ...prev, [statusKey]: 'flat' }));
      }
    }
    requestRef.current = requestAnimationFrame(analyze);
  }, [isListening, specs, activeLug, activeSide]);

  useEffect(() => {
    if (isListening) requestRef.current = requestAnimationFrame(analyze);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [isListening, analyze]);

  const toggleListening = async () => {
    if (isListening) { 
      audioRef.current?.stop(); 
      setIsListening(false); 
      setSignalLevel(0);
    } else {
      if (!audioRef.current) audioRef.current = new AudioProcessor();
      const success = await audioRef.current.init();
      if (success) setIsListening(true);
      else alert("Activa el micrófono para calibrar.");
    }
  };

  const handleStartAdvice = async () => {
    setIsLoading(true);
    const advice = await getTuningExpertAdvice(specs);
    if (advice) {
      setAiAdvice(advice);
      setSpecs(prev => ({
        ...prev, 
        targetPitchBatter: advice.recommendedHzBatter, 
        targetPitchReso: advice.recommendedHzReso, 
        targetNote: advice.noteName
      }));
      setStep('AI_ADVICE');
    }
    setIsLoading(false);
  };

  const nextLug = () => {
    if (currentSequenceIndex < specs.lugs - 1) {
      setCurrentSequenceIndex(prev => prev + 1);
      setCurrentFreq(0);
    } else {
      if (activeSide === 'BATTER') {
        setActiveSide('RESONANT');
        setCurrentSequenceIndex(0);
        setCurrentFreq(0);
      } else {
        setStep('DONE');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-200 flex flex-col items-center p-4 sm:p-8 lg:p-12 pb-24 font-sans">
      
      <header className="w-full max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6 mb-12">
        <div className="flex items-center gap-5">
          <div className="p-4 bg-teal-500/10 rounded-2xl border border-teal-500/20 shadow-[0_0_30px_rgba(45,212,191,0.15)]">
            <Drum className="w-10 h-10 text-teal-400" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-4xl font-black italic tracking-tighter text-white uppercase leading-none">DRUMMASTER <span className="text-teal-400">PRO</span></h1>
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.4em] mt-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4"/> CALIBRACIÓN PROFESIONAL ACTIVA
            </span>
          </div>
        </div>
        
        <div className="hidden md:flex items-center gap-8 bg-slate-950/80 p-4 px-10 rounded-full border border-white/5 backdrop-blur-2xl">
           <div className="flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">MOTOR</span>
              <span className="text-xs font-black text-teal-400 uppercase">Gemini 3 Flash</span>
           </div>
           <div className="w-[1px] h-8 bg-white/10"></div>
           <div className="flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">PRECISIÓN</span>
              <span className="text-xs font-black text-white">0.1 Hz</span>
           </div>
        </div>
      </header>

      <main className="w-full max-w-7xl grid grid-cols-1 xl:grid-cols-12 gap-10">
        
        {/* PANEL LATERAL DE INSTRUCCIONES */}
        <aside className="xl:col-span-3 space-y-6 order-2 xl:order-1">
           <div className="glass p-8 rounded-[2.5rem] border-white/5 shadow-2xl">
              <div className="flex items-center gap-3 mb-6">
                <ListChecks className="w-5 h-5 text-teal-500" />
                <h3 className="text-[11px] font-black uppercase text-slate-400 tracking-[0.2em]">INSTRUCCIONES PRO</h3>
              </div>
              <div className="space-y-6">
                {aiAdvice?.instructions ? (
                  aiAdvice.instructions.map((inst: string, i: number) => (
                    <div key={i} className="flex gap-4">
                      <span className="text-teal-500 font-black text-[10px]">{String(i + 1).padStart(2, '0')}</span>
                      <p className="text-[10px] font-bold text-slate-500 leading-relaxed uppercase">{inst}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-[10px] font-bold text-slate-500 leading-relaxed uppercase">Selecciona tu batería para recibir instrucciones personalizadas de la IA.</p>
                )}
              </div>
           </div>

           <div className="bg-slate-950 p-8 rounded-[2.5rem] border border-white/5 flex items-center gap-5">
              <div className="w-12 h-12 bg-teal-500 rounded-full flex items-center justify-center font-black text-slate-950 shadow-xl">EZ</div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest leading-none">Drum Tech</p>
                <p className="text-sm font-black text-white italic">Erik Zavala Calibration</p>
              </div>
           </div>
        </aside>

        {/* CONTENEDOR DE PASOS */}
        <div className="xl:col-span-9 glass rounded-[3.5rem] border border-white/10 p-6 sm:p-12 shadow-2xl relative overflow-hidden flex flex-col min-h-[750px] order-1 xl:order-2">
          
          {step === 'SETUP' && (
            <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
               <div className="flex items-center gap-6">
                  <div className="p-6 bg-teal-500/10 rounded-3xl text-teal-400 border border-teal-500/10"><Settings2 className="w-10 h-10" /></div>
                  <div>
                    <h2 className="text-5xl font-black text-white italic tracking-tighter uppercase leading-none">CONFIGURAR <span className="text-teal-400">KIT</span></h2>
                    <p className="text-[11px] text-slate-500 font-black uppercase tracking-[0.4em] mt-2">INGRESA MARCA, MODELO Y PARCHES</p>
                  </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-4">Detalles de la Batería</label>
                      <div className="grid grid-cols-2 gap-4">
                        <select className="bg-slate-950 p-6 rounded-[1.8rem] text-sm font-bold border-white/5 border outline-none cursor-pointer focus:border-teal-500 transition-all appearance-none" value={specs.brand} onChange={e => setSpecs({...specs, brand: e.target.value})}>
                          {BRANDS.map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                        <select className="bg-slate-950 p-6 rounded-[1.8rem] text-sm font-bold border-white/5 border outline-none cursor-pointer focus:border-teal-500 appearance-none" value={specs.type} onChange={e => setSpecs({...specs, type: e.target.value as any})}>
                          <option value="SNARE">Tarola</option>
                          <option value="TOM">Tom</option>
                          <option value="FLOOR_TOM">Tom de Piso</option>
                          <option value="KICK">Bombo</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <select className="bg-slate-950 p-5 rounded-[1.5rem] text-xs font-bold border-white/5 border outline-none cursor-pointer appearance-none" value={specs.diameter} onChange={e => setSpecs({...specs, diameter: +e.target.value})}>
                          {DIAMETERS[specs.type].map(d => <option key={d} value={d}>{d}" Ø</option>)}
                        </select>
                        <select className="bg-slate-950 p-5 rounded-[1.5rem] text-xs font-bold border-white/5 border outline-none cursor-pointer appearance-none" value={specs.lugs} onChange={e => setSpecs({...specs, lugs: +e.target.value})}>
                          {[6, 8, 10, 12].map(l => <option key={l} value={l}>{l} Tensores</option>)}
                        </select>
                        <input className="bg-slate-950 p-5 rounded-[1.5rem] text-xs font-bold border-white/5 border outline-none uppercase text-center placeholder:text-slate-800" placeholder="Modelo" value={specs.model} onChange={e => setSpecs({...specs, model: e.target.value})} />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-4">Material</label>
                      <div className="grid grid-cols-1 gap-3">
                        {MATERIALS.map(m => (
                          <button key={m.id} onClick={() => setSpecs({...specs, material: m.id as any})} className={`flex items-center justify-between p-5 rounded-3xl border text-[10px] uppercase font-black transition-all ${specs.material === m.id ? 'bg-teal-500 text-slate-950 border-teal-400' : 'bg-slate-950/40 border-white/5 text-slate-600 hover:border-white/20'}`}>
                            <div className="flex items-center gap-4">
                              <m.icon className="w-4 h-4"/> {m.label}
                            </div>
                            {specs.material === m.id && <CheckCircle2 className="w-4 h-4" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div className="space-y-4">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-4">Configuración de Parches</label>
                      <div className="space-y-4 p-6 bg-slate-950/40 rounded-[2rem] border border-white/5">
                        <div className="space-y-2">
                          <p className="text-[9px] font-black text-teal-500 uppercase px-2">Bateador (Golpe)</p>
                          <div className="grid grid-cols-2 gap-2">
                             <select className="bg-slate-900 p-4 rounded-2xl text-[10px] font-bold border-white/5 border outline-none cursor-pointer" value={specs.batterBrand} onChange={e => setSpecs({...specs, batterBrand: e.target.value})}>
                                {HEAD_BRANDS.map(b => <option key={b} value={b}>{b}</option>)}
                             </select>
                             <input className="bg-slate-900 p-4 rounded-2xl text-[10px] font-bold border-white/5 border outline-none uppercase placeholder:text-slate-700" placeholder="Ej: Emperor" value={specs.batterModel} onChange={e => setSpecs({...specs, batterModel: e.target.value})} />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-[9px] font-black text-teal-500 uppercase px-2">Resonante</p>
                          <div className="grid grid-cols-2 gap-2">
                             <select className="bg-slate-900 p-4 rounded-2xl text-[10px] font-bold border-white/5 border outline-none cursor-pointer" value={specs.resonantBrand} onChange={e => setSpecs({...specs, resonantBrand: e.target.value})}>
                                {HEAD_BRANDS.map(b => <option key={b} value={b}>{b}</option>)}
                             </select>
                             <input className="bg-slate-900 p-4 rounded-2xl text-[10px] font-bold border-white/5 border outline-none uppercase placeholder:text-slate-700" placeholder="Ej: Ambassador" value={specs.resonantModel} onChange={e => setSpecs({...specs, resonantModel: e.target.value})} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-4">Estilo Musical</label>
                      <div className="grid grid-cols-2 gap-3">
                        {GENRES.map(g => (
                          <button key={g.id} onClick={() => setSpecs({...specs, genre: g.id})} className={`flex items-center gap-3 p-5 rounded-[1.5rem] border text-[9px] uppercase font-black transition-all ${specs.genre === g.id ? 'bg-white text-slate-950 border-white shadow-xl scale-[1.02]' : 'bg-slate-950/40 border-white/5 text-slate-600 hover:border-white/20'}`}>
                            <g.icon className="w-4 h-4"/> {g.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
               </div>

               <button 
                 onClick={handleStartAdvice} 
                 disabled={isLoading} 
                 className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-black py-10 rounded-[2.5rem] flex items-center justify-center gap-6 transition-all shadow-[0_20px_50px_rgba(45,212,191,0.3)] uppercase tracking-[0.5em] text-xs active:scale-95 disabled:opacity-50"
               >
                  {isLoading ? <Loader2 className="animate-spin w-8 h-8" /> : <><Sparkles className="w-8 h-8" /> GENERAR AFINACIÓN MAESTRA</>}
               </button>
            </div>
          )}

          {step === 'AI_ADVICE' && aiAdvice && (
            <div className="space-y-16 animate-in zoom-in-95 duration-500 flex flex-col items-center flex-1 py-10">
               <div className="text-center space-y-4">
                  <h2 className="text-7xl font-black italic text-white tracking-tighter uppercase leading-none">NOTA <span className="text-teal-400">TARGET</span></h2>
                  <p className="text-[14px] text-teal-500 font-black uppercase tracking-[0.7em]">FRECUENCIAS CALCULADAS POR IA</p>
               </div>
               
               <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10">
                  <div className="lg:col-span-5 bg-slate-950 p-16 rounded-[4rem] border border-white/10 flex flex-col justify-center items-center text-center shadow-inner relative overflow-hidden group">
                    <p className="text-[11px] text-slate-500 uppercase font-black mb-10 tracking-[0.4em]">TONO RESULTANTE</p>
                    <p className="text-9xl font-black text-white italic tracking-tighter leading-none">{aiAdvice.noteName}</p>
                    <div className="absolute inset-0 bg-teal-500/5 blur-[100px] opacity-10 group-hover:opacity-20 transition-opacity"></div>
                  </div>
                  <div className="lg:col-span-7 grid grid-rows-2 gap-8">
                     <div className="bg-white/5 p-12 rounded-[3.5rem] flex justify-between items-center border border-white/5">
                        <div className="space-y-2">
                          <p className="text-[11px] font-black uppercase text-slate-500 tracking-widest">TENSORES BATEADOR</p>
                          <p className="text-7xl font-black text-white">{aiAdvice.recommendedHzBatter}<span className="text-2xl text-teal-500/30 ml-3">Hz</span></p>
                        </div>
                        <CircleDot className="text-teal-400 w-16 h-16 opacity-30" />
                     </div>
                     <div className="bg-white/5 p-12 rounded-[3.5rem] flex justify-between items-center border border-white/5">
                        <div className="space-y-2">
                          <p className="text-[11px] font-black uppercase text-slate-500 tracking-widest">TENSORES RESONANTE</p>
                          <p className="text-7xl font-black text-white">{aiAdvice.recommendedHzReso}<span className="text-2xl text-teal-500/30 ml-3">Hz</span></p>
                        </div>
                        <Layers className="text-teal-400 w-16 h-16 opacity-30" />
                     </div>
                  </div>
               </div>

               <div className="bg-slate-900/40 p-10 rounded-[3rem] border border-white/5 w-full">
                  <div className="flex items-center gap-4 mb-4">
                    <PenTool className="w-5 h-5 text-teal-500" />
                    <h4 className="text-[11px] font-black uppercase text-white tracking-widest">ANÁLISIS DE MATERIALES</h4>
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase leading-relaxed">{aiAdvice.explanation}</p>
               </div>

               <div className="w-full flex gap-8 mt-auto pt-10">
                 <button onClick={() => setStep('SETUP')} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-black py-10 rounded-[3rem] uppercase tracking-widest text-xs border border-white/10 transition-all">Cambiar Tambor</button>
                 <button onClick={() => setStep('TUNING')} className="flex-[2] bg-teal-500 hover:bg-teal-400 text-slate-950 font-black py-10 rounded-[3rem] shadow-2xl uppercase tracking-[0.4em] text-sm transition-all active:scale-95 group">
                   CALIBRAR PASO A PASO <ChevronRight className="inline-block ml-2 group-hover:translate-x-2 transition-transform" />
                 </button>
               </div>
            </div>
          )}

          {step === 'TUNING' && (
            <div className="space-y-10 flex-1 flex flex-col animate-in slide-in-from-right duration-700">
               <div className="flex flex-col sm:flex-row items-center justify-between gap-10">
                  <div className="inline-flex gap-4 p-3 bg-slate-950 rounded-[2.5rem] border border-white/5 shadow-2xl">
                    <button className={`px-14 py-5 rounded-[2rem] text-[11px] font-black transition-all ${activeSide === 'BATTER' ? 'bg-teal-500 text-slate-950' : 'text-slate-600'}`}>PASO 1: GOLPE</button>
                    <button className={`px-14 py-5 rounded-[2rem] text-[11px] font-black transition-all ${activeSide === 'RESONANT' ? 'bg-teal-500 text-slate-950' : 'text-slate-600'}`}>PASO 2: RESO</button>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex flex-col items-end mr-4">
                      <span className="text-[9px] font-black text-slate-500 uppercase mb-2 tracking-widest">Entrada Mic</span>
                      <div className="h-2 w-32 bg-slate-900 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-teal-500 transition-all duration-150" style={{ width: `${Math.min(100, signalLevel * 12)}%` }}></div>
                      </div>
                    </div>
                    <button onClick={toggleListening} className={`p-10 rounded-[2.5rem] transition-all shadow-3xl active:scale-90 relative ${isListening ? 'bg-rose-600 text-white animate-pulse' : 'bg-teal-500 text-slate-950'}`}>
                      <Mic className="w-10 h-10" />
                    </button>
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center flex-1">
                  <div className="flex items-center justify-center scale-110">
                    <DrumVisualizer 
                      lugCount={specs.lugs} 
                      activeLug={activeLug} 
                      onSelectLug={() => {}} // Bloqueado a la secuencia de la IA
                      lugStatus={Object.keys(lugStatus).filter(k => k.startsWith(activeSide)).reduce((acc, k) => ({...acc, [+k.split('_')[1]]: lugStatus[k]}), {})}
                    />
                  </div>
                  <div className="space-y-12">
                    <div className="text-center lg:text-left space-y-3">
                       <h3 className="text-teal-400 font-black text-8xl italic tracking-tighter uppercase leading-none">{activeSide === 'BATTER' ? 'GOLPE' : 'RESO'}</h3>
                       <p className="text-slate-500 text-[12px] font-black tracking-[0.5em] uppercase italic opacity-60">AFINAR TENSOR Nº {activeLug + 1} (SECUENCIA EN CRUZ)</p>
                    </div>
                    
                    <PitchMeter currentFreq={currentFreq} targetFreq={activeSide === 'BATTER' ? specs.targetPitchBatter : specs.targetPitchReso} />
                    
                    <div className="flex flex-col gap-6 pt-4">
                      <div className="bg-slate-950/50 p-6 rounded-[2rem] border border-teal-500/20 text-center">
                         <p className="text-[10px] font-black text-teal-500 uppercase tracking-widest">Progreso de la secuencia</p>
                         <p className="text-2xl font-black text-white">{currentSequenceIndex + 1} / {specs.lugs}</p>
                      </div>
                      <button onClick={nextLug} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-9 rounded-[2.5rem] text-[11px] uppercase tracking-widest shadow-2xl transition-all">
                        {currentSequenceIndex < specs.lugs - 1 ? 'Siguiente Tensor' : 'Finalizar Parche'}
                      </button>
                    </div>
                  </div>
               </div>
            </div>
          )}

          {step === 'DONE' && (
            <div className="text-center space-y-16 py-24 flex-1 flex flex-col justify-center items-center animate-in zoom-in-95 duration-700">
               <div className="p-24 bg-emerald-500/10 rounded-full border border-emerald-500/20 shadow-inner relative group scale-110">
                  <div className="absolute inset-0 bg-emerald-500/5 blur-[120px] rounded-full animate-pulse"></div>
                  <CheckCircle2 className="w-56 h-56 text-emerald-400 relative z-10" />
               </div>
               <div className="space-y-6">
                 <h2 className="text-8xl font-black text-white italic tracking-tighter uppercase leading-none">EQUILIBRADO</h2>
                 <p className="text-slate-500 font-black uppercase tracking-[0.8em] text-[15px]">CALIBRACIÓN PROFESIONAL COMPLETADA</p>
               </div>
               <button onClick={() => window.location.reload()} className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-20 py-10 rounded-[3rem] shadow-2xl uppercase text-[12px] tracking-[0.3em] transition-all">Nueva Calibración</button>
            </div>
          )}
        </div>
      </main>

      <footer className="mt-24 text-center w-full max-w-7xl">
         <p className="text-[11px] opacity-20 uppercase font-black tracking-[0.8em] text-white italic">DRUMMASTER PRO • SISTEMA DE CALIBRACIÓN ACÚSTICA • 2025</p>
      </footer>
    </div>
  );
};

export default App;