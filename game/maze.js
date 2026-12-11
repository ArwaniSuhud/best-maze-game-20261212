// maze.js — builds a perfect maze with a recursive-backtracker walk.
// The grid is odd-sized: walls on even rows/columns, corridors carved between them.
// Cell value 1 = wall, 0 = open floor. (x, y) use column, row.
(function () {
  'use strict';

  var LM = window.LM || (window.LM = {});

  function idx(cols, x, y) { return y * cols + x; }

  function carveMaze(cols, rows) {
    // Force odd dimensions so the lattice lines up.
    if (cols % 2 === 0) cols += 1;
    if (rows % 2 === 0) rows += 1;
    var grid = new Uint8Array(cols * rows);
    grid.fill(1);
    // Iterative depth-first walk from the start cell.
    var stack = [{ x: 1, y: 1 }];
    grid[idx(cols, 1, 1)] = 0;
    var dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
    while (stack.length > 0) {
      var cur = stack[stack.length - 1];
      var options = [];
      for (var d = 0; d < dirs.length; d++) {
        var nx = cur.x + dirs[d][0];
        var ny = cur.y + dirs[d][1];
        if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && grid[idx(cols, nx, ny)] === 1) {
          options.push({ x: nx, y: ny, wx: cur.x + dirs[d][0] / 2, wy: cur.y + dirs[d][1] / 2 });
        }
      }
      if (options.length === 0) { stack.pop(); continue; }
      var pick = options[Math.floor(Math.random() * options.length)];
      grid[idx(cols, pick.wx, pick.wy)] = 0;
      grid[idx(cols, pick.x, pick.y)] = 0;
      stack.push({ x: pick.x, y: pick.y });
    }
    // Knock a few extra loops open so the maze is not one long snake:
    // a wrong turn then costs time, but a shortcut can save it.
    var loops = Math.floor((cols * rows) / 220);
    for (var i = 0; i < loops; i++) {
      var lx = 2 + Math.floor(Math.random() * (cols - 4));
      var ly = 2 + Math.floor(Math.random() * (rows - 4));
      if (grid[idx(cols, lx, ly)] === 1) {
        var horiz = Math.random() < 0.5;
        var a = horiz ? grid[idx(cols, lx - 1, ly)] : grid[idx(cols, lx, ly - 1)];
        var b = horiz ? grid[idx(cols, lx + 1, ly)] : grid[idx(cols, lx, ly + 1)];
        if (a === 0 && b === 0) grid[idx(cols, lx, ly)] = 0;
      }
    }
    return { grid: grid, cols: cols, rows: rows };
  }

  function isOpen(maze, x, y) {
    if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return false;
    return maze.grid[idx(maze.cols, x, y)] === 0;
  }

  function openNeighbors(maze, x, y) {
    var out = [];
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < dirs.length; i++) {
      var nx = x + dirs[i][0];
      var ny = y + dirs[i][1];
      if (isOpen(maze, nx, ny)) out.push({ x: nx, y: ny });
    }
    return out;
  }

  function findDeadEnds(maze) {
    var ends = [];
    for (var y = 1; y < maze.rows - 1; y++) {
      for (var x = 1; x < maze.cols - 1; x++) {
        if (isOpen(maze, x, y) && openNeighbors(maze, x, y).length === 1) {
          ends.push({ x: x, y: y });
        }
      }
    }
    return ends;
  }

  // Pick the exit and the key spots: the exit is the open cell farthest
  // (in steps) from the start, keys sit in far dead ends.
  function placeLandmarks(maze, start, keyCount) {
    var dist = LM.bfsDistances(maze, start.x, start.y);
    var exit = { x: start.x, y: start.y };
    var best = -1;
    for (var y = 1; y < maze.rows - 1; y++) {
      for (var x = 1; x < maze.cols - 1; x++) {
        var d = dist[idx(maze.cols, x, y)];
        if (d > best) { best = d; exit = { x: x, y: y }; }
      }
    }
    var ends = findDeadEnds(maze).filter(function (c) {
      return !(c.x === exit.x && c.y === exit.y) && !(c.x === start.x && c.y === start.y);
    });
    // Prefer dead ends far from the start so keys are worth hunting.
    ends.sort(function (a, b) {
      return dist[idx(maze.cols, b.x, b.y)] - dist[idx(maze.cols, a.x, a.y)];
    });
    var keys = [];
    for (var i = 0; i < keyCount && i < ends.length; i++) {
      keys.push({ x: ends[i].x, y: ends[i].y, taken: false });
    }
    return { exit: exit, keys: keys, solutionLength: best };
  }

  LM.carveMaze = carveMaze;
  LM.isOpen = isOpen;
  LM.openNeighbors = openNeighbors;
  LM.findDeadEnds = findDeadEnds;
  LM.placeLandmarks = placeLandmarks;
})();
