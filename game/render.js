// render.js — draws the maze, the lantern light, the fog of war and the minimap.
// Everything is drawn on canvas with plain 2D calls; no images are loaded.
(function () {
  'use strict';

  var LM = window.LM || (window.LM = {});

  var FLOOR_A = '#2b3049';
  var FLOOR_B = '#272c44';
  var WALL_TOP = '#46538c';
  var WALL_FACE = '#171b2e';
  var WALL_EDGE = '#0c0f22';
  var UNKNOWN = '#05060d';
  var TRAIL = 'rgba(255, 209, 102, 0.28)';

  function cellSize(canvas, maze) {
    return Math.floor(Math.min(canvas.width / maze.cols, canvas.height / maze.rows));
  }

  function drawMaze(ctx, canvas, state, now) {
    var maze = state.maze;
    var cs = cellSize(canvas, maze);
    var ox = Math.floor((canvas.width - cs * maze.cols) / 2);
    var oy = Math.floor((canvas.height - cs * maze.rows) / 2);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = UNKNOWN;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Floors and walls that have been explored.
    for (var y = 0; y < maze.rows; y++) {
      for (var x = 0; x < maze.cols; x++) {
        if (!state.explored[y * maze.cols + x]) continue;
        var px = ox + x * cs;
        var py = oy + y * cs;
        if (maze.grid[y * maze.cols + x] === 0) {
          ctx.fillStyle = (x + y) % 2 === 0 ? FLOOR_A : FLOOR_B;
          ctx.fillRect(px, py, cs, cs);
        } else {
          ctx.fillStyle = WALL_FACE;
          ctx.fillRect(px, py, cs, cs);
          ctx.fillStyle = WALL_TOP;
          ctx.fillRect(px, py, cs, Math.max(2, cs * 0.12));
          ctx.fillStyle = WALL_EDGE;
          ctx.fillRect(px, py + cs - Math.max(2, cs * 0.12), cs, Math.max(2, cs * 0.12));
        }
      }
    }

    // Start marker.
    if (state.explored[state.maze.start.y * maze.cols + state.maze.start.x]) {
      drawStart(ctx, ox + state.maze.start.x * cs, oy + state.maze.start.y * cs, cs);
    }

    // Trail of where the player has walked.
    ctx.fillStyle = TRAIL;
    for (var t = 0; t < state.trail.length; t++) {
      var tp = state.trail[t];
      ctx.beginPath();
      ctx.arc(ox + (tp.x + 0.5) * cs, oy + (tp.y + 0.5) * cs, cs * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Keys.
    for (var k = 0; k < state.keys.length; k++) {
      var key = state.keys[k];
      if (key.taken) continue;
      if (!state.explored[key.y * maze.cols + key.x]) continue;
      drawKey(ctx, ox + key.x * cs, oy + key.y * cs, cs, now, k);
    }

    // Exit portal (only once its cell has been seen).
    if (state.explored[state.maze.exit.y * maze.cols + state.maze.exit.x]) {
      drawExit(ctx, ox + state.maze.exit.x * cs, oy + state.maze.exit.y * cs, cs, state, now);
    }

    // Wisps.
    for (var w = 0; w < state.wisps.length; w++) {
      var wisp = state.wisps[w];
      var wp = wisp.cell();
      if (!state.explored[wp.y * maze.cols + wp.x]) continue;
      drawWisp(ctx, ox + wp.x * cs, oy + wp.y * cs, cs, now, w);
    }

    drawPlayer(ctx, ox, oy, cs, state, now);

    // Soft lantern glow around the player.
    var pcx = ox + (state.px + 0.5) * cs;
    var pcy = oy + (state.py + 0.5) * cs;
    var glow = ctx.createRadialGradient(pcx, pcy, cs * 0.4, pcx, pcy, cs * 4.6);
    glow.addColorStop(0, 'rgba(255, 209, 102, 0.14)');
    glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Unexplored cells stay pitch dark, drawn last as a veil.
    ctx.fillStyle = 'rgba(5, 6, 13, 0.94)';
    for (var uy = 0; uy < maze.rows; uy++) {
      for (var ux = 0; ux < maze.cols; ux++) {
        if (state.explored[uy * maze.cols + ux]) continue;
        ctx.fillRect(ox + ux * cs, oy + uy * cs, cs, cs);
      }
    }
    // Faint dotted hint of the unknown, so the dark reads as a map, not a void.
    ctx.fillStyle = 'rgba(120, 130, 180, 0.20)';
    for (var vy = 0; vy < maze.rows; vy++) {
      for (var vx = 0; vx < maze.cols; vx++) {
        if (state.explored[vy * maze.cols + vx]) continue;
        ctx.fillRect(ox + vx * cs + cs / 2 - 1, oy + vy * cs + cs / 2 - 1, 2, 2);
      }
    }
  }

  function drawStart(ctx, px, py, cs) {
    ctx.strokeStyle = 'rgba(255, 233, 168, 0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + cs * 0.18, py + cs * 0.18, cs * 0.64, cs * 0.64);
    ctx.fillStyle = 'rgba(255, 233, 168, 0.9)';
    ctx.font = 'bold ' + Math.max(9, cs * 0.34) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('START', px + cs / 2, py + cs / 2);
  }

  function drawKey(ctx, px, py, cs, now, seed) {
    var bob = Math.sin(now / 300 + seed * 1.7) * cs * 0.06;
    var cx = px + cs / 2;
    var cy = py + cs / 2 + bob;
    var glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cs * 0.55);
    glow.addColorStop(0, 'rgba(255, 207, 63, 0.55)');
    glow.addColorStop(1, 'rgba(255, 207, 63, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px, py, cs, cs);
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath();
    ctx.arc(cx - cs * 0.1, cy - cs * 0.08, cs * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - cs * 0.02, cy - cs * 0.08, cs * 0.34, cs * 0.09);
    ctx.fillRect(cx + cs * 0.2, cy + cs * 0.01, cs * 0.07, cs * 0.12);
    ctx.fillRect(cx + cs * 0.08, cy + cs * 0.01, cs * 0.07, cs * 0.12);
    ctx.strokeStyle = '#7a5b00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx - cs * 0.1, cy - cs * 0.08, cs * 0.16, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawExit(ctx, px, py, cs, state, now) {
    var cx = px + cs / 2;
    var cy = py + cs / 2;
    var pulse = 0.5 + 0.5 * Math.sin(now / 350);
    var locked = state.keysLeft > 0;
    var col = locked ? '#8b93b8' : '#34f5c5';
    var glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cs * (0.8 + pulse * 0.25));
    glow.addColorStop(0, locked ? 'rgba(139, 147, 184, 0.35)' : 'rgba(52, 245, 197, 0.55)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px - cs * 0.4, py - cs * 0.4, cs * 1.8, cs * 1.8);
    ctx.fillStyle = locked ? '#232a4d' : '#0f5132';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    roundRect(ctx, px + cs * 0.12, py + cs * 0.12, cs * 0.76, cs * 0.76, cs * 0.16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.font = 'bold ' + Math.max(8, cs * 0.26) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(locked ? 'LOCK' : 'EXIT', cx, cy - cs * 0.05);
    if (locked) {
      ctx.font = Math.max(8, cs * 0.2) + 'px sans-serif';
      ctx.fillText(state.keysLeft + ' key' + (state.keysLeft > 1 ? 's' : ''), cx, cy + cs * 0.24);
    }
  }

  function drawWisp(ctx, px, py, cs, now, seed) {
    var cx = px + cs / 2;
    var cy = py + cs / 2 + Math.sin(now / 220 + seed * 2.4) * cs * 0.08;
    var glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cs * 0.6);
    glow.addColorStop(0, 'rgba(179, 136, 255, 0.6)');
    glow.addColorStop(1, 'rgba(179, 136, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px, py, cs, cs);
    ctx.fillStyle = '#d9c2ff';
    ctx.beginPath();
    ctx.arc(cx, cy, cs * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1030';
    ctx.beginPath();
    ctx.arc(cx - cs * 0.07, cy - cs * 0.03, cs * 0.045, 0, Math.PI * 2);
    ctx.arc(cx + cs * 0.07, cy - cs * 0.03, cs * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(ctx, ox, oy, cs, state, now) {
    var cx = ox + (state.px + 0.5) * cs;
    var cy = oy + (state.py + 0.5) * cs;
    var flicker = 0.85 + 0.15 * Math.sin(now / 130) * Math.sin(now / 47);
    var glow = ctx.createRadialGradient(cx, cy, cs * 0.1, cx, cy, cs * 1.5);
    glow.addColorStop(0, 'rgba(255, 209, 102, ' + (0.5 * flicker) + ')');
    glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, cs * 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Body: a little hooded lantern bearer.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(cx, cy, cs * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2b00';
    ctx.beginPath();
    ctx.arc(cx - cs * 0.1, cy - cs * 0.05, cs * 0.05, 0, Math.PI * 2);
    ctx.arc(cx + cs * 0.1, cy - cs * 0.05, cs * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, cs * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    // Lantern flame in hand.
    var flame = 0.5 + 0.5 * Math.sin(now / 90);
    ctx.fillStyle = 'rgba(255, 240, 180, ' + (0.7 + 0.3 * flame) + ')';
    ctx.beginPath();
    ctx.arc(cx + cs * 0.3, cy + cs * 0.16, cs * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // The minimap: every explored cell in miniature, the player as a gold dot,
  // the exit and keys only once they have been seen.
  function drawMinimap(ctx, canvas, state) {
    var maze = state.maze;
    var cs = Math.min(canvas.width / maze.cols, canvas.height / maze.rows);
    var ox = (canvas.width - cs * maze.cols) / 2;
    var oy = (canvas.height - cs * maze.rows) / 2;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = UNKNOWN;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (var y = 0; y < maze.rows; y++) {
      for (var x = 0; x < maze.cols; x++) {
        if (!state.explored[y * maze.cols + x]) continue;
        ctx.fillStyle = maze.grid[y * maze.cols + x] === 0 ? '#3a4066' : '#141830';
        ctx.fillRect(ox + x * cs, oy + y * cs, Math.ceil(cs), Math.ceil(cs));
      }
    }
    for (var k = 0; k < state.keys.length; k++) {
      var key = state.keys[k];
      if (key.taken || !state.explored[key.y * maze.cols + key.x]) continue;
      ctx.fillStyle = '#ffcf3f';
      ctx.fillRect(ox + key.x * cs, oy + key.y * cs, Math.ceil(cs), Math.ceil(cs));
    }
    if (state.explored[state.maze.exit.y * maze.cols + state.maze.exit.x]) {
      ctx.fillStyle = state.keysLeft > 0 ? '#8b93b8' : '#34f5c5';
      ctx.fillRect(ox + state.maze.exit.x * cs, oy + state.maze.exit.y * cs, Math.ceil(cs), Math.ceil(cs));
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(ox + (state.px + 0.5) * cs, oy + (state.py + 0.5) * cs, Math.max(3, cs * 0.7), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  LM.drawMaze = drawMaze;
  LM.drawMinimap = drawMinimap;
  LM.cellSize = cellSize;
})();
