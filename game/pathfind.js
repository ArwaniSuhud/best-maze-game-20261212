// pathfind.js — breadth-first search over the maze grid.
// Used for click-to-walk, for measuring distances, and for wisp patrols.
(function () {
  'use strict';

  var LM = window.LM || (window.LM = {});

  function idx(cols, x, y) { return y * cols + x; }

  // Distance (in steps) from (sx, sy) to every reachable cell; -1 = unreachable.
  function bfsDistances(maze, sx, sy) {
    var dist = new Int32Array(maze.cols * maze.rows);
    dist.fill(-1);
    var queue = [{ x: sx, y: sy }];
    dist[idx(maze.cols, sx, sy)] = 0;
    var head = 0;
    while (head < queue.length) {
      var cur = queue[head++];
      var d = dist[idx(maze.cols, cur.x, cur.y)];
      var nbs = LM.openNeighbors(maze, cur.x, cur.y);
      for (var i = 0; i < nbs.length; i++) {
        var n = nbs[i];
        if (dist[idx(maze.cols, n.x, n.y)] === -1) {
          dist[idx(maze.cols, n.x, n.y)] = d + 1;
          queue.push(n);
        }
      }
    }
    return dist;
  }

  // Shortest walkable path from start to target, as a list of cells
  // (not including the start). Returns null when no route exists.
  function bfsPath(maze, sx, sy, tx, ty) {
    if (sx === tx && sy === ty) return [];
    if (!LM.isOpen(maze, tx, ty)) return null;
    var prev = new Int32Array(maze.cols * maze.rows);
    prev.fill(-1);
    var queue = [{ x: sx, y: sy }];
    prev[idx(maze.cols, sx, sy)] = -2;
    var head = 0;
    var found = false;
    while (head < queue.length && !found) {
      var cur = queue[head++];
      var nbs = LM.openNeighbors(maze, cur.x, cur.y);
      for (var i = 0; i < nbs.length; i++) {
        var n = nbs[i];
        var ni = idx(maze.cols, n.x, n.y);
        if (prev[ni] === -1) {
          prev[ni] = idx(maze.cols, cur.x, cur.y);
          if (n.x === tx && n.y === ty) { found = true; break; }
          queue.push(n);
        }
      }
    }
    if (!found) return null;
    var path = [];
    var at = idx(maze.cols, tx, ty);
    while (at !== -2) {
      path.push({ x: at % maze.cols, y: Math.floor(at / maze.cols) });
      at = prev[at];
    }
    path.reverse();
    return path;
  }

  LM.bfsDistances = bfsDistances;
  LM.bfsPath = bfsPath;
})();
