const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status-message");
const btnNew = document.getElementById("btn-new");
const btnReset = document.getElementById("btn-reset");
const btnCheck = document.getElementById("btn-check");
const sizeButtons = document.querySelectorAll(".btn-size");

let size = 6;
let solution = [];
let initialBoard = [];
let currentBoard = [];
let isWon = false;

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
    // Unieke rijen check
    const candStr = candidate.join("");
    for (let r = 0; r < rowIndex; r++) {
      if (grid[r].join("") === candStr) return false;
    }

    // Kolomregels checken tot nu toe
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

    // Als dit de laatste rij is: unieke kolommen checken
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

  // Aantal startvakjes (ongeveer 42% blijft staan)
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

function startNewGame() {
  const { solved, puzzle } = createPuzzle(size);
  solution = solved;
  initialBoard = puzzle.map(row => [...row]);
  currentBoard = puzzle.map(row => [...row]);
  isWon = false;
  setStatus("");
  renderBoard();
}

function resetGame() {
  currentBoard = initialBoard.map(row => [...row]);
  isWon = false;
  setStatus("");
  renderBoard();
}

function setStatus(text, type = "") {
  statusEl.textContent = text;
  statusEl.className = "status-message" + (type ? ` ${type}` : "");
}

function handleCellClick(r, c) {
  if (isWon || initialBoard[r][c] !== null) return;

  const val = currentBoard[r][c];
  if (val === null) currentBoard[r][c] = 0;
  else if (val === 0) currentBoard[r][c] = 1;
  else currentBoard[r][c] = null;

  renderBoard();
  checkWinCondition();
}

function findRuleErrors() {
  const errors = new Set();

  // Rijen controleren
  for (let r = 0; r < size; r++) {
    let zeros = 0;
    let ones = 0;
    for (let c = 0; c < size; c++) {
      const v = currentBoard[r][c];
      if (v === 0) zeros++;
      if (v === 1) ones++;

      // 3 op een rij
      if (c >= 2 && v !== null && v === currentBoard[r][c - 1] && v === currentBoard[r][c - 2]) {
        errors.add(`${r},${c}`);
        errors.add(`${r},${c - 1}`);
        errors.add(`${r},${c - 2}`);
      }
    }
    if (zeros > size / 2 || ones > size / 2) {
      for (let c = 0; c < size; c++) {
        if (currentBoard[r][c] === (zeros > size / 2 ? 0 : 1)) {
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

      // 3 onder elkaar
      if (r >= 2 && v !== null && v === currentBoard[r - 1][c] && v === currentBoard[r - 2][c]) {
        errors.add(`${r},${c}`);
        errors.add(`${r - 1},${c}`);
        errors.add(`${r - 2},${c}`);
      }
    }
    if (zeros > size / 2 || ones > size / 2) {
      for (let r = 0; r < size; r++) {
        if (currentBoard[r][c] === (zeros > size / 2 ? 0 : 1)) {
          errors.add(`${r},${c}`);
        }
      }
    }
  }

  return errors;
}

function checkWinCondition() {
  const isFull = currentBoard.every(row => row.every(cell => cell !== null));
  if (!isFull) {
    setStatus("");
    return;
  }

  const errors = findRuleErrors();
  if (errors.size > 0) {
    setStatus("Er zit nog een foutje in de regels.", "warn");
    return;
  }

  // Duplicaat rijen/kolommen checken
  const rowSet = new Set(currentBoard.map(r => r.join("")));
  if (rowSet.size !== size) {
    setStatus("Twee rijen zijn identiek!", "warn");
    return;
  }

  const colSet = new Set();
  for (let c = 0; c < size; c++) {
    let col = "";
    for (let r = 0; r < size; r++) col += currentBoard[r][c];
    colSet.add(col);
  }
  if (colSet.size !== size) {
    setStatus("Twee kolommen zijn identiek!", "warn");
    return;
  }

  isWon = true;
  setStatus("Opgelost! Goed gedaan.", "win");
}

function renderBoard(highlightErrors = true) {
  boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
  boardEl.innerHTML = "";

  const errors = highlightErrors ? findRuleErrors() : new Set();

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

      if (errors.has(`${r},${c}`)) {
        cell.classList.add("error");
      }

      cell.addEventListener("click", () => handleCellClick(r, c));
      boardEl.appendChild(cell);
    }
  }
}

// --- Event Listeners ---

btnNew.addEventListener("click", startNewGame);
btnReset.addEventListener("click", resetGame);

btnCheck.addEventListener("click", () => {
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
    sizeButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    size = Number(btn.dataset.size);
    startNewGame();
  });
});

// Service Worker registreren
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

// Start direct
startNewGame();
