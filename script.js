const boardEl = document.getElementById("board");
const languageMenu = document.getElementById("languageMenu");
const modeMenu = document.getElementById("modeMenu");
const boardContainer = document.getElementById("boardContainer");
let chess = new Chess();
let selectedSquare = null;
let mode = "local";
let currentPlayer = "white";
let socket = null;
let roomCode = "";
let language = "en";

const pieces = {
    r:"♜", n:"♞", b:"♝", q:"♛", k:"♚", p:"♟",
    R:"♖", N:"♘", B:"♗", Q:"♕", K:"♔", P:"♙"
};

// ------------------ Language Menu -------------------
function chooseLanguage(lang){
    language = lang;
    languageMenu.style.display = "none";
    modeMenu.style.display = "block";
    updateModeText();
}

function updateModeText(){
    const titles = {
        en: "Select Game Mode",
        uz: "O'yin turini tanlang",
        ru: "Выберите режим игры"
    };
    const btns = {
        en: ["2 Players (One Device)","Play With AI","Multiplayer"],
        uz: ["2 O'yinchi (Bitta Qurilmada)","AI bilan O'ynash","Ko'p o'yinchi"],
        ru: ["2 Игрока (Один Устройство)","Играть с ИИ","Мультиплеер"]
    };
    document.getElementById("modeTitle").innerText = titles[language];
    document.getElementById("btnLocal").innerText = btns[language][0];
    document.getElementById("btnAI").innerText = btns[language][1];
    document.getElementById("btnMulti").innerText = btns[language][2];
}

// ------------------ Mode Menu -------------------
function selectMode(selected){
    mode = selected;
    modeMenu.style.display = "none";
    boardContainer.style.display = "block";
    chess.reset();
    currentPlayer = "white";
    createBoard();
    if(mode==="ai" && currentPlayer==="black") setTimeout(aiMove,200);
    if(mode==="multi") initMultiplayer();
}

// ------------------ Chessboard -------------------
function createBoard() {
    boardEl.innerHTML = "";
    const boardArray = chess.board();
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const sqEl = document.createElement("div");
            sqEl.className = "square " + ((r + c) % 2 === 0 ? "white" : "black");
            sqEl.dataset.row = r;
            sqEl.dataset.col = c;
            const piece = boardArray[r][c];
            if(piece) sqEl.textContent = pieces[piece.color==="w"?piece.type.toUpperCase():piece.type];
            sqEl.addEventListener("click", ()=>selectSquare(sqEl));
            boardEl.appendChild(sqEl);
        }
    }
}

// ------------------ Move Handling -------------------
function highlightLegalMoves(square){
    document.querySelectorAll(".square").forEach(s => s.classList.remove("legal-move"));
    const row = parseInt(square.dataset.row);
    const col = parseInt(square.dataset.col);
    const boardArray = chess.board();
    const piece = boardArray[row][col];
    if(!piece || piece.color !== (currentPlayer==="white"?"w":"b")) return;

    const moves = chess.moves({square: coordsToSquare(row,col), verbose:true});
    moves.forEach(m=>{
        const [r,c] = squareToCoords(m.to);
        const sqEl = document.querySelector(`.square[data-row='${r}'][data-col='${c}']`);
        sqEl.classList.add("legal-move");
    });
}

function coordsToSquare(r,c){
    const files = "abcdefgh";
    return files[c] + (8 - r);
}

function squareToCoords(square){
    const files = "abcdefgh";
    return [8 - parseInt(square[1]), files.indexOf(square[0])];
}

function selectSquare(sqEl){
    if(selectedSquare){
        const from = coordsToSquare(parseInt(selectedSquare.dataset.row),parseInt(selectedSquare.dataset.col));
        const to = coordsToSquare(parseInt(sqEl.dataset.row),parseInt(sqEl.dataset.col));
        const move = chess.move({from,to,promotion:"q"});
        if(move){
            selectedSquare = null;
            currentPlayer = currentPlayer==="white"?"black":"white";
            createBoard();
            if(mode==="ai" && currentPlayer==="black") setTimeout(aiMove,200);
            if(mode==="multi" && socket) socket.emit("move",{from:from,to:to});
        } else { selectedSquare=null; }
        document.querySelectorAll(".square").forEach(s=>s.classList.remove("selected","legal-move"));
    } else {
        selectedSquare = sqEl;
        sqEl.classList.add("selected");
        highlightLegalMoves(sqEl);
    }
}

// ------------------ AI -------------------
function aiMove(){
    const moves = chess.moves();
    const move = moves[Math.floor(Math.random() * moves.length)]; // Medium AI
    chess.move(move);
    currentPlayer = "white";
    createBoard();
}

// ------------------ Multiplayer -------------------
function initMultiplayer(){
    roomCode = generateRoomCode();
    document.getElementById("roomDisplay").innerText = "Room Code: " + roomCode;
    socket = io("index.html"); // Replace with deployed server
    socket.emit("join",roomCode);
    socket.on("move",data=>{
        chess.move({from:data.from,to:data.to,promotion:"q"});
        currentPlayer = currentPlayer==="white"?"black":"white";
        createBoard();
    });
}

function generateRoomCode(){ const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"; let code=""; for(let i=0;i<6;i++){ code+=chars[Math.floor(Math.random()*chars.length)]; } return code; }

// ------------------ Info -------------------
function showInfo(){ document.getElementById("infoBox").style.display="block"; }
