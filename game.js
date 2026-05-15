let settings, grid, playerPos, timer, isPlaying = false, isPaused = false;
let stats = { lives: 0, steps: 0, score: 0, time: 0, bestScore: 0 };

// Grid key: 0=Path, 1=Wall, 2=Start, 3=Exit, 4=Trap
window.onload = function () {
    settings = JSON.parse(localStorage.getItem("mazeGameSettings"));
    if (!settings) {
        alert("No settings found. Returning to launcher.");
        window.location.href = "index.html";
        return;
    }

    // Setup UI from settings
    document.getElementById("displayPlayer").textContent = settings.playerName;
    document.getElementById("displayDifficulty").textContent = settings.difficulty;
    document.getElementById("displayMazeSize").textContent = settings.mazeSize + "x" + settings.mazeSize;
    document.getElementById("displayTheme").textContent = settings.theme;
    document.getElementById("mazeBoard").classList.add(`theme-${settings.theme}`);

    stats.bestScore = localStorage.getItem("mazeBestScore") || 0;
    updateStatsDisplay();

    // Event Listeners
    document.getElementById("startBtn").addEventListener("click", startGame);
    document.getElementById("pauseBtn").addEventListener("click", togglePause);
    document.getElementById("resetBtn").addEventListener("click", startGame);
    document.getElementById("backBtn").addEventListener("click", () => window.location.href = "index.html");
    document.getElementById("saveBtn").addEventListener("click", saveSession);
    document.getElementById("loadBtn").addEventListener("click", loadSession);
    
    document.addEventListener("keydown", handleMovement);
};

function startGame() {
    log("Starting new game...");
    clearInterval(timer);
    let size = parseInt(settings.mazeSize);
    
    // Set Difficulty Modifiers
    stats.lives = settings.difficulty === "easy" ? 5 : (settings.difficulty === "medium" ? 3 : 1);
    stats.time = settings.difficulty === "easy" ? 60 : (settings.difficulty === "medium" ? 45 : 30);
    stats.steps = 0;
    stats.score = 0;
    playerPos = { x: 0, y: 0 };
    isPlaying = true;
    isPaused = false;

    grid = generateSolvableMaze(size);
    document.getElementById("messageArea").innerText = "Game started! Reach the exit.";
    
    if (settings.timerEnabled) {
        timer = setInterval(tick, 1000);
    } else {
        document.getElementById("displayTimeLeft").textContent = "Off";
    }

    drawBoard();
    updateStatsDisplay();
}

function tick() {
    if (isPaused || !isPlaying) return;
    stats.time--;
    document.getElementById("displayTimeLeft").textContent = stats.time + " s";
    if (stats.time <= 0) gameOver(false, "Time ran out!");
}

function togglePause() {
    if (!isPlaying) return;
    isPaused = !isPaused;
    document.getElementById("messageArea").innerText = isPaused ? "Game Paused." : "Game Resumed.";
    log(isPaused ? "Game paused." : "Game resumed.");
}

function handleMovement(e) {
    if (!isPlaying || isPaused) return;
    
    let dx = 0, dy = 0;
    if (e.key === "ArrowUp") dy = -1;
    else if (e.key === "ArrowDown") dy = 1;
    else if (e.key === "ArrowLeft") dx = -1;
    else if (e.key === "ArrowRight") dx = 1;
    else return;

    e.preventDefault(); // Stop page scrolling
    
    let nx = playerPos.x + dx;
    let ny = playerPos.y + dy;
    let size = parseInt(settings.mazeSize);

    // Bounds and Wall Check
    if (nx >= 0 && nx < size && ny >= 0 && ny < size && grid[ny][nx] !== 1) {
        playerPos = { x: nx, y: ny };
        stats.steps++;
        
        let cell = grid[ny][nx];
        if (cell === 4) { // Trap
            stats.lives--;
            stats.score -= 50;
            grid[ny][nx] = 0; // Disarm trap
            log("Stepped on a trap! -1 Life.");
            if (stats.lives <= 0) gameOver(false, "You ran out of lives!");
        } else if (cell === 3) { // Exit
            gameOver(true, "You escaped!");
        } else {
            stats.score += 5; // Small points for moving
        }
        
        drawBoard();
        updateStatsDisplay();
    }
}

// Generates a maze using Random Grid + Breadth-First-Search guarantee
function generateSolvableMaze(size) {
    let newGrid, solved = false;
    while (!solved) {
        newGrid = Array(size).fill(null).map(() => Array(size).fill(0));
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                if (Math.random() < 0.25) newGrid[y][x] = 1; // 25% chance of wall
            }
        }
        newGrid[0][0] = 2; // Start
        newGrid[size - 1][size - 1] = 3; // End
        newGrid[0][1] = 0; newGrid[1][0] = 0; // Clear start path
        newGrid[size - 1][size - 2] = 0; newGrid[size - 2][size - 1] = 0; // Clear exit path
        
        solved = isSolvable(newGrid, size);
    }

    // Sprinkle Traps
    let trapCount = size === 8 ? 2 : (size === 10 ? 4 : 6);
    while (trapCount > 0) {
        let tx = Math.floor(Math.random() * size), ty = Math.floor(Math.random() * size);
        if (newGrid[ty][tx] === 0) {
            newGrid[ty][tx] = 4;
            trapCount--;
        }
    }
    return newGrid;
}

function isSolvable(testGrid, size) {
    let visited = Array(size).fill(null).map(() => Array(size).fill(false));
    let queue = [{ x: 0, y: 0 }];
    visited[0][0] = true;

    while (queue.length > 0) {
        let { x, y } = queue.shift();
        if (x === size - 1 && y === size - 1) return true;
        
        let dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
        for (let d of dirs) {
            let nx = x + d[0], ny = y + d[1];
            if (nx >= 0 && ny >= 0 && nx < size && ny < size && testGrid[ny][nx] !== 1 && !visited[ny][nx]) {
                visited[ny][nx] = true;
                queue.push({ x: nx, y: ny });
            }
        }
    }
    return false;
}

function drawBoard() {
    const board = document.getElementById("mazeBoard");
    board.innerHTML = "";
    let size = parseInt(settings.mazeSize);
    board.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            let cell = document.createElement("div");
            cell.classList.add("maze-cell");
            
            if (x === playerPos.x && y === playerPos.y) {
                cell.classList.add("player");
                cell.textContent = "👤";
            } else if (grid[y][x] === 1) cell.classList.add("wall");
            else if (grid[y][x] === 2) cell.classList.add("start");
            else if (grid[y][x] === 3) cell.classList.add("exit");
            else if (grid[y][x] === 4) {
                cell.classList.add("path"); // Hide trap by default
                if (settings.showTrapWarning) cell.classList.add("trap-warning");
            } else cell.classList.add("path");

            board.appendChild(cell);
        }
    }
}

function gameOver(win, msg) {
    isPlaying = false;
    clearInterval(timer);
    if (win) {
        stats.score += (stats.lives * 100) + (stats.time * 10);
        if (stats.score > stats.bestScore) {
            stats.bestScore = stats.score;
            localStorage.setItem("mazeBestScore", stats.bestScore);
        }
        log(`WIN! Score: ${stats.score}`);
    } else {
        log(`GAME OVER: ${msg}`);
    }
    document.getElementById("messageArea").innerText = msg;
    updateStatsDisplay();
}

function updateStatsDisplay() {
    document.getElementById("displayLives").textContent = stats.lives;
    document.getElementById("displaySteps").textContent = stats.steps;
    document.getElementById("displayScore").textContent = stats.score;
    if (settings && settings.timerEnabled) {
        document.getElementById("displayTimeLeft").textContent = stats.time + " s";
    }
    document.getElementById("displayBestScore").textContent = stats.bestScore;
}

function log(msg) {
    const logArea = document.getElementById("logArea");
    const entry = document.createElement("div");
    entry.className = "log-entry";
    entry.textContent = `> ${msg}`;
    logArea.appendChild(entry);
    logArea.scrollTop = logArea.scrollHeight;
}

function saveSession() {
    if (!isPlaying) return alert("Start a game first!");
    const sessionData = { grid, playerPos, stats, settings };
    localStorage.setItem("mazeSavedSession", JSON.stringify(sessionData));
    log("Session Saved.");
    alert("Session saved successfully.");
}

function loadSession() {
    const saved = JSON.parse(localStorage.getItem("mazeSavedSession"));
    if (saved) {
        grid = saved.grid;
        playerPos = saved.playerPos;
        stats = saved.stats;
        settings = saved.settings;
        isPlaying = true;
        isPaused = true; // Load paused
        drawBoard();
        updateStatsDisplay();
        log("Session loaded. Game is Paused.");
        document.getElementById("messageArea").innerText = "Session Loaded. Click Pause/Resume to continue.";
    } else {
        alert("No saved session found!");
    }
}