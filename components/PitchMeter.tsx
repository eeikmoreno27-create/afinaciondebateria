import React from 'react';
import { ArrowUpCircle, ArrowDownCircle, Activity } from 'lucide-react';

interface PitchMeterProps {
  currentFreq: number;
  targetFreq: number;
}

const PitchMeter: React.FC<PitchMeterProps> = ({ currentFreq, targetFreq }) => {
  const diff = currentFreq - targetFreq;
  const tolerance = 0.6; // Alta precisión: menos de 1Hz de diferencia
  const isTuned = Math.abs(diff) < tolerance;
  
  const range = 20; // Rango visual más estrecho para mayor precisión percibida
  const percentage = Math.max(-100, Math.min(100, (diff / range) * 100));
  
  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-end px-2">
        <div className="space-y-1">
          <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest flex items-center gap-2">
            <Activity className={`w-3 h-3 ${currentFreq > 0 ? 'text-teal-400 animate-pulse' : 'text-slate-700'}`} />
            LECTURA ACTUAL
          </p>
          <p className="text-4xl font-black text-white font-mono leading-none">
            {currentFreq > 0 ? currentFreq.toFixed(1) : "---"} 
            <span className="text-xs text-slate-600 ml-1">Hz</span>
          </p>
        </div>
        
        <div className="flex flex-col items-center mb-1">
          {currentFreq > 0 ? (
            <div className={`animate-in zoom-in duration-300`}>
              {isTuned ? (
                <div className="bg-emerald-500 px-6 py-2 rounded-2xl text-slate-950 text-[10px] font-black italic shadow-[0_0_30px_rgba(16,185,129,0.5)] border-2 border-emerald-300/30">
                  CALIBRADO PRO
                </div>
              ) : diff > 0 ? (
                <div className="flex flex-col items-center text-rose-500 animate-bounce">
                  <ArrowDownCircle className="w-8 h-8" />
                  <span className="text-[9px] font-black uppercase mt-1">Bajar Tensión</span>
                </div>
              ) : (
                <div className="flex flex-col items-center text-amber-500 animate-bounce">
                  <ArrowUpCircle className="w-8 h-8" />
                  <span className="text-[9px] font-black uppercase mt-1">Subir Tensión</span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900/80 px-4 py-2 rounded-xl border border-white/5">
              <span className="text-slate-600 text-[9px] font-black uppercase tracking-tighter">Escuchando...</span>
            </div>
          )}
        </div>

        <div className="text-right space-y-1">
          <p className="text-[10px] text-teal-500/50 font-black uppercase tracking-widest">OBJETIVO IA</p>
          <p className="text-4xl font-black text-teal-400 font-mono leading-none">
            {targetFreq.toFixed(1)} 
            <span className="text-xs text-teal-800 ml-1">Hz</span>
          </p>
        </div>
      </div>

      <div className="relative h-24 bg-slate-950 rounded-[2.5rem] border-2 border-slate-800 p-2 overflow-hidden shadow-[inset_0_10px_30px_rgba(0,0,0,0.8)]">
        {/* Ticks de Escala */}
        <div className="absolute inset-x-12 top-14 flex justify-between px-1 opacity-20">
          {[...Array(21)].map((_, i) => (
            <div key={i} className={`h-3 w-0.5 bg-white ${i === 10 ? 'h-6 w-1 bg-teal-500 opacity-100' : ''}`}></div>
          ))}
        </div>

        {/* Zona de Afinación Perfecta */}
        <div className="absolute left-1/2 top-0 bottom-0 w-20 -translate-x-1/2 bg-teal-500/5 blur-xl"></div>
        <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-teal-400/30 z-10"></div>
        
        {/* Aguja Magnética */}
        {currentFreq > 0 && (
           <div 
             className="absolute top-0 bottom-0 transition-all duration-500 ease-out z-20 flex flex-col items-center"
             style={{ left: `${50 + percentage / 2}%`, transform: 'translateX(-50%)' }}
           >
             <div className={`h-full w-1 ${isTuned ? 'bg-emerald-400 shadow-[0_0_20px_rgba(52,211,153,1)]' : 'bg-white shadow-2xl'}`}></div>
             <div className={`w-5 h-5 rounded-full -mt-2.5 ${isTuned ? 'bg-emerald-400' : 'bg-white'} border-4 border-slate-950`}></div>
           </div>
        )}
        
        <div className="absolute bottom-3 inset-x-12 flex justify-between text-[8px] font-black text-slate-700 uppercase tracking-widest">
           <span>-{range}Hz</span>
           <span className="text-teal-500 italic">Punto Dulce</span>
           <span>+{range}Hz</span>
        </div>
      </div>
    </div>
  );
};

export default PitchMeter;