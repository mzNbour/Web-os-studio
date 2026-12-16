import React, { useState, useEffect, useCallback } from 'react';
import { PanelLeft, Calculator, Delete, X, Activity } from 'lucide-react';
import { GraphingCalculatorApp } from './GraphingCalculatorApp';

interface FullscreenCalculatorAppProps {
  onClose?: () => void;
  language?: 'ja' | 'en';
}

interface CalcHistoryItem {
  id: string;
  expression: string;
  result: string;
}

type Operator = '+' | '−' | '×' | '÷';

function formatNumberDisplay(raw: string): string {
  if (!raw || raw === 'Error' || raw === 'Cannot divide by 0') return raw;
  if (raw === '-0') return '-0';

  const isNeg = raw.startsWith('-');
  const unsigned = isNeg ? raw.slice(1) : raw;
  const parts = unsigned.split('.');
  const intPart = parts[0] || '0';
  const decPart = parts[1];

  // Use scientific notation for very large numbers
  if (intPart.length > 12 && !raw.includes('e')) {
    const num = Number(raw);
    if (Number.isFinite(num)) {
      return num.toExponential(6);
    }
  }

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = isNeg ? '-' : '';
  if (parts.length > 1) {
    return `${prefix}${formattedInt}.${decPart ?? ''}`;
  }
  return `${prefix}${formattedInt}`;
}

function evaluateBinary(a: number, b: number, op: Operator): number {
  switch (op) {
    case '+':
      return a + b;
    case '−':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return b === 0 ? NaN : a / b;
  }
}

function cleanFloat(n: number): string {
  if (!Number.isFinite(n)) return 'Error';
  // Eliminate floating-point noise like 0.1 + 0.2 = 0.30000000000000004
  const rounded = parseFloat(n.toPrecision(12));
  return String(rounded);
}

export const FullscreenCalculatorApp: React.FC<FullscreenCalculatorAppProps> = ({
  onClose,
  language = 'ja',
}) => {
  const isJa = language === 'ja';

  const [mode, setMode] = useState<'basic' | 'graph'>('basic');
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [display, setDisplay] = useState<string>('0');
  const [expression, setExpression] = useState<string>('');
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<Operator | null>(null);
  const [resetOnNextDigit, setResetOnNextDigit] = useState<boolean>(false);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [history, setHistory] = useState<CalcHistoryItem[]>([]);

  const handleDigit = useCallback((digit: string) => {
    setJustEvaluated(false);
    if (display === 'Error') {
      setDisplay(digit);
      setExpression('');
      setPrevValue(null);
      setPendingOp(null);
      setResetOnNextDigit(false);
      return;
    }
    if (resetOnNextDigit) {
      setDisplay(digit);
      setResetOnNextDigit(false);
      return;
    }
    if (display === '0') {
      setDisplay(digit);
    } else if (display === '-0') {
      setDisplay('-' + digit);
    } else if (display.replace(/[-.]/g, '').length < 12) {
      setDisplay(display + digit);
    }
  }, [display, resetOnNextDigit]);

  const handleDecimal = useCallback(() => {
    setJustEvaluated(false);
    if (display === 'Error' || resetOnNextDigit) {
      setDisplay('0.');
      setResetOnNextDigit(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  }, [display, resetOnNextDigit]);

  const handleBackspace = useCallback(() => {
    if (display === 'Error') {
      setDisplay('0');
      setExpression('');
      setPrevValue(null);
      setPendingOp(null);
      return;
    }
    if (resetOnNextDigit) return;
    if (display.length <= 1 || (display.length === 2 && display.startsWith('-'))) {
      setDisplay('0');
    } else {
      setDisplay(display.slice(0, -1));
    }
  }, [display, resetOnNextDigit]);

  const handleClearAll = useCallback(() => {
    setDisplay('0');
    setExpression('');
    setPrevValue(null);
    setPendingOp(null);
    setResetOnNextDigit(false);
    setJustEvaluated(false);
  }, []);

  const handleNegate = useCallback(() => {
    if (display === 'Error') return;
    if (display === '0') {
      setDisplay('-0');
    } else if (display.startsWith('-')) {
      setDisplay(display.slice(1));
    } else {
      setDisplay('-' + display);
    }
  }, [display]);

  const handlePercent = useCallback(() => {
    if (display === 'Error') return;
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    const pct = cleanFloat(current / 100);
    setDisplay(pct);
    setResetOnNextDigit(false);
  }, [display]);

  const handleOperator = useCallback((op: Operator) => {
    if (display === 'Error') return;
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;

    if (pendingOp && prevValue !== null && !resetOnNextDigit) {
      const result = evaluateBinary(prevValue, current, pendingOp);
      if (Number.isNaN(result) || !Number.isFinite(result)) {
        setDisplay('Error');
        setExpression(`${formatNumberDisplay(cleanFloat(prevValue))}${pendingOp}${formatNumberDisplay(display)}`);
        setPrevValue(null);
        setPendingOp(null);
        setResetOnNextDigit(true);
        return;
      }
      const resultStr = cleanFloat(result);
      setPrevValue(result);
      setDisplay(resultStr);
      setExpression(`${formatNumberDisplay(resultStr)}${op}`);
    } else {
      setPrevValue(current);
      setExpression(`${formatNumberDisplay(cleanFloat(current))}${op}`);
    }

    setPendingOp(op);
    setResetOnNextDigit(true);
    setJustEvaluated(false);
  }, [display, pendingOp, prevValue, resetOnNextDigit]);

  const handleEquals = useCallback(() => {
    if (display === 'Error') return;
    if (pendingOp === null || prevValue === null) {
      setJustEvaluated(true);
      return;
    }

    const current = parseFloat(display);
    if (Number.isNaN(current)) return;

    const fullExpr = `${formatNumberDisplay(cleanFloat(prevValue))}${pendingOp}${formatNumberDisplay(cleanFloat(current))}`;
    const result = evaluateBinary(prevValue, current, pendingOp);

    if (Number.isNaN(result) || !Number.isFinite(result)) {
      setExpression(fullExpr);
      setDisplay('Error');
      setPrevValue(null);
      setPendingOp(null);
      setResetOnNextDigit(true);
      setJustEvaluated(true);
      return;
    }

    const resultStr = cleanFloat(result);
    setExpression(fullExpr);
    setDisplay(resultStr);
    setPrevValue(null);
    setPendingOp(null);
    setResetOnNextDigit(true);
    setJustEvaluated(true);
    setHistory((prev) => [
      { id: `${Date.now()}-${Math.random()}`, expression: fullExpr, result: resultStr },
      ...prev.slice(0, 29),
    ]);
  }, [display, pendingOp, prevValue]);

  // Keyboard support (numbers, operators, Enter, Backspace, Delete)
  useEffect(() => {
    if (mode !== 'basic') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k >= '0' && k <= '9') {
        e.preventDefault();
        handleDigit(k);
      } else if (k === '.') {
        e.preventDefault();
        handleDecimal();
      } else if (k === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (k === '-') {
        e.preventDefault();
        handleOperator('−');
      } else if (k === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (k === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (k === '%') {
        e.preventDefault();
        handlePercent();
      } else if (k === 'Enter' || k === '=') {
        e.preventDefault();
        handleEquals();
      } else if (k === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (k === 'Delete') {
        e.preventDefault();
        handleClearAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, handleDigit, handleDecimal, handleOperator, handlePercent, handleEquals, handleBackspace, handleClearAll]);

  if (mode === 'graph') {
    return (
      <div className="relative w-full h-full bg-zinc-950">
        <GraphingCalculatorApp isOverlay={true} onClose={onClose} />
        <button
          type="button"
          onClick={() => setMode('basic')}
          className="fixed bottom-4 left-4 z-50 px-3 py-1.5 rounded-full bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-white/15 shadow-lg flex items-center gap-1.5 cursor-pointer"
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>{isJa ? '標準電卓に戻す' : 'Basic Calculator'}</span>
        </button>
      </div>
    );
  }

  const formattedDisplay = formatNumberDisplay(display);
  const displayLen = formattedDisplay.length;
  const displaySizeClass =
    displayLen > 12
      ? 'text-4xl sm:text-5xl md:text-6xl'
      : displayLen > 9
      ? 'text-5xl sm:text-6xl md:text-7xl'
      : 'text-6xl sm:text-7xl md:text-[86px]';

  // Exact iPadOS landscape Calculator 5x4 keypad colors
  const darkBtnClass =
    'bg-[#333336] hover:bg-[#424246] active:bg-[#57575c] text-white font-normal';
  const medGrayBtnClass =
    'bg-[#5c5c60] hover:bg-[#6e6e73] active:bg-[#828287] text-white font-normal';
  const orangeBtnClass =
    'bg-[#ff9f0a] hover:bg-[#ffb340] active:bg-[#ffc670] text-white font-normal';
  const baseBtnClass =
    'h-14 sm:h-16 md:h-[74px] lg:h-[82px] rounded-full flex items-center justify-center select-none cursor-pointer transition-all duration-100 active:scale-[0.97] text-2xl sm:text-3xl md:text-[34px]';

  return (
    <div
      className="relative w-full h-full bg-black text-white flex flex-col justify-between select-none overflow-hidden font-sans"
      id="fullscreen-ipad-calculator"
      onClick={() => {
        if (showModeMenu) setShowModeMenu(false);
      }}
    >
      {/* Top Action Controls Row (Sidebar History + Calculator Mode) */}
      <div className="w-full px-5 sm:px-8 pt-4 sm:pt-5 flex items-center justify-between shrink-0 z-20 relative">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShowHistory((prev) => !prev);
          }}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer border ${
            showHistory
              ? 'bg-[#3a3a3e] border-white/25 text-white'
              : 'bg-[#1c1c1e] hover:bg-[#2c2c2e] border-white/10 text-white/90'
          }`}
          title={isJa ? '計算履歴' : 'History'}
          id="ipad-calc-history-btn"
        >
          <PanelLeft className="w-[18px] h-[18px] stroke-[1.9]" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowModeMenu((prev) => !prev);
            }}
            className="w-10 h-10 rounded-full bg-[#1c1c1e] hover:bg-[#2c2c2e] border border-white/10 flex items-center justify-center text-white/90 transition-colors cursor-pointer"
            title={isJa ? 'モード切替 / 終了' : 'Mode / Exit'}
            id="ipad-calc-mode-btn"
          >
            <Calculator className="w-[18px] h-[18px] stroke-[1.9]" />
          </button>

          {showModeMenu && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#1c1c1e]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-1.5 text-xs z-30"
            >
              <button
                type="button"
                onClick={() => {
                  setMode('basic');
                  setShowModeMenu(false);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl bg-white/10 text-white font-medium flex items-center gap-2.5 cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-[#ff9f0a]" />
                <span>{isJa ? '基本 (標準電卓)' : 'Basic'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('graph');
                  setShowModeMenu(false);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 text-white/90 font-medium flex items-center gap-2.5 cursor-pointer mt-0.5"
              >
                <Activity className="w-4 h-4 text-sky-400" />
                <span>{isJa ? '関数グラフ電卓' : 'Math Notes / Graph'}</span>
              </button>
              {onClose && (
                <>
                  <div className="my-1 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-red-500/20 text-red-400 font-medium flex items-center gap-2.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>{isJa ? '元の画面に戻る (C / Esc)' : 'Exit Fullscreen (C / Esc)'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* History Slide-Over Drawer */}
      {showHistory && (
        <div
          className="absolute top-20 left-5 sm:left-8 bottom-8 w-72 rounded-3xl bg-[#1c1c1e]/95 backdrop-blur-xl border border-white/12 shadow-2xl z-30 flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-sm font-semibold text-white/90">
              {isJa ? '計算履歴' : 'History'}
            </span>
            <div className="flex items-center gap-2">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-xs text-[#ff9f0a] hover:underline cursor-pointer"
                >
                  {isJa ? '消去' : 'Clear'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="p-1 rounded-full hover:bg-white/10 text-white/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {history.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-white/40">
                {isJa ? '履歴はありません' : 'No history yet'}
              </div>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setExpression(item.expression);
                    setDisplay(item.result);
                    setPrevValue(null);
                    setPendingOp(null);
                    setResetOnNextDigit(true);
                    setShowHistory(false);
                  }}
                  className="w-full text-right p-3 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <div className="text-xs text-[#8e8e93] truncate">{item.expression}</div>
                  <div className="text-lg font-medium text-white tabular-nums truncate">
                    {formatNumberDisplay(item.result)}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Main Display Area (Right-Aligned Expression & Large White Result) */}
      <div className="flex-1 w-full max-w-[1160px] mx-auto px-6 sm:px-12 md:px-16 flex flex-col justify-end items-end pb-4 sm:pb-6 min-h-0">
        <div
          className="w-full text-right text-[#8e8e93] text-2xl sm:text-3xl md:text-[34px] font-normal tracking-tight tabular-nums truncate min-h-[2.25rem] mb-1"
          id="ipad-calc-expression"
        >
          {expression || (justEvaluated ? '' : '')}
        </div>
        <div
          className={`w-full text-right text-white font-normal tracking-tight tabular-nums leading-[1.06] truncate transition-all ${displaySizeClass}`}
          id="ipad-calc-display"
        >
          {formattedDisplay}
        </div>
      </div>

      {/* 5x4 Pill Keypad Grid */}
      <div className="w-full max-w-[1160px] mx-auto px-5 sm:px-12 md:px-16 pb-6 sm:pb-8 shrink-0">
        <div className="grid grid-cols-5 gap-2.5 sm:gap-3.5 md:gap-4">
          {/* Row 1: 7, 8, 9, Backspace, ÷ */}
          <button
            type="button"
            onClick={() => handleDigit('7')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-7"
          >
            7
          </button>
          <button
            type="button"
            onClick={() => handleDigit('8')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-8"
          >
            8
          </button>
          <button
            type="button"
            onClick={() => handleDigit('9')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-9"
          >
            9
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className={`${baseBtnClass} ${medGrayBtnClass}`}
            aria-label="Backspace"
            id="ipad-calc-backspace"
          >
            <Delete className="w-7 h-7 sm:w-8 sm:h-8 stroke-[1.75]" />
          </button>
          <button
            type="button"
            onClick={() => handleOperator('÷')}
            className={`${baseBtnClass} ${orangeBtnClass} text-3xl sm:text-4xl`}
            id="ipad-calc-div"
          >
            ÷
          </button>

          {/* Row 2: 4, 5, 6, AC, × */}
          <button
            type="button"
            onClick={() => handleDigit('4')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-4"
          >
            4
          </button>
          <button
            type="button"
            onClick={() => handleDigit('5')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-5"
          >
            5
          </button>
          <button
            type="button"
            onClick={() => handleDigit('6')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-6"
          >
            6
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className={`${baseBtnClass} ${medGrayBtnClass} text-xl sm:text-2xl md:text-[26px] font-medium`}
            id="ipad-calc-ac"
          >
            AC
          </button>
          <button
            type="button"
            onClick={() => handleOperator('×')}
            className={`${baseBtnClass} ${orangeBtnClass} text-3xl sm:text-4xl`}
            id="ipad-calc-mul"
          >
            ×
          </button>

          {/* Row 3: 1, 2, 3, %, − */}
          <button
            type="button"
            onClick={() => handleDigit('1')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-1"
          >
            1
          </button>
          <button
            type="button"
            onClick={() => handleDigit('2')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-2"
          >
            2
          </button>
          <button
            type="button"
            onClick={() => handleDigit('3')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-3"
          >
            3
          </button>
          <button
            type="button"
            onClick={handlePercent}
            className={`${baseBtnClass} ${medGrayBtnClass} text-xl sm:text-2xl md:text-[28px]`}
            id="ipad-calc-pct"
          >
            %
          </button>
          <button
            type="button"
            onClick={() => handleOperator('−')}
            className={`${baseBtnClass} ${orangeBtnClass} text-3xl sm:text-4xl`}
            id="ipad-calc-sub"
          >
            −
          </button>

          {/* Row 4: +/-, 0, ., =, + */}
          <button
            type="button"
            onClick={handleNegate}
            className={`${baseBtnClass} ${darkBtnClass} text-xl sm:text-2xl md:text-[26px]`}
            aria-label="Plus or minus"
            id="ipad-calc-neg"
          >
            <span className="inline-flex items-center tracking-tighter">
              <sup className="text-[0.62em] -mr-0.5">+</sup>
              <span className="text-[0.85em]">/</span>
              <sub className="text-[0.62em] -ml-0.5">−</sub>
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-0"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDecimal}
            className={`${baseBtnClass} ${darkBtnClass}`}
            id="ipad-calc-dot"
          >
            .
          </button>
          <button
            type="button"
            onClick={handleEquals}
            className={`${baseBtnClass} ${orangeBtnClass} text-3xl sm:text-4xl`}
            id="ipad-calc-eq"
          >
            =
          </button>
          <button
            type="button"
            onClick={() => handleOperator('+')}
            className={`${baseBtnClass} ${orangeBtnClass} text-3xl sm:text-4xl`}
            id="ipad-calc-add"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
};
