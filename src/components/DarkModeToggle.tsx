'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function DarkModeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
      setTheme('dark');
      document.documentElement.classList.add('dark');
    } else {
      setTheme('light');
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    if (theme === 'light') {
      setTheme('dark');
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      setTheme('light');
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <button
      onClick={toggleTheme}
      className="w-9 h-9 flex items-center justify-center bg-[#FAF7EE] hover:bg-[#2D2219]/5 dark:bg-[#070908] dark:hover:bg-[#00FF66]/10 text-[#2D2219] dark:text-[#00FF66] rounded border-2 border-[#2D2219] dark:border-[#00FF66] shadow-[2px_2px_0px_0px_currentColor] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_0px_currentColor] overflow-hidden"
      aria-label="Toggle theme"
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme === 'light' ? (
          <motion.div
            key="light"
            initial={{ y: 15, opacity: 0, rotate: 45 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: -15, opacity: 0, rotate: -45 }}
            transition={{ duration: 0.15 }}
          >
            <Sun className="w-4 h-4 text-[#E07A5F] fill-current" />
          </motion.div>
        ) : (
          <motion.div
            key="dark"
            initial={{ y: 15, opacity: 0, rotate: -45 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: -15, opacity: 0, rotate: 45 }}
            transition={{ duration: 0.15 }}
          >
            <Moon className="w-4 h-4 text-[#00FF66] fill-[#00FF66]/20" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}
