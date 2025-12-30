/**
 * Professional Technical Analysis Indicators
 * TradingView-grade calculations for all major indicators
 */

// ============= MOVING AVERAGES =============

// Simple Moving Average
export function calculateSMA(data: number[], period: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      result.push(sum / period);
    }
  }
  return result;
}

// Exponential Moving Average
export function calculateEMA(data: number[], period: number): number[] {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else if (i === period - 1) {
      result.push(ema);
    } else {
      ema = (data[i] - ema) * multiplier + ema;
      result.push(ema);
    }
  }
  return result;
}

// Weighted Moving Average (WMA)
export function calculateWMA(data: number[], period: number): number[] {
  const result: number[] = [];
  const denominator = (period * (period + 1)) / 2;
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      let sum = 0;
      for (let j = 0; j < period; j++) {
        sum += data[i - j] * (period - j);
      }
      result.push(sum / denominator);
    }
  }
  return result;
}

// ============= MOMENTUM OSCILLATORS =============

// Relative Strength Index (RSI)
export function calculateRSI(data: number[], period: number = 14): number[] {
  const result: number[] = [];
  const gains: number[] = [];
  const losses: number[] = [];
  
  for (let i = 1; i < data.length; i++) {
    const change = data[i] - data[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }
  
  let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = 0; i < period; i++) result.push(NaN);
  
  for (let i = period; i < data.length; i++) {
    if (i === period) {
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      result.push(100 - 100 / (1 + rs));
    } else {
      avgGain = (avgGain * (period - 1) + gains[i - 1]) / period;
      avgLoss = (avgLoss * (period - 1) + losses[i - 1]) / period;
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      result.push(100 - 100 / (1 + rs));
    }
  }
  return result;
}

// MACD
export interface MACDResult {
  macd: number[];
  signal: number[];
  histogram: number[];
}

export function calculateMACD(data: number[], fastPeriod = 12, slowPeriod = 26, signalPeriod = 9): MACDResult {
  const fastEMA = calculateEMA(data, fastPeriod);
  const slowEMA = calculateEMA(data, slowPeriod);
  
  const macdLine: number[] = fastEMA.map((fast, i) => 
    (isNaN(fast) || isNaN(slowEMA[i])) ? NaN : fast - slowEMA[i]
  );
  
  const validMacd = macdLine.filter(v => !isNaN(v));
  const signalEMA = calculateEMA(validMacd, signalPeriod);
  
  const signal: number[] = [];
  let signalIndex = 0;
  for (let i = 0; i < macdLine.length; i++) {
    if (isNaN(macdLine[i])) signal.push(NaN);
    else { signal.push(signalEMA[signalIndex] ?? NaN); signalIndex++; }
  }
  
  const histogram: number[] = macdLine.map((m, i) => 
    (isNaN(m) || isNaN(signal[i])) ? NaN : m - signal[i]
  );
  
  return { macd: macdLine, signal, histogram };
}

// Stochastic Oscillator
export interface StochasticResult {
  k: number[];  // Fast %K
  d: number[];  // Slow %D
}

export function calculateStochastic(highs: number[], lows: number[], closes: number[], kPeriod = 14, dPeriod = 3): StochasticResult {
  const k: number[] = [];
  const d: number[] = [];
  
  for (let i = 0; i < closes.length; i++) {
    if (i < kPeriod - 1) {
      k.push(NaN);
    } else {
      const periodHighs = highs.slice(i - kPeriod + 1, i + 1);
      const periodLows = lows.slice(i - kPeriod + 1, i + 1);
      const highestHigh = Math.max(...periodHighs);
      const lowestLow = Math.min(...periodLows);
      const currentClose = closes[i];
      
      if (highestHigh === lowestLow) k.push(50);
      else k.push(((currentClose - lowestLow) / (highestHigh - lowestLow)) * 100);
    }
  }
  
  // %D is SMA of %K
  const dValues = calculateSMA(k.filter(v => !isNaN(v)), dPeriod);
  let dIndex = 0;
  for (let i = 0; i < k.length; i++) {
    if (isNaN(k[i])) d.push(NaN);
    else { d.push(dValues[dIndex] ?? NaN); dIndex++; }
  }
  
  return { k, d };
}

// Williams %R
export function calculateWilliamsR(highs: number[], lows: number[], closes: number[], period = 14): number[] {
  const result: number[] = [];
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const periodHighs = highs.slice(i - period + 1, i + 1);
      const periodLows = lows.slice(i - period + 1, i + 1);
      const highestHigh = Math.max(...periodHighs);
      const lowestLow = Math.min(...periodLows);
      
      if (highestHigh === lowestLow) result.push(-50);
      else result.push(((highestHigh - closes[i]) / (highestHigh - lowestLow)) * -100);
    }
  }
  return result;
}

// Commodity Channel Index (CCI)
export function calculateCCI(highs: number[], lows: number[], closes: number[], period = 20): number[] {
  const result: number[] = [];
  const typicalPrices = closes.map((c, i) => (highs[i] + lows[i] + c) / 3);
  const tpSMA = calculateSMA(typicalPrices, period);
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const periodTP = typicalPrices.slice(i - period + 1, i + 1);
      const meanDeviation = periodTP.reduce((sum, tp) => sum + Math.abs(tp - tpSMA[i]), 0) / period;
      if (meanDeviation === 0) result.push(0);
      else result.push((typicalPrices[i] - tpSMA[i]) / (0.015 * meanDeviation));
    }
  }
  return result;
}

// Rate of Change (ROC)
export function calculateROC(data: number[], period = 12): number[] {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period) result.push(NaN);
    else result.push(((data[i] - data[i - period]) / data[i - period]) * 100);
  }
  return result;
}

// Momentum
export function calculateMomentum(data: number[], period = 10): number[] {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period) result.push(NaN);
    else result.push(data[i] - data[i - period]);
  }
  return result;
}

// ============= VOLATILITY INDICATORS =============

// Bollinger Bands
export interface BollingerBandsResult {
  upper: number[];
  middle: number[];
  lower: number[];
  bandwidth: number[];
  percentB: number[];
}

export function calculateBollingerBands(data: number[], period = 20, stdDev = 2): BollingerBandsResult {
  const middle = calculateSMA(data, period);
  const upper: number[] = [];
  const lower: number[] = [];
  const bandwidth: number[] = [];
  const percentB: number[] = [];
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      upper.push(NaN); lower.push(NaN); bandwidth.push(NaN); percentB.push(NaN);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const mean = middle[i];
      const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const sd = Math.sqrt(variance);
      
      const u = mean + stdDev * sd;
      const l = mean - stdDev * sd;
      upper.push(u);
      lower.push(l);
      bandwidth.push((u - l) / mean * 100);
      percentB.push((data[i] - l) / (u - l));
    }
  }
  return { upper, middle, lower, bandwidth, percentB };
}

// Average True Range (ATR)
export function calculateATR(highs: number[], lows: number[], closes: number[], period = 14): number[] {
  const trueRanges: number[] = [];
  
  for (let i = 0; i < highs.length; i++) {
    if (i === 0) trueRanges.push(highs[i] - lows[i]);
    else {
      const tr = Math.max(
        highs[i] - lows[i],
        Math.abs(highs[i] - closes[i - 1]),
        Math.abs(lows[i] - closes[i - 1])
      );
      trueRanges.push(tr);
    }
  }
  return calculateEMA(trueRanges, period);
}

// Keltner Channels
export interface KeltnerChannelsResult {
  upper: number[];
  middle: number[];
  lower: number[];
}

export function calculateKeltnerChannels(highs: number[], lows: number[], closes: number[], emaPeriod = 20, atrPeriod = 10, multiplier = 2): KeltnerChannelsResult {
  const middle = calculateEMA(closes, emaPeriod);
  const atr = calculateATR(highs, lows, closes, atrPeriod);
  
  const upper = middle.map((m, i) => isNaN(m) || isNaN(atr[i]) ? NaN : m + multiplier * atr[i]);
  const lower = middle.map((m, i) => isNaN(m) || isNaN(atr[i]) ? NaN : m - multiplier * atr[i]);
  
  return { upper, middle, lower };
}

// Donchian Channels
export interface DonchianChannelsResult {
  upper: number[];
  middle: number[];
  lower: number[];
}

export function calculateDonchianChannels(highs: number[], lows: number[], period = 20): DonchianChannelsResult {
  const upper: number[] = [];
  const lower: number[] = [];
  const middle: number[] = [];
  
  for (let i = 0; i < highs.length; i++) {
    if (i < period - 1) {
      upper.push(NaN); lower.push(NaN); middle.push(NaN);
    } else {
      const periodHighs = highs.slice(i - period + 1, i + 1);
      const periodLows = lows.slice(i - period + 1, i + 1);
      const u = Math.max(...periodHighs);
      const l = Math.min(...periodLows);
      upper.push(u);
      lower.push(l);
      middle.push((u + l) / 2);
    }
  }
  return { upper, middle, lower };
}

// ============= TREND INDICATORS =============

// Average Directional Index (ADX)
export interface ADXResult {
  adx: number[];
  plusDI: number[];
  minusDI: number[];
}

export function calculateADX(highs: number[], lows: number[], closes: number[], period = 14): ADXResult {
  const plusDM: number[] = [];
  const minusDM: number[] = [];
  const tr: number[] = [];
  
  for (let i = 0; i < highs.length; i++) {
    if (i === 0) {
      plusDM.push(0); minusDM.push(0); tr.push(highs[i] - lows[i]);
    } else {
      const upMove = highs[i] - highs[i - 1];
      const downMove = lows[i - 1] - lows[i];
      
      plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
      minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
      tr.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1])));
    }
  }
  
  const smoothedTR = calculateEMA(tr, period);
  const smoothedPlusDM = calculateEMA(plusDM, period);
  const smoothedMinusDM = calculateEMA(minusDM, period);
  
  const plusDI: number[] = smoothedPlusDM.map((p, i) => isNaN(p) || smoothedTR[i] === 0 ? NaN : (p / smoothedTR[i]) * 100);
  const minusDI: number[] = smoothedMinusDM.map((m, i) => isNaN(m) || smoothedTR[i] === 0 ? NaN : (m / smoothedTR[i]) * 100);
  
  const dx: number[] = plusDI.map((p, i) => {
    if (isNaN(p) || isNaN(minusDI[i])) return NaN;
    const sum = p + minusDI[i];
    return sum === 0 ? 0 : (Math.abs(p - minusDI[i]) / sum) * 100;
  });
  
  const adx = calculateEMA(dx.filter(v => !isNaN(v)), period);
  const adxResult: number[] = [];
  let adxIndex = 0;
  for (let i = 0; i < dx.length; i++) {
    if (isNaN(dx[i])) adxResult.push(NaN);
    else { adxResult.push(adx[adxIndex] ?? NaN); adxIndex++; }
  }
  
  return { adx: adxResult, plusDI, minusDI };
}

// Parabolic SAR
export function calculateParabolicSAR(highs: number[], lows: number[], closes: number[], step = 0.02, maxStep = 0.2): number[] {
  const result: number[] = [];
  if (highs.length === 0) return result;
  
  let isUptrend = closes[0] < closes[Math.min(4, closes.length - 1)];
  let af = step;
  let ep = isUptrend ? highs[0] : lows[0];
  let sar = isUptrend ? lows[0] : highs[0];
  
  result.push(sar);
  
  for (let i = 1; i < highs.length; i++) {
    const prevSar = sar;
    
    if (isUptrend) {
      sar = prevSar + af * (ep - prevSar);
      sar = Math.min(sar, lows[i - 1], i > 1 ? lows[i - 2] : lows[i - 1]);
      
      if (lows[i] < sar) {
        isUptrend = false;
        sar = ep;
        ep = lows[i];
        af = step;
      } else {
        if (highs[i] > ep) {
          ep = highs[i];
          af = Math.min(af + step, maxStep);
        }
      }
    } else {
      sar = prevSar - af * (prevSar - ep);
      sar = Math.max(sar, highs[i - 1], i > 1 ? highs[i - 2] : highs[i - 1]);
      
      if (highs[i] > sar) {
        isUptrend = true;
        sar = ep;
        ep = highs[i];
        af = step;
      } else {
        if (lows[i] < ep) {
          ep = lows[i];
          af = Math.min(af + step, maxStep);
        }
      }
    }
    
    result.push(sar);
  }
  
  return result;
}

// ============= VOLUME INDICATORS =============

// On Balance Volume (OBV)
export function calculateOBV(closes: number[], volumes: number[]): number[] {
  const result: number[] = [volumes[0] || 0];
  
  for (let i = 1; i < closes.length; i++) {
    if (closes[i] > closes[i - 1]) result.push(result[i - 1] + volumes[i]);
    else if (closes[i] < closes[i - 1]) result.push(result[i - 1] - volumes[i]);
    else result.push(result[i - 1]);
  }
  return result;
}

// Volume Weighted Average Price (VWAP)
export function calculateVWAP(highs: number[], lows: number[], closes: number[], volumes: number[]): number[] {
  const result: number[] = [];
  let cumulativeTPV = 0;
  let cumulativeVolume = 0;
  
  for (let i = 0; i < closes.length; i++) {
    const typicalPrice = (highs[i] + lows[i] + closes[i]) / 3;
    cumulativeTPV += typicalPrice * volumes[i];
    cumulativeVolume += volumes[i];
    result.push(cumulativeVolume > 0 ? cumulativeTPV / cumulativeVolume : NaN);
  }
  return result;
}

// Money Flow Index (MFI)
export function calculateMFI(highs: number[], lows: number[], closes: number[], volumes: number[], period = 14): number[] {
  const result: number[] = [];
  const typicalPrices = closes.map((c, i) => (highs[i] + lows[i] + c) / 3);
  const rawMoneyFlow = typicalPrices.map((tp, i) => tp * volumes[i]);
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period) {
      result.push(NaN);
    } else {
      let positiveFlow = 0;
      let negativeFlow = 0;
      
      for (let j = i - period + 1; j <= i; j++) {
        if (typicalPrices[j] > typicalPrices[j - 1]) positiveFlow += rawMoneyFlow[j];
        else negativeFlow += rawMoneyFlow[j];
      }
      
      const mfr = negativeFlow === 0 ? 100 : positiveFlow / negativeFlow;
      result.push(100 - 100 / (1 + mfr));
    }
  }
  return result;
}

// ============= PIVOT POINTS =============

export interface PivotPointsResult {
  pivot: number;
  r1: number; r2: number; r3: number;
  s1: number; s2: number; s3: number;
}

export function calculatePivotPoints(high: number, low: number, close: number): PivotPointsResult {
  const pivot = (high + low + close) / 3;
  return {
    pivot,
    r1: 2 * pivot - low,
    r2: pivot + (high - low),
    r3: high + 2 * (pivot - low),
    s1: 2 * pivot - high,
    s2: pivot - (high - low),
    s3: low - 2 * (high - pivot),
  };
}

// ============= ICHIMOKU CLOUD =============

export interface IchimokuResult {
  tenkanSen: number[];    // Conversion Line
  kijunSen: number[];     // Base Line
  senkouSpanA: number[];  // Leading Span A
  senkouSpanB: number[];  // Leading Span B
  chikouSpan: number[];   // Lagging Span
}

export function calculateIchimoku(highs: number[], lows: number[], closes: number[], tenkanPeriod = 9, kijunPeriod = 26, senkouBPeriod = 52, displacement = 26): IchimokuResult {
  const tenkanSen: number[] = [];
  const kijunSen: number[] = [];
  const senkouSpanA: number[] = [];
  const senkouSpanB: number[] = [];
  const chikouSpan: number[] = [];
  
  const getHighLowAvg = (start: number, end: number) => {
    const periodHighs = highs.slice(start, end + 1);
    const periodLows = lows.slice(start, end + 1);
    return (Math.max(...periodHighs) + Math.min(...periodLows)) / 2;
  };
  
  for (let i = 0; i < closes.length; i++) {
    // Tenkan-sen
    if (i < tenkanPeriod - 1) tenkanSen.push(NaN);
    else tenkanSen.push(getHighLowAvg(i - tenkanPeriod + 1, i));
    
    // Kijun-sen
    if (i < kijunPeriod - 1) kijunSen.push(NaN);
    else kijunSen.push(getHighLowAvg(i - kijunPeriod + 1, i));
    
    // Senkou Span A (displaced forward)
    if (i < kijunPeriod - 1) senkouSpanA.push(NaN);
    else senkouSpanA.push((tenkanSen[i] + kijunSen[i]) / 2);
    
    // Senkou Span B (displaced forward)
    if (i < senkouBPeriod - 1) senkouSpanB.push(NaN);
    else senkouSpanB.push(getHighLowAvg(i - senkouBPeriod + 1, i));
    
    // Chikou Span (closes displaced backward)
    chikouSpan.push(closes[i]);
  }
  
  return { tenkanSen, kijunSen, senkouSpanA, senkouSpanB, chikouSpan };
}

// ============= SUPERTREND =============

export interface SupertrendResult {
  supertrend: number[];
  direction: number[];  // 1 = uptrend, -1 = downtrend
}

export function calculateSupertrend(highs: number[], lows: number[], closes: number[], period = 10, multiplier = 3): SupertrendResult {
  const atr = calculateATR(highs, lows, closes, period);
  const supertrend: number[] = [];
  const direction: number[] = [];
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period || isNaN(atr[i])) {
      supertrend.push(NaN);
      direction.push(0);
    } else {
      const hl2 = (highs[i] + lows[i]) / 2;
      const upperBand = hl2 + multiplier * atr[i];
      const lowerBand = hl2 - multiplier * atr[i];
      
      if (i === period) {
        supertrend.push(closes[i] > hl2 ? lowerBand : upperBand);
        direction.push(closes[i] > hl2 ? 1 : -1);
      } else {
        const prevSupertrend = supertrend[i - 1];
        const prevDirection = direction[i - 1];
        
        if (prevDirection === 1) {
          if (closes[i] < prevSupertrend) {
            supertrend.push(upperBand);
            direction.push(-1);
          } else {
            supertrend.push(Math.max(lowerBand, prevSupertrend));
            direction.push(1);
          }
        } else {
          if (closes[i] > prevSupertrend) {
            supertrend.push(lowerBand);
            direction.push(1);
          } else {
            supertrend.push(Math.min(upperBand, prevSupertrend));
            direction.push(-1);
          }
        }
      }
    }
  }
  
  return { supertrend, direction };
}

