// main.js — boots Lantern Maze: builds level 1, wires input, runs the loop.
(function () {
  'use strict';

  var LM = window.LM || (window.LM = {});

  function boot() {
    var mazeCanvas = document.getElementById('mazeCanvas');
    var miniCanvas = document.getElementById('miniCanvas');
    var mctx = mazeCanvas.getContext('2d');
    var xctx = miniCanvas.getContext('2d');

    var game = LM.createGame();
    game.newRun(1);
    LM.attachInput(game, mazeCanvas);

    function frame(now) {
      game.update(now);
      LM.drawMaze(mctx, mazeCanvas, game, now);
      LM.drawMinimap(xctx, miniCanvas, game);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // A small read-only handle for automated play-testing and screenshots.
    window.__mazeGame = {
      game: game,
      state: function () {
        return {
          level: game.level,
          cols: game.maze.cols,
          rows: game.maze.rows,
          cellX: game.cellX,
          cellY: game.cellY,
          exit: { x: game.maze.exit.x, y: game.maze.exit.y },
          keys: game.keys.map(function (k) { return { x: k.x, y: k.y, taken: k.taken }; }),
          keysLeft: game.keysLeft,
          steps: game.steps,
          won: game.won,
          started: game.started,
          elapsedMs: game.currentElapsed()
        };
      },
      pathTo: function (x, y) {
        var path = LM.bfsPath(game.maze, game.cellX, game.cellY, x, y);
        return path || [];
      },
      isOpen: function (x, y) { return LM.isOpen(game.maze, x, y); }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
