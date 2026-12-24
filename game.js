const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const COLS = 10;
const ROWS = 7;
const CELL = 65;
const OFFSET_X = 75;
const OFFSET_Y = 45;

let level = 1;
let score = 0;
let timer = 90;
let combo = 0;
let targetArea = 6;
let gameRunning = false;
let paused = false;
let gameOver = false;

let path = [];
let drawing = false;

let player = {
    x: 2,
    y: 2
};

let obstacles = [];
let obstacleOffset = 0;
let lastTime = 0;
let timerAccumulator = 0;

function updateHUD() {
    document.getElementById("level").textContent = level;
    document.getElementById("timer").textContent = timer;
    document.getElementById("score").textContent = score;
    document.getElementById("target").textContent = targetArea;
    document.getElementById("area").textContent =
        calculateArea(path);
    document.getElementById("combo").textContent = combo;
}

function drawBackground() {
    ctx.fillStyle = "#041b2c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Underwater bubbles
    for (let i = 0; i < 25; i++) {
        let x = (i * 97 + Date.now() / 30) % canvas.width;
        let y = (i * 61 + Date.now() / 20) % canvas.height;

        ctx.beginPath();
        ctx.arc(x, y, 2 + i % 4, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(0,255,255,0.25)";
        ctx.stroke();
    }
}

function drawGrid() {
    ctx.strokeStyle = "#15516a";
    ctx.lineWidth = 1;

    for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(OFFSET_X + x * CELL, OFFSET_Y);
        ctx.lineTo(OFFSET_X + x * CELL, OFFSET_Y + ROWS * CELL);
        ctx.stroke();
    }

    for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(OFFSET_X, OFFSET_Y + y * CELL);
        ctx.lineTo(OFFSET_X + COLS * CELL, OFFSET_Y + y * CELL);
        ctx.stroke();
    }

    // Grid points
    for (let x = 0; x <= COLS; x++) {
        for (let y = 0; y <= ROWS; y++) {
            ctx.beginPath();
            ctx.arc(
                OFFSET_X + x * CELL,
                OFFSET_Y + y * CELL,
                3,
                0,
                Math.PI * 2
            );
            ctx.fillStyle = "#00ffff";
            ctx.fill();
        }
    }
}

function getPosition(point) {
    return {
        x: OFFSET_X + point.x * CELL,
        y: OFFSET_Y + point.y * CELL
    };
}

function drawPath() {
    if (path.length === 0) return;

    ctx.beginPath();

    path.forEach((point, index) => {
        const pos = getPosition(point);

        if (index === 0) {
            ctx.moveTo(pos.x, pos.y);
        } else {
            ctx.lineTo(pos.x, pos.y);
        }
    });

    ctx.strokeStyle = "#00ffff";
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#00ffff";
    ctx.stroke();
    ctx.shadowBlur = 0;

    // First node
    const first = getPosition(path[0]);

    ctx.beginPath();
    ctx.arc(first.x, first.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#00ff88";
    ctx.fill();

    // Active node
    const last = getPosition(path[path.length - 1]);

    ctx.beginPath();
    ctx.arc(last.x, last.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#ffcc00";
    ctx.fill();
}

function calculateArea(points) {
    if (points.length < 3) return 0;

    let area = 0;

    for (let i = 0; i < points.length; i++) {
        let j = (i + 1) % points.length;

        area += points[i].x * points[j].y;
        area -= points[j].x * points[i].y;
    }

    return Math.abs(area / 2);
}

function drawObstacles() {
    if (level !== 2) return;

    obstacles.forEach(obstacle => {
        ctx.fillStyle = "rgba(255,50,50,0.45)";
        ctx.fillRect(
            OFFSET_X,
            OFFSET_Y + obstacle.y * CELL,
            COLS * CELL,
            CELL
        );

        ctx.strokeStyle = "#ff4444";
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(OFFSET_X, OFFSET_Y + obstacle.y * CELL);
        ctx.lineTo(
            OFFSET_X + COLS * CELL,
            OFFSET_Y + obstacle.y * CELL
        );
        ctx.stroke();
    });
}

function drawPlayer() {
    const pos = getPosition(player);

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#ffcc00";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ffcc00";
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#001a25";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText("N", pos.x, pos.y + 4);
}

function render() {
    drawBackground();
    drawGrid();
    drawObstacles();
    drawPath();
    drawPlayer();

    if (paused) {
        drawOverlay("PAUSED");
    }

    if (gameOver) {
        drawOverlay("TIME OVER!");
    }
}

function drawOverlay(text) {
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#00ffff";
    ctx.font = "bold 42px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
}

function startGame() {
    if (gameOver) restartGame();

    gameRunning = true;
    paused = false;

    document.getElementById("message").textContent =
        "Trace a closed shape and capture the target area!";

    lastTime = performance.now();
}

function restartGame() {
    level = 1;
    score = 0;
    timer = 90;
    combo = 0;
    targetArea = 6;

    path = [];
    drawing = false;

    player = { x: 2, y: 2 };

    obstacles = [];
    gameRunning = false;
    paused = false;
    gameOver = false;
    timerAccumulator = 0;

    updateHUD();
    render();

    document.getElementById("message").textContent =
        "Game restarted! Press START GAME.";
}

function togglePause() {
    if (!gameRunning || gameOver) return;

    paused = !paused;

    if (!paused) {
        lastTime = performance.now();
    }

    render();
}

function completeLevel() {
    if (level === 1) {
        level = 2;
        timer += 30;
        targetArea = 8;
        path = [];
        player = { x: 2, y: 2 };

        obstacles = [
            { y: 2 },
            { y: 5 }
        ];

        document.getElementById("message").textContent =
            "LEVEL 2! Avoid the moving pressure gradients!";

    } else {
        gameRunning = false;
        document.getElementById("message").textContent =
            "🏆 VICTORY! You mastered the Nautilus Planimeter!";
    }

    updateHUD();
}

function checkTrace() {
    if (path.length < 4) {
        document.getElementById("message").textContent =
            "Trace a larger closed boundary!";
        return;
    }

    const area = calculateArea(path);

    if (area === targetArea) {
        score += 100 + combo * 50;
        combo++;
        timer += 10;

        document.getElementById("message").textContent =
            "PERFECT TRACE! +" + 10 + " seconds!";

        path = [];
        updateHUD();

        if (score >= (level === 1 ? 300 : 700)) {
            completeLevel();
        }
    } else {
        combo = 0;

        document.getElementById("message").textContent =
            "Incorrect area! Target: " + targetArea +
            " | Your area: " + area;
    }

    updateHUD();
}

function movePlayer(dx, dy) {
    if (!gameRunning || paused || gameOver || drawing) return;

    player.x = Math.max(0, Math.min(COLS, player.x + dx));
    player.y = Math.max(0, Math.min(ROWS, player.y + dy));

    if (level === 2 && checkObstacle(player)) {
        player.x -= dx;
        player.y -= dy;
        document.getElementById("message").textContent =
            "WARNING! Pressure gradient blocked your route!";
        return;
    }

    render();
}

function checkObstacle(point) {
    return obstacles.some(obstacle =>
        point.y === obstacle.y
    );
}

document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (key === "arrowup" || key === "w") movePlayer(0, -1);
    if (key === "arrowdown" || key === "s") movePlayer(0, 1);
    if (key === "arrowleft" || key === "a") movePlayer(-1, 0);
    if (key === "arrowright" || key === "d") movePlayer(1, 0);

    if (event.code === "Space") {
        event.preventDefault();

        if (!gameRunning || paused || gameOver) return;

        if (path.length === 0) {
            path.push({ ...player });
        } else {
            path.push({ ...player });
        }

        render();
    }

    if (event.key === "Enter") {
        if (gameOver) restartGame();
        startGame();
    }

    if (key === "r") restartGame();

    if (key === "escape") togglePause();
});

function getGridPoint(event) {
    const rect = canvas.getBoundingClientRect();

    const x = (event.clientX - rect.left) *
        canvas.width / rect.width;

    const y = (event.clientY - rect.top) *
        canvas.height / rect.height;

    return {
        x: Math.round((x - OFFSET_X) / CELL),
        y: Math.round((y - OFFSET_Y) / CELL)
    };
}

canvas.addEventListener("pointerdown", event => {
    if (!gameRunning || paused || gameOver) return;

    const point = getGridPoint(event);

    if (
        point.x < 0 || point.x > COLS ||
        point.y < 0 || point.y > ROWS
    ) return;

    drawing = true;
    path = [point];

    canvas.setPointerCapture(event.pointerId);
    render();
});

canvas.addEventListener("pointermove", event => {
    if (!drawing) return;

    const point = getGridPoint(event);

    if (
        point.x < 0 || point.x > COLS ||
        point.y < 0 || point.y > ROWS
    ) return;

    const last = path[path.length - 1];

    if (
        last.x !== point.x &&
        last.y !== point.y
    ) return;

    if (last.x === point.x && last.y === point.y) return;

    if (level === 2 && checkObstacle(point)) return;

    if (
        path.length >= 3 &&
        point.x === path[0].x &&
        point.y === path[0].y
    ) {
        drawing = false;
        checkTrace();
        render();
        return;
    }

    path.push(point);
    player = { ...point };

    render();
    updateHUD();
});

canvas.addEventListener("pointerup", () => {
    drawing = false;
});

function update(deltaTime) {
    if (!gameRunning || paused || gameOver) return;

    timerAccumulator += deltaTime;

    if (timerAccumulator >= 1000) {
        timer--;
        timerAccumulator -= 1000;
        updateHUD();
    }

    if (timer <= 0) {
        timer = 0;
        gameOver = true;
        gameRunning = false;

        document.getElementById("message").textContent =
            "Game Over! Press RESTART to try again.";

        updateHUD();
    }

    if (level === 2) {
        obstacleOffset += deltaTime * 0.0005;

        obstacles.forEach((obstacle, index) => {
            obstacle.y = 2 + Math.floor(
                (Math.sin(obstacleOffset + index * 2) + 1) * 2
            );
        });
    }
}

function gameLoop(timestamp) {
    const deltaTime = lastTime ? timestamp - lastTime : 0;
    lastTime = timestamp;

    update(deltaTime);
    render();

    requestAnimationFrame(gameLoop);
}

updateHUD();
render();
requestAnimationFrame(gameLoop);