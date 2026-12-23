// Simple calculator: digits, +, −, ×, ÷, %, decimal, clear, backspace, equals,
// a +/− sign toggle for the current number, plus a history panel of past
// calculations (click one to bring it back).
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

function render() {
  if (typeof document === "undefined") return;
  document.getElementById("display").textContent = expression || "0";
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
