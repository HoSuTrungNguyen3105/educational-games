var e=`<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>Sokoban 3D</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(180deg, #f0f4f8 0%, #e2e8f0 100%);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            touch-action: none;
        }

        .game-title {
            color: #1e293b;
            font-size: 1.8rem;
            margin-bottom: 4px;
            font-weight: 700;
        }

        .game-info {
            color: #64748b;
            margin-bottom: 10px;
            font-size: 0.9rem;
        }

        .level-info {
            color: #475569;
            font-size: 1rem;
            font-weight: 600;
            margin-bottom: 8px;
        }

        .game-frame {
            background: linear-gradient(145deg, #2d4a6f, #1e3450);
            border-radius: 20px;
            padding: 20px;
            box-shadow: 
                0 20px 40px rgba(0,0,0,0.25),
                inset 0 1px 0 rgba(255,255,255,0.08);
            position: relative;
        }

        .board-container {
            position: relative;
            perspective: 900px;
        }

        .board {
            display: grid;
            grid-template-columns: repeat(6, 62px);
            grid-template-rows: repeat(6, 62px);
            gap: 1px;
            transform-style: preserve-3d;
            transform: rotateX(28deg);
            transform-origin: center center;
        }

        .cell {
            width: 62px;
            height: 62px;
            position: relative;
            transform-style: preserve-3d;
        }

        /* ===== FLOOR ===== */
        .floor {
            background: linear-gradient(145deg, #6b8cae, #5a7a9e);
            border-radius: 3px;
            box-shadow: inset 0 1px 2px rgba(255,255,255,0.06);
            transform: translateZ(0);
        }

        /* ===== WALL CUBE ===== */
        .wall-cube {
            width: 58px;
            height: 58px;
            left: 2px;
            top: 2px;
            position: absolute;
            transform-style: preserve-3d;
            transform: translateZ(16px);
        }

        .wall-cube .f {
            position: absolute;
            backface-visibility: hidden;
        }

        .wall-cube .f-top {
            width: 58px; height: 58px;
            background: linear-gradient(145deg, #c8ddf0, #a8c8e8);
            border-radius: 5px;
            transform: rotateX(0deg) translateZ(16px);
            box-shadow: inset 0 2px 3px rgba(255,255,255,0.4);
        }
        .wall-cube .f-top::after {
            content: '';
            position: absolute;
            top: 24px; left: 12px;
            width: 34px; height: 8px;
            background: rgba(0,0,0,0.15);
            border-radius: 4px;
        }

        .wall-cube .f-front {
            width: 58px; height: 16px;
            background: linear-gradient(to bottom, #90b5d8, #7095b8);
            transform: rotateX(-90deg) translateZ(29px);
            transform-origin: bottom;
            bottom: 0;
            border-radius: 0 0 3px 3px;
        }
        .wall-cube .f-back {
            width: 58px; height: 16px;
            background: linear-gradient(to bottom, #7095b8, #507090);
            transform: rotateX(90deg) translateZ(29px);
            transform-origin: top;
            top: 0;
            border-radius: 3px 3px 0 0;
        }
        .wall-cube .f-right {
            width: 58px; height: 16px;
            background: linear-gradient(to bottom, #80a5c8, #6085a8);
            transform: rotateY(90deg) rotateX(-90deg) translateZ(29px);
            transform-origin: bottom;
            bottom: 0; left: 0;
            border-radius: 0 0 3px 3px;
        }
        .wall-cube .f-left {
            width: 58px; height: 16px;
            background: linear-gradient(to bottom, #6085a8, #406580);
            transform: rotateY(-90deg) rotateX(-90deg) translateZ(29px);
            transform-origin: bottom;
            bottom: 0; left: 0;
            border-radius: 0 0 3px 3px;
        }
        .wall-cube .f-bottom {
            width: 58px; height: 58px;
            background: #3a5a7a;
            transform: rotateX(180deg) translateZ(16px);
            border-radius: 5px;
        }

        /* ===== TARGET ===== */
        .target-cell {
            background: linear-gradient(145deg, #3a5a6a, #2a4a5a);
            border-radius: 3px;
        }
        .target-ring {
            position: absolute;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            width: 42px; height: 42px;
            border: 5px solid #5ee9b0;
            border-radius: 50%;
            box-shadow: 0 0 12px rgba(94, 233, 176, 0.35), inset 0 0 8px rgba(94, 233, 176, 0.15);
        }
        .target-dot {
            position: absolute;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            width: 12px; height: 12px;
            background: #5ee9b0;
            border-radius: 50%;
            box-shadow: 0 0 6px rgba(94, 233, 176, 0.7);
        }

        /* ===== CRATE CUBE ===== */
        .crate-cube {
            width: 46px; height: 46px;
            left: 8px; top: 8px;
            position: absolute;
            transform-style: preserve-3d;
            transform: translateZ(14px);
            z-index: 15;
            transition: transform 0.2s ease;
        }
        .crate-cube .f {
            position: absolute;
            backface-visibility: hidden;
        }
        .crate-cube .f-top {
            width: 46px; height: 46px;
            background: linear-gradient(145deg, #e0a86a, #c08a50);
            border-radius: 5px;
            transform: rotateX(0deg) translateZ(18px);
            border: 2px solid #b08048;
            overflow: hidden;
        }
        .crate-cube .f-top::before {
            content: '';
            position: absolute;
            top: 10px; left: 0; right: 0;
            height: 4px;
            background: rgba(0,0,0,0.1);
        }
        .crate-cube .f-top::after {
            content: '';
            position: absolute;
            top: 50%; left: 0; right: 0;
            height: 4px;
            background: rgba(0,0,0,0.1);
            transform: translateY(-50%);
        }
        .crate-tape {
            position: absolute;
            bottom: 6px; left: 4px;
            width: 34px; height: 3px;
            background: rgba(0,0,0,0.14);
            transform: rotate(-22deg);
            transform-origin: left center;
            border-radius: 2px;
        }
        .crate-cube .f-front {
            width: 46px; height: 18px;
            background: linear-gradient(to bottom, #c08a50, #a07040);
            transform: rotateX(-90deg) translateZ(23px);
            transform-origin: bottom;
            bottom: 0;
            border-radius: 0 0 3px 3px;
            border: 2px solid #906838;
            border-top: none;
        }
        .crate-cube .f-front::before {
            content: '';
            position: absolute;
            top: 4px; left: 3px; right: 3px;
            height: 3px;
            background: rgba(0,0,0,0.12);
            border-radius: 2px;
        }
        .crate-cube .f-front::after {
            content: '';
            position: absolute;
            top: 10px; left: 3px; right: 3px;
            height: 3px;
            background: rgba(0,0,0,0.12);
            border-radius: 2px;
        }
        .crate-cube .f-back {
            width: 46px; height: 18px;
            background: linear-gradient(to bottom, #a07040, #805830);
            transform: rotateX(90deg) translateZ(23px);
            transform-origin: top;
            top: 0;
            border-radius: 3px 3px 0 0;
            border: 2px solid #705028;
            border-bottom: none;
        }
        .crate-cube .f-right {
            width: 46px; height: 18px;
            background: linear-gradient(to bottom, #b08048, #906838);
            transform: rotateY(90deg) rotateX(-90deg) translateZ(23px);
            transform-origin: bottom;
            bottom: 0; left: 0;
            border-radius: 0 0 3px 3px;
            border: 2px solid #805830;
            border-top: none;
        }
        .crate-cube .f-left {
            width: 46px; height: 18px;
            background: linear-gradient(to bottom, #906838, #705028);
            transform: rotateY(-90deg) rotateX(-90deg) translateZ(23px);
            transform-origin: bottom;
            bottom: 0; left: 0;
            border-radius: 0 0 3px 3px;
            border: 2px solid #604820;
            border-top: none;
        }
        .crate-cube .f-bottom {
            width: 46px; height: 46px;
            background: #604020;
            transform: rotateX(180deg) translateZ(18px);
            border-radius: 5px;
        }
        .crate-shadow {
            position: absolute;
            bottom: 2px; left: 50%;
            transform: translateX(-50%);
            width: 38px; height: 7px;
            background: rgba(0,0,0,0.2);
            border-radius: 50%;
            z-index: 1;
        }

        /* Crate on target */
        .crate-cube.on-target .f-top {
            background: linear-gradient(145deg, #6af0b8, #4ad498);
            border-color: #3ac088;
        }
        .crate-cube.on-target .f-front {
            background: linear-gradient(to bottom, #4ad498, #3ac088);
            border-color: #2aa878;
        }
        .crate-cube.on-target .f-back {
            background: linear-gradient(to bottom, #3ac088, #2aa878);
            border-color: #1a9868;
        }
        .crate-cube.on-target .f-right {
            background: linear-gradient(to bottom, #42cc90, #32b880);
            border-color: #22a070;
        }
        .crate-cube.on-target .f-left {
            background: linear-gradient(to bottom, #32b880, #22a070);
            border-color: #128860;
        }
        .crate-cube.on-target .f-bottom {
            background: #1a8860;
        }

        /* ===== PLAYER ===== */
        .player-wrap {
            position: absolute;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%) translateZ(20px);
            width: 44px; height: 44px;
            z-index: 20;
            transition: transform 0.18s ease;
        }
        .robot {
            width: 100%; height: 100%;
            position: relative;
        }
        .robot-head {
            width: 38px; height: 34px;
            background: linear-gradient(145deg, #f5e6c8, #e8d9b8);
            border-radius: 16px;
            position: absolute;
            top: 4px; left: 3px;
            box-shadow: 0 3px 6px rgba(0,0,0,0.18), inset 0 2px 3px rgba(255,255,255,0.35);
        }
        .robot-ear-left, .robot-ear-right {
            position: absolute;
            width: 7px; height: 14px;
            background: linear-gradient(145deg, #d4b896, #c4a886);
            border-radius: 4px;
            top: 13px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.12);
        }
        .robot-ear-left { left: -2px; }
        .robot-ear-right { right: -2px; }
        .robot-antenna {
            position: absolute;
            top: -6px; left: 50%;
            transform: translateX(-50%);
            width: 4px; height: 8px;
            background: linear-gradient(to bottom, #e8d9b8, #c4a886);
            border-radius: 2px;
        }
        .robot-antenna::after {
            content: '';
            position: absolute;
            top: -7px; left: 50%;
            transform: translateX(-50%);
            width: 10px; height: 10px;
            background: linear-gradient(145deg, #ffb84d, #f5a030);
            border-radius: 50%;
            box-shadow: 0 0 6px rgba(245, 160, 48, 0.45);
        }
        .robot-face {
            position: absolute;
            bottom: 3px; left: 50%;
            transform: translateX(-50%);
            width: 28px; height: 20px;
            background: linear-gradient(145deg, #2a3a4a, #1a2a3a);
            border-radius: 9px;
        }
        .robot-eyes {
            position: absolute;
            top: 4px; left: 50%;
            transform: translateX(-50%);
            display: flex;
            gap: 5px;
        }
        .robot-eye {
            width: 6px; height: 6px;
            background: #5ee9b0;
            border-radius: 50%;
            box-shadow: 0 0 3px rgba(94, 233, 176, 0.6);
        }
        .robot-mouth {
            position: absolute;
            bottom: 3px; left: 50%;
            transform: translateX(-50%);
            width: 16px; height: 3px;
            background: #5ee9b0;
            border-radius: 2px;
            box-shadow: 0 0 2px rgba(94, 233, 176, 0.35);
        }
        .robot-body-bot {
            position: absolute;
            bottom: -1px; left: 50%;
            transform: translateX(-50%);
            width: 24px; height: 9px;
            background: linear-gradient(145deg, #3a5a7a, #2a4a6a);
            border-radius: 4px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.15);
        }
        .player-shadow {
            position: absolute;
            bottom: -7px; left: 50%;
            transform: translateX(-50%);
            width: 34px; height: 8px;
            background: rgba(0,0,0,0.2);
            border-radius: 50%;
        }

        /* ===== UI ===== */
        .moves-count {
            color: #475569;
            margin-top: 10px;
            font-size: 1rem;
            font-weight: 600;
        }
        .controls {
            margin-top: 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
        }
        .control-row {
            display: flex;
            gap: 4px;
        }
        .btn {
            width: 44px; height: 44px;
            border: none;
            border-radius: 10px;
            background: linear-gradient(145deg, #3b6a9a, #2a5a8a);
            color: white;
            font-size: 1rem;
            cursor: pointer;
            box-shadow: 0 3px 0 #1a3a5a, 0 4px 3px rgba(0,0,0,0.18);
            transition: all 0.1s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            -webkit-tap-highlight-color: transparent;
        }
        .btn:hover {
            background: linear-gradient(145deg, #4a7aac, #3b6a9a);
        }
        .btn:active {
            transform: translateY(2px);
            box-shadow: 0 1px 0 #1a3a5a, 0 2px 2px rgba(0,0,0,0.15);
        }
        .btn-reset {
            width: auto;
            padding: 9px 22px;
            font-size: 0.85rem;
            margin-top: 5px;
            background: linear-gradient(145deg, #e74c3c, #c0392b);
            box-shadow: 0 3px 0 #8b2a20, 0 4px 3px rgba(0,0,0,0.18);
        }
        .btn-reset:hover {
            background: linear-gradient(145deg, #ff6b5b, #e74c3c);
        }
        .btn-reset:active {
            box-shadow: 0 1px 0 #8b2a20, 0 2px 2px rgba(0,0,0,0.15);
        }
        .btn-level {
            width: auto;
            padding: 8px 18px;
            font-size: 0.8rem;
            margin: 0 3px;
            background: linear-gradient(145deg, #3b8a6a, #2a7a5a);
            box-shadow: 0 3px 0 #1a5a3a, 0 4px 3px rgba(0,0,0,0.18);
        }
        .btn-level:hover {
            background: linear-gradient(145deg, #4a9a7a, #3b8a6a);
        }
        .btn-level:active {
            box-shadow: 0 1px 0 #1a5a3a, 0 2px 2px rgba(0,0,0,0.15);
        }
        .btn-level.active {
            background: linear-gradient(145deg, #5ee9b0, #3dd49a);
            color: #1a3a2a;
            box-shadow: 0 3px 0 #2aa878, 0 4px 3px rgba(0,0,0,0.18);
        }
        .level-nav {
            display: flex;
            gap: 4px;
            margin-top: 8px;
            flex-wrap: wrap;
            justify-content: center;
            max-width: 320px;
        }
        .instructions {
            color: #94a3b8;
            margin-top: 8px;
            font-size: 0.8rem;
            text-align: center;
        }

        /* Level complete overlay */
        .level-complete {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(15, 23, 42, 0.9);
            display: none;
            align-items: center;
            justify-content: center;
            z-index: 100;
            flex-direction: column;
        }
        .level-complete.show {
            display: flex;
        }
        .level-complete h2 {
            color: #5ee9b0;
            font-size: 2.2rem;
            margin-bottom: 10px;
            text-shadow: 0 0 20px rgba(94, 233, 176, 0.45);
        }
        .level-complete p {
            color: #cbd5e1;
            font-size: 1rem;
        }

        @media (max-width: 480px) {
            .board {
                grid-template-columns: repeat(6, 50px);
                grid-template-rows: repeat(6, 50px);
                gap: 1px;
            }
            .cell { width: 50px; height: 50px; }
            .wall-cube { width: 46px; height: 46px; left: 2px; top: 2px; transform: translateZ(12px); }
            .wall-cube .f-top { width: 46px; height: 46px; transform: rotateX(0deg) translateZ(12px); }
            .wall-cube .f-front { width: 46px; height: 12px; transform: rotateX(-90deg) translateZ(23px); }
            .wall-cube .f-back { width: 46px; height: 12px; transform: rotateX(90deg) translateZ(23px); }
            .wall-cube .f-right { width: 46px; height: 12px; transform: rotateY(90deg) rotateX(-90deg) translateZ(23px); }
            .wall-cube .f-left { width: 46px; height: 12px; transform: rotateY(-90deg) rotateX(-90deg) translateZ(23px); }
            .wall-cube .f-bottom { width: 46px; height: 46px; transform: rotateX(180deg) translateZ(12px); }
            .crate-cube { width: 36px; height: 36px; left: 7px; top: 7px; transform: translateZ(10px); }
            .crate-cube .f-top { width: 36px; height: 36px; transform: rotateX(0deg) translateZ(12px); }
            .crate-cube .f-front { width: 36px; height: 12px; transform: rotateX(-90deg) translateZ(18px); }
            .crate-cube .f-back { width: 36px; height: 12px; transform: rotateX(90deg) translateZ(18px); }
            .crate-cube .f-right { width: 36px; height: 12px; transform: rotateY(90deg) rotateX(-90deg) translateZ(18px); }
            .crate-cube .f-left { width: 36px; height: 12px; transform: rotateY(-90deg) rotateX(-90deg) translateZ(18px); }
            .crate-cube .f-bottom { width: 36px; height: 36px; transform: rotateX(180deg) translateZ(12px); }
            .player-wrap { width: 36px; height: 36px; transform: translate(-50%, -50%) translateZ(16px); }
            .robot-head { width: 30px; height: 26px; }
            .robot-face { width: 22px; height: 16px; }
            .game-title { font-size: 1.4rem; }
        }
    </style>
</head>
<body>
    <h1 class="game-title">Sokoban 3D</h1>
    <div class="game-info">Đẩy thùng gỗ vào vị trí mục tiêu (vuốt hoặc dùng phím mũi tên)</div>
    <div class="level-info">Màn <span id="currentLevel">1</span> / <span id="totalLevels">5</span></div>

    <div class="game-frame" id="gameFrame">
        <div class="board-container">
            <div class="board" id="board"></div>
        </div>
    </div>

    <div class="moves-count">Số bước: <span id="moves">0</span></div>

    <div class="controls">
        <div class="control-row">
            <button class="btn" onclick="movePlayer(0, -1)">▲</button>
        </div>
        <div class="control-row">
            <button class="btn" onclick="movePlayer(-1, 0)">◀</button>
            <button class="btn" onclick="movePlayer(0, 1)">▼</button>
            <button class="btn" onclick="movePlayer(1, 0)">▶</button>
        </div>
        <div class="control-row" style="margin-top:6px;">
            <button class="btn btn-reset" onclick="resetLevel()">Chơi lại</button>
        </div>
    </div>

    <div class="level-nav" id="levelNav"></div>

    <div class="instructions">
        Vuốt trên màn hình hoặc dùng phím mũi tên để di chuyển robot
    </div>

    <div class="level-complete" id="levelComplete">
        <h2 id="completeTitle">Hoàn thành!</h2>
        <p id="completeText">Bạn đã hoàn thành màn chơi!</p>
        <p class="moves-count">Tổng số bước: <span id="finalMoves">0</span></p>
        <div class="control-row" style="margin-top:15px;">
            <button class="btn btn-reset" onclick="resetLevel()">Chơi lại</button>
            <button class="btn btn-level" id="nextLevelBtn" onclick="nextLevel()">Màn tiếp</button>
        </div>
    </div>

    <script>
        // ========== LEVELS ==========
        // 0=floor, 1=wall, 2=target, 3=crate, 4=player
        // 6=player on target, 7=crate on target
        const levels = [
            // Level 1 - Easy
            [
                [1, 1, 1, 1, 1, 1],
                [1, 0, 0, 1, 0, 1],
                [1, 0, 0, 0, 0, 1],
                [1, 1, 0, 1, 1, 1],
                [1, 4, 3, 0, 2, 1],
                [1, 1, 1, 1, 1, 1]
            ],
            // Level 2
            [
                [1, 1, 1, 1, 1, 1],
                [1, 4, 0, 0, 0, 1],
                [1, 0, 3, 0, 2, 1],
                [1, 0, 0, 1, 0, 1],
                [1, 0, 0, 0, 0, 1],
                [1, 1, 1, 1, 1, 1]
            ],
            // Level 3
            [
                [1, 1, 1, 1, 1, 1],
                [1, 4, 0, 0, 2, 1],
                [1, 0, 3, 1, 0, 1],
                [1, 0, 0, 0, 3, 1],
                [1, 0, 2, 0, 0, 1],
                [1, 1, 1, 1, 1, 1]
            ],
            // Level 4
            [
                [1, 1, 1, 1, 1, 1],
                [1, 0, 0, 0, 2, 1],
                [1, 0, 3, 0, 0, 1],
                [1, 1, 0, 3, 0, 1],
                [1, 4, 0, 0, 2, 1],
                [1, 1, 1, 1, 1, 1]
            ],
            // Level 5
            [
                [1, 1, 1, 1, 1, 1],
                [1, 2, 0, 0, 0, 1],
                [1, 0, 3, 1, 0, 1],
                [1, 0, 0, 3, 0, 1],
                [1, 4, 0, 0, 2, 1],
                [1, 1, 1, 1, 1, 1]
            ]
        ];

        let currentLevelIndex = 0;
        let level = [];
        let playerPos = { x: 0, y: 0 };
        let moves = 0;
        let isComplete = false;

        const rows = 6;
        const cols = 6;

        function getInitialLevel(idx) {
            return levels[idx].map(row => [...row]);
        }

        function initLevel(idx) {
            currentLevelIndex = idx;
            level = getInitialLevel(idx);
            moves = 0;
            isComplete = false;
            updateMovesDisplay();
            updateLevelInfo();
            updateLevelNav();
            document.getElementById('levelComplete').classList.remove('show');

            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    if (level[y][x] === 4 || level[y][x] === 6) {
                        playerPos = { x, y };
                    }
                }
            }
            renderBoard();
        }

        function updateLevelInfo() {
            document.getElementById('currentLevel').textContent = currentLevelIndex + 1;
            document.getElementById('totalLevels').textContent = levels.length;
        }

        function updateLevelNav() {
            const nav = document.getElementById('levelNav');
            nav.innerHTML = '';
            for (let i = 0; i < levels.length; i++) {
                const btn = document.createElement('button');
                btn.className = 'btn btn-level' + (i === currentLevelIndex ? ' active' : '');
                btn.textContent = (i + 1);
                btn.onclick = () => initLevel(i);
                nav.appendChild(btn);
            }
        }

        function renderBoard() {
            const board = document.getElementById('board');
            board.innerHTML = '';

            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    const cell = document.createElement('div');
                    cell.className = 'cell';
                    const val = level[y][x];

                    if (val === 1) {
                        cell.classList.add('floor');
                        const cube = document.createElement('div');
                        cube.className = 'cube wall-cube';
                        cube.innerHTML = \`
                            <div class="f f-top"></div>
                            <div class="f f-front"></div>
                            <div class="f f-back"></div>
                            <div class="f f-right"></div>
                            <div class="f f-left"></div>
                            <div class="f f-bottom"></div>
                        \`;
                        cell.appendChild(cube);
                    } else if (val === 2 || val === 7) {
                        cell.classList.add('target-cell');
                        const ring = document.createElement('div');
                        ring.className = 'target-ring';
                        const dot = document.createElement('div');
                        dot.className = 'target-dot';
                        ring.appendChild(dot);
                        cell.appendChild(ring);
                    } else {
                        cell.classList.add('floor');
                    }

                    if (val === 3 || val === 7) {
                        const cube = document.createElement('div');
                        cube.className = 'cube crate-cube' + (val === 7 ? ' on-target' : '');
                        cube.innerHTML = \`
                            <div class="f f-top"><div class="crate-tape"></div></div>
                            <div class="f f-front"></div>
                            <div class="f f-back"></div>
                            <div class="f f-right"></div>
                            <div class="f f-left"></div>
                            <div class="f f-bottom"></div>
                            <div class="crate-shadow"></div>
                        \`;
                        cell.appendChild(cube);
                    }

                    if (val === 4 || val === 6) {
                        const pw = document.createElement('div');
                        pw.className = 'player-wrap';
                        pw.innerHTML = \`
                            <div class="robot">
                                <div class="robot-head">
                                    <div class="robot-antenna"></div>
                                    <div class="robot-ear-left"></div>
                                    <div class="robot-ear-right"></div>
                                    <div class="robot-face">
                                        <div class="robot-eyes">
                                            <div class="robot-eye"></div>
                                            <div class="robot-eye"></div>
                                        </div>
                                        <div class="robot-mouth"></div>
                                    </div>
                                </div>
                                <div class="robot-body-bot"></div>
                                <div class="player-shadow"></div>
                            </div>
                        \`;
                        cell.appendChild(pw);
                    }

                    board.appendChild(cell);
                }
            }
        }

        function movePlayer(dx, dy) {
            if (isComplete) return;

            const newX = playerPos.x + dx;
            const newY = playerPos.y + dy;

            if (newY < 0 || newY >= rows || newX < 0 || newX >= cols) return;

            const targetCell = level[newY][newX];
            if (targetCell === 1) return;

            // Push crate
            if (targetCell === 3 || targetCell === 7) {
                const crateNewX = newX + dx;
                const crateNewY = newY + dy;

                if (crateNewY < 0 || crateNewY >= rows || crateNewX < 0 || crateNewX >= cols) return;

                const crateTargetCell = level[crateNewY][crateNewX];
                if (crateTargetCell === 1 || crateTargetCell === 3 || crateTargetCell === 7) return;

                if (targetCell === 7) {
                    level[newY][newX] = 2;
                } else {
                    level[newY][newX] = 0;
                }

                if (crateTargetCell === 2) {
                    level[crateNewY][crateNewX] = 7;
                } else {
                    level[crateNewY][crateNewX] = 3;
                }
            }

            const currentCell = level[playerPos.y][playerPos.x];
            if (currentCell === 6) {
                level[playerPos.y][playerPos.x] = 2;
            } else {
                level[playerPos.y][playerPos.x] = 0;
            }

            const newCell = level[newY][newX];
            if (newCell === 2 || newCell === 7) {
                level[newY][newX] = 6;
            } else {
                level[newY][newX] = 4;
            }

            playerPos = { x: newX, y: newY };
            moves++;
            updateMovesDisplay();
            renderBoard();
            checkWin();
        }

        function checkWin() {
            let hasEmptyTarget = false;
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    if (level[y][x] === 2) {
                        hasEmptyTarget = true;
                        break;
                    }
                }
            }

            if (!hasEmptyTarget) {
                isComplete = true;
                document.getElementById('finalMoves').textContent = moves;
                const nextBtn = document.getElementById('nextLevelBtn');
                if (currentLevelIndex >= levels.length - 1) {
                    document.getElementById('completeTitle').textContent = 'Tất cả các màn!';
                    document.getElementById('completeText').textContent = 'Bạn đã hoàn thành tất cả các màn!';
                    nextBtn.style.display = 'none';
                } else {
                    document.getElementById('completeTitle').textContent = 'Hoàn thành màn ' + (currentLevelIndex + 1) + '!';
                    document.getElementById('completeText').textContent = 'Sẵn sàng cho màn tiếp theo?';
                    nextBtn.style.display = 'flex';
                }
                setTimeout(() => {
                    document.getElementById('levelComplete').classList.add('show');
                }, 300);
            }
        }

        function nextLevel() {
            if (currentLevelIndex < levels.length - 1) {
                initLevel(currentLevelIndex + 1);
            }
        }

        function updateMovesDisplay() {
            document.getElementById('moves').textContent = moves;
        }

        function resetLevel() {
            initLevel(currentLevelIndex);
        }

        // Keyboard
        document.addEventListener('keydown', (e) => {
            switch(e.key) {
                case 'ArrowUp': e.preventDefault(); movePlayer(0, -1); break;
                case 'ArrowDown': e.preventDefault(); movePlayer(0, 1); break;
                case 'ArrowLeft': e.preventDefault(); movePlayer(-1, 0); break;
                case 'ArrowRight': e.preventDefault(); movePlayer(1, 0); break;
            }
        });

        // Touch / Swipe
        const gameFrame = document.getElementById('gameFrame');
        let touchStartX = 0, touchStartY = 0, touchStartTime = 0;

        function handleTouchStart(e) {
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
            touchStartTime = Date.now();
        }

        function handleTouchEnd(e) {
            const dx = e.changedTouches[0].screenX - touchStartX;
            const dy = e.changedTouches[0].screenY - touchStartY;
            const dt = Date.now() - touchStartTime;

            if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
            if (dt > 800) return;

            const minSwipe = 25;
            if (Math.abs(dx) > Math.abs(dy)) {
                if (Math.abs(dx) > minSwipe) movePlayer(dx > 0 ? 1 : -1, 0);
            } else {
                if (Math.abs(dy) > minSwipe) movePlayer(0, dy > 0 ? 1 : -1);
            }
        }

        gameFrame.addEventListener('touchstart', handleTouchStart, { passive: false });
        gameFrame.addEventListener('touchend', handleTouchEnd, { passive: false });

        // Mouse drag
        let mouseDownX = 0, mouseDownY = 0, isMouseDown = false;
        gameFrame.addEventListener('mousedown', (e) => {
            isMouseDown = true;
            mouseDownX = e.clientX;
            mouseDownY = e.clientY;
        });
        gameFrame.addEventListener('mouseup', (e) => {
            if (!isMouseDown) return;
            isMouseDown = false;
            const dx = e.clientX - mouseDownX;
            const dy = e.clientY - mouseDownY;
            if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
            const minDrag = 18;
            if (Math.abs(dx) > Math.abs(dy)) {
                if (Math.abs(dx) > minDrag) movePlayer(dx > 0 ? 1 : -1, 0);
            } else {
                if (Math.abs(dy) > minDrag) movePlayer(0, dy > 0 ? 1 : -1);
            }
        });

        // Init
        document.getElementById('totalLevels').textContent = levels.length;
        initLevel(0);
    <\/script>
</body>
</html>`;export{e as default};