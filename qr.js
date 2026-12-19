// WoodWave QR — 네트워크 없이 기기에서 바로 QR을 만든다 (바이트 모드, 오류정정 L/M, 버전 1~40)
// 사용: WWQR.svg(text, { ecl:'M', margin:3, dark:'#111', light:'#fff' }) → SVG 문자열
//       WWQR.matrix(text, 'M') → { size, get(x,y) }
(function (root) {
  'use strict';
  var ECC_PER_BLOCK = {
    L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28]
  };
  var NUM_BLOCKS = {
    L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49]
  };
  var FORMAT_BITS = { L: 1, M: 0 };

  function utf8(str) {
    if (typeof TextEncoder !== 'undefined') return Array.prototype.slice.call(new TextEncoder().encode(str));
    var s = unescape(encodeURIComponent(str)), out = [];
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }
  function rawModules(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) { var n = Math.floor(ver / 7) + 2; r -= (25 * n - 10) * n - 55; if (ver >= 7) r -= 36; }
    return r;
  }
  function dataCodewords(ver, ecl) { return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ecl][ver] * NUM_BLOCKS[ecl][ver]; }

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z & 0xFF;
  }
  function rsDivisor(degree) {
    var res = [], i, j, rootv = 1;
    for (i = 0; i < degree - 1; i++) res.push(0);
    res.push(1);
    for (i = 0; i < degree; i++) {
      for (j = 0; j < res.length; j++) { res[j] = gfMul(res[j], rootv); if (j + 1 < res.length) res[j] ^= res[j + 1]; }
      rootv = gfMul(rootv, 2);
    }
    return res;
  }
  function rsRemainder(data, div) {
    var res = div.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ res.shift();
      res.push(0);
      for (var i = 0; i < div.length; i++) res[i] ^= gfMul(div[i], f);
    });
    return res;
  }

  function encode(text, ecl) {
    ecl = ecl === 'L' ? 'L' : 'M';
    var bytes = utf8(text), ver, cap;
    for (ver = 1; ver <= 40; ver++) {
      cap = dataCodewords(ver, ecl) * 8;
      if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= cap) break;
    }
    if (ver > 40) {
      if (ecl === 'M') return encode(text, 'L');
      throw new Error('QR 용량 초과');
    }
    // ---- bit stream ----
    var bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = [], i, j;
    for (i = 0; i < bits.length; i += 8) { var v = 0; for (j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; data.push(v); }

    // ---- error correction + interleave ----
    var nb = NUM_BLOCKS[ecl][ver], ecLen = ECC_PER_BLOCK[ecl][ver], rawCw = Math.floor(rawModules(ver) / 8);
    var numShort = nb - rawCw % nb, shortLen = Math.floor(rawCw / nb), div = rsDivisor(ecLen), blocks = [], k = 0;
    for (i = 0; i < nb; i++) {
      var dat = data.slice(k, k + shortLen - ecLen + (i < numShort ? 0 : 1));
      k += dat.length;
      var ecc = rsRemainder(dat, div);
      if (i < numShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var all = [];
    for (i = 0; i < blocks[0].length; i++) for (j = 0; j < nb; j++) {
      if (i !== shortLen - ecLen || j >= numShort) all.push(blocks[j][i]);
    }

    // ---- matrix ----
    var size = ver * 4 + 17, mod = [], fn = [], x, y;
    for (y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function setFn(px, py, dark) { mod[py][px] = !!dark; fn[py][px] = true; }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFn(xx, yy, d !== 2 && d !== 4);
      }
    }
    function alignPat(cx, cy) {
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    function drawFormat(mask) {
      var d = (FORMAT_BITS[ecl] << 3) | mask, rem = d, b, n;
      for (n = 0; n < 10; n++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      b = ((d << 10) | rem) ^ 0x5412;
      function bit(n2) { return ((b >>> n2) & 1) !== 0; }
      for (n = 0; n <= 5; n++) setFn(8, n, bit(n));
      setFn(8, 7, bit(6)); setFn(8, 8, bit(7)); setFn(7, 8, bit(8));
      for (n = 9; n < 15; n++) setFn(14 - n, 8, bit(n));
      for (n = 0; n < 8; n++) setFn(size - 1 - n, 8, bit(n));
      for (n = 8; n < 15; n++) setFn(8, size - 15 + n, bit(n));
      setFn(8, size - 8, true);
    }
    for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var pos = [];
    if (ver > 1) {
      var na = Math.floor(ver / 7) + 2, step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
      pos = [6];
      for (var p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    }
    for (i = 0; i < pos.length; i++) for (j = 0; j < pos.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) continue;
      alignPat(pos[i], pos[j]);
    }
    drawFormat(0);
    if (ver >= 7) {
      var rem2 = ver;
      for (i = 0; i < 12; i++) rem2 = (rem2 << 1) ^ ((rem2 >>> 11) * 0x1F25);
      var vb = (ver << 12) | rem2;
      for (i = 0; i < 18; i++) {
        var on = ((vb >>> i) & 1) !== 0, a = size - 11 + i % 3, b2 = Math.floor(i / 3);
        setFn(a, b2, on); setFn(b2, a, on);
      }
    }
    // data zigzag
    var idx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
        x = right - j;
        y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fn[y][x] && idx < all.length * 8) { mod[y][x] = ((all[idx >>> 3] >>> (7 - (idx & 7))) & 1) !== 0; idx++; }
      }
    }
    function applyMask(m) {
      for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++) {
        if (fn[yy][xx]) continue;
        var inv;
        switch (m) {
          case 0: inv = (xx + yy) % 2 === 0; break;
          case 1: inv = yy % 2 === 0; break;
          case 2: inv = xx % 3 === 0; break;
          case 3: inv = (xx + yy) % 3 === 0; break;
          case 4: inv = (Math.floor(xx / 3) + Math.floor(yy / 2)) % 2 === 0; break;
          case 5: inv = xx * yy % 2 + xx * yy % 3 === 0; break;
          case 6: inv = (xx * yy % 2 + xx * yy % 3) % 2 === 0; break;
          default: inv = ((xx + yy) % 2 + xx * yy % 3) % 2 === 0;
        }
        if (inv) mod[yy][xx] = !mod[yy][xx];
      }
    }
    function penalty() {
      var res = 0, xx, yy, run, color, dark = 0;
      function line(get) {
        var r = 0, c = null, hist = '';
        for (var n = 0; n < size; n++) {
          var v = get(n);
          hist += v ? '1' : '0';
          if (v === c) { r++; if (r === 5) res += 3; else if (r > 5) res++; } else { c = v; r = 1; }
        }
        var at = -1;
        while ((at = hist.indexOf('1011101', at + 1)) !== -1) {
          var before = hist.substring(Math.max(0, at - 4), at), after = hist.substring(at + 7, at + 11);
          if ((before.length === 4 || at === 0 ? /^0*$/.test(before) && (before.length === 4 || at <= 4) : false) || (/^0{4}$/.test(after) || (after.length < 4 && /^0*$/.test(after)))) res += 40;
        }
      }
      for (yy = 0; yy < size; yy++) (function (row) { line(function (n) { return mod[row][n]; }); })(yy);
      for (xx = 0; xx < size; xx++) (function (col) { line(function (n) { return mod[n][col]; }); })(xx);
      for (yy = 0; yy < size - 1; yy++) for (xx = 0; xx < size - 1; xx++) {
        color = mod[yy][xx];
        if (color === mod[yy][xx + 1] && color === mod[yy + 1][xx] && color === mod[yy + 1][xx + 1]) res += 3;
      }
      for (yy = 0; yy < size; yy++) for (xx = 0; xx < size; xx++) if (mod[yy][xx]) dark++;
      run = Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1;
      return res + Math.max(0, run) * 10;
    }
    var best = 0, bestP = Infinity;
    for (i = 0; i < 8; i++) {
      applyMask(i); drawFormat(i);
      var pn = penalty();
      if (pn < bestP) { bestP = pn; best = i; }
      applyMask(i);
    }
    applyMask(best); drawFormat(best);
    return { size: size, version: ver, ecl: ecl, mask: best, get: function (px, py) { return mod[py][px]; } };
  }

  function svg(text, opt) {
    opt = opt || {};
    var q = encode(text, opt.ecl), m = opt.margin == null ? 3 : opt.margin, n = q.size + m * 2, d = '', x, y, run;
    for (y = 0; y < q.size; y++) {
      for (x = 0; x < q.size; x++) {
        if (!q.get(x, y)) continue;
        run = 1;
        while (x + run < q.size && q.get(x + run, y)) run++;
        d += 'M' + (x + m) + ' ' + (y + m) + 'h' + run + 'v1h-' + run + 'z';
        x += run - 1;
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="QR 코드">'
      + '<rect width="' + n + '" height="' + n + '" fill="' + (opt.light || '#ffffff') + '"/>'
      + '<path d="' + d + '" fill="' + (opt.dark || '#111111') + '"/></svg>';
  }

  var api = { matrix: encode, svg: svg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.WWQR = api;
})(typeof window !== 'undefined' ? window : globalThis);
