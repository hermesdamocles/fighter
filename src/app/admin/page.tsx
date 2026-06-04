'use client';

import React, { useState, useEffect } from 'react';
import { Shield, Key, FileText, BadgeAlert, BadgeCheck, ArrowLeft, Info } from 'lucide-react';
import Link from 'next/link';

export default function AdminPage() {
  const [contractAddress, setContractAddress] = useState('');
  const [passcode, setPasscode] = useState('');
  
  const [currentTokenInfo, setCurrentTokenInfo] = useState<{ name: string; symbol: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load current settings on mount
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/admin');
        const data = await res.json();
        if (!data.error) {
          setContractAddress(data.contractAddress);
          setCurrentTokenInfo({ name: data.tokenName, symbol: data.tokenSymbol });
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      }
    }
    loadSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const response = await fetch('/api/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contractAddress,
          passcode,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setStatusMessage({
          type: 'error',
          text: result.error || 'Failed to update settings',
        });
      } else {
        setStatusMessage({
          type: 'success',
          text: `Success! Resolved token: ${result.data.tokenName} (${result.data.tokenSymbol})`,
        });
        setCurrentTokenInfo({ name: result.data.tokenName, symbol: result.data.tokenSymbol });
        setPasscode('');
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: 'Network error occurred. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4EED8] dark:bg-[#070908] flex flex-col justify-center items-center p-4 font-retro crt-screen crt-screen-flicker selection:bg-transparent">
      
      {/* Container Box */}
      <div className="w-full max-w-md bg-[#FAF7EE] dark:bg-[#0c0d10] border-4 border-[#2D2219] dark:border-[#00FF66] rounded-xl retro-box-shadow p-6 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b-4 border-[#2D2219] dark:border-[#00FF66] pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-[#E07A5F] dark:text-[#00FF66]" />
            <h1 className="text-2xl font-black tracking-wider text-[#2D2219] dark:text-[#00FF66] retro-glow">
              ADMIN PANEL
            </h1>
          </div>
          <Link
            href="/"
            className="flex items-center gap-1 text-xs font-bold border-2 border-[#2D2219] dark:border-[#00FF66] px-2.5 py-1 rounded bg-[#FAF7EE] dark:bg-[#070908] text-[#2D2219] dark:text-[#00FF66] shadow-[2px_2px_0px_0px_currentColor] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_0px_currentColor]"
          >
            <ArrowLeft className="w-3 h-3" />
            GAME
          </Link>
        </div>

        {/* Current Active Token Info Card */}
        {currentTokenInfo && (
          <div className="mb-5 p-3.5 bg-[#FAF7EE] dark:bg-[#070908] border-2 border-[#2D2219] dark:border-[#00FF66] rounded-lg text-xs font-bold flex flex-col gap-1 text-slate-600 dark:text-[#00FF66]/80">
            <span className="uppercase text-[10px] text-slate-400">ACTIVE TOKEN DISPLAY:</span>
            <div className="text-sm font-black text-[#2D2219] dark:text-[#00FF66]">
              {currentTokenInfo.name} ({currentTokenInfo.symbol})
            </div>
          </div>
        )}

        {/* Notices */}
        {statusMessage && (
          <div
            className={`mb-5 p-3.5 border-2 rounded flex items-start gap-2.5 text-sm ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400'
                : 'bg-rose-50 border-rose-500 text-rose-800 dark:bg-rose-950/20 dark:text-rose-400'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <BadgeCheck className="w-5 h-5 flex-shrink-0 text-emerald-500" />
            ) : (
              <BadgeAlert className="w-5 h-5 flex-shrink-0 text-rose-500" />
            )}
            <span className="font-bold leading-tight uppercase">{statusMessage.text}</span>
          </div>
        )}

        {/* Form Console */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          
          {/* Contract Address */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-bold text-[#2D2219] dark:text-[#00FF66]/80 uppercase flex items-center gap-1">
              <FileText className="w-4 h-4" />
              CONTRACT ADDRESS (CA):
            </label>
            <input
              type="text"
              required
              value={contractAddress}
              onChange={(e) => setContractAddress(e.target.value)}
              placeholder="Paste Token Contract Address..."
              className="bg-[#FAF7EE] dark:bg-[#070908] border-2 border-[#2D2219] dark:border-[#00FF66] rounded p-2 text-base outline-none focus:bg-white dark:focus:bg-black/35 text-[#2D2219] dark:text-[#00FF66] placeholder:text-[#2D2219]/30 font-sans"
            />
            
            {/* Auto-Resolve Description Helper */}
            <div className="flex items-start gap-1 text-[11px] font-bold text-slate-400 mt-1">
              <Info className="w-3.5 h-3.5 flex-shrink-0 text-sky-500" />
              <span className="uppercase leading-tight">
                TOKEN NAME AND TICKER SYMBOL ARE RESOLVED AUTOMATICALLY FROM DEXSCREENER ON COMMIT.
              </span>
            </div>
          </div>

          {/* Admin Passcode */}
          <div className="flex flex-col gap-1.5 border-t-2 border-[#2D2219]/10 dark:border-[#00FF66]/10 pt-4 mt-2">
            <label className="text-sm font-bold text-[#2D2219] dark:text-[#00FF66]/80 uppercase flex items-center gap-1">
              <Key className="w-4 h-4 text-[#E07A5F]" />
              ADMIN PASSCODE:
            </label>
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter Admin Passcode..."
              className="bg-[#FAF7EE] dark:bg-[#070908] border-2 border-[#2D2219] dark:border-[#00FF66] rounded p-2 text-base outline-none focus:bg-white dark:focus:bg-black/35 text-[#2D2219] dark:text-[#00FF66] tracking-wider placeholder:text-[#2D2219]/30"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-4 py-2.5 bg-[#E07A5F] dark:bg-[#00FF66] text-[#FAF7EE] dark:text-[#070908] text-base font-black tracking-widest rounded border-2 border-[#2D2219] dark:border-[#00FF66] shadow-[3px_3px_0px_0px_rgba(0,0,0,0.85)] dark:shadow-[3px_3px_0px_0px_rgba(0,255,102,0.2)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.85)] hover:bg-[#E07A5F]/90 dark:hover:bg-[#00FF66]/90 disabled:opacity-50 transition-all uppercase"
          >
            {isLoading ? 'RESOLVING DEX DETAILS...' : 'COMMIT COIN CONTRACT'}
          </button>
        </form>
      </div>

      <footer className="mt-8 text-xs font-bold text-slate-500 dark:text-[#00FF66]/40 uppercase tracking-widest">
        SECURE ADMINISTRATIVE INTERFACE ONLINE
      </footer>
    </div>
  );
}
