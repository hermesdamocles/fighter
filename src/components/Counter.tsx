'use client';

import React, { useEffect, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';

interface CounterProps {
  value: number;
  label?: string;
  localValue?: number;
}

export default function Counter({ value, label = 'GLOBAL POPS', localValue = 0 }: CounterProps) {
  const controls = useAnimation();
  const [prevValue, setPrevValue] = useState(value);

  useEffect(() => {
    if (value > prevValue) {
      controls.start({
        scale: [1, 1.15, 1],
        transition: { duration: 0.12, ease: 'easeOut' },
      });
      setPrevValue(value);
    } else {
      setPrevValue(value);
    }
  }, [value, controls, prevValue]);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(num);
  };

  return (
    <div className="flex flex-col items-center justify-center select-none text-center py-2 font-retro">
      {/* Label */}
      <span className="text-sm sm:text-base font-bold tracking-widest text-slate-500 dark:text-[#00FF66]/70 uppercase">
        {label}
      </span>

      {/* Global Count */}
      <motion.h1
        animate={controls}
        className="text-6xl sm:text-7xl md:text-8xl font-black tracking-normal text-slate-800 dark:text-[#00FF66] my-1 retro-glow selection:bg-transparent"
      >
        {formatNumber(value)}
      </motion.h1>

      {/* User Contribution Count */}
      {localValue > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm sm:text-base font-bold px-3 py-0.5 bg-[#E07A5F]/15 dark:bg-[#00FF66]/10 text-[#E07A5F] dark:text-[#00FF66] border-2 border-current rounded-md mt-1 retro-glow"
        >
          YOUR SCORE: <span className="font-extrabold">{formatNumber(localValue)}</span>
        </motion.div>
      )}
    </div>
  );
}
