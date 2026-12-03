/**
 * @file local_math_service.ts
 * @description Local arithmetic evaluator for CYPHER Assistant.
 * 
 * Computes mathematical expressions directly on the client machine
 * without making external network or Gemini API calls.
 */

export interface MathResult {
  isMath: boolean;
  expression?: string;
  result?: number | string;
  formattedSpoken?: string;
}

class LocalMathService {
  /**
   * Checks if input query is a mathematical question and calculates the answer.
   */
  public evaluate(query: string): MathResult {
    const raw = query.trim().toLowerCase();
    
    // Check percentage: "15% of 200" or "15 percent of 200"
    const pctMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+(\d+(?:\.\d+)?)/i);
    if (pctMatch) {
      const pct = parseFloat(pctMatch[1]);
      const base = parseFloat(pctMatch[2]);
      const res = (pct / 100) * base;
      return {
        isMath: true,
        expression: `${pct}% of ${base}`,
        result: res,
        formattedSpoken: `The answer is ${res}.`,
      };
    }

    // Check square root: "square root of 144" or "sqrt(144)"
    const sqrtMatch = raw.match(/(?:square\s+root\s+of|sqrt)\s+(\d+(?:\.\d+)?)/i);
    if (sqrtMatch) {
      const num = parseFloat(sqrtMatch[1]);
      const res = Math.sqrt(num);
      return {
        isMath: true,
        expression: `√${num}`,
        result: res,
        formattedSpoken: `The square root of ${num} is ${res}.`,
      };
    }

    // Clean phrases like "calculate", "what is", "compute", "evaluate", "solve", "how much is"
    let clean = raw
      .replace(/^(?:cypher,?\s*)?(?:calculate|compute|what is|how much is|solve|evaluate)\s+/i, '')
      .replace(/[?!=]/g, '')
      .trim();

    // Replace spoken math operators
    clean = clean
      .replace(/\btimes\b|\bmultiplied\s+by\b/gi, '*')
      .replace(/\bdivided\s+by\b|\bover\b/gi, '/')
      .replace(/\bplus\b|\band\b/gi, '+')
      .replace(/\bminus\b|\bsubtracted\s+by\b/gi, '-')
      .replace(/\bto\s+the\s+power\s+of\b|\bpower\s+of\b|\bpow\b/gi, '^')
      .replace(/\^/g, '**')
      .replace(/x/gi, '*');

    // Check if the resulting string looks like a valid arithmetic expression
    // Only allow numbers, math operators, parentheses, decimal dots, spaces
    if (/^[0-9\s+\-*/().%*^]+$/.test(clean) && /\d/.test(clean) && /[+\-*/^%]/.test(clean)) {
      try {
        // Safe evaluation without arbitrary code execution: parse via Function sandbox with strictly sanitized tokens
        // Check for disallowed characters
        if (/[a-zA-Z_$]/.test(clean)) {
          return { isMath: false };
        }
        
        // Evaluate math
        const evaluated = Function(`"use strict"; return (${clean});`)();
        if (typeof evaluated === 'number' && !isNaN(evaluated) && isFinite(evaluated)) {
          // Format neatly (max 6 decimal places if float)
          const formatted = Number.isInteger(evaluated) ? evaluated : parseFloat(evaluated.toFixed(6));
          return {
            isMath: true,
            expression: clean.replace(/\*\*/g, '^'),
            result: formatted,
            formattedSpoken: `The answer is ${formatted}.`,
          };
        }
      } catch {
        return { isMath: false };
      }
    }

    return { isMath: false };
  }
}

export const localMathService = new LocalMathService();
