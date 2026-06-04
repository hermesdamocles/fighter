import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const configPath = path.join(process.cwd(), 'src/data/config.json');

// GET active local configuration details
export async function GET() {
  try {
    const data = await fs.readFile(configPath, 'utf8');
    const config = JSON.parse(data);
    return NextResponse.json(config);
  } catch (error) {
    console.error('Error reading config file:', error);
    // Return default pre-configured address if file read fails
    return NextResponse.json({
      contractAddress: '0x38b6e53ffe64668dfa63812311a245120c224ba3',
      tokenName: 'Retro Coin',
      tokenSymbol: 'RETRO',
      chainId: 'ethereum',
      pairAddress: '',
      dexUrl: 'https://dexscreener.com'
    });
  }
}

// POST update local configuration (with auto-resolution from DexScreener)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { contractAddress, passcode } = body;

    const expectedPasscode = process.env.ADMIN_PASSCODE || 'sony123';

    // 1. Verify passcode (sony123)
    if (passcode !== expectedPasscode) {
      return NextResponse.json({ error: 'Invalid admin passcode' }, { status: 401 });
    }

    if (!contractAddress || contractAddress.trim() === '') {
      return NextResponse.json({ error: 'Contract address is required' }, { status: 400 });
    }

    const cleanAddress = contractAddress.trim();
    let resolvedName = 'Unknown Token';
    let resolvedSymbol = 'TOKEN';
    let resolvedChain = 'ethereum';
    let resolvedPair = '';
    let resolvedDexUrl = `https://dexscreener.com/search?q=${cleanAddress}`;

    // 2. Query DexScreener to get real details (Name, Symbol, Chain, Pair/Pool Address)
    if (cleanAddress !== '0x0000000000000000000000000000000000000000') {
      try {
        const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${cleanAddress}`);
        if (!res.ok) {
          return NextResponse.json({ error: 'Failed to fetch details from DexScreener. Please try again later.' }, { status: 502 });
        }
        const data = await res.json();
        
        if (data.pairs && data.pairs.length > 0) {
          // Sort pairs by liquidity to fetch the primary pool
          const sorted = data.pairs.sort((a: any, b: any) => {
            const liqA = a.liquidity?.usd || 0;
            const liqB = b.liquidity?.usd || 0;
            return liqB - liqA;
          });
          const pair = sorted[0];
          resolvedName = pair.baseToken?.name || resolvedName;
          resolvedSymbol = pair.baseToken?.symbol || resolvedSymbol;
          resolvedChain = pair.chainId || resolvedChain;
          resolvedPair = pair.pairAddress || resolvedPair;
          resolvedDexUrl = pair.url || resolvedDexUrl;
        } else {
          return NextResponse.json({
            error: 'No active trading pools found for this Contract Address on DexScreener.'
          }, { status: 400 });
        }
      } catch (e) {
        console.error('DexScreener API resolve failed:', e);
        return NextResponse.json({ error: 'DexScreener API verification failed. Please try again.' }, { status: 500 });
      }
    }

    const newConfig = {
      contractAddress: cleanAddress,
      tokenName: resolvedName,
      tokenSymbol: resolvedSymbol.toUpperCase(),
      chainId: resolvedChain,
      pairAddress: resolvedPair,
      dexUrl: resolvedDexUrl
    };

    // 3. Write configuration to local config.json file
    let isReadOnly = false;
    try {
      await fs.writeFile(configPath, JSON.stringify(newConfig, null, 2), 'utf8');
    } catch (writeError: any) {
      console.warn('Failed to write configuration (read-only filesystem):', writeError.message);
      isReadOnly = true;
    }

    return NextResponse.json({
      success: true,
      data: newConfig,
      isReadOnly
    });
  } catch (error) {
    console.error('Error updating admin config:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
