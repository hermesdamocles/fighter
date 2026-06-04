'use client';

import React, { useState, useEffect, useRef } from 'react';
import BattleArena, { ActionType } from '@/components/BattleArena';
import { Copy, Check, TrendingUp, Activity, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Home() {
  // Token settings
  const [tokenName, setTokenName] = useState('Retro Coin');
  const [tokenSymbol, setTokenSymbol] = useState('RETRO');
  const [contractAddress, setContractAddress] = useState('0x38b6e53ffe64668dfa63812311a245120c224ba3');
  const [dexUrl, setDexUrl] = useState('https://dexscreener.com');
  
  // Market stats
  const [price, setPrice] = useState<number>(0.0);
  const [priceChange24h, setPriceChange24h] = useState<number>(0.0);
  const [recentBuys, setRecentBuys] = useState<any[]>([]);
  const [recentSells, setRecentSells] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  // Real-time animation trigger state
  const [lastAction, setLastAction] = useState<{ type: ActionType; timestamp: number; volumeUsd?: number } | null>(null);

  // Set of processed transaction IDs to avoid duplicate punches
  const processedTradeIdsRef = useRef<Set<string>>(new Set());

  // 1. Initial Load of Token Details
  useEffect(() => {
    async function loadStats() {
      try {
        let activeCA = '';
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const urlCA = params.get('ca')?.trim();
          if (urlCA) {
            activeCA = urlCA;
          } else {
            const localCA = localStorage.getItem('fight_trade_ca')?.trim();
            if (localCA) {
              activeCA = localCA;
            }
          }
        }

        const endpoint = activeCA ? `/api/trades?ca=${activeCA}` : '/api/trades';
        const res = await fetch(endpoint);
        const data = await res.json();

        if (!data.error) {
          setTokenName(data.tokenName || 'Retro Coin');
          setTokenSymbol(data.tokenSymbol || 'RETRO');
          setContractAddress(data.contractAddress);
          setPrice(data.price);
          setPriceChange24h(data.priceChange24h);
          setDexUrl(data.dexUrl);

          // Populate the processed transactions cache with current trades
          if (data.trades && Array.isArray(data.trades)) {
            data.trades.forEach((t: any) => {
              processedTradeIdsRef.current.add(t.id);
            });
            const buys = data.trades.filter((t: any) => t.type.toLowerCase() === 'buy').slice(0, 4).map((t: any) => ({
              id: t.id,
              volumeUsd: t.volumeUsd,
              timestamp: new Date(t.timestamp).toLocaleTimeString()
            }));
            const sells = data.trades.filter((t: any) => t.type.toLowerCase() === 'sell').slice(0, 4).map((t: any) => ({
              id: t.id,
              volumeUsd: t.volumeUsd,
              timestamp: new Date(t.timestamp).toLocaleTimeString()
            }));
            setRecentBuys(buys);
            setRecentSells(sells);
          }
        }
      } catch (err) {
        console.error('Failed to load initial token stats:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadStats();
  }, []);

  // 2. Setup Live Price and Trades Polling (every 0.5 seconds)
  useEffect(() => {
    if (isLoading || !contractAddress) return;

    const pollInterval = setInterval(async () => {
      try {
        const endpoint = contractAddress ? `/api/trades?ca=${contractAddress}` : '/api/trades';
        const res = await fetch(endpoint);
        const data = await res.json();

        if (data.error) return;

        // Update basic states
        if (data.price > 0) {
          setPrice(data.price);
          setPriceChange24h(data.priceChange24h);
          setDexUrl(data.dexUrl);
          setTokenName(data.tokenName);
          setTokenSymbol(data.tokenSymbol);
        }

        // Process incoming transactions for punches
        if (data.trades && Array.isArray(data.trades)) {
          // Filter out trades we've already rendered
          const newTrades = data.trades.filter((t: any) => !processedTradeIdsRef.current.has(t.id));
          
          if (newTrades.length > 0) {
            // Sort chronologically (oldest to newest)
            newTrades.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

            // Stagger animations with 250ms spacing to create clean combos on rapid trades
            newTrades.forEach((trade: any, index: number) => {
              setTimeout(() => {
                setLastAction({
                  type: trade.type.toUpperCase() as ActionType,
                  timestamp: Date.now(),
                  volumeUsd: trade.volumeUsd
                });

                // Add to respective list
                if (trade.type.toLowerCase() === 'buy') {
                  setRecentBuys((prev) => {
                    const updated = [{
                      id: trade.id,
                      volumeUsd: trade.volumeUsd,
                      timestamp: new Date().toLocaleTimeString()
                    }, ...prev];
                    return updated.slice(0, 4);
                  });
                } else {
                  setRecentSells((prev) => {
                    const updated = [{
                      id: trade.id,
                      volumeUsd: trade.volumeUsd,
                      timestamp: new Date().toLocaleTimeString()
                    }, ...prev];
                    return updated.slice(0, 4);
                  });
                }
              }, index * 250);

              // Cache trade ID
              processedTradeIdsRef.current.add(trade.id);
            });
          }
        }
      } catch (e) {
        console.error('Polling price and trades tick failed:', e);
      }
    }, 500);

    return () => clearInterval(pollInterval);
  }, [isLoading, contractAddress]);

  const handleCopyCA = async () => {
    try {
      await navigator.clipboard.writeText(contractAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy CA failed:', err);
    }
  };

  const isUptrend = priceChange24h >= 0;
  const twitterUrl = "https://x.com/fight_trade";

  return (
    <div className="min-h-screen flex flex-col justify-between select-none overflow-hidden relative pb-8 crt-screen crt-screen-flicker">
      
      {/* Top Header */}
      <header className="w-full flex items-center justify-between px-6 py-4 z-20 font-retro">
        {/* Left Side: Green Theme */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-transparent text-[#00FF66] flex items-center justify-center border-2 border-[#00FF66] shadow-[2px_2px_0px_0px_#00FF66] retro-glow-green">
            <TrendingUp className="w-4.5 h-4.5 text-[#00FF66]" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-lg font-black tracking-wider text-[#00FF66] retro-glow-green uppercase">
              {tokenName} ({tokenSymbol})
            </span>
          </div>
        </div>

        {/* Right Side: Red Theme */}
        <div className="flex items-center gap-3">
          <a
            href={twitterUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-4 py-1.5 bg-transparent text-[#FF3366] text-xs font-bold rounded border-2 border-[#FF3366] shadow-[2px_2px_0px_0px_#FF3366] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_0px_#FF3366] hover:bg-[#FF3366]/10 retro-glow-red"
          >
            <svg className="w-3.5 h-3.5 fill-current text-[#FF3366]" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            TWITTER
          </a>
        </div>
      </header>

      {/* Main Container */}
      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-400 font-retro">
          <div className="w-8 h-8 border-4 border-dashed border-[#2D2219] dark:border-[#00FF66] animate-spin mb-4" />
          <p className="text-sm font-bold tracking-wider uppercase text-slate-500 dark:text-[#00FF66] retro-glow">CONNECTING BLOCKCHAIN...</p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between items-center px-4 py-2 relative w-full max-w-lg mx-auto">
          
          {/* Ticker & CA Panel */}
          <div className="w-full text-center flex flex-col items-center gap-2">
            
            {/* Live USD Ticker */}
            <div className="font-retro flex flex-col items-center w-full">
              {/* Vertically split heading text */}
              <span 
                className="text-xs font-black tracking-widest uppercase flex items-center gap-1.5 justify-center w-full"
                style={{
                  backgroundImage: 'linear-gradient(to right, #00FF66 50%, #FF3366 50%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                <Activity className="w-3.5 h-3.5 animate-pulse" style={{ color: '#00FF66' }} />
                LIVE BLOCKCHAIN PRICE
              </span>

              {/* Price text is perfectly centered */}
              <div className="relative flex items-center justify-center mt-0.5 w-full">
                <span
                  className="text-5xl sm:text-6xl md:text-7xl font-black transition-colors duration-200 uppercase text-center"
                  style={{
                    backgroundImage: 'linear-gradient(to right, #00FF66 50%, #FF3366 50%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 0 8px rgba(0, 255, 102, 0.15)) drop-shadow(0 0 8px rgba(255, 51, 102, 0.15))'
                  }}
                >
                  ${price > 0 ? price.toFixed(6) : '0.000000'}
                </span>
              </div>

              {/* Percentage Change indicator centered underneath the price */}
              {price > 0 && (
                <div className="flex justify-center mt-1">
                  <span
                    className={`text-xs font-extrabold px-1.5 py-0.5 rounded border border-current ${
                      isUptrend 
                        ? 'text-[#00FF66] border-[#00FF66] bg-[#00FF66]/5 retro-glow-green' 
                        : 'text-[#FF3366] border-[#FF3366] bg-[#FF3366]/5 retro-glow-red'
                    }`}
                  >
                    {isUptrend ? '+' : ''}{priceChange24h.toFixed(2)}%
                  </span>
                </div>
              )}
            </div>

            {/* Trading & Copy CA widgets */}
            {contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000' && (
              <div className="grid grid-cols-2 gap-8 font-retro mt-3 w-full max-w-md px-4">
                {/* Copy CA (Green Theme on Left, right-aligned) */}
                <div className="flex justify-end">
                  <div
                    onClick={handleCopyCA}
                    className="flex items-center gap-2 px-3 py-1.5 bg-transparent border-2 border-[#00FF66] rounded text-xs font-bold text-[#00FF66] cursor-pointer shadow-[2px_2px_0px_0px_#00FF66] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_0px_#00FF66] hover:bg-[#00FF66]/5 retro-glow-green"
                  >
                    <span>CA: {contractAddress.slice(0, 6)}...{contractAddress.slice(-4)}</span>
                    {copied ? <Check className="w-3.5 h-3.5 text-[#00FF66]" /> : <Copy className="w-3.5 h-3.5 text-[#00FF66]" />}
                  </div>
                </div>

                {/* DexScreener Link (Red Theme on Right, left-aligned) */}
                <div className="flex justify-start">
                  <a
                    href={dexUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-transparent text-[#FF3366] text-xs font-bold rounded border-2 border-[#FF3366] shadow-[2px_2px_0px_0px_#FF3366] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_0px_#FF3366] hover:bg-[#FF3366]/5 retro-glow-red"
                  >
                    TRADE ON DEX
                    <ExternalLink className="w-3.5 h-3.5 text-[#FF3366]" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Battle Arena */}
          <div className="w-full flex-1 flex items-center justify-center min-h-[220px]">
            <BattleArena lastAction={lastAction} contractAddress={contractAddress} />
          </div>

          {/* Live Trades Terminal */}
          <div className="w-full px-2 my-2 font-retro">
            {/* Split border wrapper */}
            <div 
              className="bg-transparent rounded-lg p-3 shadow-[2px_2px_0px_0px_currentColor]"
              style={{
                borderImage: 'linear-gradient(to right, #00FF66 50%, #FF3366 50%) 1',
                borderWidth: '2px',
                borderStyle: 'solid'
              }}
            >
              {/* Split bottom border header */}
              <div 
                className="flex items-center justify-between border-b-2 border-transparent pb-1.5 mb-2 text-[10px] font-black tracking-wider"
                style={{
                  borderImage: 'linear-gradient(to right, #00FF66 50%, #FF3366 50%) 1',
                  borderWidth: '0 0 2px 0',
                  borderStyle: 'solid'
                }}
              >
                <span className="flex items-center gap-1 text-[#00FF66] retro-glow-green">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00FF66] animate-ping" />
                  LIVE BUYS (GREEN SIDE)
                </span>
                <span className="text-[#FF3366] retro-glow-red">LIVE SELLS (RED SIDE)</span>
              </div>

              {/* Feed logs with Left/Right visual alignment in 2 separate columns */}
              <div className="grid grid-cols-2 gap-6 h-[90px] overflow-hidden">
                {/* Left Column: BUYs (Green) */}
                <div className="flex flex-col gap-1.5 border-r border-[#00FF66]/10 pr-3 justify-start">
                  {recentBuys.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-[10px] text-slate-500/30 uppercase tracking-widest">
                        No recent buys
                      </p>
                    </div>
                  ) : (
                    <AnimatePresence initial={false}>
                      {recentBuys.map((b) => (
                        <motion.div
                          key={b.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center justify-between text-xs font-bold text-[#00FF66] retro-glow-green"
                        >
                          <span className="text-[#00FF66]/40 text-[9px]">[{b.timestamp}]</span>
                          <span className="font-mono text-[#00FF66]">
                            ${b.volumeUsd ? b.volumeUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                          </span>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  )}
                </div>

                {/* Right Column: SELLs (Red) */}
                <div className="flex flex-col gap-1.5 pl-3 justify-start">
                  {recentSells.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-[10px] text-slate-500/30 uppercase tracking-widest">
                        No recent sells
                      </p>
                    </div>
                  ) : (
                    <AnimatePresence initial={false}>
                      {recentSells.map((s) => (
                        <motion.div
                          key={s.id}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center justify-between text-xs font-bold text-[#FF3366] retro-glow-red"
                        >
                          <span className="font-mono text-[#FF3366]">
                            ${s.volumeUsd ? s.volumeUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                          </span>
                          <span className="text-[#FF3366]/40 text-[9px]">[{s.timestamp}]</span>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
