'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Particle {
  id: number;
  x: number;
  y: number;
  randomX: number;
  color: string;
}

interface PopcatProps {
  onPop: () => void;
}

// Retro arcade neon colors
const COLORS = [
  '#00FF66', // Phosphor Green
  '#FF3366', // Retro Pink
  '#00D4FF', // Cyan
  '#FFCC00', // Arcade Yellow
  '#FF6600', // Tangerine
  '#CC33FF', // 8-Bit Purple
];

let audioCtx: AudioContext | null = null;

// Audio synth function for the retro 8-bit pop sound
const playPopSound = () => {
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

    // Chiptune style arpeggio / rapid pitch sweep
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.setValueAtTime(880, now + 0.03);

    // Volume envelope (fast decay)
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.start(now);
    osc.stop(now + 0.12);
  } catch (err) {
    console.error('Failed to play synthesized sound:', err);
  }
};

export default function Popcat({ onPop }: PopcatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const particleIdRef = useRef(0);

  // Trigger mouth open/close and sound
  const handleInteraction = (clientX: number, clientY: number) => {
    playPopSound();
    setIsOpen(true);
    onPop();

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const newParticle: Particle = {
        id: particleIdRef.current++,
        x,
        y,
        randomX: (Math.random() - 0.5) * 120, // drift slightly wider for arcade look
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      };

      setParticles((prev) => [...prev, newParticle]);
    }
  };

  // Close mouth after 100ms
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setIsOpen(false);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Clean up old particles
  useEffect(() => {
    if (particles.length > 0) {
      const timer = setTimeout(() => {
        setParticles((prev) => prev.slice(1));
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [particles]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleInteraction(e.clientX, e.clientY);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[450px] aspect-[4/5] mx-auto select-none cursor-pointer flex items-end justify-center pb-8 touch-none"
      onPointerDown={handlePointerDown}
    >
      {/* Floating Particles Container */}
      <AnimatePresence>
        {particles.map((particle) => (
          <motion.span
            key={particle.id}
            initial={{ opacity: 1, scale: 0.8, y: 0, x: 0 }}
            animate={{
              opacity: 0,
              scale: 1.8,
              y: -150,
              x: particle.randomX,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="absolute font-retro text-4xl font-extrabold pointer-events-none select-none z-30 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
            style={{
              top: particle.y - 20,
              left: particle.x - 20,
              color: particle.color,
            }}
          >
            +1
          </motion.span>
        ))}
      </AnimatePresence>

      {/* SVG Popcat/TV Illustration */}
      <motion.div
        className="w-[95%] h-[95%] relative select-none"
        animate={{
          scale: isOpen ? 0.92 : 1,
          y: isOpen ? 10 : 0,
        }}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 12,
        }}
      >
        <svg
          viewBox="0 0 400 370"
          className="w-full h-full drop-shadow-[4px_4px_0px_rgba(45,34,25,0.15)] dark:drop-shadow-[0_0_15px_rgba(0,255,102,0.25)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Antennas */}
          <line x1="160" y1="80" x2="110" y2="30" stroke="#2D2219" strokeWidth="6.5" strokeLinecap="round" className="dark:stroke-[#00ff66]" />
          <circle cx="110" cy="30" r="8" fill="#2D2219" className="dark:fill-[#00ff66]" />
          
          <line x1="240" y1="80" x2="290" y2="30" stroke="#2D2219" strokeWidth="6.5" strokeLinecap="round" className="dark:stroke-[#00ff66]" />
          <circle cx="290" cy="30" r="8" fill="#2D2219" className="dark:fill-[#00ff66]" />

          {/* Base Shadow */}
          <ellipse cx="200" cy="345" rx="140" ry="10" fill="rgba(45,34,25,0.08)" className="dark:fill-[rgba(0,255,102,0.03)]" />

          {/* Outer TV Cabinet Shadow Block (makes it 3D retro) */}
          <rect x="44" y="84" width="312" height="236" rx="20" fill="#2D2219" className="dark:fill-[#00ff66]/10" />

          {/* Outer TV Cabinet Body */}
          <rect x="40" y="80" width="312" height="236" rx="20" fill="#EDE8D5" stroke="#2D2219" strokeWidth="8" className="dark:fill-[#070908] dark:stroke-[#00ff66]" />

          {/* Bottom Base (thick dark bar at the bottom bezel) */}
          <path d="M 44,285 L 348,285 L 348,296 A 16,16 0 0 1 332,312 L 60,312 A 16,16 0 0 1 44,296 Z" fill="#2D2219" className="dark:fill-[#00ff66]/20 dark:stroke-[#00ff66] dark:stroke-width-2" />
          
          {/* Bottom capsule detail on the left bezel */}
          <rect x="68" y="293" width="30" height="8" rx="4" fill="#EDE8D5" className="dark:fill-[#00ff66]" />

          {/* Vertical Bezel Divider Line */}
          <line x1="260" y1="84" x2="260" y2="285" stroke="#2D2219" strokeWidth="6" className="dark:stroke-[#00ff66]" />

          {/* Speaker Grille lines (top right) */}
          <line x1="278" y1="110" x2="330" y2="110" stroke="#2D2219" strokeWidth="6" strokeLinecap="round" className="dark:stroke-[#00ff66]" />
          <line x1="278" y1="125" x2="330" y2="125" stroke="#2D2219" strokeWidth="6" strokeLinecap="round" className="dark:stroke-[#00ff66]" />
          <line x1="278" y1="140" x2="330" y2="140" stroke="#2D2219" strokeWidth="6" strokeLinecap="round" className="dark:stroke-[#00ff66]" />

          {/* Sliders (bottom right) */}
          {/* Left Slider Slot & Knob */}
          <line x1="288" y1="175" x2="288" y2="245" stroke="#2D2219" strokeWidth="5" strokeLinecap="round" className="dark:stroke-[#00ff66]" />
          <motion.rect
            x="279"
            y={isOpen ? 185 : 215}
            width="18"
            height="10"
            rx="2"
            fill="#2D2219"
            className="dark:fill-[#00ff66]"
            transition={{ type: 'spring', stiffness: 300, damping: 15 }}
          />

          {/* Right Slider Slot & Knob */}
          <line x1="320" y1="175" x2="320" y2="245" stroke="#2D2219" strokeWidth="5" strokeLinecap="round" className="dark:stroke-[#00ff66]" />
          <motion.rect
            x="311"
            y={isOpen ? 225 : 195}
            width="18"
            height="10"
            rx="2"
            fill="#2D2219"
            className="dark:fill-[#00ff66]"
            transition={{ type: 'spring', stiffness: 300, damping: 15 }}
          />

          {/* Screen Box (flashes gold/green on click) */}
          <rect
            x="60"
            y="100"
            width="180"
            height="165"
            rx="25"
            stroke="#2D2219"
            strokeWidth="8"
            className={`transition-colors duration-75 dark:stroke-[#00ff66] ${
              isOpen 
                ? 'fill-[#FFEA30] dark:fill-[#00FF66]' 
                : 'fill-[#FF5E3D] dark:fill-[#22070a]'
            }`}
          />

          {/* Screen Face Content */}
          {/* Left Eye */}
          <rect
            x="105"
            y="138"
            width="14"
            height="22"
            className={`transition-colors duration-75 ${
              isOpen 
                ? 'fill-[#2D2219] dark:fill-[#070908]' 
                : 'fill-[#FFEA30] dark:fill-[#FF3366]'
            }`}
          />

          {/* Right Eye */}
          <rect
            x="181"
            y="138"
            width="14"
            height="22"
            className={`transition-colors duration-75 ${
              isOpen 
                ? 'fill-[#2D2219] dark:fill-[#070908]' 
                : 'fill-[#FFEA30] dark:fill-[#FF3366]'
            }`}
          />

          {/* Dynamic Mouth */}
          {!isOpen ? (
            /* Smile Mouth (pixelated path matching logo) */
            <path
              d="M 94,188 h 8 v 8 h 8 v 8 h 80 v -8 h 8 v -8 h 8"
              fill="none"
              strokeWidth="7"
              strokeLinecap="square"
              className="stroke-[#FFEA30] dark:stroke-[#FF3366] transition-colors duration-75"
            />
          ) : (
            /* Open Mouth (hollow pixel square) */
            <rect
              x="126"
              y="186"
              width="48"
              height="32"
              fill="none"
              strokeWidth="7"
              strokeLinecap="square"
              className="stroke-[#2D2219] dark:stroke-[#070908] transition-colors duration-75"
            />
          )}
        </svg>
      </motion.div>
    </div>
  );
}
