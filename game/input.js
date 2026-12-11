// input.js — keyboard (WASD / arrows) and mouse (click-to-walk) controls.
// All input flows through the game object; this file only translates events.
(function () {
  'use strict';

  var LM = window.LM || (window.LM = {});

  var KEY_DIRS = {
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0]
  };

  function attachInput(game, canvas) {
    window.addEventListener('keydown', function (ev) {
      var dir = KEY_DIRS[ev.code];
      if (!dir) return;
      ev.preventDefault();
      if (ev.repeat) return;
      game.stepBy(dir[0], dir[1]);
    });

    canvas.addEventListener('click', function (ev) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      var mx = (ev.clientX - rect.left) * scaleX;
      var my = (ev.clientY - rect.top) * scaleY;
      game.clickTo(mx, my);
    });

    // Buttons.
    document.getElementById('btnNew').addEventListener('click', function () {
      game.newRun(game.level);
    });
    document.getElementById('btnRestart').addEventListener('click', function () {
      game.newRun(game.level);
    });
    document.getElementById('btnNext').addEventListener('click', function () {
      game.nextLevel();
    });
    document.getElementById('btnAgain').addEventListener('click', function () {
      game.newRun(game.level);
    });
  }

  LM.attachInput = attachInput;
})();
