-- Supabase Database Schema for Crypto Token Battle Game

-- 1. Create Token Settings Table
CREATE TABLE IF NOT EXISTS token_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    contract_address TEXT NOT NULL DEFAULT '0x0000000000000000000000000000000000000000',
    token_name TEXT NOT NULL DEFAULT 'Retro Coin',
    token_symbol TEXT NOT NULL DEFAULT 'RETRO',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Initialize default settings
INSERT INTO token_settings (id, contract_address, token_name, token_symbol)
VALUES (1, '0x0000000000000000000000000000000000000000', 'Retro Coin', 'RETRO')
ON CONFLICT (id) DO NOTHING;

-- 2. Create Battle Stats Table
CREATE TABLE IF NOT EXISTS battle_stats (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    buy_clicks BIGINT NOT NULL DEFAULT 0,
    sell_clicks BIGINT NOT NULL DEFAULT 0,
    simulated_price NUMERIC(20, 8) NOT NULL DEFAULT 1.00000000,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Initialize battle stats
INSERT INTO battle_stats (id, buy_clicks, sell_clicks, simulated_price)
VALUES (1, 0, 0, 1.00000000)
ON CONFLICT (id) DO NOTHING;

-- 3. Enable Row-Level Security (RLS)
ALTER TABLE token_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE battle_stats ENABLE ROW LEVEL SECURITY;

-- Allow anonymous read access
CREATE POLICY "Allow public read access to token_settings"
ON token_settings FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Allow public read access to battle_stats"
ON battle_stats FOR SELECT
TO anon, authenticated
USING (true);

-- 4. Enable Supabase Realtime for battle_stats and token_settings (Optional replication)
BEGIN;
  ALTER PUBLICATION supabase_realtime ADD TABLE token_settings;
  ALTER PUBLICATION supabase_realtime ADD TABLE battle_stats;
EXCEPTION
  WHEN OTHERS THEN
    NULL;
END;

-- 5. Create Atomic Click Processor Function
CREATE OR REPLACE FUNCTION process_clicks(
  p_click_type VARCHAR(4), -- 'BUY' or 'SELL'
  p_clicks_count INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER -- Runs with creator privileges (bypasses RLS)
AS $$
DECLARE
  v_buy_clicks BIGINT;
  v_sell_clicks BIGINT;
  v_price NUMERIC(20,8);
  v_price_delta NUMERIC(20,8);
BEGIN
  -- Each click influences the price by $0.0001
  v_price_delta := p_clicks_count * 0.0001;

  IF UPPER(p_click_type) = 'BUY' THEN
    UPDATE battle_stats
    SET buy_clicks = buy_clicks + p_clicks_count,
        simulated_price = simulated_price + v_price_delta,
        updated_at = NOW()
    RETURNING buy_clicks, sell_clicks, simulated_price INTO v_buy_clicks, v_sell_clicks, v_price;
  ELSE
    UPDATE battle_stats
    SET sell_clicks = sell_clicks + p_clicks_count,
        simulated_price = GREATEST(0.00000001, simulated_price - v_price_delta), -- limit bottom price to 1 Satoshi
        updated_at = NOW()
    RETURNING buy_clicks, sell_clicks, simulated_price INTO v_buy_clicks, v_sell_clicks, v_price;
  END IF;

  -- Return results as JSONB
  RETURN jsonb_build_object(
    'buy_clicks', v_buy_clicks,
    'sell_clicks', v_sell_clicks,
    'simulated_price', v_price,
    'click_type', UPPER(p_click_type),
    'clicks_count', p_clicks_count
  );
END;
$$;
