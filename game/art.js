// art.js — hand-painted storybook drawing helpers and figures for Gobble's Autumn Morning.
// Every figure is drawn from canvas paths with gradient shading, soft shadows and brush
// speckle. No emoji, no flat fills, no imported images.
(function (global) {
  'use strict';

  // Seeded random so staged shots are deterministic.
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function shade(ctx, x, y, w, h, c1, c2, vertical) {
    var g = vertical ? ctx.createLinearGradient(x, y, x, y + h) : ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }

  // Soft ellipse shadow under a figure.
  function shadow(ctx, x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(40,25,10,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Brush speckle texture over a rectangle, deterministic per seed.
  function speckle(ctx, x, y, w, h, seed, n, colors) {
    var r = rng(seed);
    ctx.save();
    for (var i = 0; i < n; i++) {
      ctx.fillStyle = colors[Math.floor(r() * colors.length)];
      ctx.globalAlpha = 0.10 + r() * 0.16;
      ctx.beginPath();
      ctx.ellipse(x + r() * w, y + r() * h, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Dark label bar with padding; text never touches the bar edge or anything else.
  function bar(ctx, x, y, text, font, fg, bg) {
    ctx.save();
    ctx.font = font;
    var w = ctx.measureText(text).width + 28;
    var h = 34;
    ctx.fillStyle = bg || 'rgba(20,16,10,0.88)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    ctx.fillStyle = fg || '#ffe9b0';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 14, y + h / 2 + 1);
    ctx.restore();
    return w;
  }

  function barCenter(ctx, cx, y, text, font, fg, bg) {
    ctx.save();
    ctx.font = font;
    var w = ctx.measureText(text).width + 34;
    var x = cx - w / 2;
    ctx.fillStyle = bg || 'rgba(20,16,10,0.88)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 40, 10);
    ctx.fill();
    ctx.fillStyle = fg || '#ffe9b0';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 17, y + 21);
    ctx.restore();
    return { x: x, w: w };
  }

  function pill(ctx, x, y, text, font, fg, bg) {
    ctx.save();
    ctx.font = font;
    var w = ctx.measureText(text).width + 24;
    ctx.fillStyle = bg || 'rgba(20,16,10,0.85)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 28, 14);
    ctx.fill();
    ctx.fillStyle = fg || '#fff3cf';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 12, y + 15);
    ctx.restore();
    return w;
  }

  // Morning sky: clear blue, low warm sun at left, white clouds, birds.
  function morningSky(ctx, W, H, seed) {
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.45);
    g.addColorStop(0, '#3f8fd8');
    g.addColorStop(0.6, '#7ec3ee');
    g.addColorStop(1, '#cfeefb');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H * 0.45);
    // low warm morning sun, left
    var sg = ctx.createRadialGradient(110, 92, 8, 110, 92, 150);
    sg.addColorStop(0, 'rgba(255,244,190,1)');
    sg.addColorStop(0.25, 'rgba(255,214,110,0.95)');
    sg.addColorStop(0.6, 'rgba(255,190,90,0.35)');
    sg.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 340, 260);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(110, 92, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(110, 92, 46, 0, Math.PI * 2);
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.globalAlpha = 1;
    var r = rng(seed);
    // clouds
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    var clouds = [[420, 60, 90], [760, 48, 110], [1060, 78, 80], [300, 130, 60], [900, 130, 66]];
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      ctx.beginPath();
      ctx.ellipse(c[0], c[1], c[2], c[2] * 0.34, 0, 0, Math.PI * 2);
      ctx.ellipse(c[0] + c[2] * 0.5, c[1] + 6, c[2] * 0.55, c[2] * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // birds mid-flight
    ctx.strokeStyle = 'rgba(40,50,70,0.85)';
    ctx.lineWidth = 2.5;
    for (var b = 0; b < 6; b++) {
      var bx = 480 + r() * 700, by = 40 + r() * 90, bs = 7 + r() * 6;
      ctx.beginPath();
      ctx.moveTo(bx - bs, by);
      ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.7, bx, by);
      ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.7, bx + bs, by);
      ctx.stroke();
    }
  }

  // Rolling green storybook ground with long morning shadows to the right.
  function farmGround(ctx, W, H, top, seed) {
    var g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#7fb844');
    g.addColorStop(0.4, '#5da338');
    g.addColorStop(1, '#3f7d28');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, W, H - top);
    // layered ground bands for depth
    ctx.fillStyle = '#6fae3c';
    ctx.beginPath();
    ctx.moveTo(0, top + 60);
    ctx.quadraticCurveTo(400, top + 30, 800, top + 58);
    ctx.quadraticCurveTo(1100, top + 80, 1280, top + 52);
    ctx.lineTo(1280, top + 130);
    ctx.lineTo(0, top + 130);
    ctx.closePath();
    ctx.fill();
    speckle(ctx, 0, top, W, H - top, seed, 260, ['#8cc153', '#4c8f2e', '#a5d06a', '#2f6b1e']);
    // dew sparkles
    var r = rng(seed + 7);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc(r() * W, top + 30 + r() * (H - top - 40), 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function fence(ctx, x, y, len, seed) {
    var r = rng(seed);
    ctx.save();
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x + len, y - 6);
    ctx.moveTo(x, y + 16);
    ctx.lineTo(x + len, y + 16);
    ctx.stroke();
    ctx.fillStyle = '#a06a35';
    for (var px = x; px <= x + len; px += 64) {
      ctx.beginPath();
      ctx.roundRect(px - 4, y - 26 + r() * 4, 9, 52, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  function hayBale(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    var g = ctx.createLinearGradient(-40, -26, 40, 26);
    g.addColorStop(0, '#f2cf6b');
    g.addColorStop(0.5, '#e0aa3c');
    g.addColorStop(1, '#b57f1e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9c6d14';
    ctx.lineWidth = 2;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 30 + Math.abs(i) * 4, 18 + Math.abs(i) * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function pumpkin(ctx, x, y, s, seed) {
    var r = rng(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    var g = ctx.createRadialGradient(-12, -14, 4, 0, 0, 40);
    g.addColorStop(0, '#ff9a3d');
    g.addColorStop(0.6, '#e86a10');
    g.addColorStop(1, '#b34a05');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,60,0,0.55)';
    ctx.lineWidth = 2.5;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 9, 0, 10, 29, i * 0.12, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4c7a24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(6, -40, 16, -38);
    ctx.stroke();
    ctx.restore();
  }

  function appleTree(ctx, x, y, s, seed) {
    var r = rng(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.roundRect(-8, -10, 16, 70, 4);
    ctx.fill();
    var g = ctx.createRadialGradient(-20, -50, 10, 0, -40, 70);
    g.addColorStop(0, '#7fc24a');
    g.addColorStop(0.6, '#4c9a2c');
    g.addColorStop(1, '#2f7018');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -48, 58, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e23b2e';
    for (var i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(-40 + r() * 80, -80 + r() * 60, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function redBarn(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    var g = ctx.createLinearGradient(0, -120, 0, 60);
    g.addColorStop(0, '#d43d28');
    g.addColorStop(0.6, '#b02818');
    g.addColorStop(1, '#7e1a0e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-110, 60);
    ctx.lineTo(-110, -50);
    ctx.lineTo(0, -120);
    ctx.lineTo(110, -50);
    ctx.lineTo(110, 60);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,10,0,0.5)';
    ctx.lineWidth = 2;
    for (var px = -88; px <= 88; px += 22) {
      ctx.beginPath();
      ctx.moveTo(px, -62);
      ctx.lineTo(px, 60);
      ctx.stroke();
    }
    ctx.fillStyle = '#5e2f16';
    ctx.beginPath();
    ctx.moveTo(-110, -50);
    ctx.lineTo(0, -120);
    ctx.lineTo(110, -50);
    ctx.lineTo(110, -30);
    ctx.lineTo(0, -98);
    ctx.lineTo(-110, -30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.beginPath();
    ctx.roundRect(-26, -6, 52, 66, 3);
    ctx.fill();
    ctx.strokeStyle = '#7e1a0e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.lineTo(26, 60);
    ctx.moveTo(26, -6);
    ctx.lineTo(-26, 60);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.roundRect(-78, -30, 30, 26, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(48, -30, 30, 26, 3);
    ctx.fill();
    ctx.restore();
  }

  function farmhouse(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#f3e3c0';
    ctx.beginPath();
    ctx.roundRect(-90, -70, 180, 110, 4);
    ctx.fill();
    ctx.fillStyle = '#8a4a2a';
    ctx.beginPath();
    ctx.moveTo(-102, -66);
    ctx.lineTo(0, -128);
    ctx.lineTo(102, -66);
    ctx.closePath();
    ctx.fill();
    // chimney with curling smoke
    ctx.fillStyle = '#9a6a55';
    ctx.fillRect(58, -140, 22, 50);
    ctx.strokeStyle = 'rgba(240,240,240,0.85)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(69, -142);
    ctx.quadraticCurveTo(84, -168, 66, -188);
    ctx.quadraticCurveTo(52, -206, 70, -220);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.roundRect(-70, -44, 34, 30, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(36, -44, 34, 30, 3);
    ctx.fill();
    ctx.fillStyle = '#5e2f16';
    ctx.beginPath();
    ctx.roundRect(-18, -34, 36, 74, 3);
    ctx.fill();
    ctx.restore();
  }

  function marketStall(ctx, x, y, s, seed) {
    var r = rng(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // striped awning
    for (var i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#f8f3e6' : '#d43d28';
      ctx.beginPath();
      ctx.moveTo(-110 + i * 27.5, -96);
      ctx.lineTo(-82.5 + i * 27.5, -96);
      ctx.lineTo(-78 + i * 27.5, -58);
      ctx.lineTo(-114.5 + i * 27.5, -58);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(-116, -58, 8, 130);
    ctx.fillRect(108, -58, 8, 130);
    ctx.fillStyle = '#a06a35';
    ctx.beginPath();
    ctx.roundRect(-120, 40, 240, 34, 4);
    ctx.fill();
    // goods on the counter
    for (var j = 0; j < 6; j++) {
      pumpkin(ctx, -96 + j * 38, 30, 0.32, seed + j);
    }
    ctx.fillStyle = '#e8b13c';
    for (var k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(-80 + k * 40, 44, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function bunting(ctx, x, y, len) {
    var colors = ['#d43d28', '#e8a13c', '#4c9a2c', '#3f8fd8', '#e86a9a'];
    ctx.save();
    ctx.strokeStyle = '#5e2f16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y + 26, x + len, y);
    ctx.stroke();
    for (var i = 0; i < 12; i++) {
      var t = (i + 0.5) / 12;
      var bx = x + t * len;
      var by = y + 26 * 2 * t * (1 - t) * 2 - 4;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(bx - 9, by);
      ctx.lineTo(bx + 9, by);
      ctx.lineTo(bx, by + 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  global.ART = {
    rng: rng, shade: shade, shadow: shadow, speckle: speckle, bar: bar, barCenter: barCenter,
    pill: pill, morningSky: morningSky, farmGround: farmGround, fence: fence, hayBale: hayBale,
    pumpkin: pumpkin, appleTree: appleTree, redBarn: redBarn, farmhouse: farmhouse,
    marketStall: marketStall, bunting: bunting
  };

  // ---- Characters: every figure drawn mid-action, with volume and shading. ----

  // Gobble the turkey, mid-sprint. dir: 1 runs right, -1 runs left. Phase drives the stride.
  function gobble(ctx, x, y, s, phase, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, s);
    var bob = Math.sin(phase * 2) * 3;
    var legSwing = Math.sin(phase * 2) * 14;
    // fan tail, streaming
    ctx.save();
    ctx.translate(-26, -8 + bob);
    for (var i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 ? '#8a4a1a' : '#6b3410';
      ctx.beginPath();
      ctx.ellipse(-14 - Math.abs(i) * 3, i * 9, 26, 8, i * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c98a3a';
      ctx.beginPath();
      ctx.ellipse(-34 - Math.abs(i) * 3, i * 9, 7, 5, i * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // legs mid-stride
    ctx.strokeStyle = '#e8a13c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 6);
    ctx.lineTo(-2 + legSwing, 26);
    ctx.moveTo(4, 6);
    ctx.lineTo(4 - legSwing, 26);
    ctx.stroke();
    // body with gradient shading
    var g = ctx.createRadialGradient(-4, -14, 4, 0, -6, 34);
    g.addColorStop(0, '#a8622a');
    g.addColorStop(0.55, '#7a4218');
    g.addColorStop(1, '#4c2608');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -8, 26, 24, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // wing tucked, mid-flap
    ctx.fillStyle = '#5e3410';
    ctx.beginPath();
    ctx.ellipse(-4, -10 + bob * 0.5, 18, 9, -0.7 + Math.sin(phase * 2) * 0.15, 0, Math.PI * 2);
    ctx.fill();
    // neck + head
    ctx.fillStyle = '#7a4218';
    ctx.beginPath();
    ctx.ellipse(20, -26, 9, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f3d';
    ctx.beginPath();
    ctx.ellipse(24, -38, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // beak open, gobbling
    ctx.fillStyle = '#f2b13c';
    ctx.beginPath();
    ctx.moveTo(30, -42);
    ctx.lineTo(44, -38);
    ctx.lineTo(30, -34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(30, -34);
    ctx.lineTo(42, -32);
    ctx.lineTo(30, -29);
    ctx.closePath();
    ctx.fill();
    // wattle
    ctx.fillStyle = '#d43d28';
    ctx.beginPath();
    ctx.ellipse(27, -28, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // eye, determined
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(25, -42, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(26.5, -42, 2, 0, Math.PI * 2);
    ctx.fill();
    // feathers streaming behind
    ctx.fillStyle = 'rgba(200,140,70,0.9)';
    for (var f = 0; f < 3; f++) {
      ctx.beginPath();
      ctx.ellipse(-34 - f * 8, -14 + f * 8 + bob, 7, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Farmer Hank, mid-lunge, hat sliding off, carving knife in hand.
  function hank(ctx, x, y, s, phase, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, s);
    var lunge = Math.sin(phase * 2) * 6;
    // legs mid-stride
    ctx.strokeStyle = '#2e4a8a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(-4 - 16 + lunge, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(6 + 18 - lunge, 0);
    ctx.stroke();
    ctx.fillStyle = '#5e3410';
    ctx.beginPath();
    ctx.ellipse(-20 + lunge, 0, 10, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(24 - lunge, 0, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // blue overalls + red shirt
    var g = ctx.createLinearGradient(0, -90, 0, -30);
    g.addColorStop(0, '#d43d28');
    g.addColorStop(0.5, '#b02818');
    g.addColorStop(1, '#2e4a8a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-16, -88, 34, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#2e4a8a';
    ctx.beginPath();
    ctx.roundRect(-14, -52, 30, 22, 4);
    ctx.fill();
    // reaching arm + knife mid-swing
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, -76);
    ctx.lineTo(34 + lunge, -88);
    ctx.stroke();
    ctx.save();
    ctx.translate(40 + lunge, -92);
    ctx.rotate(-0.6 + Math.sin(phase * 2) * 0.2);
    ctx.fillStyle = '#5e3410';
    ctx.fillRect(-3, -2, 12, 5);
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.moveTo(9, -4);
    ctx.lineTo(34, -1);
    ctx.lineTo(9, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(9, -4);
    ctx.lineTo(20, -1);
    ctx.lineTo(9, 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // other arm pumping back
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-14, -76);
    ctx.lineTo(-30, -58 - lunge);
    ctx.stroke();
    // head + beard, hat sliding off
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(2, -98, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.ellipse(4, -88, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.ellipse(2, -112, 14, 6, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2e';
    ctx.beginPath();
    ctx.roundRect(-8, -120, 20, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(7, -100, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // A carving knife mid-flight with motion trail.
  function knifeFlying(ctx, x, y, angle, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-52, 0);
    ctx.lineTo(-16, 0);
    ctx.stroke();
    ctx.fillStyle = '#5e3410';
    ctx.fillRect(-14, -3, 13, 6);
    var g = ctx.createLinearGradient(0, -5, 0, 5);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#b8c4cc');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-1, -5);
    ctx.lineTo(30, 0);
    ctx.lineTo(-1, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Knife quivering stuck in wood.
  function knifeStuck(ctx, x, y, angle, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);
    ctx.fillStyle = '#5e3410';
    ctx.fillRect(-10, -3, 12, 6);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(2, -5);
    ctx.lineTo(30, 0);
    ctx.lineTo(2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, -6);
    ctx.lineTo(36, -12);
    ctx.moveTo(30, 6);
    ctx.lineTo(36, 12);
    ctx.stroke();
    ctx.restore();
  }

  // Biscuit the dog, leaping mid-air.
  function biscuit(ctx, x, y, s, phase, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, s);
    var stretch = Math.sin(phase * 2) * 4;
    var g = ctx.createLinearGradient(0, -22, 0, 10);
    g.addColorStop(0, '#c98a4a');
    g.addColorStop(1, '#8a5a22');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -10, 26, 13, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a4a';
    ctx.beginPath();
    ctx.ellipse(24, -16, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a22';
    ctx.beginPath();
    ctx.ellipse(28, -8, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(30, -18, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d43d28';
    ctx.beginPath();
    ctx.ellipse(24, -4, 5, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // floppy ear + tail wagging
    ctx.fillStyle = '#7a4a1a';
    ctx.beginPath();
    ctx.ellipse(18, -24, 6, 9, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5a22';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.quadraticCurveTo(-34, -26 - stretch, -28, -32 - stretch);
    ctx.stroke();
    // legs stretched in the leap
    ctx.strokeStyle = '#8a5a22';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.lineTo(28 + stretch, 8);
    ctx.moveTo(12, -2);
    ctx.lineTo(22 + stretch, 10);
    ctx.moveTo(-16, -2);
    ctx.lineTo(-30 - stretch, 6);
    ctx.moveTo(-12, -2);
    ctx.lineTo(-24 - stretch, 8);
    ctx.stroke();
    ctx.restore();
  }

  // Waffles the duck surfing a plank through a puddle.
  function waffles(ctx, x, y, s, phase, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, s);
    ctx.fillStyle = '#8a5a2e';
    ctx.beginPath();
    ctx.roundRect(-26, 6, 52, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(0, -8, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(10, -22, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(17, -24);
    ctx.lineTo(28, -20);
    ctx.lineTo(17, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(12, -24, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8a13c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.quadraticCurveTo(10, 8 + Math.sin(phase * 2) * 3, 16, 4);
    ctx.stroke();
    ctx.restore();
  }

  // Bramble the goat leaping a fence.
  function bramble(ctx, x, y, s, phase, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, s);
    var g = ctx.createLinearGradient(0, -30, 0, 0);
    g.addColorStop(0, '#f3e8d0');
    g.addColorStop(1, '#c9b18a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -14, 24, 14, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(22, -26, 10, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a3a';
    ctx.beginPath();
    ctx.moveTo(18, -34);
    ctx.lineTo(16, -44);
    ctx.lineTo(22, -34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(26, -34);
    ctx.lineTo(28, -44);
    ctx.lineTo(30, -33);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(25, -28, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9b18a';
    ctx.beginPath();
    ctx.ellipse(30, -20, 5, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9b18a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    var sw = Math.sin(phase * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(16, -6);
    ctx.lineTo(28, 6 + sw);
    ctx.moveTo(10, -6);
    ctx.lineTo(20, 8 - sw);
    ctx.moveTo(-16, -6);
    ctx.lineTo(-28, 6 - sw);
    ctx.moveTo(-10, -6);
    ctx.lineTo(-20, 8 + sw);
    ctx.stroke();
    ctx.restore();
  }

  // Chicken scattering, wings up.
  function chicken(ctx, x, y, s, phase, dir, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, s);
    var flap = Math.sin(phase * 3) * 0.5;
    ctx.fillStyle = color || '#f3e8d0';
    ctx.beginPath();
    ctx.ellipse(0, -8, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -20, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d43d28';
    ctx.beginPath();
    ctx.ellipse(8, -28, 4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(14, -21);
    ctx.lineTo(22, -19);
    ctx.lineTo(14, -17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(10, -22, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // wings thrown up
    ctx.fillStyle = color || '#f3e8d0';
    ctx.beginPath();
    ctx.ellipse(-8, -22 + flap * 6, 12, 5, -0.9 - flap * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8a13c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-3, 2);
    ctx.lineTo(-8, 12);
    ctx.moveTo(4, 2);
    ctx.lineTo(9, 12);
    ctx.stroke();
    ctx.restore();
  }

  // Cook Marge stirring with steam rising.
  function marge(ctx, x, y, s, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.roundRect(-20, -72, 40, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#7a4a9a';
    ctx.beginPath();
    ctx.roundRect(-22, -32, 44, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#f3e8d0';
    ctx.beginPath();
    ctx.arc(0, -84, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a8a8a';
    ctx.beginPath();
    ctx.ellipse(0, -96, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(4, -86, 2, 0, Math.PI * 2);
    ctx.fill();
    // stirring arm, circling
    var a = phase * 2;
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, -62);
    ctx.lineTo(30 + Math.cos(a) * 6, -40 + Math.sin(a) * 5);
    ctx.stroke();
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30 + Math.cos(a) * 6, -40 + Math.sin(a) * 5);
    ctx.lineTo(34 + Math.cos(a) * 6, -28 + Math.sin(a) * 5);
    ctx.stroke();
    // steam curls
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(34, -30);
    ctx.quadraticCurveTo(40, -44, 34, -56);
    ctx.quadraticCurveTo(30, -66, 38, -76);
    ctx.stroke();
    ctx.restore();
  }

  // Rooster mid-crow on a fence post.
  function rooster(ctx, x, y, s, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(-5, 0, 10, 26);
    ctx.fillStyle = '#c94f3d';
    ctx.beginPath();
    ctx.ellipse(0, -14, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -26, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d43d28';
    ctx.beginPath();
    ctx.ellipse(8, -34, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(14, -28);
    ctx.lineTo(24, -24);
    ctx.lineTo(14, -20);
    ctx.closePath();
    ctx.fill();
    // tail fanned, crowing beak open
    ctx.fillStyle = '#2e6a3a';
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-14 - i * 4, -22 + i * 6, 14, 5, -0.6 + i * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(10, -28, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Small pink pig trotting.
  function pig(ctx, x, y, s, phase, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, s);
    var g = ctx.createLinearGradient(0, -20, 0, 4);
    g.addColorStop(0, '#f2a8b8');
    g.addColorStop(1, '#d67a8e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -10, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(20, -14, 9, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e88aa0';
    ctx.beginPath();
    ctx.ellipse(27, -14, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(22, -17, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a8b8';
    ctx.beginPath();
    ctx.moveTo(14, -22);
    ctx.lineTo(12, -30);
    ctx.lineTo(18, -23);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d67a8e';
    ctx.lineWidth = 4;
    var sw = Math.sin(phase * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-18, 10 + sw);
    ctx.moveTo(-6, 0);
    ctx.lineTo(-8, 10 - sw);
    ctx.moveTo(10, 0);
    ctx.lineTo(14, 10 + sw);
    ctx.moveTo(16, 0);
    ctx.lineTo(20, 10 - sw);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-21, -12);
    ctx.quadraticCurveTo(-30, -14, -28, -6);
    ctx.stroke();
    ctx.restore();
  }

  // Glossy gravy puddle with sheen and slide lines.
  function gravyPuddle(ctx, x, y, w, seed) {
    var r = rng(seed);
    ctx.save();
    var g = ctx.createRadialGradient(x, y, 4, x, y, w / 2);
    g.addColorStop(0, '#8a5a1e');
    g.addColorStop(0.6, '#6b4210');
    g.addColorStop(1, '#4c2c08');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, w / 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,230,160,0.5)';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.18, y - w * 0.05, w * 0.16, w * 0.03, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,190,0.55)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - w * 0.3 + r() * 20, y + 4 + i * 5);
      ctx.lineTo(x + w * 0.3 - r() * 20, y + 4 + i * 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  global.ART.chars = {
    gobble: gobble, hank: hank, knifeFlying: knifeFlying, knifeStuck: knifeStuck,
    biscuit: biscuit, waffles: waffles, bramble: bramble, chicken: chicken,
    marge: marge, rooster: rooster, pig: pig, gravyPuddle: gravyPuddle
  };
})(window);
