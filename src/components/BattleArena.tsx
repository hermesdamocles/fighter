'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type ActionType = 'BUY' | 'SELL';

interface BattleArenaProps {
  lastAction: { type: ActionType; timestamp: number; volumeUsd?: number } | null;
  contractAddress: string;
}

interface Particle {
  id: number;
  text: string;
  x: number;
  y: number;
  driftX: number;
  color: string;
}

let audioCtx: AudioContext | null = null;

// Synthesize retro chiptune sounds
const playSynthSound = (type: ActionType) => {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'BUY') {
      // Cash Register Chiptune Arpeggio
      osc.type = 'square';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.04); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.08); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.12); // C6

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.start(now);
      osc.stop(now + 0.25);
    } else {
      // Arcade Crash / Laser Blast
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.20); // downward pitch slide

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.20);

      osc.start(now);
      osc.stop(now + 0.20);
    }
  } catch (err) {
    console.error('Sound synth failed:', err);
  }
};

// Play victory sound fanfare
const playVictorySound = (winner: 'BULL' | 'BEAR') => {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    
    // Retro victory fanfare arpeggios
    const notes = winner === 'BULL'
      ? [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98, 2093.00] // Upward major chord C5 to C7
      : [392.00, 349.23, 311.13, 293.66, 261.63, 220.00, 196.00];   // Downward minor chord G4 to G3

    notes.forEach((freq, i) => {
      const osc = audioCtx!.createOscillator();
      const gain = audioCtx!.createGain();
      osc.connect(gain);
      gain.connect(audioCtx!.destination);

      osc.type = winner === 'BULL' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);

      gain.gain.setValueAtTime(0.2, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.25);

      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.25);
    });
  } catch (err) {
    console.error('Victory sound failed:', err);
  }
};

// Helper to format dollar amounts neatly
const formatVolume = (val: number) => {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
  if (val >= 100) return `${(val / 1000).toFixed(1)}K`;
  if (val < 1) return val.toFixed(2);
  return val.toFixed(0);
};

export default function BattleArena({ lastAction, contractAddress }: BattleArenaProps) {
  const MAX_HP = 20000; // Health is $20k USD volume capacity
  
  const [bullHP, setBullHP] = useState(MAX_HP);
  const [bearHP, setBearHP] = useState(MAX_HP);
  const [koMessage, setKoMessage] = useState<string | null>(null);

  const [bullAnim, setBullAnim] = useState<'idle' | 'punch' | 'recoil'>('idle');
  const [bearAnim, setBearAnim] = useState<'idle' | 'punch' | 'recoil'>('idle');
  const [hitMark, setHitMark] = useState<{ active: boolean; type: ActionType; x: number; y: number } | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const particleIdRef = useRef(0);

  // 1. Sync state from localStorage when contract address changes (page mounts/updates)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const savedBull = localStorage.getItem(`bull_hp_${contractAddress}`);
    const savedBear = localStorage.getItem(`bear_hp_${contractAddress}`);

    if (savedBull) {
      setBullHP(parseFloat(savedBull));
    } else {
      setBullHP(MAX_HP);
      localStorage.setItem(`bull_hp_${contractAddress}`, MAX_HP.toString());
    }

    if (savedBear) {
      setBearHP(parseFloat(savedBear));
    } else {
      setBearHP(MAX_HP);
      localStorage.setItem(`bear_hp_${contractAddress}`, MAX_HP.toString());
    }
  }, [contractAddress]);

  // 2. Main trades handler
  useEffect(() => {
    if (!lastAction) return;
    if (koMessage) return; // Ignore trades during K.O. freeze screen

    const { type, volumeUsd } = lastAction;
    const tradeVolume = volumeUsd || 500; // Fallback to 500 if volume is not present (for mockup actions)
    
    // Play audio effect
    playSynthSound(type);

    // Format transaction volume
    const volumeString = volumeUsd && volumeUsd > 0
      ? `$${formatVolume(volumeUsd)}`
      : (type === 'BUY' ? 'BUY!' : 'SELL!');

    if (type === 'BUY') {
      // Bull punches, Bear recoils
      setBullAnim('punch');
      setBearAnim('recoil');
      setHitMark({ active: true, type: 'BUY', x: 230, y: 180 });

      // Deduct Bear HP (BUY transactions damage BEAR)
      setBearHP((prev) => {
        const nextHP = Math.max(0, prev - tradeVolume);
        localStorage.setItem(`bear_hp_${contractAddress}`, nextHP.toString());

        if (nextHP <= 0) {
          setKoMessage('BULL WINS!');
          playVictorySound('BULL');
          
          setTimeout(() => {
            setBullHP(MAX_HP);
            setBearHP(MAX_HP);
            localStorage.setItem(`bull_hp_${contractAddress}`, MAX_HP.toString());
            localStorage.setItem(`bear_hp_${contractAddress}`, MAX_HP.toString());
            setKoMessage(null);
          }, 3000);
        }
        return nextHP;
      });

      setParticles((prev) => [
        ...prev,
        {
          id: particleIdRef.current++,
          text: `+${volumeString}`,
          x: 140,
          y: 130,
          driftX: (Math.random() - 0.5) * 80 - 40,
          color: '#00FF66',
        },
      ]);
    } else {
      // Bear punches, Bull recoils
      setBearAnim('punch');
      setBullAnim('recoil');
      setHitMark({ active: true, type: 'SELL', x: 170, y: 180 });

      // Deduct Bull HP (SELL transactions damage BULL)
      setBullHP((prev) => {
        const nextHP = Math.max(0, prev - tradeVolume);
        localStorage.setItem(`bull_hp_${contractAddress}`, nextHP.toString());

        if (nextHP <= 0) {
          setKoMessage('BEAR WINS!');
          playVictorySound('BEAR');

          setTimeout(() => {
            setBullHP(MAX_HP);
            setBearHP(MAX_HP);
            localStorage.setItem(`bull_hp_${contractAddress}`, MAX_HP.toString());
            localStorage.setItem(`bear_hp_${contractAddress}`, MAX_HP.toString());
            setKoMessage(null);
          }, 3000);
        }
        return nextHP;
      });

      setParticles((prev) => [
        ...prev,
        {
          id: particleIdRef.current++,
          text: `-${volumeString}`,
          x: 260,
          y: 130,
          driftX: (Math.random() - 0.5) * 80 + 40,
          color: '#FF3366',
        },
      ]);
    }

    // Reset animations
    const resetTimer = setTimeout(() => {
      setBullAnim('idle');
      setBearAnim('idle');
      setHitMark(null);
    }, 150);

    return () => clearTimeout(resetTimer);
  }, [lastAction, koMessage, contractAddress]);

  useEffect(() => {
    if (particles.length > 0) {
      const timer = setTimeout(() => {
        setParticles((prev) => prev.slice(1));
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [particles]);

  const getBullMotion = () => {
    if (bullAnim === 'punch') return { x: 45, y: 0, rotate: 5 };
    if (bullAnim === 'recoil') return { x: -25, y: 0, rotate: -12 };
    return { x: 0, y: 0, rotate: 0 };
  };

  const getBearMotion = () => {
    if (bearAnim === 'punch') return { x: -45, y: 0, rotate: -5 };
    if (bearAnim === 'recoil') return { x: 25, y: 0, rotate: 12 };
    return { x: 0, y: 0, rotate: 0 };
  };

  return (
    <div className="relative w-full max-w-[480px] aspect-[4/3] mx-auto select-none overflow-visible flex items-end justify-center pb-6">
      
      {/* Floating Action Particles */}
      <AnimatePresence>
        {particles.map((p) => (
          <motion.span
            key={p.id}
            initial={{ opacity: 1, scale: 0.8, y: 0, x: 0 }}
            animate={{
              opacity: 0,
              scale: 1.6,
              y: -140,
              x: p.driftX,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="absolute font-retro text-3xl font-black pointer-events-none select-none z-30 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
            style={{
              top: p.y,
              left: p.x,
              color: p.color,
            }}
          >
            {p.text}
          </motion.span>
        ))}
      </AnimatePresence>

      {/* Hit Blast Flash */}
      <AnimatePresence>
        {hitMark?.active && (
          <motion.div
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: [0, 1.4, 0], opacity: [1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="absolute z-20 pointer-events-none"
            style={{ left: hitMark.x - 30, top: hitMark.y - 30 }}
          >
            <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
              <path
                d="M 30,0 H 34 V 16 H 48 V 20 H 60 V 24 H 48 V 30 H 44 V 44 H 30 V 60 H 26 V 44 H 16 V 30 H 0 V 26 H 16 V 20 H 24 V 0 Z"
                fill={hitMark.type === 'BUY' ? '#00FF66' : '#FF3366'}
                className="drop-shadow-[0_0_8px_currentColor]"
              />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Winner Overlay Screen */}
      <AnimatePresence>
        {koMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 dark:bg-black/90 z-40 font-retro text-center p-4 border-4 border-double border-[#FFEA30] rounded-xl shadow-[0_0_20px_rgba(255,212,0,0.25)]"
          >
            <motion.h1
              animate={{ scale: [1, 1.15, 1], rotate: [-2, 2, -2] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="text-[#FF3366] text-6xl font-black tracking-widest drop-shadow-[0_4px_0px_rgba(0,0,0,0.6)] uppercase"
            >
              K. O.
            </motion.h1>
            
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mt-6 px-6 py-2 bg-[#FFEA30] text-[#070908] border-4 border-[#2D2219] font-black rounded-lg text-2xl uppercase tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,0.15)]"
            >
              {koMessage}
            </motion.div>
            
            <motion.p
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="text-[10px] text-slate-400 dark:text-[#00FF66]/60 tracking-widest mt-8 uppercase"
            >
              RESPAWNING FIGHTERS IN 3s...
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main SVG Battle Ground */}
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.1)] dark:drop-shadow-[0_0_20px_rgba(0,255,102,0.08)] overflow-visible"
        fill="none"
      >
        <ellipse cx="110" cy="270" rx="60" ry="12" fill="rgba(45,34,25,0.07)" className="dark:fill-[rgba(0,255,102,0.02)]" />
        <ellipse cx="290" cy="270" rx="60" ry="12" fill="rgba(45,34,25,0.07)" className="dark:fill-[rgba(0,255,102,0.02)]" />
        <line x1="20" y1="270" x2="380" y2="270" stroke="#2D2219" strokeWidth="5" className="dark:stroke-[#00ff66]/40" />

        {/* ==================== HP BARS ==================== */}
        {/* Bull HP Bar Border (Left) - Green */}
        <rect x="20" y="30" width="150" height="16" fill="#FAF7EE" stroke="#2D2219" strokeWidth="3" className="dark:fill-[#070908] dark:stroke-[#00ff66]" />
        {/* Bull HP Fill (drains from right to left, i.e., towards the center) */}
        <rect 
          x={20 + 3 + (144 - 144 * (bullHP / MAX_HP))} 
          y="33" 
          width={144 * (bullHP / MAX_HP)} 
          height="10" 
          fill="#00FF66" 
        />
        
        {/* Bear HP Bar Border (Right) - Red */}
        <rect x="230" y="30" width="150" height="16" fill="#FAF7EE" stroke="#2D2219" strokeWidth="3" className="dark:fill-[#070908] dark:stroke-[#ff3366]" />
        {/* Bear HP Fill (drains from left to right, i.e., towards the center) */}
        <rect 
          x="233" 
          y="33" 
          width={144 * (bearHP / MAX_HP)} 
          height="10" 
          fill="#FF3366" 
        />

        {/* HP Text labels */}
        <text x="20" y="22" fill="#2D2219" className="dark:fill-[#00FF66] retro-glow-green font-retro text-[10px] font-black tracking-wider uppercase">BULL: ${(bullHP / 1000).toFixed(1)}K / 20.0K</text>
        <text x="380" y="22" fill="#2D2219" className="dark:fill-[#FF3366] retro-glow-red font-retro text-[10px] font-black tracking-wider uppercase" textAnchor="end">BEAR: ${(bearHP / 1000).toFixed(1)}K / 20.0K</text>

        {/* ==================== BULL FIGHTER (LEFT) ==================== */}
        <g>
          <foreignObject x="30" y="80" width="160" height="200" className="overflow-visible">
            <motion.div
              animate={getBullMotion()}
              transition={{ type: 'spring', stiffness: 600, damping: 14 }}
              className="w-full h-full flex items-end justify-center"
            >
              <svg viewBox="0 0 120 150" width="120" height="150" className="overflow-visible">
                <path d="M 30,30 L 15,10 H 5 V 20 L 22,42 Z" fill="#F4EED8" stroke="#2D2219" strokeWidth="5.5" strokeLinejoin="round" className="dark:fill-[#070908] dark:stroke-[#00ff66]" />
                <path d="M 90,30 L 105,10 H 115 V 20 L 98,42 Z" fill="#F4EED8" stroke="#2D2219" strokeWidth="5.5" strokeLinejoin="round" className="dark:fill-[#070908] dark:stroke-[#00ff66]" />
                <rect x="25" y="40" width="70" height="90" rx="20" fill="#00D464" stroke="#2D2219" strokeWidth="6" className="dark:fill-[#070908] dark:stroke-[#00ff66]" />
                <rect x="35" y="125" width="18" height="20" rx="4" fill="#2D2219" stroke="#2D2219" strokeWidth="2" className="dark:fill-[#00ff66] dark:stroke-[#00ff66]" />
                <rect x="67" y="125" width="18" height="20" rx="4" fill="#2D2219" stroke="#2D2219" strokeWidth="2" className="dark:fill-[#00ff66] dark:stroke-[#00ff66]" />
                <path d="M 38,62 L 52,70 M 38,70 H 52" stroke="#2D2219" strokeWidth="4.5" className="dark:stroke-[#00ff66]" />
                <path d="M 82,62 L 68,70 M 82,70 H 68" stroke="#2D2219" strokeWidth="4.5" className="dark:stroke-[#00ff66]" />
                <rect x="42" y="70" width="8" height="8" fill="#FFEA30" className="dark:fill-[#00ff66]" />
                <rect x="70" y="70" width="8" height="8" fill="#FFEA30" className="dark:fill-[#00ff66]" />
                <circle cx="60" cy="92" r="10" fill="none" stroke="#FFD400" strokeWidth="4" className="dark:stroke-[#00ff66]" />
                <motion.g
                  animate={{
                    x: bullAnim === 'punch' ? 45 : 0,
                    y: bullAnim === 'punch' ? -10 : 0,
                  }}
                  transition={{ type: 'spring', stiffness: 500, damping: 10 }}
                >
                  <rect x="75" y="85" width="22" height="14" rx="4" fill="#00D464" stroke="#2D2219" strokeWidth="4" className="dark:fill-[#070908] dark:stroke-[#00ff66]" />
                  <rect x="88" y="77" width="25" height="25" rx="8" fill="#00FF66" stroke="#2D2219" strokeWidth="4.5" className="dark:fill-[#00ff66] dark:stroke-[#00ff66]" />
                </motion.g>
              </svg>
            </motion.div>
          </foreignObject>
        </g>

        {/* ==================== BEAR FIGHTER (RIGHT) - RED THEMED ==================== */}
        <g>
          <foreignObject x="210" y="80" width="160" height="200" className="overflow-visible">
            <motion.div
              animate={getBearMotion()}
              transition={{ type: 'spring', stiffness: 600, damping: 14 }}
              className="w-full h-full flex items-end justify-center"
            >
              <svg viewBox="0 0 120 150" width="120" height="150" className="overflow-visible">
                {/* Left Ear */}
                <circle cx="35" cy="45" r="14" fill="#D24855" stroke="#2D2219" strokeWidth="5.5" className="dark:fill-[#070908] dark:stroke-[#ff3366]" />
                <circle cx="35" cy="45" r="7" fill="#FFCCD2" className="dark:fill-[#ff3366]/10" />
                {/* Right Ear */}
                <circle cx="85" cy="45" r="14" fill="#D24855" stroke="#2D2219" strokeWidth="5.5" className="dark:fill-[#070908] dark:stroke-[#ff3366]" />
                <circle cx="85" cy="45" r="7" fill="#FFCCD2" className="dark:fill-[#ff3366]/10" />
                {/* Main Body */}
                <rect x="25" y="45" width="70" height="85" rx="20" fill="#D24855" stroke="#2D2219" strokeWidth="6" className="dark:fill-[#070908] dark:stroke-[#ff3366]" />
                {/* Legs */}
                <rect x="35" y="125" width="18" height="20" rx="4" fill="#2D2219" stroke="#2D2219" strokeWidth="2" className="dark:fill-[#ff3366] dark:stroke-[#ff3366]" />
                <rect x="67" y="125" width="18" height="20" rx="4" fill="#2D2219" stroke="#2D2219" strokeWidth="2" className="dark:fill-[#ff3366] dark:stroke-[#ff3366]" />
                {/* Eyes */}
                <path d="M 38,64 L 50,72 M 38,72 H 50" stroke="#2D2219" strokeWidth="4.5" className="dark:stroke-[#ff3366]" />
                <path d="M 82,64 L 70,72 M 82,72 H 70" stroke="#2D2219" strokeWidth="4.5" className="dark:stroke-[#ff3366]" />
                <rect x="42" y="72" width="8" height="8" fill="#FF3366" className="dark:fill-[#ff3366]" />
                <rect x="70" y="72" width="8" height="8" fill="#FF3366" className="dark:fill-[#ff3366]" />
                {/* Snout */}
                <ellipse cx="60" cy="94" rx="14" ry="10" fill="#FAF7EE" stroke="#2D2219" strokeWidth="4" className="dark:fill-[#070908] dark:stroke-[#ff3366]" />
                <rect x="56" y="88" width="8" height="6" rx="2" fill="#2D2219" className="dark:fill-[#ff3366]" />
                {/* Left Arm punching */}
                <motion.g
                  animate={{
                    x: bearAnim === 'punch' ? -45 : 0,
                    y: bearAnim === 'punch' ? -10 : 0,
                  }}
                  transition={{ type: 'spring', stiffness: 500, damping: 10 }}
                >
                  <rect x="23" y="85" width="22" height="14" rx="4" fill="#D24855" stroke="#2D2219" strokeWidth="4" className="dark:fill-[#070908] dark:stroke-[#ff3366]" />
                  <rect x="7" y="77" width="25" height="25" rx="8" fill="#FF3366" stroke="#2D2219" strokeWidth="4.5" className="dark:fill-[#ff3366] dark:stroke-[#ff3366]" />
                </motion.g>
              </svg>
            </motion.div>
          </foreignObject>
        </g>
      </svg>
    </div>
  );
}
