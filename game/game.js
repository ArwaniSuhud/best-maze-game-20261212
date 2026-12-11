// game.js — the game itself: state, timer, steps, keys, wisps, win and levels.
// Levels get bigger and harder: larger mazes, more keys, wisps from level 2 on.
(function () {
  'use strict';

  var LM = window.LM || (window.LM = {});

  var STEP_MS = 130;          // smooth slide between cells
  var REVEAL_RADIUS = 4.5;    // lantern light, in cells
  var WISP_STEP_MS = 620;     // how often a wisp moves one cell
  var WISP_PENALTY_MS = 5000; // time added when a wisp catches you

  function levelSpec(level) {
    var size = 21 + (level - 1) * 4;      // 21, 25, 29, ...
    var keys = Math.min(1 + Math.floor((level - 1) / 1), 3); // 1, 2, 3, 3, ...
    var wisps = level >= 2 ? Math.min(level, 4) : 0;
    return { size: size, keys: keys, wisps: wisps };
  }

  function makeWisp(maze, start) {
    // A wisp patrols back and forth along a random corridor route.
    var ends = LM.findDeadEnds(maze);
    var a = ends[Math.floor(Math.random() * ends.length)];
    var b = ends[Math.floor(Math.random() * ends.length)];
    var guard = 0;
    while (b && a && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 8 && guard++ < 20) {
      b = ends[Math.floor(Math.random() * ends.length)];
    }
    var path = (a && b) ? LM.bfsPath(maze, a.x, a.y, b.x, b.y) : null;
    if (!path || path.length < 6) {
      path = [{ x: start.x, y: start.y }];
    }
    var route = [{ x: a.x, y: a.y }].concat(path);
    var wisp = {
      route: route,
      at: Math.floor(Math.random() * route.length),
      dir: Math.random() < 0.5 ? 1 : -1,
      lastMove: 0,
      cell: function () { return this.route[this.at]; },
      tick: function (now) {
        if (now - this.lastMove < WISP_STEP_MS) return;
        this.lastMove = now;
        var next = this.at + this.dir;
        if (next < 0 || next >= this.route.length) {
          this.dir = -this.dir;
          next = this.at + this.dir;
        }
        this.at = next;
      }
    };
    return wisp;
  }

  function loadBest() {
    try {
      var v = window.localStorage.getItem('lantern-maze-best');
      return v ? parseInt(v, 10) : null;
    } catch (e) { return null; }
  }

  function saveBest(ms) {
    try { window.localStorage.setItem('lantern-maze-best', String(ms)); } catch (e) { /* private mode */ }
  }

  function formatTime(ms) {
    if (ms == null) return '--:--';
    var total = Math.floor(ms / 1000);
    var m = Math.floor(total / 60);
    var s = total % 60;
    var t = Math.floor((ms % 1000) / 100);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s + '.' + t;
  }

  function createGame() {
    var game = {
      level: 1,
      maze: null,
      explored: null,
      px: 1, py: 1,           // player position (floats while sliding)
      cellX: 1, cellY: 1,     // player cell
      fromX: 1, fromY: 1,     // slide start cell
      slideStart: 0,
      sliding: false,
      autoPath: null,         // queued cells for click-to-walk
      keys: [],
      keysLeft: 0,
      wisps: [],
      trail: [],
      steps: 0,
      started: false,
      won: false,
      startTime: 0,
      elapsed: 0,
      penalty: 0,
      best: loadBest(),
      flashUntil: 0
    };

    game.newRun = function (level) {
      game.level = level;
      var spec = levelSpec(level);
      var built = LM.carveMaze(spec.size, spec.size);
      var start = { x: 1, y: 1 };
      var placed = LM.placeLandmarks(built, start, spec.keys);
      game.maze = { grid: built.grid, cols: built.cols, rows: built.rows, start: start, exit: placed.exit };
      game.explored = new Uint8Array(built.cols * built.rows);
      game.cellX = start.x; game.cellY = start.y;
      game.px = start.x; game.py = start.y;
      game.fromX = start.x; game.fromY = start.y;
      game.sliding = false;
      game.autoPath = null;
      game.keys = placed.keys;
      game.keysLeft = placed.keys.length;
      game.wisps = [];
      for (var i = 0; i < spec.wisps; i++) game.wisps.push(makeWisp(game.maze, start));
      game.trail = [{ x: start.x, y: start.y }];
      game.steps = 0;
      game.started = false;
      game.won = false;
      game.elapsed = 0;
      game.penalty = 0;
      game.hideWin();
      game.revealAround();
      game.updateHud();
      var note = document.getElementById('levelNote');
      if (note) {
        note.textContent = 'Level ' + level + ': a ' + built.cols + 'x' + built.rows + ' maze, ' +
          spec.keys + ' key' + (spec.keys > 1 ? 's' : '') + ' to find' +
          (spec.wisps > 0 ? ', ' + spec.wisps + ' wisp' + (spec.wisps > 1 ? 's' : '') + ' on patrol.' : '.');
      }
    };

    game.nextLevel = function () {
      game.newRun(game.level + 1);
    };

    game.revealAround = function () {
      var r = REVEAL_RADIUS;
      var maze = game.maze;
      for (var y = 0; y < maze.rows; y++) {
        for (var x = 0; x < maze.cols; x++) {
          var dx = x - game.cellX;
          var dy = y - game.cellY;
          if (dx * dx + dy * dy <= r * r) {
            game.explored[y * maze.cols + x] = 1;
            // A lit floor also shows the walls touching it.
            if (maze.grid[y * maze.cols + x] === 0) {
              var nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
              for (var i = 0; i < nbs.length; i++) {
                var nx = x + nbs[i][0];
                var ny = y + nbs[i][1];
                if (nx >= 0 && ny >= 0 && nx < maze.cols && ny < maze.rows) {
                  game.explored[ny * maze.cols + nx] = 1;
                }
              }
            }
          }
        }
      }
    };

    game.beginTimer = function () {
      if (game.started) return;
      game.started = true;
      game.startTime = performance.now();
    };

    game.currentElapsed = function () {
      if (!game.started) return game.penalty;
      if (game.won) return game.elapsed;
      return performance.now() - game.startTime + game.penalty;
    };

    // One grid step in direction (dx, dy). Returns true when the step happened.
    game.stepBy = function (dx, dy) {
      if (game.won || game.sliding) return false;
      var nx = game.cellX + dx;
      var ny = game.cellY + dy;
      if (!LM.isOpen(game.maze, nx, ny)) {
        game.bump();
        return false;
      }
      game.beginTimer();
      game.autoPath = null;
      game.doStep(nx, ny);
      return true;
    };

    game.doStep = function (nx, ny) {
      game.fromX = game.cellX; game.fromY = game.cellY;
      game.cellX = nx; game.cellY = ny;
      game.slideStart = performance.now();
      game.sliding = true;
      game.steps++;
      game.trail.push({ x: nx, y: ny });
      if (game.trail.length > 400) game.trail.shift();
      game.revealAround();
      game.checkCell();
      game.updateHud();
    };

    game.bump = function () {
      // A wall bump costs nothing but a moment: the timer keeps running.
      game.flashUntil = performance.now() + 120;
    };

    game.clickTo = function (mx, my) {
      if (game.won) return;
      var maze = game.maze;
      var canvas = document.getElementById('mazeCanvas');
      var cs = LM.cellSize(canvas, maze);
      var ox = Math.floor((canvas.width - cs * maze.cols) / 2);
      var oy = Math.floor((canvas.height - cs * maze.rows) / 2);
      var tx = Math.floor((mx - ox) / cs);
      var ty = Math.floor((my - oy) / cs);
      if (tx < 0 || ty < 0 || tx >= maze.cols || ty >= maze.rows) return;
      if (!LM.isOpen(maze, tx, ty)) return;
      var path = LM.bfsPath(maze, game.cellX, game.cellY, tx, ty);
      if (path && path.length > 0) {
        game.beginTimer();
        game.autoPath = path;
      }
    };

    game.checkCell = function () {
      for (var i = 0; i < game.keys.length; i++) {
        var key = game.keys[i];
        if (!key.taken && key.x === game.cellX && key.y === game.cellY) {
          key.taken = true;
          game.keysLeft--;
          game.beep(880, 0.12);
          game.toast(game.keysLeft > 0
            ? 'Key found! ' + game.keysLeft + ' more to go.'
            : 'All keys found — the exit is open!');
          game.updateHud();
        }
      }
      if (game.cellX === game.maze.exit.x && game.cellY === game.maze.exit.y) {
        if (game.keysLeft === 0) {
          game.win();
        } else {
          game.toast('The gate is locked — find ' + game.keysLeft + ' more key' + (game.keysLeft > 1 ? 's' : '') + '!');
        }
      }
    };

    game.win = function () {
      game.elapsed = game.currentElapsed();
      game.won = true;
      game.beep(523, 0.15);
      setTimeout(function () { game.beep(659, 0.15); }, 140);
      setTimeout(function () { game.beep(784, 0.3); }, 280);
      if (game.best == null || game.elapsed < game.best) {
        game.best = game.elapsed;
        saveBest(game.elapsed);
      }
      document.getElementById('winTime').textContent = formatTime(game.elapsed);
      document.getElementById('winSteps').textContent = String(game.steps);
      document.getElementById('winLevel').textContent = String(game.level);
      document.getElementById('winTitle').textContent = 'You Escaped Level ' + game.level + '!';
      document.getElementById('winText').textContent =
        'The lantern lights the way out. Best time: ' + formatTime(game.best) + '.';
      document.getElementById('winOverlay').classList.remove('hidden');
      game.updateHud();
    };

    game.hideWin = function () {
      document.getElementById('winOverlay').classList.add('hidden');
    };

    game.toast = function (msg) {
      var el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(game._toastTimer);
      game._toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2600);
    };

    game.wispCaught = function () {
      game.penalty += WISP_PENALTY_MS;
      game.autoPath = null;
      game.cellX = game.maze.start.x;
      game.cellY = game.maze.start.y;
      game.px = game.cellX; game.py = game.cellY;
      game.fromX = game.cellX; game.fromY = game.cellY;
      game.sliding = false;
      game.trail.push({ x: game.cellX, y: game.cellY });
      game.revealAround();
      game.beep(160, 0.25);
      game.toast('A wisp caught you! Back to the start, +5s.');
      game.updateHud();
    };

    // Audio: tiny synthesized blips, no audio files needed.
    game.beep = function (freq, dur) {
      try {
        if (!game._audio) game._audio = new (window.AudioContext || window.webkitAudioContext)();
        var ctx = game._audio;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      } catch (e) { /* sound is a bonus, never a blocker */ }
    };

    game.updateHud = function () {
      document.getElementById('statLevel').textContent = String(game.level);
      document.getElementById('statTime').textContent = formatTime(game.currentElapsed());
      document.getElementById('statSteps').textContent = String(game.steps);
      var totalKeys = game.keys.length;
      document.getElementById('statKeys').textContent =
        '\u25CF ' + (totalKeys - game.keysLeft) + '/' + totalKeys;
      document.getElementById('statBest').textContent = formatTime(game.best);
    };

    // Per-frame update: finish slides, walk the queued path, move wisps,
    // catch wisp collisions, refresh the timer display.
    game.update = function (now) {
      if (game.sliding) {
        var t = Math.min(1, (now - game.slideStart) / STEP_MS);
        var e = t * (2 - t); // ease-out
        game.px = game.fromX + (game.cellX - game.fromX) * e;
        game.py = game.fromY + (game.cellY - game.fromY) * e;
        if (t >= 1) {
          game.sliding = false;
          game.px = game.cellX;
          game.py = game.cellY;
        }
      } else if (game.autoPath && game.autoPath.length > 0 && !game.won) {
        var next = game.autoPath.shift();
        game.doStep(next.x, next.y);
      }
      for (var i = 0; i < game.wisps.length; i++) game.wisps[i].tick(now);
      if (!game.won) {
        for (var w = 0; w < game.wisps.length; w++) {
          var wp = game.wisps[w].cell();
          if (wp.x === game.cellX && wp.y === game.cellY) {
            game.wispCaught();
            break;
          }
        }
        if (game.started) game.updateHud();
      }
    };

    return game;
  }

  LM.createGame = createGame;
  LM.formatTime = formatTime;
  LM.levelSpec = levelSpec;
})();
