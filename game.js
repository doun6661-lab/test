/**
 * Tetils Web Version - Game Logic & AI
 */

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const TICK_INTERVAL = 500; // ms

const CellState = { EMPTY: 0, FILLED: 1, GARBAGE: 2 };

const TetrominoType = {
    I: 'I', J: 'J', L: 'L', O: 'O', S: 'S', T: 'T', Z: 'Z'
};

const TetrominoColors = {
    'I': '#00ffff',
    'J': '#0000ff',
    'L': '#ffa500',
    'O': '#ffff00',
    'S': '#00ff00',
    'T': '#ff00ff',
    'Z': '#ff0000',
    'GARBAGE': '#808080'
};

class TetrominoFactory {
    static create(type) {
        let blocks = [];
        switch (type) {
            case TetrominoType.I: blocks = [{x:-1, y:0}, {x:0, y:0}, {x:1, y:0}, {x:2, y:0}]; break;
            case TetrominoType.J: blocks = [{x:-1, y:-1}, {x:-1, y:0}, {x:0, y:0}, {x:1, y:0}]; break;
            case TetrominoType.L: blocks = [{x:1, y:-1}, {x:-1, y:0}, {x:0, y:0}, {x:1, y:0}]; break;
            case TetrominoType.O: blocks = [{x:0, y:0}, {x:1, y:0}, {x:0, y:1}, {x:1, y:1}]; break;
            case TetrominoType.S: blocks = [{x:0, y:0}, {x:1, y:0}, {x:-1, y:1}, {x:0, y:1}]; break;
            case TetrominoType.T: blocks = [{x:0, y:0}, {x:-1, y:0}, {x:1, y:0}, {x:0, y:1}]; break;
            case TetrominoType.Z: blocks = [{x:-1, y:0}, {x:0, y:0}, {x:0, y:1}, {x:1, y:1}]; break;
        }
        return { type, blocks, rotationState: 0 };
    }

    static getRandom() {
        const types = Object.values(TetrominoType);
        const type = types[Math.floor(Math.random() * types.length)];
        return this.create(type);
    }

    static rotate(tetromino, clockwise = true) {
        const newRotationState = clockwise 
            ? (tetromino.rotationState + 1) % 4 
            : (tetromino.rotationState - 1 + 4) % 4;
        
        const rotatedBlocks = tetromino.blocks.map(b => {
            return clockwise ? {x: -b.y, y: b.x} : {x: b.y, y: -b.x};
        });

        return { type: tetromino.type, blocks: rotatedBlocks, rotationState: newRotationState };
    }
}

class GameEngine {
    constructor() {
        this.grid = Array.from({length: BOARD_HEIGHT}, () => Array(BOARD_WIDTH).fill(CellState.EMPTY));
        this.gridColors = Array.from({length: BOARD_HEIGHT}, () => Array(BOARD_WIDTH).fill(null));
        this.currentTetromino = null;
        this.nextTetromino = TetrominoFactory.getRandom();
        this.currentPos = {x: 0, y: 0};
        this.score = 0;
        this.combo = 0;
        this.linesCleared = 0;
        this.isGameOver = false;
        this.isNewTetrominoSpawned = false;
        this.spawnTetromino();
    }

    spawnTetromino() {
        this.currentTetromino = this.nextTetromino;
        this.nextTetromino = TetrominoFactory.getRandom();
        this.currentPos = { x: Math.floor(BOARD_WIDTH / 2), y: 0 };
        this.isNewTetrominoSpawned = true;

        if (this.checkCollision(this.currentPos, this.currentTetromino)) {
            this.isGameOver = true;
        }
    }

    tick() {
        if (this.isGameOver) return 0;
        this.isNewTetrominoSpawned = false;

        const nextPos = { x: this.currentPos.x, y: this.currentPos.y + 1 };
        if (this.checkCollision(nextPos, this.currentTetromino)) {
            this.lockTetromino();
            const cleared = this.clearLines();
            if (cleared > 0) {
                this.combo++;
                this.linesCleared += cleared;
                this.score += this.calculateScore(cleared, this.combo);
            } else {
                this.combo = 0;
            }
            this.spawnTetromino();
            return cleared;
        } else {
            this.currentPos = nextPos;
        }
        return 0;
    }

    moveLeft() {
        if (this.isGameOver) return;
        const nextPos = { x: this.currentPos.x - 1, y: this.currentPos.y };
        if (!this.checkCollision(nextPos, this.currentTetromino)) this.currentPos = nextPos;
    }

    moveRight() {
        if (this.isGameOver) return;
        const nextPos = { x: this.currentPos.x + 1, y: this.currentPos.y };
        if (!this.checkCollision(nextPos, this.currentTetromino)) this.currentPos = nextPos;
    }

    rotate() {
        if (this.isGameOver || !this.currentTetromino) return;
        const rotated = TetrominoFactory.rotate(this.currentTetromino, true);
        if (!this.checkCollision(this.currentPos, rotated)) {
            this.currentTetromino = rotated;
        } else {
            // Wall Kick
            if (!this.checkCollision({x: this.currentPos.x - 1, y: this.currentPos.y}, rotated)) {
                this.currentPos.x -= 1;
                this.currentTetromino = rotated;
            } else if (!this.checkCollision({x: this.currentPos.x + 1, y: this.currentPos.y}, rotated)) {
                this.currentPos.x += 1;
                this.currentTetromino = rotated;
            }
        }
    }

    hardDrop() {
        if (this.isGameOver) return 0;
        let dropDistance = 0;
        while (!this.checkCollision({x: this.currentPos.x, y: this.currentPos.y + 1}, this.currentTetromino)) {
            this.currentPos.y += 1;
            dropDistance++;
        }
        this.score += dropDistance * 2;
        
        this.lockTetromino();
        const cleared = this.clearLines();
        if (cleared > 0) {
            this.combo++;
            this.linesCleared += cleared;
            this.score += this.calculateScore(cleared, this.combo);
        } else {
            this.combo = 0;
        }
        this.spawnTetromino();
        return cleared;
    }

    queueMove(targetX, rotations) {
        if (this.isGameOver || !this.currentTetromino) return;
        for (let i = 0; i < rotations; i++) {
            this.currentTetromino = TetrominoFactory.rotate(this.currentTetromino, true);
        }
        this.currentPos.x = targetX;
        while (this.checkCollision(this.currentPos, this.currentTetromino)) {
            if (this.currentPos.x < BOARD_WIDTH / 2) this.currentPos.x += 1;
            else this.currentPos.x -= 1;
        }
    }

    addGarbageLines(count) {
        if (count <= 0 || this.isGameOver) return;
        
        for (let y = 0; y < BOARD_HEIGHT - count; y++) {
            this.grid[y] = [...this.grid[y + count]];
            this.gridColors[y] = [...this.gridColors[y + count]];
        }
        
        for (let i = 0; i < count; i++) {
            const y = BOARD_HEIGHT - 1 - i;
            const holeX = Math.floor(Math.random() * BOARD_WIDTH);
            this.grid[y] = Array.from({length: BOARD_WIDTH}, (_, x) => x === holeX ? CellState.EMPTY : CellState.GARBAGE);
            this.gridColors[y] = Array.from({length: BOARD_WIDTH}, (_, x) => x === holeX ? null : TetrominoColors['GARBAGE']);
        }
    }

    checkCollision(pos, tetromino) {
        if (!tetromino) return false;
        for (let block of tetromino.blocks) {
            const x = pos.x + block.x;
            const y = pos.y + block.y;
            if (x < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT) return true;
            if (y >= 0 && this.grid[y][x] !== CellState.EMPTY) return true;
        }
        return false;
    }

    lockTetromino() {
        if (!this.currentTetromino) return;
        const color = TetrominoColors[this.currentTetromino.type];
        for (let block of this.currentTetromino.blocks) {
            const x = this.currentPos.x + block.x;
            const y = this.currentPos.y + block.y;
            if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
                this.grid[y][x] = CellState.FILLED;
                this.gridColors[y][x] = color;
            }
        }
    }

    clearLines() {
        let linesClearedThisTurn = 0;
        let y = BOARD_HEIGHT - 1;
        while (y >= 0) {
            if (this.grid[y].every(cell => cell !== CellState.EMPTY)) {
                linesClearedThisTurn++;
                for (let pullY = y; pullY > 0; pullY--) {
                    this.grid[pullY] = [...this.grid[pullY - 1]];
                    this.gridColors[pullY] = [...this.gridColors[pullY - 1]];
                }
                this.grid[0] = Array(BOARD_WIDTH).fill(CellState.EMPTY);
                this.gridColors[0] = Array(BOARD_WIDTH).fill(null);
            } else {
                y--;
            }
        }
        return linesClearedThisTurn;
    }

    calculateScore(lines, currentCombo) {
        let baseScore = 0;
        if (lines === 1) baseScore = 100;
        else if (lines === 2) baseScore = 300;
        else if (lines === 3) baseScore = 500;
        else if (lines === 4) baseScore = 800;
        const comboMultiplier = currentCombo > 0 ? 50 * currentCombo : 0;
        return baseScore + comboMultiplier;
    }
}

class TetrisAI {
    constructor() {
        this.heightWeight = -0.510066;
        this.linesWeight = 0.760666;
        this.holesWeight = -0.35663;
        this.bumpinessWeight = -0.184483;
        this.difficulty = 'medium'; // 'easy', 'medium', 'hard'
    }

    setDifficulty(diff) {
        this.difficulty = diff;
    }

    findBestMove(engine) {
        const tetromino = engine.currentTetromino;
        if (!tetromino) return { x: 0, rotation: 0 };

        let bestScore = -Infinity;
        let bestMove = { x: Math.floor(BOARD_WIDTH/2), rotation: 0 };
        let possibleMoves = [];

        for (let rotation = 0; rotation < 4; rotation++) {
            let currentRotated = tetromino;
            for (let i = 0; i < rotation; i++) currentRotated = TetrominoFactory.rotate(currentRotated, true);

            for (let x = -2; x <= BOARD_WIDTH + 2; x++) {
                if (this.isValidSpawn(engine.grid, currentRotated, x)) {
                    const dropY = this.getDropPosition(engine.grid, currentRotated, x);
                    const simulatedGrid = this.simulateDrop(engine.grid, currentRotated, x, dropY);
                    
                    const score = this.evaluateGrid(simulatedGrid);
                    possibleMoves.push({ x, rotation, score });
                    if (score > bestScore) {
                        bestScore = score;
                        bestMove = { x, rotation };
                    }
                }
            }
        }
        
        // Difficulty tweaking
        if (possibleMoves.length > 0) {
            if (this.difficulty === 'easy' && Math.random() < 0.6) {
                // 60% chance to pick a random valid move
                return possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
            } else if (this.difficulty === 'medium' && Math.random() < 0.15) {
                // 15% chance to pick a random valid move
                return possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
            }
        }
        
        return bestMove;
    }

    isValidSpawn(grid, tetromino, x) {
        for (let block of tetromino.blocks) {
            const cx = x + block.x;
            const cy = block.y;
            if (cx < 0 || cx >= BOARD_WIDTH || cy >= BOARD_HEIGHT) return false;
            if (cy >= 0 && grid[cy][cx] !== CellState.EMPTY) return false;
        }
        return true;
    }

    getDropPosition(grid, tetromino, startX) {
        let dropY = 0;
        while (true) {
            let collision = false;
            for (let block of tetromino.blocks) {
                const cx = startX + block.x;
                const cy = dropY + 1 + block.y;
                if (cy >= BOARD_HEIGHT || (cy >= 0 && grid[cy][cx] !== CellState.EMPTY)) {
                    collision = true;
                    break;
                }
            }
            if (collision) break;
            dropY++;
        }
        return dropY;
    }

    simulateDrop(grid, tetromino, x, y) {
        const simulated = grid.map(row => [...row]);
        for (let block of tetromino.blocks) {
            const drawX = x + block.x;
            const drawY = y + block.y;
            if (drawY >= 0 && drawY < BOARD_HEIGHT && drawX >= 0 && drawX < BOARD_WIDTH) {
                simulated[drawY][drawX] = CellState.FILLED;
            }
        }
        return simulated;
    }

    evaluateGrid(grid) {
        const heights = this.getColumnHeights(grid);
        const heightSum = heights.reduce((a, b) => a + b, 0);
        const holes = this.calculateHoles(grid, heights);
        const bumpiness = this.calculateBumpiness(heights);
        const linesCleared = this.calculateCompleteLines(grid);

        return (this.heightWeight * heightSum) +
               (this.linesWeight * linesCleared) +
               (this.holesWeight * holes) +
               (this.bumpinessWeight * bumpiness);
    }

    getColumnHeights(grid) {
        const heights = Array(BOARD_WIDTH).fill(0);
        for (let x = 0; x < BOARD_WIDTH; x++) {
            let y = 0;
            while (y < BOARD_HEIGHT && grid[y][x] === CellState.EMPTY) {
                y++;
            }
            heights[x] = BOARD_HEIGHT - y;
        }
        return heights;
    }

    calculateHoles(grid, heights) {
        let holes = 0;
        for (let x = 0; x < BOARD_WIDTH; x++) {
            for (let y = BOARD_HEIGHT - heights[x]; y < BOARD_HEIGHT; y++) {
                if (grid[y][x] === CellState.EMPTY) holes++;
            }
        }
        return holes;
    }

    calculateBumpiness(heights) {
        let bumpiness = 0;
        for (let i = 0; i < heights.length - 1; i++) {
            bumpiness += Math.abs(heights[i] - heights[i + 1]);
        }
        return bumpiness;
    }

    calculateCompleteLines(grid) {
        let lines = 0;
        for (let y = 0; y < BOARD_HEIGHT; y++) {
            if (grid[y].every(c => c !== CellState.EMPTY)) lines++;
        }
        return lines;
    }
}

// Game Rendering & Loop
const playerCanvas = document.getElementById('player-canvas');
const playerCtx = playerCanvas.getContext('2d');
const aiCanvas = document.getElementById('ai-canvas');
const aiCtx = aiCanvas.getContext('2d');

const playerNextCanvas = document.getElementById('player-next-canvas');
const playerNextCtx = playerNextCanvas.getContext('2d');
const aiNextCanvas = document.getElementById('ai-next-canvas');
const aiNextCtx = aiNextCanvas.getContext('2d');

let playerEngine = new GameEngine();
let aiEngine = new GameEngine();
const aiController = new TetrisAI();

const cellSize = playerCanvas.width / BOARD_WIDTH;
let loopId = null;
let isPlaying = false;

function calculateGarbage(lines, combo) {
    let base = 0;
    if (lines === 2) base = 1;
    else if (lines === 3) base = 2;
    else if (lines >= 4) base = 4;
    const comboBonus = combo > 1 ? Math.min(combo - 1, 2) : 0;
    return base + comboBonus;
}

function drawEngine(ctx, engine) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    
    // Grid Lines (Optional)
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= BOARD_WIDTH; x++) {
        ctx.beginPath(); ctx.moveTo(x * cellSize, 0); ctx.lineTo(x * cellSize, ctx.canvas.height); ctx.stroke();
    }
    for (let y = 0; y <= BOARD_HEIGHT; y++) {
        ctx.beginPath(); ctx.moveTo(0, y * cellSize); ctx.lineTo(ctx.canvas.width, y * cellSize); ctx.stroke();
    }

    // Fixed Blocks
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            if (engine.grid[y][x] !== CellState.EMPTY) {
                ctx.fillStyle = engine.gridColors[y][x];
                ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
                ctx.strokeStyle = '#000';
                ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);
            }
        }
    }

    // Current Tetromino
    if (engine.currentTetromino) {
        ctx.fillStyle = TetrominoColors[engine.currentTetromino.type];
        for (let block of engine.currentTetromino.blocks) {
            const drawX = engine.currentPos.x + block.x;
            const drawY = engine.currentPos.y + block.y;
            if (drawY >= 0) {
                ctx.fillRect(drawX * cellSize, drawY * cellSize, cellSize, cellSize);
                ctx.strokeStyle = '#000';
                ctx.strokeRect(drawX * cellSize, drawY * cellSize, cellSize, cellSize);
            }
        }
    }
}

function drawNextTetromino(ctx, tetromino) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (!tetromino) return;
    
    // Calculate bounding box for centering
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let block of tetromino.blocks) {
        if (block.x < minX) minX = block.x;
        if (block.y < minY) minY = block.y;
        if (block.x > maxX) maxX = block.x;
        if (block.y > maxY) maxY = block.y;
    }
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    
    const cs = 15; // smaller cell size for next block canvas
    const offsetX = (ctx.canvas.width - bw * cs) / 2;
    const offsetY = (ctx.canvas.height - bh * cs) / 2;
    
    ctx.fillStyle = TetrominoColors[tetromino.type];
    ctx.strokeStyle = '#000';
    for (let block of tetromino.blocks) {
        const drawX = offsetX + (block.x - minX) * cs;
        const drawY = offsetY + (block.y - minY) * cs;
        ctx.fillRect(drawX, drawY, cs, cs);
        ctx.strokeRect(drawX, drawY, cs, cs);
    }
}

function updateUI() {
    document.getElementById('player-score').innerText = playerEngine.score;
    document.getElementById('player-combo').innerText = playerEngine.combo;
    document.getElementById('player-lines').innerText = playerEngine.linesCleared;
    
    document.getElementById('ai-score').innerText = aiEngine.score;
    document.getElementById('ai-combo').innerText = aiEngine.combo;
    document.getElementById('ai-lines').innerText = aiEngine.linesCleared;

    if (playerEngine.isGameOver) {
        document.getElementById('player-game-over').classList.remove('hidden');
    }
    if (aiEngine.isGameOver) {
        document.getElementById('ai-game-over').classList.remove('hidden');
    }

    drawNextTetromino(playerNextCtx, playerEngine.nextTetromino);
    drawNextTetromino(aiNextCtx, aiEngine.nextTetromino);
}

function triggerShake(elementId) {
    const el = document.getElementById(elementId).parentElement;
    el.classList.remove('shake');
    void el.offsetWidth; // trigger reflow
    el.classList.add('shake');
}

function gameLoop() {
    if (!isPlaying) return;
    
    if (playerEngine.isGameOver || aiEngine.isGameOver) {
        updateUI();
        drawEngine(playerCtx, playerEngine);
        drawEngine(aiCtx, aiEngine);
        stopGame();
        return;
    }

    const pCleared = playerEngine.tick();
    const aCleared = aiEngine.tick();

    if (pCleared > 0) {
        const garbage = calculateGarbage(pCleared, playerEngine.combo);
        if (garbage > 0) {
            aiEngine.addGarbageLines(garbage);
            triggerShake('ai-canvas');
        }
    }

    if (aCleared > 0) {
        const garbage = calculateGarbage(aCleared, aiEngine.combo);
        if (garbage > 0) {
            playerEngine.addGarbageLines(garbage);
            triggerShake('player-canvas');
        }
    }

    if (aiEngine.isNewTetrominoSpawned) {
        const bestMove = aiController.findBestMove(aiEngine);
        aiEngine.queueMove(bestMove.x, bestMove.rotation);
        const aHardCleared = aiEngine.hardDrop();
        if (aHardCleared > 0) {
            const hardGarbage = calculateGarbage(aHardCleared, aiEngine.combo);
            if (hardGarbage > 0) {
                playerEngine.addGarbageLines(hardGarbage);
                triggerShake('player-canvas');
            }
        }
    }

    updateUI();
    drawEngine(playerCtx, playerEngine);
    drawEngine(aiCtx, aiEngine);
}

// Initial setup
updateUI();
drawEngine(playerCtx, playerEngine);
drawEngine(aiCtx, aiEngine);

function startGame() {
    if (isPlaying) return;
    playerEngine = new GameEngine();
    aiEngine = new GameEngine();
    aiController.setDifficulty(document.getElementById('difficulty-select').value);
    
    document.getElementById('player-game-over').classList.add('hidden');
    document.getElementById('ai-game-over').classList.add('hidden');
    
    isPlaying = true;
    updateUI();
    drawEngine(playerCtx, playerEngine);
    drawEngine(aiCtx, aiEngine);
    
    if (loopId) clearInterval(loopId);
    loopId = setInterval(gameLoop, TICK_INTERVAL);
    
    document.getElementById('start-btn').classList.add('hidden');
    document.getElementById('restart-btn').classList.remove('hidden');
}

function stopGame() {
    isPlaying = false;
    if (loopId) clearInterval(loopId);
}

document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);

document.getElementById('difficulty-select').addEventListener('change', (e) => {
    aiController.setDifficulty(e.target.value);
});

// Keyboard Controls
document.addEventListener('keydown', (e) => {
    if (!isPlaying || playerEngine.isGameOver || aiEngine.isGameOver) return;
    
    switch(e.key) {
        case 'ArrowLeft': playerEngine.moveLeft(); break;
        case 'ArrowRight': playerEngine.moveRight(); break;
        case 'ArrowUp': playerEngine.rotate(); break;
        case 'ArrowDown': playerEngine.tick(); break; // Soft drop
        case ' ': 
            const cleared = playerEngine.hardDrop(); 
            if (cleared > 0) {
                const garbage = calculateGarbage(cleared, playerEngine.combo);
                if (garbage > 0) {
                    aiEngine.addGarbageLines(garbage);
                    triggerShake('ai-canvas');
                }
            }
            break;
    }
    
    updateUI();
    drawEngine(playerCtx, playerEngine);
});
