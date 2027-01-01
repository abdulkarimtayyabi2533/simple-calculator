# Simple Calculator

A simple calculator with a professional design, built with HTML, CSS and JavaScript.

Features: digits, addition, subtraction, multiplication, division, percentage, decimal point, clear, backspace and equals — with keyboard support.

- **History panel** — every solved calculation is saved (up to 20, kept in `localStorage` so it survives reloads). Click any entry to bring that calculation back to the display, or use **Clear** to empty the history.
- **Sign toggle (+/−)** — one tap flips the current number between positive and negative (works on the number being typed, on the last result, and to start a negative operand after an operator, e.g. `5 + −3`). Keyboard: press `n`.
- **Memory keys (MC / MR / M+ / M−)** — **M+** adds the current value to memory, **M−** subtracts it, **MR** recalls the stored value to the display (as the next operand, or replacing the number being typed), and **MC** clears it. The stored value shows as `M = …` in the display corner and survives reloads (`localStorage`).

- **Copy result** — tap **⧉ Copy result** to copy the current value to the clipboard. It copies the evaluated number (e.g. `5×3` copies `15`, negatives use a plain `-`), ready to paste into other apps. If the expression is incomplete or invalid, nothing is copied.

- **Live expression preview** — as you type a complete expression, its result appears quietly under the display (e.g. typing `5×3` shows `= 15` before you press equals). It stays hidden for a lone number, an incomplete expression like `5+`, or an invalid one like `5÷0`.

Open `index.html` in a browser, or use the GitHub Pages link.
