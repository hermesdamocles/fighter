import { NextResponse, NextRequest } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const configPath = path.join(process.cwd(), 'src/data/config.json');

export const dynamic = 'force-dynamic';

// Server-side cache to bypass Next.js caching quirks and enforce exact 2s TTL
let lastFetchedData: any = null;
let lastFetchTimestamp = 0;
const CACHE_TTL_MS = 1500; 

export async function GET(request: NextRequest) {
  try {
    // 1. Read config.json
    let config;
    try {
      const configData = await fs.readFile(configPath, 'utf8');
      config = JSON.parse(configData);
    } catch (e) {
      // Fallback configuration if file does not exist
      config = {
        contractAddress: '0x38b6e53ffe64668dfa63812311a245120c224ba3',
        tokenName: 'Retro Coin',
        tokenSymbol: 'RETRO',
        chainId: 'ethereum',
        pairAddress: '',
        dexUrl: 'https://dexscreener.com'
      };
    }

    const { contractAddress, chainId, pairAddress, tokenName, tokenSymbol, dexUrl } = config;

    let activeContractAddress = contractAddress;
    let dynamicTokenName = tokenName;
    let dynamicTokenSymbol = tokenSymbol;
    let liveDexUrl = dexUrl;
    let activePairAddress = pairAddress;
    let activeChainId = chainId;

    const { searchParams } = new URL(request.url);
    const caParam = searchParams.get('ca')?.trim();
    
    let isOverridden = false;
    if (caParam && caParam.toLowerCase() !== contractAddress.toLowerCase()) {
      activeContractAddress = caParam;
      dynamicTokenName = 'Loading Token...';
      dynamicTokenSymbol = 'TOKEN';
      liveDexUrl = `https://dexscreener.com/search?q=${caParam}`;
      activePairAddress = '';
      activeChainId = 'ethereum';
      isOverridden = true;
    }

    if (!activeContractAddress || activeContractAddress === '0x0000000000000000000000000000000000000000') {
      return NextResponse.json({
        price: 0.0,
        priceChange24h: 0.0,
        trades: [],
        contractAddress: activeContractAddress,
        tokenSymbol: dynamicTokenSymbol,
        tokenName: dynamicTokenName
      }, {
        headers: {
          'Cache-Control': 'no-store, max-age=0, must-revalidate',
        }
      });
    }

    // 2. Return cached response if TTL has not expired and it matches the current contract address
    const now = Date.now();
    if (lastFetchedData && 
        lastFetchedData.contractAddress.toLowerCase() === activeContractAddress.toLowerCase() && 
        (now - lastFetchTimestamp < CACHE_TTL_MS)) {
      return NextResponse.json(lastFetchedData, {
        headers: {
          'Cache-Control': 'no-store, max-age=0, must-revalidate',
        }
      });
    }

    let currentPrice = 0.0;
    let priceChange24h = 0.0;

    // 3. Fetch current price and ensure we have the pool address from DexScreener
    try {
      const dexRes = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${activeContractAddress}`, {
        cache: 'no-store'
      });
      const dexData = await dexRes.json();
      
      if (dexData.pairs && dexData.pairs.length > 0) {
        // Sort pairs by liquidity to fetch the primary pool
        const sorted = dexData.pairs.sort((a: any, b: any) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
        const primaryPair = sorted[0];
        currentPrice = parseFloat(primaryPair.priceUsd) || 0.0;
        priceChange24h = parseFloat(primaryPair.priceChange?.h24) || 0.0;
        liveDexUrl = primaryPair.url || liveDexUrl;

        if (isOverridden) {
          activePairAddress = primaryPair.pairAddress;
          activeChainId = primaryPair.chainId;
          dynamicTokenName = primaryPair.baseToken?.name || dynamicTokenName;
          dynamicTokenSymbol = primaryPair.baseToken?.symbol?.toUpperCase() || dynamicTokenSymbol;
        } else {
          dynamicTokenName = primaryPair.baseToken?.name || tokenName;
          dynamicTokenSymbol = primaryPair.baseToken?.symbol?.toUpperCase() || tokenSymbol;

          // If pair address or chain changed, update local config (self-healing)
          if (!activePairAddress || activePairAddress !== primaryPair.pairAddress) {
            activePairAddress = primaryPair.pairAddress;
            activeChainId = primaryPair.chainId;
            
            const updatedConfig = {
              ...config,
              pairAddress: activePairAddress,
              chainId: activeChainId,
              dexUrl: liveDexUrl,
              tokenName: dynamicTokenName,
              tokenSymbol: dynamicTokenSymbol
            };
            try {
              await fs.writeFile(configPath, JSON.stringify(updatedConfig, null, 2), 'utf8');
            } catch (writeErr: any) {
              console.warn('Failed to save self-healing config (read-only filesystem):', writeErr.message);
            }
          }
        }
      }
    } catch (e) {
      console.error('DexScreener query in trades polling failed:', e);
    }

    // 4. Query GeckoTerminal for the latest trade transactions
    let tradesList: any[] = [];
    if (activePairAddress && activeChainId) {
      try {
        // Map common chain names to GeckoTerminal API network identifiers
        let geckoChain = activeChainId.toLowerCase().trim();
        if (geckoChain === 'ethereum' || geckoChain === 'eth') {
          geckoChain = 'eth';
        } else if (geckoChain === 'binance' || geckoChain === 'bsc') {
          geckoChain = 'bsc';
        } else if (geckoChain === 'polygon' || geckoChain === 'matic') {
          geckoChain = 'polygon';
        } else if (geckoChain === 'arbitrum' || geckoChain === 'arb') {
          geckoChain = 'arbitrum';
        }

        const geckoRes = await fetch(
          `https://api.geckoterminal.com/api/v2/networks/${geckoChain}/pools/${activePairAddress}/trades`,
          { cache: 'no-store' }
        );
        const geckoData = await geckoRes.json();
        
        if (geckoData.data && Array.isArray(geckoData.data)) {
          tradesList = geckoData.data.map((t: any) => ({
            id: t.id,
            type: t.attributes?.kind || t.attributes?.trade_type || 'buy', // Map 'kind' or fallback
            volumeUsd: parseFloat(t.attributes?.volume_in_usd) || 0.0,
            timestamp: t.attributes?.block_timestamp || new Date().toISOString()
          }));
        }
      } catch (e) {
        console.error('GeckoTerminal trades fetch failed:', e);
      }
    }

    const payload = {
      price: currentPrice,
      priceChange24h,
      trades: tradesList,
      contractAddress: activeContractAddress,
      tokenSymbol: dynamicTokenSymbol,
      tokenName: dynamicTokenName,
      dexUrl: liveDexUrl
    };

    // Save to server-side cache
    lastFetchedData = payload;
    lastFetchTimestamp = now;

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'no-store, max-age=0, must-revalidate',
      }
    });

  } catch (error) {
    console.error('API trades error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
