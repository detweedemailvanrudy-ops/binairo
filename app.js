const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status-message");
const timerEl = document.getElementById("timer");
const btnNew = document.getElementById("btn-new");
const btnUndo = document.getElementById("btn-undo");
const btnReset = document.getElementById("btn-reset");
const btnCheck = document.getElementById("btn-check");
const sizeButtons = document.querySelectorAll(".btn-size");

const confirmModal = document.getElementById("confirm-modal");
const confirmText = document.getElementById("confirm-text");
const confirmCancel = document.getElementById("confirm-cancel");
const confirmOk = document.getElementById("confirm-ok");

const winModal = document.getElementById("win-modal");
const winText = document.getElementById("win-text");
const winClose = document.getElementById("win-close");
const winNew = document.getElementById("win-new");

let size = 6;
let solution = [];
let initialBoard = [];
let currentBoard = [];
let historyStack = [];
let isWon = false;

let elapsedSeconds = 0;
let timerInterval = null;
let pendingConfirmAction = null;

// --- Timer ---

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateTimerDisplay() {
  timerEl.textContent = formatTime(elapsedSeconds);
}

function startTimer() {
  stopTimer();
  timerInterval = setInterval(() => {
    elapsedSeconds++;
    updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function resetTimer() {
  elapsedSeconds = 0;
  updateTimerDisplay();
  startTimer();
}

// --- Confirm Modal ---

function hasProgress() {
  if (historyStack.length > 0) return true;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (initialBoard[r][c] === null && currentBoard[r][c] !== null) {
        return true;
      }
    }
  }
  return false;
}

function askConfirmation(message, onConfirm) {
  if (!hasProgress() || isWon) {
    onConfirm();
    return;
  }
  confirmText.textContent = message;
  pendingConfirmAction = onConfirm;
  confirmModal.classList.remove("hidden");
}

confirmCancel.addEventListener("click", () => {
  pendingConfirmAction = null;
  confirmModal.classList.add("hidden");
});

confirmOk.addEventListener("click", () => {
  const action = pendingConfirmAction;
  pendingConfirmAction = null;
  confirmModal.classList.add("hidden");
  if (action) action();
});

// --- Win Modal ---

winClose.addEventListener("click", () => {
  winModal.classList.add("hidden");
});

winNew.addEventListener("click", () => {
  winModal.classList.add("hidden");
  startNewGame();
});

// --- Puzzel Generator ---

function generateValidRows(n) {
  const rows = [];
  function backtrack(row, zeros, ones) {
    if (row.length === n) {
      rows.push(row);
      return;
    }
    const len = row.length;
    if (zeros < n / 2 && !(len >= 2 && row[len - 1] === 0 && row[len - 2] === 0)) {
      backtrack([...row, 0], zeros + 1, ones);
    }
    if (ones < n / 2 && !(len >= 2 && row[len - 1] === 1 && row[len - 2] === 1)) {
      backtrack([...row, 1], zeros, ones + 1);
    }
  }
  backtrack([], 0, 0);
  return rows;
}

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateSolvedBoard(n) {
  const validRows = generateValidRows(n);
  const grid = [];

  function canPlaceRow(rowIndex, candidate) {
    const candStr = candidate.join("");
    for (let r = 0; r < rowIndex; r++) {
      if (grid[r].join("") === candStr) return false;
    }

    for (let c = 0; c < n; c++) {
      let zeros = 0;
      let ones = 0;
      for (let r = 0; r < rowIndex; r++) {
        if (grid[r][c] === 0) zeros++;
        else ones++;
      }
      if (candidate[c] === 0) zeros++;
      else ones++;

      if (zeros > n / 2 || ones > n / 2) return false;

      if (
        rowIndex >= 2 &&
        grid[rowIndex - 1][c] === candidate[c] &&
        grid[rowIndex - 2][c] === candidate[c]
      ) {
        return false;
      }
    }

    if (rowIndex === n - 1) {
      const colStrings = new Set();
      for (let c = 0; c < n; c++) {
        let colStr = "";
        for (let r = 0; r < rowIndex; r++) colStr += grid[r][c];
        colStr += candidate[c];
        if (colStrings.has(colStr)) return false;
        colStrings.add(colStr);
      }
    }

    return true;
  }

  function solveRow(rowIndex) {
    if (rowIndex === n) return true;
    const candidates = shuffle(validRows);
    for (const candidate of candidates) {
      if (canPlaceRow(rowIndex, candidate)) {
        grid.push(candidate);
        if (solveRow(rowIndex + 1)) return true;
        grid.pop();
      }
    }
    return false;
  }

  solveRow(0);
  return grid;
}

function createPuzzle(n) {
  const solved = generateSolvedBoard(n);
  const puzzle = solved.map(row => [...row]);

  const totalCells = n * n;
  const cellsToRemove = Math.floor(totalCells * 0.58);
  const positions = shuffle([...Array(totalCells).keys()]);

  for (let i = 0; i < cellsToRemove; i++) {
    const pos = positions[i];
    const r = Math.floor(pos / n);
    const c = pos % n;
    puzzle[r][c] = null;
  }

  return { solved, puzzle };
}

// --- Spel Logica ---

function syncSizeButtons() {
  sizeButtons.forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.size) === size);
  });
}

function updateUndoButton() {
  btnUndo.disabled = isWon || historyStack.length === 0;
}

function startNewGame() {
  const { solved, puzzle } = createPuzzle(size);
  solution = solved;
  initialBoard = puzzle.map(row => [...row]);
  currentBoard = puzzle.map(row => [...row]);
  historyStack = [];
  isWon = false;
  winModal.classList.add("hidden");
  setStatus("");
  resetTimer();
  renderBoard();
}

function resetGame() {
  currentBoard = initialBoard.map(row => [...row]);
  historyStack = [];
  isWon = false;
  winModal.classList.add("hidden");
  setStatus("");
  resetTimer();
  renderBoard();
}

function undoMove() {
  if (isWon || historyStack.length === 0) return;
  const last = historyStack.pop();
  currentBoard[last.r][last.c] = last.prevVal;
  setStatus("");
  renderBoard();
}

function setStatus(text, type = "") {
  statusEl.textContent = text;
  statusEl.className = "status-message" + (type ? ` ${type}` : "");
}

function handleCellClick(r, c) {
  if (isWon || initialBoard[r][c] !== null) return;

  const prevVal = currentBoard[r][c];
  let nextVal;
  if (prevVal === null) nextVal = 0;
  else if (prevVal === 0) nextVal = 1;
  else nextVal = null;

  historyStack.push({ r, c, prevVal });
  currentBoard[r][c] = nextVal;

  renderBoard();
  checkWinCondition();
}

function analyzeBoard() {
  const errors = new Set();
  const duplicates = new Set();

  // Rijen controleren
  for (let r = 0; r < size; r++) {
    let zeros = 0;
    let ones = 0;
    for (let c = 0; c < size; c++) {
      const v = currentBoard[r][c];
      if (v === 0) zeros++;
      if (v === 1) ones++;

      if (c >= 2 && v !== null && v === currentBoard[r][c - 1] && v === currentBoard[r][c - 2]) {
        errors.add(`${r},${c}`);
        errors.add(`${r},${c - 1}`);
        errors.add(`${r},${c - 2}`);
      }
    }
    if (zeros > size / 2 || ones > size / 2) {
      const overVal = zeros > size / 2 ? 0 : 1;
      for (let c = 0; c < size; c++) {
        if (currentBoard[r][c] === overVal) {
          errors.add(`${r},${c}`);
        }
      }
    }
  }

  // Kolommen controleren
  for (let c = 0; c < size; c++) {
    let zeros = 0;
    let ones = 0;
    for (let r = 0; r < size; r++) {
      const v = currentBoard[r][c];
      if (v === 0) zeros++;
      if (v === 1) ones++;

      if (r >= 2 && v !== null && v === currentBoard[r - 1][c] && v === currentBoard[r - 2][c]) {
        errors.add(`${r},${c}`);
        errors.add(`${r - 1},${c}`);
        errors.add(`${r - 2},${c}`);
      }
    }
    if (zeros > size / 2 || ones > size / 2) {
      const overVal = zeros > size / 2 ? 0 : 1;
      for (let r = 0; r < size; r++) {
        if (currentBoard[r][c] === overVal) {
          errors.add(`${r},${c}`);
        }
      }
    }
  }

  // Dubbele volledige rijen markeren
  const rowMap = new Map();
  for (let r = 0; r < size; r++) {
    if (currentBoard[r].some(v => v === null)) continue;
    const key = currentBoard[r].join("");
    if (!rowMap.has(key)) rowMap.set(key, []);
    rowMap.get(key).push(r);
  }
  const duplicateRows = [];
  for (const rows of rowMap.values()) {
    if (rows.length > 1) {
      duplicateRows.push(...rows.map(r => r + 1));
      for (const r of rows) {
        for (let c = 0; c < size; c++) duplicates.add(`${r},${c}`);
      }
    }
  }

  // Dubbele volledige kolommen markeren
  const colMap = new Map();
  for (let c = 0; c < size; c++) {
    const col = [];
    let complete = true;
    for (let r = 0; r < size; r++) {
      const v = currentBoard[r][c];
      if (v === null) {
        complete = false;
        break;
      }
      col.push(v);
    }
    if (!complete) continue;
    const key = col.join("");
    if (!colMap.has(key)) colMap.set(key, []);
    colMap.get(key).push(c);
  }
  const duplicateCols = [];
  for (const cols of colMap.values()) {
    if (cols.length > 1) {
      duplicateCols.push(...cols.map(c => c + 1));
      for (const c of cols) {
        for (let r = 0; r < size; r++) duplicates.add(`${r},${c}`);
      }
    }
  }

  return { errors, duplicates, duplicateRows, duplicateCols };
}

function checkWinCondition() {
  const { errors, duplicates, duplicateRows, duplicateCols } = analyzeBoard();

  if (duplicateRows.length > 0) {
    setStatus(`Rijen gelijk (${duplicateRows.join(" en ")}).`, "warn");
    return;
  }
  if (duplicateCols.length > 0) {
    setStatus(`Kolommen gelijk (${duplicateCols.join(" en ")}).`, "warn");
    return;
  }

  const isFull = currentBoard.every(row => row.every(cell => cell !== null));
  if (!isFull) {
    setStatus("");
    return;
  }

  if (errors.size > 0 || duplicates.size > 0) {
    setStatus("Er zit nog een foutje in de regels.", "warn");
    return;
  }

  isWon = true;
  stopTimer();
  updateUndoButton();
  const timeText = formatTime(elapsedSeconds);
  setStatus(`Opgelost in ${timeText}!`, "win");
  winText.textContent = `Je hebt het ${size}×${size}-bord voltooid in ${timeText}.`;
  winModal.classList.remove("hidden");
}

function renderBoard() {
  boardEl.style.setProperty("--size", size);
  boardEl.innerHTML = "";

  const { errors, duplicates } = analyzeBoard();

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell";

      const val = currentBoard[r][c];
      const isFixed = initialBoard[r][c] !== null;

      if (val === 0) {
        cell.textContent = "0";
        cell.classList.add("val-0");
      } else if (val === 1) {
        cell.textContent = "1";
        cell.classList.add("val-1");
      }

      if (isFixed) {
        cell.classList.add("fixed");
      }

      const key = `${r},${c}`;
      if (errors.has(key)) {
        cell.classList.add("error");
      }
      if (duplicates.has(key)) {
        cell.classList.add("dup-error");
      }

      cell.addEventListener("click", () => handleCellClick(r, c));
      boardEl.appendChild(cell);
    }
  }

  updateUndoButton();
}

// --- Event Listeners ---

btnNew.addEventListener("click", () => {
  askConfirmation("Zeker weten dat je een nieuw spel wilt starten?", startNewGame);
});

btnUndo.addEventListener("click", undoMove);
btnReset.addEventListener("click", () => {
  askConfirmation("Zeker weten dat je dit bord wilt resetten?", resetGame);
});

btnCheck.addEventListener("click", () => {
  const { duplicateRows, duplicateCols } = analyzeBoard();
  if (duplicateRows.length > 0) {
    setStatus(`Rijen gelijk (${duplicateRows.join(" en ")}).`, "warn");
    return;
  }
  if (duplicateCols.length > 0) {
    setStatus(`Kolommen gelijk (${duplicateCols.join(" en ")}).`, "warn");
    return;
  }

  let mistakes = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const val = currentBoard[r][c];
      if (val !== null && val !== solution[r][c]) {
        mistakes++;
      }
    }
  }
  if (mistakes === 0) {
    setStatus("Tot nu toe klopt alles!", "win");
  } else {
    setStatus(`Er staan ${mistakes} vakje(s) nog niet op de juiste waarde.`, "warn");
  }
});

sizeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const nextSize = Number(btn.dataset.size);
    if (nextSize === size) return;

    askConfirmation(`Zeker weten dat je wilt wisselen naar ${nextSize}×${nextSize}?`, () => {
      size = nextSize;
      syncSizeButtons();
      startNewGame();
    });
  });
});

// Service Worker registreren
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

// Start direct
syncSizeButtons();
startNewGame();