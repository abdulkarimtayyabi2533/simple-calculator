# Simple Calculator

A simple calculator with a professional design, built with HTML, CSS and JavaScript.

Features: digits, addition, subtraction, multiplication, division, percentage, decimal point, clear, backspace and equals — with keyboard support.

- **History panel** — every solved calculation is saved (up to 20, kept in `localStorage` so it survives reloads). Click any entry to bring that calculation back to the display, or use **Clear** to empty the history.
- **Sign toggle (+/−)** — one tap flips the current number between positive and negative (works on the number being typed, on the last result, and to start a negative operand after an operator, e.g. `5 + −3`). Keyboard: press `n`.
- **Memory keys (MC / MR / M+ / M−)** — **M+** adds the current value to memory, **M−** subtracts it, **MR** recalls the stored value to the display (as the next operand, or replacing the number being typed), and **MC** clears it. The stored value shows as `M = …` in the display corner and survives reloads (`localStorage`).

Open `index.html` in a browser, or use the GitHub Pages link.
