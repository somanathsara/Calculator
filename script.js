(() => {
  const display = document.getElementById('display');
  const expressionEl = document.getElementById('expression');
  const hint = document.getElementById('displayHint');
  const historyEl = document.getElementById('history');
  const memoryIndicator = document.getElementById('memoryIndicator');
  let current = '0', previous = null, operator = null, waiting = false, memory = null;
  let history = [];

  const format = value => {
    if (!Number.isFinite(value)) return 'Error';
    if (Math.abs(value) >= 1e12 || (Math.abs(value) > 0 && Math.abs(value) < 1e-7)) return value.toExponential(6);
    return Number(value.toPrecision(11)).toLocaleString('en-US', { maximumFractionDigits: 10 });
  };
  const numeric = () => Number(current.replace(/,/g, ''));
  const render = () => {
    display.textContent = current;
    memoryIndicator.textContent = memory === null ? 'MEMORY EMPTY' : 'MEMORY SAVED';
    hint.textContent = waiting ? 'ENTER NEXT VALUE' : 'ENTER AN EXPRESSION';
  };
  const setCurrent = n => { current = format(n); if (current === 'Error') { previous = null; operator = null; waiting = true; } render(); };
  const inputNumber = n => {
    if (waiting || current === 'Error') { current = n; waiting = false; }
    else if (current.replace(/,/g, '').length < 15) current = current === '0' ? n : current + n;
    render();
  };
  const calculate = (a, b, op) => {
    if (op === '+') return a + b;
    if (op === '−') return a - b;
    if (op === '×') return a * b;
    if (op === '÷') return b === 0 ? NaN : a / b;
    return b;
  };
  const chooseOperator = op => {
    const input = numeric();
    if (operator && !waiting) {
      const result = calculate(previous, input, operator);
      setCurrent(result); previous = result;
    } else previous = input;
    operator = op; waiting = true;
    expressionEl.textContent = `${format(previous)} ${op}`;
    render();
  };
  const equals = () => {
    if (!operator || previous === null || waiting) return;
    const a = previous, b = numeric(), op = operator, result = calculate(a, b, op);
    const expr = `${format(a)} ${op} ${format(b)}`;
    expressionEl.textContent = expr + ' =';
    setCurrent(result);
    if (Number.isFinite(result)) {
      history.unshift({ expr, result: format(result), raw: result });
      history = history.slice(0, 8); renderHistory();
    }
    previous = null; operator = null; waiting = true;
  };
  const clear = () => { current = '0'; previous = null; operator = null; waiting = false; expressionEl.textContent = 'Ready when you are'; render(); };
  const backspace = () => { if (waiting || current === 'Error') return; current = current.length > 1 ? current.slice(0, -1) : '0'; if (current === '-') current = '0'; render(); };
  const action = name => {
    switch (name) {
      case 'clear': clear(); break;
      case 'equals': equals(); break;
      case 'decimal': if (waiting) { current = '0.'; waiting = false; } else if (!current.includes('.')) current += '.'; render(); break;
      case 'sign': if (current !== '0' && current !== 'Error') current = current.startsWith('-') ? current.slice(1) : '-' + current; render(); break;
      case 'percent': setCurrent(numeric() / 100); break;
      case 'backspace': backspace(); break;
      case 'mc': memory = null; render(); break;
      case 'mr': if (memory !== null) { current = format(memory); waiting = false; render(); } break;
      case 'ms': memory = numeric(); render(); break;
      case 'mplus': memory = (memory || 0) + numeric(); render(); break;
      case 'mminus': memory = (memory || 0) - numeric(); render(); break;
    }
  };
  const renderHistory = () => {
    if (!history.length) { historyEl.innerHTML = '<div class="empty-state"><span class="empty-icon">↗</span><strong>No calculations yet</strong><small>Your recent results will appear here.</small></div>'; return; }
    historyEl.innerHTML = history.map((item, i) => `<div class="history-item" data-index="${i}" tabindex="0" role="button" aria-label="Reuse result ${item.result}"><div><div class="history-expression">${item.expr}</div><div class="history-value">${item.result}</div></div><span class="history-use">↗</span></div>`).join('');
  };
  document.querySelectorAll('.key').forEach(button => button.addEventListener('click', () => {
    if (button.dataset.num !== undefined) inputNumber(button.dataset.num);
    else if (button.dataset.op) chooseOperator(button.dataset.op);
    else action(button.dataset.action);
  }));
  document.querySelector('.memory-row').addEventListener('click', e => { if (e.target.dataset.action) action(e.target.dataset.action); });
  historyEl.addEventListener('click', e => { const item = e.target.closest('.history-item'); if (!item) return; current = history[Number(item.dataset.index)].result; previous = null; operator = null; waiting = false; expressionEl.textContent = 'Recalled from recent activity'; render(); });
  document.getElementById('clearHistory').addEventListener('click', () => { history = []; renderHistory(); });
  document.getElementById('themeToggle').addEventListener('click', () => document.body.classList.toggle('light'));
  document.addEventListener('keydown', e => {
    if (/^[0-9]$/.test(e.key)) inputNumber(e.key);
    else if (e.key === '.') action('decimal');
    else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals(); }
    else if (e.key === 'Escape') clear();
    else if (e.key === 'Backspace') backspace();
    else if (['+', '-', '*', '/'].includes(e.key)) { e.preventDefault(); chooseOperator(({ '+': '+', '-': '−', '*': '×', '/': '÷' })[e.key]); }
    else if (e.key === '%') action('percent');
  });
  render(); renderHistory();
})();