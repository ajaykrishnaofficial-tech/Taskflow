# Demand & Supply Zones (Pine Script v5)

Auto-plots demand (support) and supply (resistance) zones on the currently loaded symbol in TradingView.

## How it works
- Detects confirmed swing lows/highs (`ta.pivotlow` / `ta.pivothigh`) using the "Pivot Lookback Length" setting.
- Draws a box over the swing candle's high/low range: teal for demand, red for supply.
- Each unmitigated zone extends to the right edge of the chart every bar.
- A zone is marked mitigated (fades to gray, or is deleted if "Delete Zone Once Mitigated" is on) once price wicks or closes back into it, depending on the "Mitigation Touch" setting.
- Only the most recent N zones per side are kept (`Max Zones Per Side`) to avoid clutter.

## Installing in TradingView
1. Open the chart for the scrip you want.
2. Pine Editor (bottom toolbar) → New blank script → paste the contents of `demand-supply-zones.pine`.
3. Click "Add to Chart".
4. Adjust the inputs (gear icon) to tune pivot sensitivity and zone appearance for that symbol/timeframe.
