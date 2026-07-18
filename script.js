// ============================================================
// GamesHub - search filter + floating game panel + 4 mini games
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

    /* ---------------- Search ---------------- */
    const searchInput = document.getElementById('searchInput');
    const gameCards = Array.from(document.querySelectorAll('.game-card'));
    const noResults = document.getElementById('noResults');

    searchInput.addEventListener('input', () => {
        const term = searchInput.value.trim().toLowerCase();
        let visibleCount = 0;

        gameCards.forEach(card => {
            const name = card.dataset.name || card.querySelector('h3').textContent.toLowerCase();
            const matches = name.includes(term);
            card.classList.toggle('hidden', !matches);
            if (matches) visibleCount++;
        });

        noResults.style.display = visibleCount === 0 ? 'block' : 'none';
    });

    /* ---------------- Hero "Play Now" scrolls to games ---------------- */
    const heroPlayBtn = document.getElementById('heroPlayBtn');
    const gamesSection = document.getElementById('gamesSection');
    if (heroPlayBtn && gamesSection) {
        heroPlayBtn.addEventListener('click', () => {
            gamesSection.scrollIntoView({ behavior: 'smooth' });
        });
    }

    /* ---------------- Floating panel ---------------- */
    const panel = document.getElementById('gamePanel');
    const overlay = document.getElementById('gamePanelOverlay');
    const panelTitle = document.getElementById('gamePanelTitle');
    const panelBody = document.getElementById('gamePanelBody');
    const closeBtn = document.getElementById('gamePanelClose');

    let activeCleanup = null;

    function openPanel(title, renderFn) {
        panelTitle.textContent = title;
        panelBody.innerHTML = '';
        panel.classList.add('active');
        overlay.classList.add('active');
        activeCleanup = renderFn(panelBody) || null;
    }

    function closePanel() {
        panel.classList.remove('active');
        overlay.classList.remove('active');
        if (typeof activeCleanup === 'function') activeCleanup();
        activeCleanup = null;
        panelBody.innerHTML = '';
    }

    closeBtn.addEventListener('click', closePanel);
    overlay.addEventListener('click', closePanel);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && panel.classList.contains('active')) closePanel();
    });

    /* ---------------- Play button wiring ---------------- */
    const games = {
        guess: { title: 'Guess Number', render: renderGuessNumber },
        tictactoe: { title: 'Tic Tac Toe', render: renderTicTacToe },
        rps: { title: 'Rock Paper Scissors', render: renderRPS },
        memory: { title: 'Memory Match', render: renderMemoryMatch }
    };

    document.querySelectorAll('.game-card').forEach(card => {
        const btn = card.querySelector('.play-btn');
        const key = card.dataset.game;
        if (!btn || !games[key]) return;
        btn.addEventListener('click', () => {
            openPanel(games[key].title, games[key].render);
        });
    });

    /* ============================================================
       GAME 1: Guess Number
    ============================================================ */
    function renderGuessNumber(container) {
        let target = Math.floor(Math.random() * 100) + 1;
        let attempts = 0;
        const maxAttempts = 8;

        container.innerHTML = `
            <p style="margin-bottom:10px;color:#cbd5e1;">I'm thinking of a number between 1 and 100. You have ${maxAttempts} attempts.</p>
            <div class="gn-row">
                <input type="number" id="gnInput" min="1" max="100" placeholder="Enter a guess">
                <button id="gnGuessBtn">Guess</button>
            </div>
            <div class="gn-message" id="gnMessage"></div>
            <div class="gn-attempts" id="gnAttempts">Attempts left: ${maxAttempts}</div>
            <button class="panel-btn" id="gnRestart" style="margin-top:12px;display:none;">Play Again</button>
        `;

        const input = container.querySelector('#gnInput');
        const guessBtn = container.querySelector('#gnGuessBtn');
        const message = container.querySelector('#gnMessage');
        const attemptsEl = container.querySelector('#gnAttempts');
        const restartBtn = container.querySelector('#gnRestart');

        function endGame(text, won) {
            message.textContent = text;
            message.classList.remove('highlight-win', 'highlight-lose');
            message.classList.add(won ? 'highlight-win' : 'highlight-lose');
            input.disabled = true;
            guessBtn.disabled = true;
            restartBtn.style.display = 'inline-block';
        }

        function handleGuess() {
            const val = parseInt(input.value, 10);
            if (isNaN(val) || val < 1 || val > 100) {
                message.textContent = 'Enter a number between 1 and 100.';
                return;
            }
            attempts++;
            if (val === target) {
                endGame(`Correct! The number was ${target}. You got it in ${attempts} attempt(s).`, true);
            } else {
                const remaining = maxAttempts - attempts;
                if (remaining <= 0) {
                    endGame(`Out of attempts! The number was ${target}.`, false);
                } else {
                    message.textContent = val < target ? 'Higher than that.' : 'Lower than that.';
                    attemptsEl.textContent = `Attempts left: ${remaining}`;
                }
            }
            input.value = '';
            input.focus();
        }

        guessBtn.addEventListener('click', handleGuess);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleGuess(); });

        restartBtn.addEventListener('click', () => renderGuessNumber(container));
    }

    /* ============================================================
       GAME 2: Tic Tac Toe (2 player, same device)
    ============================================================ */
    function renderTicTacToe(container) {
        let board = Array(9).fill(null);
        let current = 'X';
        let gameOver = false;

        container.innerHTML = `
            <div class="ttt-status" id="tttStatus">Player X's turn</div>
            <div class="ttt-board" id="tttBoard"></div>
            <button class="panel-btn" id="tttRestart">Restart</button>
        `;

        const boardEl = container.querySelector('#tttBoard');
        const statusEl = container.querySelector('#tttStatus');
        const restartBtn = container.querySelector('#tttRestart');

        const wins = [
            [0,1,2],[3,4,5],[6,7,8],
            [0,3,6],[1,4,7],[2,5,8],
            [0,4,8],[2,4,6]
        ];

        function checkWinner() {
            for (const [a,b,c] of wins) {
                if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
            }
            if (board.every(cell => cell)) return 'draw';
            return null;
        }

        function draw() {
            boardEl.innerHTML = '';
            board.forEach((val, i) => {
                const cell = document.createElement('div');
                cell.className = 'ttt-cell' + (val === 'X' ? ' x' : val === 'O' ? ' o' : '');
                cell.textContent = val || '';
                cell.addEventListener('click', () => handleMove(i));
                boardEl.appendChild(cell);
            });
        }

        function handleMove(i) {
            if (gameOver || board[i]) return;
            board[i] = current;
            const result = checkWinner();
            statusEl.classList.remove('highlight-win', 'highlight-tie');
            if (result === 'draw') {
                statusEl.textContent = "It's a draw!";
                statusEl.classList.add('highlight-tie');
                gameOver = true;
            } else if (result) {
                statusEl.textContent = `Player ${result} wins!`;
                statusEl.classList.add('highlight-win');
                gameOver = true;
            } else {
                current = current === 'X' ? 'O' : 'X';
                statusEl.textContent = `Player ${current}'s turn`;
            }
            draw();
        }

        restartBtn.addEventListener('click', () => renderTicTacToe(container));

        draw();
    }

    /* ============================================================
       GAME 3: Rock Paper Scissors
    ============================================================ */
    function renderRPS(container) {
        let wins = 0, losses = 0, ties = 0;

        container.innerHTML = `
            <div class="rps-result" id="rpsResult">
                <span id="rpsPlayerIcon">?</span>
                <span>vs</span>
                <span id="rpsCpuIcon">?</span>
            </div>
            <div class="rps-message" id="rpsMessage" style="text-align:center;">Choose your move</div>
            <div class="rps-choices">
                <button data-choice="rock" title="Rock">R</button>
                <button data-choice="paper" title="Paper">P</button>
                <button data-choice="scissors" title="Scissors">S</button>
            </div>
            <div class="rps-score" id="rpsScore">Wins: 0 &nbsp;|&nbsp; Losses: 0 &nbsp;|&nbsp; Ties: 0</div>
        `;

        const message = container.querySelector('#rpsMessage');
        const scoreEl = container.querySelector('#rpsScore');
        const playerIcon = container.querySelector('#rpsPlayerIcon');
        const cpuIcon = container.querySelector('#rpsCpuIcon');

        const letters = { rock: 'R', paper: 'P', scissors: 'S' };
        const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

        container.querySelectorAll('.rps-choices button').forEach(btn => {
            btn.addEventListener('click', () => {
                const choice = btn.dataset.choice;
                const options = ['rock', 'paper', 'scissors'];
                const cpuChoice = options[Math.floor(Math.random() * 3)];

                playerIcon.textContent = letters[choice];
                cpuIcon.textContent = letters[cpuChoice];

                message.classList.remove('highlight-win', 'highlight-lose', 'highlight-tie');
                if (choice === cpuChoice) {
                    ties++;
                    message.textContent = `Both chose ${choice}. Tie!`;
                    message.classList.add('highlight-tie');
                } else if (beats[choice] === cpuChoice) {
                    wins++;
                    message.textContent = `${choice} beats ${cpuChoice}. You win!`;
                    message.classList.add('highlight-win');
                } else {
                    losses++;
                    message.textContent = `${cpuChoice} beats ${choice}. You lose!`;
                    message.classList.add('highlight-lose');
                }
                scoreEl.innerHTML = `Wins: ${wins} &nbsp;|&nbsp; Losses: ${losses} &nbsp;|&nbsp; Ties: ${ties}`;
            });
        });
    }

    /* ============================================================
       GAME 4: Memory Match
    ============================================================ */
    function renderMemoryMatch(container) {
        const symbols = ['A','B','C','D','E','F'];
        let deck = shuffle([...symbols, ...symbols]);
        let flipped = [];
        let matchedCount = 0;
        let moves = 0;
        let lock = false;

        container.innerHTML = `
            <div class="mm-board" id="mmBoard"></div>
            <div class="mm-status" id="mmStatus">Moves: 0</div>
            <button class="panel-btn" id="mmRestart" style="margin-top:10px;">Restart</button>
        `;

        const boardEl = container.querySelector('#mmBoard');
        const statusEl = container.querySelector('#mmStatus');
        const restartBtn = container.querySelector('#mmRestart');

        function shuffle(arr) {
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            return arr;
        }

        function draw() {
            boardEl.innerHTML = '';
            deck.forEach((symbol, i) => {
                const cardEl = document.createElement('div');
                const isFlipped = flipped.includes(i);
                cardEl.className = 'mm-card';
                cardEl.dataset.index = i;
                if (matchedIndexes.has(i)) {
                    cardEl.classList.add('matched');
                    cardEl.textContent = symbol;
                } else if (isFlipped) {
                    cardEl.classList.add('flipped');
                    cardEl.textContent = symbol;
                } else {
                    cardEl.textContent = '';
                }
                cardEl.addEventListener('click', () => handleFlip(i));
                boardEl.appendChild(cardEl);
            });
        }

        const matchedIndexes = new Set();

        function handleFlip(i) {
            if (lock || flipped.includes(i) || matchedIndexes.has(i)) return;
            flipped.push(i);
            draw();

            if (flipped.length === 2) {
                moves++;
                statusEl.textContent = `Moves: ${moves}`;
                lock = true;
                const [a, b] = flipped;
                if (deck[a] === deck[b]) {
                    matchedIndexes.add(a);
                    matchedIndexes.add(b);
                    matchedCount++;
                    flipped = [];
                    lock = false;
                    draw();
                    if (matchedCount === symbols.length) {
                        statusEl.textContent = `You matched all pairs in ${moves} moves!`;
                        statusEl.classList.add('highlight-win');
                    }
                } else {
                    setTimeout(() => {
                        flipped = [];
                        lock = false;
                        draw();
                    }, 700);
                }
            }
        }

        restartBtn.addEventListener('click', () => renderMemoryMatch(container));

        draw();
    }

}); 