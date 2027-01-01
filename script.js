// Simple calculator: digits, +, −, ×, ÷, %, decimal, clear, backspace, equals,
// a +/− sign toggle for the current number, memory keys (MC / MR / M+ / M−),
// a copy-result button, a live preview of the result while typing, plus a
// history panel of past calculations (click one to bring it back).
// Evaluation is done with an explicit two-pass parser (no eval), respecting
// × / ÷ before + / −.

let expression = "";
let justEvaluated = false;

// --- History panel (Day 32) ---
const HISTORY_KEY = "simple-calculator-history";
const HISTORY_LIMIT = 20;
let historyEntries = loadHistory();

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(saved)
      ? saved.filter((e) => e && typeof e.expression === "string" && typeof e.result === "string")
      : [];
  } catch (err) {
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(historyEntries));
  } catch (err) {
    // Storage unavailable (e.g. private mode) — history still works this session.
  }
}

function renderHistory() {
  if (typeof document === "undefined") return;
  const list = document.getElementById("historyList");
  const empty = document.getElementById("historyEmpty");
  if (!list || !empty) return;
  list.textContent = "";
  empty.style.display = historyEntries.length ? "none" : "block";
  historyEntries.forEach((entry) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "history-item";
    button.title = "Click to bring this calculation back";
    const expr = document.createElement("span");
    expr.className = "history-item-expression";
    expr.textContent = entry.expression + " =";
    const result = document.createElement("span");
    result.className = "history-item-result";
    result.textContent = entry.result;
    button.append(expr, result);
    button.addEventListener("click", () => {
      expression = entry.expression;
      justEvaluated = false;
      document.getElementById("history").textContent = "";
      render();
    });
    item.appendChild(button);
    list.appendChild(item);
  });
}

function addToHistory(expr, result) {
  const entry = { expression: expr, result: String(result) };
  const last = historyEntries[0];
  if (last && last.expression === entry.expression && last.result === entry.result) return;
  historyEntries.unshift(entry);
  historyEntries = historyEntries.slice(0, HISTORY_LIMIT);
  saveHistory();
  renderHistory();
}

function evaluate(expr) {
  // Tokenise into numbers and operators.
  const tokens = [];
  let current = "";
  for (const ch of expr) {
    if ("+−×÷".includes(ch)) {
      if (current === "" && ch === "−" &&
          (tokens.length === 0 || typeof tokens[tokens.length - 1] === "string")) {
        current = "-"; // unary minus: leading, or right after an operator (sign toggle)
        continue;
      }
      if (current === "") return null;
      tokens.push(parseFloat(current));
      tokens.push(ch);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current === "") return null;
  tokens.push(parseFloat(current));
  if (tokens.length % 2 === 0) return null;

  // First pass: × and ÷.
  const first = [tokens[0]];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const next = tokens[i + 1];
    if (op === "×" || op === "÷") {
      if (op === "÷" && next === 0) return null;
      first[first.length - 1] = op === "×"
        ? first[first.length - 1] * next
        : first[first.length - 1] / next;
    } else {
      first.push(op, next);
    }
  }

  // Second pass: + and −.
  let result = first[0];
  for (let i = 1; i < first.length; i += 2) {
    result = first[i] === "+" ? result + first[i + 1] : result - first[i + 1];
  }
  if (!isFinite(result)) return null;
  return Math.round(result * 1e10) / 1e10;
}

// --- Live expression preview (Day 44): while typing a complete expression
// with a binary operator, show its result quietly under the display
// (e.g. typing "5×3" shows "= 15" before equals is pressed). Read-only:
// it never changes the expression and never adds to history.
function hasBinaryOperator(expr) {
  // An operator right after a digit/decimal point is binary; a leading or
  // post-operator "−" is a unary sign, not a binary operator.
  return /[0-9.][+−×÷]/.test(expr);
}

function updatePreview() {
  const preview = document.getElementById("preview");
  if (!preview) return;
  let text = "";
  if (!justEvaluated && expression !== "" && hasBinaryOperator(expression)) {
    const result = evaluate(expression);
    if (result !== null) text = "= " + String(result).replace("-", "−");
  }
  preview.textContent = text;
}

function render() {
  if (typeof document === "undefined") return;
  document.getElementById("display").textContent = expression || "0";
  updatePreview();
}

function inputDigit(digit) {
  if (justEvaluated) { expression = ""; justEvaluated = false; }
  const lastNumber = expression.split(/[+−×÷]/).pop();
  if (digit === "." && lastNumber.includes(".")) return;
  if (digit === "." && lastNumber === "") expression += "0";
  expression += digit;
  render();
}

function inputOperator(op) {
  if (expression === "" && op !== "−") return;
  if (justEvaluated) justEvaluated = false;
  // Drop a pending negative sign (from the +/− toggle) before switching operator.
  if (/[+−×÷]−$/.test(expression)) expression = expression.slice(0, -1);
  if (expression === "−" || expression === "-") {
    if (op !== "−") return; // a lone sign can't start an operation
    render();
    return;
  }
  if (/[+−×÷]$/.test(expression)) {
    expression = expression.slice(0, -1) + op;
  } else {
    expression += op;
  }
  render();
}

function inputPercent() {
  const match = expression.match(/(\d+\.?\d*)$/);
  if (!match) return;
  expression = expression.slice(0, -match[0].length) + (parseFloat(match[0]) / 100);
  render();
}

// +/− sign toggle (Day 35): flips the sign of the number being typed, of the
// last result, or starts/cancels a negative operand after an operator.
function toggleSign() {
  if (expression === "") {
    expression = "−";
  } else if (expression === "−" || expression === "-") {
    expression = "";
  } else {
    const match = expression.match(/(\d+\.?\d*)$/);
    if (match) {
      const start = expression.length - match[0].length;
      const before = expression[start - 1];
      const beforeBefore = expression[start - 2];
      const isUnaryMinus = (before === "−" || before === "-") &&
        (start - 1 === 0 || "+−×÷".includes(beforeBefore));
      expression = isUnaryMinus
        ? expression.slice(0, start - 1) + match[0]
        : expression.slice(0, start) + "−" + match[0];
    } else if (/[+−×÷]−$/.test(expression)) {
      expression = expression.slice(0, -1); // cancel the pending negative sign
    } else if (/[+−×÷]$/.test(expression)) {
      expression += "−"; // next operand will be negative
    } else {
      return;
    }
  }
  justEvaluated = false;
  render();
}

// --- Memory keys (Day 38): MC clears, MR recalls, M+ adds the current
// value to memory, M− subtracts it. The stored value survives reloads.
const MEMORY_KEY = "simple-calculator-memory";
let memoryValue = loadMemory();

function loadMemory() {
  try {
    const saved = parseFloat(localStorage.getItem(MEMORY_KEY));
    return isFinite(saved) ? saved : null;
  } catch (err) {
    return null;
  }
}

function saveMemory() {
  try {
    if (memoryValue === null) localStorage.removeItem(MEMORY_KEY);
    else localStorage.setItem(MEMORY_KEY, String(memoryValue));
  } catch (err) {
    // Storage unavailable (e.g. private mode) — memory still works this session.
  }
}

function formatMemory(value) {
  return String(value).replace("-", "−");
}

function renderMemory() {
  if (typeof document === "undefined") return;
  const indicator = document.getElementById("memoryIndicator");
  if (indicator) {
    indicator.textContent = memoryValue === null ? "" : "M = " + formatMemory(memoryValue);
  }
  const clearBtn = document.getElementById("memoryClear");
  const recallBtn = document.getElementById("memoryRecall");
  if (clearBtn) clearBtn.disabled = memoryValue === null;
  if (recallBtn) recallBtn.disabled = memoryValue === null;
}

// The value M+ / M− act on: the whole expression if it evaluates
// (so "5+3" then M+ stores 8), otherwise nothing.
function currentValue() {
  if (expression === "" || expression === "−" || expression === "-") return null;
  return evaluate(expression);
}

function memoryAdd(sign) {
  const value = currentValue();
  if (value === null) return;
  const next = (memoryValue === null ? 0 : memoryValue) + sign * value;
  memoryValue = Math.round(next * 1e10) / 1e10;
  saveMemory();
  renderMemory();
}

function memoryRecall() {
  if (memoryValue === null) return;
  const recalled = formatMemory(memoryValue);
  if (justEvaluated || expression === "") {
    expression = recalled;
  } else if (/[+−×÷]−$/.test(expression)) {
    expression = expression.slice(0, -1) + recalled; // replace pending negative sign
  } else if (/[+−×÷]$/.test(expression)) {
    expression += recalled; // recalled value becomes the next operand
  } else {
    // Replace the number being typed (and its unary minus, if any).
    const match = expression.match(/(\d+\.?\d*)$/);
    if (!match) return;
    let start = expression.length - match[0].length;
    const before = expression[start - 1];
    const beforeBefore = expression[start - 2];
    if ((before === "−" || before === "-") &&
        (start - 1 === 0 || "+−×÷".includes(beforeBefore))) {
      start -= 1;
    }
    expression = expression.slice(0, start) + recalled;
  }
  justEvaluated = false;
  render();
}

function memoryClear() {
  memoryValue = null;
  saveMemory();
  renderMemory();
}

// --- Copy result (Day 41): copies the evaluated numeric value (so "5×3"
// copies "15", and a negative copies with a plain ASCII hyphen), never the
// raw expression text. Empty / incomplete / invalid expressions copy nothing.
let copyFeedbackTimer = null;

function showCopyFeedback(button, text) {
  if (!button) return;
  if (!button.dataset.label) button.dataset.label = button.textContent;
  button.textContent = text;
  clearTimeout(copyFeedbackTimer);
  copyFeedbackTimer = setTimeout(() => {
    button.textContent = button.dataset.label;
  }, 1400);
}

function copyWithFallback(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (err) {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

async function copyResult(button) {
  const value = currentValue();
  if (value === null) {
    showCopyFeedback(button, "Nothing to copy");
    return;
  }
  const text = String(value); // numeric value: ASCII hyphen for negatives
  let copied = false;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch (err) {
      copied = false; // fall through to the textarea fallback
    }
  }
  if (!copied) copied = copyWithFallback(text);
  showCopyFeedback(button, copied ? "✓ Copied" : "Copy failed");
}

function doEquals() {
  const solvedExpression = expression;
  const result = evaluate(expression);
  if (typeof document !== "undefined") {
    const history = document.getElementById("history");
    history.textContent = result === null ? "" : expression + " =";
  }
  if (result !== null && /[+−×÷]/.test(solvedExpression)) {
    addToHistory(solvedExpression, result);
  }
  expression = result === null ? "" : String(result);
  justEvaluated = true;
  render();
}

if (typeof document !== "undefined") {
  renderHistory();
  renderMemory();
  document.querySelectorAll(".memory-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.memory;
      if (action === "clear") memoryClear();
      else if (action === "recall") memoryRecall();
      else if (action === "add") memoryAdd(1);
      else if (action === "subtract") memoryAdd(-1);
    });
  });
  const copyBtn = document.getElementById("copyResult");
  if (copyBtn) copyBtn.addEventListener("click", () => copyResult(copyBtn));
  const historyClear = document.getElementById("historyClear");
  if (historyClear) {
    historyClear.addEventListener("click", () => {
      historyEntries = [];
      saveHistory();
      renderHistory();
    });
  }
  document.querySelectorAll(".btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.action;
      if (action === "digit") inputDigit(btn.dataset.value);
      else if (action === "operator") inputOperator(btn.dataset.value);
      else if (action === "clear") { expression = ""; justEvaluated = false; document.getElementById("history").textContent = ""; render(); }
      else if (action === "backspace") { expression = expression.slice(0, -1); render(); }
      else if (action === "percent") inputPercent();
      else if (action === "sign") toggleSign();
      else if (action === "equals") doEquals();
    });
  });
  document.addEventListener("keydown", (e) => {
    if (/^[0-9.]$/.test(e.key)) inputDigit(e.key);
    else if (e.key === "+") inputOperator("+");
    else if (e.key === "-") inputOperator("−");
    else if (e.key === "*") inputOperator("×");
    else if (e.key === "/") { e.preventDefault(); inputOperator("÷"); }
    else if (e.key === "%") inputPercent();
    else if (e.key === "n" || e.key === "N") toggleSign();
    else if (e.key === "Enter" || e.key === "=") { e.preventDefault(); doEquals(); }
    else if (e.key === "Backspace") expression = expression.slice(0, -1), render();
    else if (e.key === "Escape") { expression = ""; render(); }
  });
}

if (typeof module !== "undefined") module.exports = { evaluate };
