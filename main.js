
const mapping = {
    0: {name: "", image:"", move: [], value: 0},
    1: {name: "", image: "P", move: [{pos:[-1, 0],inf:false}]},
    2: {name: "R", image: "R", move: [{pos:[-1,0],inf:true},{pos:[0,-1],inf:true},{pos:[0,1],inf:true},{pos:[1,0],inf:true}]},
    3: {name: "N", image: "N", move: [{pos:[-2,-1],inf:false},{pos:[-2,1],inf:false},{pos:[-1,2],inf:false},{pos:[1,2],inf:false},{pos:[2,1],inf:false},{pos:[2,-1],inf:false},{pos:[1,-2],inf:false},{pos:[-1,-2],inf:false}]},
    4: {name: "B", image: "B", move: [{pos:[-1,-1],inf:true},{pos:[-1,1],inf:true},{pos:[1,-1],inf:true},{pos:[1,1],inf:true}]},
    5: {name: "Q", image: "Q", move: [{pos:[-1,0],inf:true},{pos:[0,-1],inf:true},{pos:[0,1],inf:true},{pos:[1,0],inf:true},{pos:[-1,-1],inf:true},{pos:[-1,1],inf:true},{pos:[1,-1],inf:true},{pos:[1,1],inf:true}]},
    6: {name: "K", image: "K", move: [{pos:[-1,-1],inf:false},{pos:[-1,0],inf:false},{pos:[-1,1],inf:false},{pos:[0,-1],inf:false},{pos:[0,1],inf:false},{pos:[1,-1],inf:false},{pos:[1,0],inf:false},{pos:[1,1],inf:false}]}
}
const players = {white: 1, black: -1};
const initialSetup = [
[ {t:2,p:'black',moved:false},{t:3,p:'black',moved:false},{t:4,p:'black',moved:false},{t:5,p:'black',moved:false},{t:6,p:'black',moved:false},{t:4,p:'black',moved:false},{t:3,p:'black',moved:false},{t:2,p:'black',moved:false} ],
[ {t:1,p:'black',moved:false},{t:1,p:'black',moved:false},{t:1,p:'black',moved:false},{t:1,p:'black',moved:false},{t:1,p:'black',moved:false},{t:1,p:'black',moved:false},{t:1,p:'black',moved:false},{t:1,p:'black',moved:false} ],
[ null,null,null,null,null,null,null,null ],
[ null,null,null,null,null,null,null,null ],
[ null,null,null,null,null,null,null,null ],
[ null,null,null,null,null,null,null,null ],
[ {t:1,p:'white',moved:false},{t:1,p:'white',moved:false},{t:1,p:'white',moved:false},{t:1,p:'white',moved:false},{t:1,p:'white',moved:false},{t:1,p:'white',moved:false},{t:1,p:'white',moved:false},{t:1,p:'white',moved:false} ],
[ {t:2,p:'white',moved:false},{t:3,p:'white',moved:false},{t:4,p:'white',moved:false},{t:5,p:'white',moved:false},{t:6,p:'white',moved:false},{t:4,p:'white',moved:false},{t:3,p:'white',moved:false},{t:2,p:'white',moved:false} ]
];

let totalNodes = 0;
let processedNodes = 0;
let lastProgressUpdate = 0;

let aiMode = { white: false, black: false };
let boardHistory = [];
let boardState = [];
let last = [-1,-1];
let currentPlayer = "white";
let selected = null;
let count = 0;
let put = null;
let finish = true;
let enPassantTarget = null;
let nowMoves = [];
let possibleMoves = [];
const boardEl = document.getElementById("board");
const turnEl = document.getElementById("turn");
const historyEl = document.getElementById("history");
const modal = document.getElementById('modal');
const aiDiv = document.getElementById('ai');
const alphabet = "abcdefgh";
function init() {
  totalNodes = 0;
  processedNodes = 0;
  lastProgressUpdate = 0;

  boardHistory = [];
  boardState = cloneBoard(initialSetup);
  last = [-1,-1];
  currentPlayer = "white";
  selected = null;
  enPassantTarget = null;
  count = 0;
  finish = true;
  aiMode = { white: false, black: false };
  nowMoves = getLegalMoves(boardState, currentPlayer, enPassantTarget);
  possibleMoves = [];
  historyEl.innerHTML = '';
  renderBoard();
  updateTurnUI();
}
function renderBoard() {
  boardEl.innerHTML = "";
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = document.createElement("div");
      sq.className = "square";
      sq.dataset.r = r;
      sq.dataset.c = c;
      const piece = boardState[r][c];
      if (piece) {
        const p = document.createElement("img");
        p.className = "piece";
        p.src = "assets/" + (piece.p == "white" ? "w" : "b") + mapping[piece.t].image + ".svg";
        p.draggable = false;
        p.dataset.player = piece.p;
        p.dataset.r = r;
        p.dataset.c = c;
        sq.appendChild(p);
      }
      sq.addEventListener("click", onSquareClick);
      boardEl.appendChild(sq);
    }
  }
}
async function onSquareClick(e) {
  const sq = e.currentTarget;
  const r = Number(sq.dataset.r);
  const c = Number(sq.dataset.c);
  const cell = boardState[r][c];
  if (cell && cell.p === currentPlayer) {
    clearHighlights();
    if (selected && r == selected.r && c == selected.c) {
        selected = null;
        return;
    }
    selected = { r, c };
    put = null;
    sq.classList.add("selected");
    possibleMoves = nowMoves.filter(e => e.from.r == r && e.from.c == c);
    possibleMoves.forEach(e => {
      document.querySelector(`.square[data-r='${e.to.r}'][data-c='${e.to.c}']`).classList.add("highlight");
    });
    return;
  }
  const move = possibleMoves.filter(e => e.to.r === r && e.to.c === c);
  if (selected && move.length != 0) {
    const from = { put: false, ...selected };
    const to = { r, c , enPassant: move[0].to.enPassant, castle: move[0].castle ?? null};
    let promoted = null;
    const piece = boardState[selected.r][selected.c];
    // promotion
    if (piece.t == 1 && to.r == reverse(piece.p, 0)) {
        promoted = await askPromotionUI(piece.p);
    }

    to.promoted = promoted;
    makeMove(from, to);
    selected = null;
    put = null;
    clearHighlights();
  }
}
function reverse(p, r) {
    return p == "white" ? r : 7 - r;
}
function canCastle(board, player, side) {
  const row = player === "white" ? 7 : 0;
  const kingCol = 4;

  const rookCol = side === "king" ? 7 : 0;
  const passCols = side === "king" ? [5,6] : [1,2,3];
  const kingPass = side === "king" ? [4,5,6] : [4,3,2];

  const king = board[row][kingCol];
  const rook = board[row][rookCol];

  if (!king || king.t !== 6 || king.moved) return false;
  if (!rook || rook.t !== 2 || rook.moved) return false;

  // 間に駒がない
  for (const c of passCols) {
    if (board[row][c]) return false;
  }

  // 王がチェック中・通過マスが攻撃されている
  const enemy = player === "white" ? "black" : "white";
  const attacks = getAttackSquares(board, enemy);

  return !kingPass.some(c =>
    attacks.some(([r, col]) => r === row && col === c)
  );
}

function getMoveList(board, r, c, enPassant, friendFire = false) {
    const e = board[r][c];
    if (!e) return [];
    const s = players[e.p];
    const moves = mapping[e.t].move;
    const list = [];
    moves.forEach(move => {
        if (move.inf == false) {
            if (e.t == 1) {
                if (r == reverse(e.p, 6)) {

                    const cell = board[reverse(e.p, 5)][c];
                    if (!cell) {
                        list.push([reverse(e.p, 5), c, false]);

                        const newCell = board[reverse(e.p, 4)][c];
                        if (!newCell) list.push([reverse(e.p, 4), c, false]);
                    }
                } else {
                    const newR = move.pos[0] * s + r;
                    const newC = move.pos[1] + c;
                    if (rangeCheck(newR, newC)) {
                        const cell = board[newR][newC];
                        if (!cell) list.push([newR, newC, false]);
                    }
                }
                const Lr = r + s * (-1);
                const Lc = c - 1;
                const Rr = r + s * (-1);
                const Rc = c + 1;
                if (rangeCheck(Lr, Lc) && board[Lr][Lc] && (board[Lr][Lc].p !== e.p || friendFire)) list.push([Lr, Lc, false]);
                if (rangeCheck(Rr, Rc) && board[Rr][Rc] && (board[Rr][Rc].p !== e.p || friendFire)) list.push([Rr, Rc, false]); 
                // === アンパッサン ===
                if (enPassant && enPassant.p !== e.p) {
                // 左側
                if (enPassant.r === r && enPassant.c === c - 1) {
                    list.push([r + s * (-1), c - 1, true]);
                }
                // 右側
                if (enPassant.r === r && enPassant.c === c + 1) {
                    list.push([r + s * (-1), c + 1, true]);
                }
                }

            } else {
                const newR = move.pos[0] * s + r;
                const newC = move.pos[1] + c;
                if (rangeCheck(newR, newC)) {
                    const cell = board[newR][newC];
                    if (!cell || cell.p !== e.p || friendFire) list.push([newR, newC, false]);
                }
            }
        } else {
            let newR = move.pos[0] * s + r;
            let newC = move.pos[1] + c;
            while (rangeCheck(newR, newC) && (!board[newR][newC] || (board[newR][newC].p !== e.p || friendFire))) {
                const cell = board[newR][newC];
                list.push([newR, newC, false]);
                if (cell) break;
                newR += move.pos[0] * s;
                newC += move.pos[1];
            }
        }
    });
    return list;
}
function getLegalMoves(board,p,enPassant, aiMode = false) {
    const moves = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
                
              if (piece && piece.p == p) {
                if (piece.t === 6) {
                if (canCastle(board, p, "king")) {
                    moves.push({
                    from: { r, c },
                    to: { r, c: 6 },
                    castle: "king"
                    });
                }
                if (canCastle(board, p, "queen")) {
                    moves.push({
                    from: { r, c },
                    to: { r, c: 2 },
                    castle: "queen"
                    });
                }
                }

                getMoveList(board, r, c, enPassant).forEach(([tr, tc, flag]) => {
                  if (piece.t == 1 && (tr == 0 || tr == 7)) {
                    if (aiMode) {
                        moves.push({from: {r, c}, to: {r: tr, c: tc, promoted: 5, enPassant: flag}});
                        moves.push({from: {r, c}, to: {r: tr, c: tc, promoted: 4, enPassant: flag}});
                        moves.push({from: {r, c}, to: {r: tr, c: tc, promoted: 3, enPassant: flag}});
                        moves.push({from: {r, c}, to: {r: tr, c: tc, promoted: 2, enPassant: flag}});

                    } else {
                      
                        moves.push({from: {r, c}, to: {r: tr, c: tc, promoted: true, enPassant: flag}});
                    }
                  } else {
                    moves.push({from: {r, c}, to: {r: tr, c: tc, promoted: null, enPassant: flag}});
                  }
                });
              }
        
        }
    }
    // === ★ 王が死ぬ手を除外 ===
    const safeMoves = moves.filter(move => {
        const newBoard = makeMoveSim(board, move, enPassant).board;
        return !isKingInCheck(newBoard, p); // 自分の王が攻撃されていないなら合法
    });
    return safeMoves;
}
function makeHistory(txt) {
    const thisIndex = count - 1;
    const historyDiv = document.createElement('div');
    historyDiv.className = "history";
    const countSpan = document.createElement('span');
    countSpan.textContent = count + ".";
    countSpan.className = "count";
    const kifuSpan = document.createElement('span');
    kifuSpan.textContent = txt;
    kifuSpan.className = "kifu";
    historyDiv.appendChild(countSpan);
    historyDiv.appendChild(kifuSpan);
    /*historyDiv.addEventListener('click', (event) => {
      const clickedHistory = event.target.closest('.history');
      if (!clickedHistory) return; // 念のため防御
      backTo(thisIndex, clickedHistory);
    });*/
    historyEl.appendChild(historyDiv);
    historyEl.scrollTop = historyEl.scrollHeight;
}
function backTo(n, target) {
  if (0 > n || n >= count) return;
  const e = boardHistory[n];
  komadai.black = JSON.parse(JSON.stringify(e.komadai.black));
  komadai.white = JSON.parse(JSON.stringify(e.komadai.white));
  boardState = e.boardState.map((row) =>
    row.map((cell) => (cell ? { ...cell } : null))
  );
  last = [...e.last];
  currentPlayer = e.currentPlayer;
  count = e.count;
  let next = target.nextElementSibling;

  while (next) {
    const toRemove = next;
    next = next.nextElementSibling;
    toRemove.remove();
  }

  renderBoard();
  updateTurnUI();
}
function clearHighlights() {
  document.querySelectorAll(".square, .cap").forEach((s) => {
    s.classList.remove("highlight");
    s.classList.remove("selected");
  });
}
function rangeCheck(...args) {
  return args.every(e => 0 <= e && e <= 7);
}
function askPromotionUI(player) {
  return new Promise(resolve => {
    const overlay = document.getElementById("promotionOverlay");
    overlay.classList.remove("hidden");

    const imgs = overlay.querySelectorAll("img");

    imgs.forEach(img => {
        const pieceType = Number(img.dataset.piece);
        img.src = "assets/" + (player == "white" ? "w" : "b") + mapping[pieceType].image + ".svg";
    
      img.onclick = () => {
        overlay.classList.add("hidden");

        resolve(pieceType);

        // 二重クリック防止
        imgs.forEach(i => (i.onclick = null));
      };
    });
  });
}


async function makeMove(from, to) {
    let moveStr = "";
    let captured = false;
    count++;
    const piece = boardState[from.r][from.c];
    if (to.castle) {
        
        const row = piece.p === "white" ? 7 : 0;

        if (to.castle === "king") {
            // 王
            boardState[row][6] = { ...piece, moved: true };
            boardState[row][4] = null;

            // ルーク
            const rook = boardState[row][7];
            boardState[row][5] = { ...rook, moved: true };
            boardState[row][7] = null;
        } else {
            boardState[row][2] = { ...piece, moved: true };
            boardState[row][4] = null;

            const rook = boardState[row][0];
            boardState[row][3] = { ...rook, moved: true };
            boardState[row][0] = null;
        }

        moveStr = to.castle === "king" ? "O-O" : "O-O-O";
    } else {
        const dest = boardState[to.r][to.c];
        if (!piece) return;
        let promoted = to.promoted;
        if (dest) {
            captured = true;
        }
        // アンパッサンによる捕獲
        if (to.enPassant) {
        // 横のポーンを消す
        console.log("en passant");
        boardState[to.r - (piece.p === "white" ? -1 : 1)][to.c] = null;
        captured = true;
        }
        
        enPassantTarget = null;
        if (piece.t === 1 && Math.abs(from.r - to.r) === 2) {
        enPassantTarget = {
            r: to.r,
            c: to.c,
            p: piece.p
        };
        }

        boardState[to.r][to.c] = { ...piece , moved: true};
        moveStr = `${mapping[boardState[to.r][to.c].t].name}${captured ? "x" : ""}${posToS(to)}`;
        if (promoted) boardState[to.r][to.c].t = promoted;
        boardState[from.r][from.c] = null;
    }

  
  currentPlayer = currentPlayer === "black" ? "white" : "black";

  const newBoardState = cloneBoard(boardState);
  boardHistory.push({boardState: newBoardState, last: [...last], currentPlayer, count});
  makeHistory(moveStr);
  renderBoard();
  updateTurnUI();

  await new Promise(resolve => setTimeout(resolve, 1));

  // 詰み判定
  // --- 合法手の生成 ---
  nowMoves = getLegalMoves(boardState, currentPlayer, enPassantTarget);

  // --- 合法手がない場合（詰み or 引き分け） ---
  if (nowMoves.length === 0) {
      const checked = isKingInCheck(boardState, currentPlayer);
      if (checked) {
        alert(`${currentPlayer == "black" ? "先手" : "後手"} の勝ちです。`);
      } else {
          // ステイルメイト（千日手など）→引き分け扱い
        alert("引き分けです。");
      }
  }
  
}

function posToS(pos) {
  const file = pos.c + 1;
  const rank = 8 - pos.r;
  last = [file, rank];
  return `${alphabet[file - 1]}${rank}`;
}

function parseMoveUsingToJa(moveStr) {
  // 先頭2文字が目的地（to）
  const toStr1 = moveStr[0];  // 縦
  const toStr2 = moveStr[1];  // 横

  const toFile = findDigitFromJa(toStr1); // 1〜9
  const toRank = findDigitFromJa(toStr2); // 1〜9

  const to = {
    c: 9 - toFile,
    r: toRank - 1,
    promoted: null
  };

  // drop（打つ）判定
  const isDrop = moveStr.includes("打");

  // from が無い場合（打つ）
  if (isDrop) {
    const t = findMapping(moveStr[2]);
    return { from: {put: true, t}, to};
  }

  // () 内の "27" のような数字を抽出
  const fromReg = /\(([^)]+)\)/;
  const match = moveStr.match(fromReg);

  if (!match) {
    throw "from が無い指し手です: " + moveStr;
  }
  if (moveStr[3] == '成') {
    to.promoted = true;
  } else if (moveStr[3] == '不') {
    to.promoted = false;
  }

  const fromStr = match[1];
  const fromFile = findDigitFromJa(fromStr[0]);
  const fromRank = findDigitFromJa(fromStr[1]);

  const from = {
    put: false,
    c: 9 - fromFile,
    r: fromRank - 1
  };

  return { from, to};
}
function findMapping(p) {
  
  for (const num in mapping) {
    const list = mapping[num];
    if (list.display == p) return parseInt(num);
  }

  throw "認識できない駒 " + p;
}
function findDigitFromJa(ch) {
  for (const num in toJa) {
    const list = toJa[num];
    if (list.includes(ch)) return parseInt(num);
  }

  // 全角数字にも対応（例："１" → 1）
  if (/[０-９]/.test(ch)) {
    return ch.charCodeAt(0) - 0xFEE0;
  }

  // 半角数字にも対応
  if (/[1-9]/.test(ch)) {
    return parseInt(ch);
  }

  throw "数字として認識できない文字: " + ch;
}

function getAttackSquares(board, player) {
    const attackSquares = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const e = board[r][c];
            if (!e || e.p !== player) continue;
            // friendFire = true にして「味方を無視した攻撃範囲」を取る
            const moves = getMoveList(board, r, c, true);
            attackSquares.push(...moves.map(([tr, tc]) => [tr, tc]));
        }
    }
    return attackSquares;
}

function isKingInCheck(board, player) {
    const enemy = player === "black" ? "white" : "black";
    // 王の位置を探す
    let kingPos = null;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const e = board[r][c];
            if (e && e.p === player && e.t == 6) {
                kingPos = [r, c];
                break;
            }
        }
    }
    if (!kingPos) return true; // 王がいない（詰み）
    const [kr, kc] = kingPos;

    // 敵の攻撃範囲を取得
    const enemyAttacks = getAttackSquares(board, enemy);
    return enemyAttacks.some(([r, c]) => r === kr && c === kc);
}

function getCastlingRights(board) {
  const rights = {
    WK: false,
    WQ: false,
    BK: false,
    BQ: false
  };

  // --- White ---
  const wKing = board[7][4];
  if (wKing && wKing.t === 6 && wKing.p === "white" && !wKing.moved) {
    const wRookK = board[7][7];
    const wRookQ = board[7][0];

    if (wRookK && wRookK.t === 2 && !wRookK.moved) rights.WK = true;
    if (wRookQ && wRookQ.t === 2 && !wRookQ.moved) rights.WQ = true;
  }

  // --- Black ---
  const bKing = board[0][4];
  if (bKing && bKing.t === 6 && bKing.p === "black" && !bKing.moved) {
    const bRookK = board[0][7];
    const bRookQ = board[0][0];

    if (bRookK && bRookK.t === 2 && !bRookK.moved) rights.BK = true;
    if (bRookQ && bRookQ.t === 2 && !bRookQ.moved) rights.BQ = true;
  }

  return rights;
}
function pieceIndex(piece) {
  const color = piece.p === "white" ? 0 : 1;
  return color * 6 + (piece.t - 1); // 0〜11
}
const ZOBRIST = {
  piece: [...Array(2)].map(() =>
    [...Array(7)].map(() =>
      [...Array(8)].map(() =>
        [...Array(8)].map(() => rand64())
      )
    )
  ),
  side: rand64(),
  castling: {
    WK: rand64(), WQ: rand64(),
    BK: rand64(), BQ: rand64()
  },
  enPassant: [...Array(8)].map(() => rand64())
};

function rand64() {
  return BigInt.asUintN(
    64,
    (BigInt(Math.floor(Math.random() * 2 ** 32)) << 32n) |
    BigInt(Math.floor(Math.random() * 2 ** 32))
  );
}
function initHash(board, side, castling, enPassant) {
  let h = 0n;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const color = p.p === "white" ? 0 : 1;
      h ^= ZOBRIST.piece[color][p.t][r][c];
    }
  }
  if (side === "black") h ^= ZOBRIST.side;
  for (const k in castling) if (castling[k]) h ^= ZOBRIST.castling[k];
  if (enPassant) h ^= ZOBRIST.enPassant[enPassant.c];
  return h;
}
function generateHash(board, side, enPassant) {
  let h = 0n;

  // 駒配置
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const color = piece.p === "white" ? 0 : 1;
      const type  = piece.t; // 1〜6

      h ^= ZOBRIST.piece[color][type][r][c];
    }
  }

  // 手番
  if (side === "black") h ^= ZOBRIST.side;

  // en passant（ファイルのみ）
  if (enPassant) h ^= ZOBRIST.enPassant[enPassant.c];

  // キャスリング権
  const cr = getCastlingRights(board);
  if (cr.WK) h ^= ZOBRIST.castling.WK;
  if (cr.WQ) h ^= ZOBRIST.castling.WQ;
  if (cr.BK) h ^= ZOBRIST.castling.BK;
  if (cr.BQ) h ^= ZOBRIST.castling.BQ;

  return h;
}
/* -------------------- AlphaBeta専用トランスポジションテーブル -------------------- */
const ABTT = new Map();
const ABTT_MAX = 300000;

function abttGet(hash) {
  return ABTT.get(hash);
}

function abttSet(hash, entry) {
  if (entry.depth < 2) return entry;

  if (ABTT.size >= ABTT_MAX) {
    ABTT.clear();
  }
  ABTT.set(hash, entry);
  return entry;
}


let searchDepth = 5; // まずは 3
const INF  = 1e15;
const MATE = 1e12;

function moveScore(move, board) {
  const target = board[move.to.r][move.to.c];
  if (target) {
    return 10000 + PIECE_VALUE[target.t];
  }
  return 0;
}

/* -------------------- AI -------------------- */
async function aiMove() {
  console.time("aiMove");
    const move = await findBestMove(boardState, currentPlayer, searchDepth, enPassantTarget);
  console.timeEnd("aiMove");
    if (move) {
      console.log(move);
      if (aiMode[currentPlayer]) await makeMove(move.from, {...move.to, castle: move.castle});
    }
}

/* -------------------- findBestMove修正版 -------------------- */
async function findBestMove(board, player, depth, enPassant) {
  let values = [];
  let n = 10;

  let bestMove  = null;
  let bestScore = -INF;

  const nextPlayer = player === "white" ? "black" : "white";

  for (const move of getLegalMoves(board, player, enPassant, true)) {
    const { board: nb, enPassant: ne } =
      makeMoveSim(board, move, enPassant);

    const score = -alphaBeta(
      nb,
      depth - 1,
      -INF,
      INF,
      nextPlayer,
      ne
    );

    if (score > bestScore) {
      bestScore = score;
      bestMove  = move;
    }
        for (let i = 0; i < 9; i++) {
            if (i == values.length) {
                values.push({ move, value: score });
                values.splice(10);
                break;
            }
            if (score > values[i].value) {
                values.splice(i, 0, { move, value: score });
                values.splice(10);
                break;
            }
        }
        n--;
        if (n <= 0) {
            n = 10;
            
            await renderDiv(values);
        }
    }
    await renderDiv(values);
  return bestMove;
}
async function renderDiv(values) {
  aiDiv.innerHTML = '';
for (const e of values) {
            const shotDiv = document.createElement('div');
            shotDiv.className = 'shot';
            const titleS = document.createElement('h3');
            titleS.className = 'title';
            const piece = boardState[e.move.from.r][e.move.from.c];
            if (e.move.castle) {
              if (e.move.castle == 'king') {
                titleS.textContent = `O-O`;
              } else {
                titleS.textContent = `O-O-O`; 
              }
            } else {
              titleS.textContent = `${mapping[piece.t].name}${posToS(e.move.to)}`;
            }
            
            const valueS = document.createElement('h4');
            valueS.className = 'value';
            /*
            if (e.value.mate !== null) {
              valueS.textContent = `# ${searchDepth - e.value.mate + 1}`;
            } else {*/
              valueS.textContent = e.value + ' 点';

            //}
            shotDiv.appendChild(titleS);
            shotDiv.appendChild(valueS);
            aiDiv.appendChild(shotDiv);
            await new Promise(resolve => setTimeout(resolve, 1));
          }
}

function alphaBeta(board, depth, alpha, beta, player, enPassant) {
  if (depth === 0) {
    return evaluate(board, player);
  }

  const moves = getLegalMoves(board, player, enPassant, true);

  moves.sort((a, b) =>
    moveScore(b, board) - moveScore(a, board)
  );

  if (moves.length === 0) {
    // 詰み
    if (isKingInCheck(board, player)) {
      return -MATE - depth; // 早く詰まれるほど悪い
    }
    // ステイルメイト
    return 0;
  }

  const nextPlayer = player === "white" ? "black" : "white";
  let best = -INF;

  for (const move of moves) {
    const { board: nb, enPassant: ne } =
      makeMoveSim(board, move, enPassant);

    const v = -alphaBeta(
      nb,
      depth - 1,
      -beta,
      -alpha,
      nextPlayer,
      ne
    );

    best = Math.max(best, v);
    alpha = Math.max(alpha, v);
    if (alpha >= beta) break;
  }

  return best;
}
function doMove(state, move) {
  const { board } = state;
  const piece = board[move.from.r][move.from.c];
  const captured = board[move.to.r][move.to.c];

  const undo = {
    move,
    piece,
    captured,
    castling: { ...state.castling },
    enPassant: state.enPassant,
    hash: state.hash
  };

  // === ハッシュ除去 ===
  const color = piece.p === "white" ? 0 : 1;
  state.hash ^= ZOBRIST.piece[color][piece.t][move.from.r][move.from.c];
  if (captured) {
    const ccol = captured.p === "white" ? 0 : 1;
    state.hash ^= ZOBRIST.piece[ccol][captured.t][move.to.r][move.to.c];
  }

  // === enPassant 消去 ===
  if (state.enPassant) {
    state.hash ^= ZOBRIST.enPassant[state.enPassant.c];
    state.enPassant = null;
  }

  // === 実際に動かす ===
  board[move.to.r][move.to.c] = { ...piece, moved: true };
  board[move.from.r][move.from.c] = null;

  // === enPassant 生成 ===
  if (piece.t === 1 && Math.abs(move.from.r - move.to.r) === 2) {
    state.enPassant = { r: move.to.r, c: move.to.c, p: piece.p };
    state.hash ^= ZOBRIST.enPassant[move.to.c];
  }

  // === キャスリング権更新 ===
  for (const k in state.castling)
    if (state.castling[k]) state.hash ^= ZOBRIST.castling[k];
  //state.castling = updateCastlingRights(state.castling, move, piece);
  state.castling = getCastlingRights(state.castling, move, piece);
  for (const k in state.castling)
    if (state.castling[k]) state.hash ^= ZOBRIST.castling[k];

  // === 移動後の駒を加算 ===
  state.hash ^= ZOBRIST.piece[color][piece.t][move.to.r][move.to.c];

  // === 手番反転 ===
  state.sideToMove = state.sideToMove === "white" ? "black" : "white";
  state.hash ^= ZOBRIST.side;

  return undo;
}

function undoMove(state, undo) {
  Object.assign(state, {
    enPassant: undo.enPassant,
    castling: undo.castling,
    hash: undo.hash
  });

  const { board } = state;
  board[undo.move.from.r][undo.move.from.c] = undo.piece;
  board[undo.move.to.r][undo.move.to.c] = undo.captured;

  state.sideToMove = state.sideToMove === "white" ? "black" : "white";
}
function betterForMax(a, b) {
  if (a.mate !== null || b.mate !== null) {
    if (a.mate !== null && b.mate !== null) {
      return Math.abs(a.mate) < Math.abs(b.mate); // 早く詰ませる
    }
    return a.mate !== null; // mate がある方
  }
  return a.score > b.score;
}

function betterForMin(a, b) {
  if (a.mate !== null || b.mate !== null) {
    if (a.mate !== null && b.mate !== null) {
      return a.mate < b.mate; // 早く負けるのを避ける
    }
    return b.mate !== null;
  }
  return a.score < b.score;
}

const PIECE_VALUE = {
    1: 100,
    2: 500,
    3: 320,
    4: 330,
    5: 900,
    6: 20000
};
const PST = {
    1: [
      [  0,  0,  0,  0,  0,  0,  0,  0 ],
      [ 50, 50, 50, 50, 50, 50, 50, 50 ],
      [ 10, 10, 20, 30, 30, 20, 10, 10 ],
      [  5,  5, 10, 25, 25, 10,  5,  5 ],
      [  0,  0,  0, 20, 20,  0,  0,  0 ],
      [  5, -5,-10,  0,  0,-10, -5,  5 ],
      [  5, 10, 10,-20,-20, 10, 10,  5 ],
      [  0,  0,  0,  0,  0,  0,  0,  0 ]
    ],
    2: [
      [  0,  0,  0,  0,  0,  0,  0,  0],
      [  5, 10, 10, 10, 10, 10, 10,  5],
      [ -5,  0,  0,  0,  0,  0,  0, -5],
      [ -5,  0,  0,  0,  0,  0,  0, -5],
      [ -5,  0,  0,  0,  0,  0,  0, -5],
      [ -5,  0,  0,  0,  0,  0,  0, -5],
      [ -5,  0,  0,  0,  0,  0,  0, -5],
      [  0,  0,  0,  5,  5,  0,  0,  0],
    ],
    3: [
      [-50,-40,-30,-30,-30,-30,-40,-50],
      [-40,-20,  0,  0,  0,  0,-20,-40],
      [-30,  0, 10, 15, 15, 10,  0,-30],
      [-30,  5, 15, 20, 20, 15,  5,-30],
      [-30,  0, 15, 20, 20, 15,  0,-30],
      [-30,  5, 10, 15, 15, 10,  5,-30],
      [-40,-20,  0,  5,  5,  0,-20,-40],
      [-50,-40,-30,-30,-30,-30,-40,-50],
    ],
    4: [
      [-20,-10,-10,-10,-10,-10,-10,-20],
      [-10,  0,  0,  0,  0,  0,  0,-10],
      [-10,  0,  5, 10, 10,  5,  0,-10],
      [-10,  5,  5, 10, 10,  5,  5,-10],
      [-10,  0, 10, 10, 10, 10,  0,-10],
      [-10, 10, 10, 10, 10, 10, 10,-10],
      [-10,  5,  0,  0,  0,  0,  5,-10],
      [-20,-10,-10,-10,-10,-10,-10,-20],
    ],
    5: [
      [-20,-10,-10, -5, -5,-10,-10,-20],
      [-10,  0,  0,  0,  0,  0,  0,-10],
      [-10,  0,  5,  5,  5,  5,  0,-10],
      [ -5,  0,  5,  5,  5,  5,  0, -5],
      [  0,  0,  5,  5,  5,  5,  0, -5],
      [-10,  5,  5,  5,  5,  5,  0,-10],
      [-10,  0,  5,  0,  0,  0,  0,-10],
      [-20,-10,-10, -5, -5,-10,-10,-20],
    ],
    6: [
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-20,-30,-30,-40,-40,-30,-30,-20],
      [-10,-20,-20,-20,-20,-20,-20,-10],
      [ 20, 20,  0,  0,  0,  0, 20, 20],
      [ 20, 30, 10,  0,  0, 10, 30, 20],
    ]
};
function evaluate(board, player) {
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const value = PIECE_VALUE[piece.t];
      const pst   = PST[piece.t];
      const rr    = piece.p === player ? r : 7 - r;

      const s = value + pst[rr][c];
      score += piece.p === player ? s : -s;
    }
  }
  return score;
}

/* -------------------- 盤面コピー関数 -------------------- */
function cloneBoard(board) {
  return board.map(row => row.map(cell => cell ? { ...cell } : null));
}

/* -------------------- moveシミュレーション -------------------- */
function makeMoveSim(board, move, enPassant) {
    const newBoard = cloneBoard(board);
    let newEnPassant = enPassant

    if (move.to.castle) {
        const piece = newBoard[move.from.r][move.from.c];
        const row = piece.p === "white" ? 7 : 0;

        if (move.to.castle === "king") {
            newBoard[row][6] = { ...piece, moved: true };
            newBoard[row][4] = null;
            const rook = newBoard[row][7];
            newBoard[row][5] = { ...rook, moved: true };
            newBoard[row][7] = null;
        } else {
            newBoard[row][2] = { ...piece, moved: true };
            newBoard[row][4] = null;
            const rook = newBoard[row][0];
            newBoard[row][3] = { ...rook, moved: true };
            newBoard[row][0] = null;
        }
        return newBoard;
    } else {
        const dest = newBoard[move.to.r][move.to.c];
        const piece = newBoard[move.from.r][move.from.c];
        newBoard[move.to.r][move.to.c] = { ...piece, moved: true };
        if (Number.isInteger(move.to.promoted)) newBoard[move.to.r][move.to.c].t = move.to.promoted;
        if (dest) {
        }
        
        if (move.to.enPassant) {
        // 横のポーンを消す
        newBoard[move.to.r - (piece.p === "white" ? -1 : 1)][move.to.c] = null;
        }
        
        
        newEnPassant = null;
        if (piece.t === 1 && Math.abs(move.from.r - move.to.r) === 2) {
        newEnPassant = {
            r: move.to.r,
            c: move.to.c,
            p: piece.p
        };
        }
        newBoard[move.from.r][move.from.c] = null;
    
        return { board: newBoard, enPassant: newEnPassant};
    }
}

function updateTurnUI() {
  turnEl.textContent = currentPlayer === "black" ? "後手 (△)" : "先手 (▲)";
}
document.getElementById("btn-reset").addEventListener("click", () => {
  if(confirm("本当に初期化しますか？")) init();
});

init();

document.getElementById('btn-input').addEventListener('click', () => {
  init();
  boardState = fenToBoard(document.getElementById('inputKifu').value);
  
  nowMoves = getLegalMoves(boardState, currentPlayer, enPassantTarget);
  possibleMoves = [];
  renderBoard();
  updateTurnUI();
});

function changePlayer() {
  currentPlayer = currentPlayer == 'white' ? 'black' : 'white';
  nowMoves = getLegalMoves(boardState, currentPlayer, enPassantTarget);
  possibleMoves = [];
  updateTurnUI();
}

function fenToBoard(fen) {
  const pieceMap = {
    p: 1,
    r: 2,
    n: 3,
    b: 4,
    q: 5,
    k: 6
  };

  const board = [];
  const boardPart = fen.split(" ")[0];
  const ranks = boardPart.split("/");

  for (const rank of ranks) {
    const row = [];
    for (const ch of rank) {
      if (/\d/.test(ch)) {
        const count = Number(ch);
        for (let i = 0; i < count; i++) {
          row.push(null);
        }
      } else {
        const isWhite = ch === ch.toUpperCase();
        row.push({
          t: pieceMap[ch.toLowerCase()],
          p: isWhite ? "white" : "black",
          moved: true   // FENからは判定不能
        });
      }
    }
    board.push(row);
  }

  return board;
}

window.addEventListener('keydown', async (e) => {
  if (e.code == "Enter") {
    await aiMove();
  }
});

function boardToFEN(board) {
  const pieceMap = {
    1: "p",
    2: "r",
    3: "n",
    4: "b",
    5: "q",
    6: "k"
  };

  return board.map(rank => {
    let fenRank = "";
    let empty = 0;

    for (const cell of rank) {
      if (cell === null) {
        empty++;
      } else {
        if (empty > 0) {
          fenRank += empty;
          empty = 0;
        }

        let piece = pieceMap[cell.t];
        if (cell.p === "white") {
          piece = piece.toUpperCase();
        }
        fenRank += piece;
      }
    }

    if (empty > 0) {
      fenRank += empty;
    }

    return fenRank;
  }).join("/");
}