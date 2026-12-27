/* More simulations: chemistry, biology, mathematics. Each is original work for Venus. */
(function (G) {
'use strict';
const A = G.addSim, C = 'Chemistry', B = 'Biology', N = 'Numbers and algebra', F = 'Graphs and geometry', D = 'Chance and data', STILL = 'still = true\nfunction start() end\nfunction step() end\n';

/* ---------- chemistry ---------- */
const TINT = `local function tint(p) local l = {{220, 50, 40}, {240, 130, 40}, {245, 205, 60}, {120, 185, 70}, {40, 140, 130}, {50, 90, 180}, {90, 50, 150}}; local q = math.max(0, math.min(5.999, (p - 1) / 12 * 6)); local i = math.floor(q); local f = q - i; local a, b = l[i + 1], l[i + 2]; return a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f end\n`;
A('ph', 'The pH scale', C, 'One step of pH means ten times more, or less, acid.', [['p', 'pH', 4, 0, 14, 0.1, '', 1, 1], ['w', 'Water added', 1, 1, 4, 1, '', 0, 1, ['No water added', 'Diluted 10 times', 'Diluted 100 times', 'Diluted 1000 times']]], STILL + TINT + `
function draw()
  local k = 10 ^ (V.w - 1); local x = (10 ^ -V.p - 10 ^ (V.p - 14)) / k; local h = (x + math.sqrt(x * x + 4e-14)) / 2; if x < 0 then h = 1e-14 / ((-x + math.sqrt(x * x + 4e-14)) / 2) end; local p = -math.log10(h)
  for i = 0, 55 do color(tint(i / 4)); box(20 + i * 5, 34, 6.4, 16) end; for i = 0, 14, 2 do color(INK); text(i, 20 + i * 20, 52, 9, 'c') end; color(INK); poly({20 + p * 20, 33, 15 + p * 20, 23, 25 + p * 20, 23}); text('pH ' .. show(p), math.max(24, math.min(290, 20 + p * 20)), 6, 12, 'c', 'b')
  color(tint(p)); box(24, 92, 62, 66); color(90, 100, 110); pen('medium'); line(24, 76, 24, 158); line(86, 76, 86, 158); line(24, 158, 86, 158); pen('thin'); color(INK); text(p < 6.95 and 'Acidic' or p > 7.05 and 'Alkaline' or 'Neutral', 100, 78, 14, 'l', 'b')
  local function row(y, n, v, c) color(INK); text(n, 100, y, 9); color(PALE); box(140, y + 2, 120, 8); color(c); box(140, y + 2, 120 * math.max(0, math.min(1, (14 + v) / 14)), 8); color(INK); text('10^' .. show(v), 266, y, 9) end
  row(106, 'H⁺', -p, RED); row(122, 'OH⁻', p - 14, BLUE); text('mol/L, each tenth of a bar is about 1.4 steps', 100, 142, 9)
end`);
A('acids', 'Strong and weak acids', C, 'Every molecule of a strong acid splits. Only a few of a weak acid do.', [['k', 'Kind', 1, 1, 4, 1, '', 0, 1, ['Strong acid', 'Weak acid', 'Weak base', 'Strong base']], ['c', 'Amount', 3, 1, 4, 1, '', 0, 1, ['0.001 mol/L', '0.01 mol/L', '0.1 mol/L', '1 mol/L']]], STILL + TINT + `
function draw()
  local c = 10 ^ (V.c - 4); local K = 1.8e-5; local weak = V.k == 2 or V.k == 3; local ion = weak and (-K + math.sqrt(K * K + 4 * K * c)) / 2 or c; local p = V.k <= 2 and -math.log10(ion) or 14 + math.log10(ion); local part = ion / c
  local r, g, b = tint(p); color(r + (255 - r) * 0.65, g + (255 - g) * 0.65, b + (255 - b) * 0.65); box(14, 24, 160, 134); color(90, 100, 110); pen('medium'); line(14, 14, 14, 158); line(174, 14, 174, 158); line(14, 158, 174, 158); pen('thin')
  local n = 4 + V.c * 4; local split = math.max(weak and 1 or 0, math.floor(part * n + 0.5)); for i = 1, n do local x, y = 26 + (i * 61.8) % 128, 36 + (i * 38.2 + i * i * 7) % 108
    if i <= split then color(RED); disc(x, y, 4); color(BLUE); disc(x + 17, y + 5, 6); color(WHITE); text(V.k <= 2 and '+' or '−', x, y - 6, 9, 'c', 'b'); text(V.k <= 2 and '−' or '+', x + 17, y - 1, 9, 'c', 'b') else color(BLUE); disc(x, y, 6); color(RED); disc(x + 8, y, 4) end end
  color(INK); text('pH ' .. show(p, 2), 188, 18, 16, 'l', 'b'); text(show(part * 100, part < 0.1 and 2 or 0) .. '% split into ions', 188, 44, 10); text(V.k <= 2 and 'HA ' .. (weak and '⇌' or '→') .. ' H⁺ + A⁻' or 'B + H₂O ' .. (weak and '⇌' or '→') .. ' BH⁺ + OH⁻', 188, 66, 10); text('Joined: not split', 188, 96, 9); text('Apart: ions', 188, 108, 9); text('Weak: K = 1.8 × 10⁻⁵', 188, 126, 9)
end`);
A('molar', 'Making a solution', C, 'Concentration is the amount dissolved divided by the volume.', [['n', 'Amount', 0.4, 0, 1, 0.05, 'mol', 2, 1], ['v', 'Volume', 0.5, 0.2, 1, 0.05, 'L', 2, 1], ['s', 'Solid', 1, 1, 3, 1, '', 0, 1, ['Copper sulfate', 'Cobalt nitrate', 'Potassium dichromate']]], STILL + `
local most, tone = {1.3, 5.6, 0.4}, {{40, 120, 210}, {215, 50, 80}, {240, 130, 20}}
function draw()
  local c = math.min(V.n / V.v, most[V.s]); local extra = V.n - c * V.v; local q = math.min(1, (c / most[V.s]) ^ 0.6); local t = tone[V.s]; local h = V.v * 120; color(235 + (t[1] - 235) * q, 244 + (t[2] - 244) * q, 252 + (t[3] - 252) * q); box(30, 154 - h, 110, h); color(90, 100, 110); pen('medium'); line(30, 20, 30, 154); line(140, 20, 140, 154); line(30, 154, 140, 154); pen('thin')
  for i = 1, 5 do local y = 154 - i * 24; line(134, y, 140, y); text(show(i / 5), 145, y - 7, 9) end; if extra > 1e-6 then color(t[1] * 0.8, t[2] * 0.8, t[3] * 0.8); local w = math.min(50, 14 + extra * 90); poly({85 - w, 153, 85, 153 - w / 3, 85 + w, 153}) end
  color(INK); text(show(c, 2) .. ' mol/L', 176, 18, 16, 'l', 'b'); text('= ' .. show(c * V.v, 2) .. ' mol ÷ ' .. show(V.v, 2) .. ' L', 176, 42, 10); text(extra > 1e-6 and 'Full: ' .. show(extra, 2) .. ' mol stays solid' or 'All of it has dissolved', 176, 66, 10); text('The most that dissolves', 176, 92, 9); text('is about ' .. show(most[V.s]) .. ' mol/L', 176, 103, 9)
end`);
A('absorb', 'Light through a solution', C, 'A stronger solution, or a longer path, absorbs more light.', [['c', 'Strength', 40, 0, 100, 5, '%', 0, 1], ['l', 'Path', 1, 0.5, 2, 0.1, 'cm', 1, 1], ['w', 'Light', 520, 400, 700, 10, 'nm', 0, 1]], STILL + `
function draw()
  local k = math.exp(-((V.w - 520) / 60) ^ 2); local a = 2 * k * V.c / 100 * V.l; local t = 10 ^ -a; local w = V.l * 60; local r, g, b = light(V.w); local q = V.c / 100; color(252 - 20 * q, 244 - 150 * q, 246 - 120 * q); box(110, 30, w, 76); color(90, 100, 110); frame(110, 30, w, 76)
  color(r, g, b); box(30, 60, 80, 16); for i = 0, 19 do local v = 10 ^ (-a * i / 20); color(252 + (r - 252) * v, 220 + (g - 220) * v, 226 + (b - 226) * v); box(110 + w * i / 20, 60, w / 20 + 0.5, 16) end; color(255 + (r - 255) * t, 255 + (g - 255) * t, 255 + (b - 255) * t); box(110 + w, 60, 262 - 110 - w, 16); color(60, 70, 80); box(8, 54, 24, 28); box(262, 54, 24, 28)
  color(INK); text('Gets through ' .. show(t * 100, 0) .. '%', 8, 6, 12, 'l', 'b'); text('Absorbance ' .. show(a, 2), 310, 6, 12, 'r', 'b'); text('lamp', 20, 84, 9, 'c'); text('sensor', 274, 84, 9, 'c'); text('Absorbance = constant × strength × path', 159, 120, 10, 'c'); text('This red solution absorbs green light (520 nm) best', 159, 136, 9, 'c')
end`);
A('balance', 'Balance an equation', C, 'Choose the numbers so that every atom is accounted for.', [['r', 'Reaction', 1, 1, 4, 1, '', 0, 1, ['Make water', 'Make ammonia', 'Rusting', 'Make HCl']], ['a', 'First', 1, 1, 6, 1, '', 0, 1], ['b', 'Second', 1, 1, 6, 1, '', 0, 1], ['c', 'Third', 1, 1, 6, 1, '', 0, 1]], STILL + `
local R = {{'H₂', 'O₂', 'H₂O', {{'H', 2, 0, 2}, {'O', 0, 2, 1}}, 2, 1, 2}, {'N₂', 'H₂', 'NH₃', {{'N', 2, 0, 1}, {'H', 0, 2, 3}}, 1, 3, 2}, {'Fe', 'O₂', 'Fe₂O₃', {{'Fe', 1, 0, 2}, {'O', 0, 2, 3}}, 4, 3, 2}, {'H₂', 'Cl₂', 'HCl', {{'H', 2, 0, 1}, {'Cl', 0, 2, 1}}, 1, 1, 2}}
function draw()
  local q = R[V.r]; local function n(v) return v == 1 and '' or v .. ' ' end; color(INK); text(n(V.a) .. q[1] .. '  +  ' .. n(V.b) .. q[2] .. '  →  ' .. n(V.c) .. q[3], 159, 12, 16, 'c', 'b'); local all = true
  color(GREY); text('before', 110, 46, 9, 'c'); text('after', 208, 46, 9, 'c'); for i, e in ipairs(q[4]) do local l, r = V.a * e[2] + V.b * e[3], V.c * e[4]; local y = 62 + (i - 1) * 34; all = all and l == r; color(INK); text(e[1], 159, y, 14, 'c', 'b'); color(l == r and GREEN or RED); for k = 1, math.min(l, 12) do disc(140 - k * 10, y + 9, 4) end; for k = 1, math.min(r, 12) do disc(178 + k * 10, y + 9, 4) end; text(l, 14, y + 2, 11, 'r'); text(r, 306, y + 2, 11) end
  local least = all and V.a == q[5]; color(all and GREEN or INK); text(least and 'Balanced' or all and 'Balanced, but smaller numbers work too' or 'Not balanced yet', 159, 142, 13, 'c', 'b')
end`);
A('left', 'Used up and left over', C, 'The reaction stops when one of the starting substances runs out.', [['h', 'Hydrogen', 5, 0, 8, 1, '', 0, 1], ['o', 'Oxygen', 2, 0, 6, 1, '', 0, 1]], STILL + `
local function pair(x, y, col, r) color(col); disc(x, y, r); disc(x + r * 1.6, y, r); color(GREY); ring(x, y, r); ring(x + r * 1.6, y, r) end
function draw()
  local made = math.min(math.floor(V.h / 2), V.o); local h, o = V.h - 2 * made, V.o - made; color(INK); text('2 H₂ + O₂ → 2 H₂O', 159, 4, 13, 'c', 'b'); color(GREY); text('Before', 60, 26, 10, 'c'); text('After', 230, 26, 10, 'c'); arrow(124, 90, 146, 90)
  for i = 0, V.h - 1 do pair(14 + i % 4 * 25, 50 + math.floor(i / 4) * 18, PALE, 5) end; for i = 0, V.o - 1 do pair(18 + i % 3 * 34, 98 + math.floor(i / 3) * 24, RED, 8) end
  for i = 0, 2 * made - 1 do local x, y = 172 + i % 5 * 29, 52 + math.floor(i / 5) * 24; color(RED); disc(x, y, 7); color(PALE); disc(x - 7, y + 5, 4.5); disc(x + 7, y + 5, 4.5); color(GREY); ring(x - 7, y + 5, 4.5); ring(x + 7, y + 5, 4.5) end; for i = 0, h - 1 do pair(166 + i % 6 * 24, 106 + math.floor(i / 6) * 14, PALE, 5) end; for i = 0, o - 1 do pair(170 + i % 4 * 34, 134 + math.floor(i / 4) * 16, RED, 7) end
  color(INK); text('Water: ' .. 2 * made .. '   Left: ' .. h .. ' H₂, ' .. o .. ' O₂', 310, 156, 10, 'r', 'b')
end`);
A('shape', 'Shapes of molecules', C, 'Pairs of electrons push each other as far apart as they can.', [['b', 'Bonds', 4, 1, 6, 1, '', 0, 1], ['l', 'Lone pairs', 0, 0, 3, 1, '', 0, 1], ['t', 'Turn', 20, 0, 360, 5, '°', 0, 1]], `
function start() s = 0 end
function step(dt) s = s + dt * 0.8 end
local T, H = 0.9428, 0.866
local P = {{{0, 1, 0}}, {{0, 1, 0}, {0, -1, 0}}, {{0, 1, 0}, {H, -0.5, 0}, {-H, -0.5, 0}}, {{0, 1, 0}, {T, -0.333, 0}, {-T / 2, -0.333, 0.8165}, {-T / 2, -0.333, -0.8165}}, {{1, 0, 0}, {-0.5, 0, H}, {-0.5, 0, -H}, {0, 1, 0}, {0, -1, 0}}, {{0, 1, 0}, {0, -1, 0}, {1, 0, 0}, {-1, 0, 0}, {0, 0, 1}, {0, 0, -1}}}
local name = {{[0] = 'Linear', 'Linear', 'Linear', 'Linear'}, {[0] = 'Linear', 'Bent', 'Bent', 'Linear'}, {[0] = 'Trigonal planar', 'Trigonal pyramid', 'T-shaped', 'T-shaped'}, {[0] = 'Tetrahedral', 'Seesaw', 'Square planar'}, {[0] = 'Trigonal bipyramid', 'Square pyramid'}, {[0] = 'Octahedral'}}
local like = {['40'] = 'CH₄', ['31'] = 'NH₃', ['22'] = 'H₂O', ['20'] = 'CO₂', ['30'] = 'BF₃', ['50'] = 'PCl₅', ['60'] = 'SF₆', ['21'] = 'SO₂', ['41'] = 'SF₄', ['32'] = 'ClF₃', ['42'] = 'XeF₄', ['51'] = 'BrF₅', ['23'] = 'XeF₂', ['13'] = 'HF', ['10'] = 'H₂'}
function draw()
  local l = math.min(V.l, 6 - V.b); local a, k = math.rad(V.t) + s, math.rad(18); local q = {{0, 0, 0, 0}}
  for i, p in ipairs(P[V.b + l]) do local x, z = p[1] * math.cos(a) + p[3] * math.sin(a), -p[1] * math.sin(a) + p[3] * math.cos(a); q[#q + 1] = {x, p[2] * math.cos(k) - z * math.sin(k), p[2] * math.sin(k) + z * math.cos(k), i <= l and 2 or 1} end
  table.sort(q, function(m, n) return m[3] < n[3] end)
  for _, p in ipairs(q) do local x, y = 106 + p[1] * 56, 84 - p[2] * 56; local z = 1 + p[3] * 0.18; if p[4] == 0 then color(80, 90, 100); disc(106, 84, 17) else if p[4] == 1 then color(150, 156, 162); pen('thick'); line(106 + p[1] * 14, 84 - p[2] * 14, x, y); pen('thin'); color(BLUE); disc(x, y, 12 * z) else color(255, 214, 120); disc(106 + p[1] * 30, 84 - p[2] * 30, 12 * z); color(INK); disc(103 + p[1] * 33, 84 - p[2] * 33, 1.7); disc(109 + p[1] * 33, 84 - p[2] * 33, 1.7) end end end
  color(INK); text(name[V.b][l] or '', 312, 10, 13, 'r', 'b'); local e = like[V.b .. '' .. l]; if e then text('like ' .. e, 312, 30, 11, 'r') end; if l < V.l then text('At most 6 pairs shown', 312, 60, 9, 'r') end; text('Yellow: a lone pair', 312, 146, 9, 'r')
end`);
A('polar', 'Polar molecules', C, 'Uneven sharing of electrons gives a molecule two ends.', [['o', 'Outer pull', 2.2, 1, 4, 0.1, '', 1, 1], ['c', 'Centre pull', 3.4, 1, 4, 0.1, '', 1, 1], ['a', 'Angle', 105, 90, 180, 5, '°', 0, 1]], STILL + `
function draw()
  local d = V.c - V.o; local h = math.rad(V.a / 2); local x, y = 70 * math.sin(h), 70 * math.cos(h); local function shade(v) local s = math.max(-1, math.min(1, v / 1.6)); if s > 0 then return 235, 235 - 150 * s, 235 - 160 * s end; return 235 + 170 * s, 235 + 100 * s, 235 end
  color(150, 156, 162); pen('thick'); line(130, 60, 130 - x, 60 + y); line(130, 60, 130 + x, 60 + y); pen('thin'); color(shade(-d)); disc(130 - x, 60 + y, 16); disc(130 + x, 60 + y, 16); color(shade(2 * d)); disc(130, 60, 20); color(GREY); ring(130, 60, 20); ring(130 - x, 60 + y, 16); ring(130 + x, 60 + y, 16)
  color(INK); local function sign(v) return math.abs(v) < 0.05 and '' or v > 0 and 'δ−' or 'δ+' end; text(sign(d), 130, 53, 11, 'c', 'b'); text(sign(-d), 130 - x, 53 + y, 11, 'c', 'b'); text(sign(-d), 130 + x, 53 + y, 11, 'c', 'b'); local m = 2 * d * math.cos(h)
  if math.abs(m) > 0.08 then color(PURPLE); pen('medium'); local n = m * 14; arrow(268, 84 + n, 268, 84 - n); pen('thin'); color(INK); text('whole', 268, 134, 9, 'c'); text('molecule', 268, 145, 9, 'c') end; color(INK); text(math.abs(d) < 0.05 and 'Even sharing: not polar' or math.abs(m) <= 0.08 and 'Polar bonds that cancel: not polar' or 'Polar molecule', 8, 4, 12, 'l', 'b'); text('Red end is negative, blue end is positive', 8, 154, 9)
end`);

/* ---------- biology ---------- */
A('select', 'Natural selection', B, 'Birds eat the beetles they can see. The hidden ones leave more young.', [['g', 'Ground', 1, 1, 2, 1, '', 0, 1, ['Ground: green', 'Ground: brown']], ['b', 'Birds', 60, 0, 100, 10, '%', 0, 1], ['m', 'Mutation', 2, 0, 20, 1, '%', 0, 1]], `
local function new(k) return {x = 8 + math.random() * 184, y = 24 + math.random() * 118, k = k, a = math.random() * 6.3} end
function start() bugs, year, w, log = {}, 0, 0, {}; for i = 1, 40 do bugs[i] = new(i <= 30 and 1 or 2) end; count() end
function count() local n = 0; for _, b in ipairs(bugs) do if b.k == 1 then n = n + 1 end end; log[#log + 1] = {year, 100 * n / math.max(1, #bugs)} end
function step(dt)
  for _, b in ipairs(bugs) do b.x = math.max(8, math.min(192, b.x + 6 * math.cos(b.a + time) * dt)); b.y = math.max(24, math.min(142, b.y + 6 * math.sin(b.a + time * 1.3) * dt)) end; w = w + dt; if w < 0.8 then return end; w = 0; year = year + 1
  local live = {}; for _, b in ipairs(bugs) do if math.random() > V.b / 100 * (b.k == V.g and 0.25 or 0.8) then live[#live + 1] = b end end; if #live == 0 then bugs = {}; stop() return end
  bugs = {}; for i, b in ipairs(live) do bugs[i] = b end; while #bugs < 40 do local k = live[math.random(#live)].k; if math.random() < V.m / 100 then k = 3 - k end; bugs[#bugs + 1] = new(k) end; count(); if year >= 40 then stop() end
end
function draw()
  if V.g == 1 then color(150, 200, 120) else color(196, 160, 116) end; box(4, 18, 194, 132); for _, b in ipairs(bugs) do if b.k == 1 then color(110, 170, 80) else color(156, 112, 66) end; disc(b.x, b.y, 5); color(40, 50, 30); ring(b.x, b.y, 5); line(b.x, b.y - 5, b.x, b.y + 5) end
  color(INK); text('Generation ' .. year, 6, 2, 11, 'l', 'b'); text('Green beetles', 312, 2, 10, 'r'); local g = graph(236, 24, 76, 112, 0, 40, 0, 100); color(GREEN); pen('medium'); g.list(log); pen('thin'); color(GREY); text('100%', 233, 18, 9, 'r'); text('40', 312, 138, 9, 'r')
end`);
A('cell', 'Through a cell membrane', B, 'Particles cross only through open channels, and spread out evenly over time.', [['o', 'Outside', 30, 0, 60, 5, ''], ['i', 'Inside', 5, 0, 60, 5, ''], ['c', 'Channels', 2, 0, 5, 1, '', 0, 1]], `
function start() ps = {}; for k = 1, V.o + V.i do local a = math.random() * 6.283; ps[k] = {x = 8 + math.random() * 196, y = k <= V.o and 12 + math.random() * 52 or 104 + math.random() * 52, a = math.cos(a) * 70, b = math.sin(a) * 70} end end
local function open(x) for k = 1, V.c do if math.abs(x - k * 212 / (V.c + 1)) < 7 then return true end end end
function step(dt)
  for _, p in ipairs(ps) do
    p.x = p.x + p.a * dt; if p.x < 6 then p.x = 6; p.a = math.abs(p.a) elseif p.x > 206 then p.x = 206; p.a = -math.abs(p.a) end; local y = p.y + p.b * dt; if y < 8 then y = 8; p.b = math.abs(p.b) elseif y > 162 then y = 162; p.b = -math.abs(p.b) end
    if y > 72 and y < 96 then if open(p.x) then p.a = p.a * 0.9 elseif p.y <= 72 or p.y >= 96 then p.b = -p.b; y = p.y else p.x = p.x - p.a * dt; p.a = -p.a end end; p.y = y; if math.abs(p.a) < 20 and (p.y < 70 or p.y > 98) then p.a = (math.random() - 0.5) * 120 end
  end
end
function draw()
  color(226, 240, 250); box(2, 4, 208, 72); color(252, 238, 214); box(2, 92, 208, 74); for x = 5, 208, 7 do if not open(x) then color(230, 170, 90); disc(x, 76, 3); disc(x, 92, 3); line(x, 78, x, 90) end end; for k = 1, V.c do local x = k * 212 / (V.c + 1); color(GREEN); box(x - 11, 72, 4, 24); box(x + 7, 72, 4, 24) end
  local a, b = 0, 0; for _, p in ipairs(ps) do color(PURPLE); disc(p.x, p.y, 3); if p.y < 84 then a = a + 1 else b = b + 1 end end; color(INK); text('Outside', 222, 20, 10); text(a, 222, 32, 18, 'l', 'b'); text('Inside', 222, 104, 10); text(b, 222, 116, 18, 'l', 'b'); text(V.c == 0 and 'Closed: nothing crosses' or '', 222, 74, 9)
end`);
A('nerve', 'Nerve signal', B, 'A nerve fires completely or not at all.', [['s', 'Stimulus', 20, 0, 40, 1, 'mV', 0, 0]], `
function start() log = {}; for i = 0, 40 do log[i + 1] = {i / 20, -70} end end
local function wave(t)
  if t < 0 then return -70 end; if V.s < 15 then return -70 + V.s * math.exp(-((t - 0.4) / 0.35) ^ 2) end
  if t < 0.5 then return -70 + 15 * t / 0.5 elseif t < 0.9 then return -55 + 95 * (1 - math.cos((t - 0.5) / 0.4 * math.pi)) / 2 elseif t < 1.7 then return 40 - 120 * (1 - math.cos((t - 0.9) / 0.8 * math.pi)) / 2 elseif t < 3.5 then return -80 + 10 * (t - 1.7) / 1.8 end; return -70
end
function step(dt) if time > 6 then stop() end end
function draw()
  local at = time - 1; color(250, 226, 200); box(6, 14, 306, 26); color(200, 140, 90); line(6, 14, 312, 14); line(6, 40, 312, 40); if at > 0.4 and V.s >= 15 then local x = 6 + (at - 0.4) * 110; if x < 320 then color(RED); box(math.max(6, x - 40), 15, math.min(312, x) - math.max(6, x - 40), 24.5) end end; for i = 0, 10 do color(GREY); text('+', 16 + i * 29, 0, 9, 'c'); text('+', 16 + i * 29, 41, 9, 'c') end
  local g = graph(50, 60, 262, 98, 0, 5, -90, 50); color(PALE); line(50, g.y(-55), 312, g.y(-55)); color(GREY); text('40 mV', 46, g.y(40) - 7, 9, 'r'); text('−55', 46, g.y(-55) - 7, 9, 'r'); text('−70', 46, g.y(-70) - 3, 9, 'r'); local l = {}; for t = 0, math.min(time, 6) - 1, 0.03 do l[#l + 1] = {t, wave(t)} end; color(RED); pen('medium'); g.list(l); pen('thin'); color(INK); text(V.s < 15 and 'Too weak: it needs 15 mV to reach −55' or 'Strong enough: it fires', 310, 62, 10, 'r', 'b'); text('5 ms', 312, 104, 9, 'r')
end`);
A('gene', 'From gene to protein', B, 'DNA is copied into RNA. Each three letters then name one amino acid.', [['g', 'Gene', 1, 1, 3, 1, '', 0, 0], ['m', 'Change letter', 0, 0, 15, 1, '']], `
local G = {'TACCGAAAGTTCACCATT', 'TACGGTCTTTGAAGGATC', 'TACTTTCCACGAGTGACT'}
local pairs2, amino = {A = 'U', T = 'A', C = 'G', G = 'C'}, {}
local order = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG'
do local n, l = 0, 'UCAG'; for a = 1, 4 do for b = 1, 4 do for c = 1, 4 do n = n + 1; amino[l:sub(a, a) .. l:sub(b, b) .. l:sub(c, c)] = order:sub(n, n) end end end end
local full = {F = 'Phe', L = 'Leu', S = 'Ser', Y = 'Tyr', C = 'Cys', W = 'Trp', P = 'Pro', H = 'His', Q = 'Gln', R = 'Arg', I = 'Ile', M = 'Met', T = 'Thr', N = 'Asn', K = 'Lys', V = 'Val', A = 'Ala', D = 'Asp', E = 'Glu', G = 'Gly', ['*'] = 'stop'}
local tone = {A = {214, 69, 65}, T = {40, 150, 80}, U = {40, 150, 80}, C = {0, 121, 193}, G = {190, 140, 20}}
function start() n = 0; dna = G[V.g]; if V.m > 0 then local i = V.m + 3; local s = ('ACGT'):find(dna:sub(i, i)); s = s % 4 + 1; dna = dna:sub(1, i - 1) .. ('ACGT'):sub(s, s) .. dna:sub(i + 1) end end
function step(dt) n = n + dt * 5; if n > 28 then n = 28; stop() end end
local function row(s, y, many) for i = 1, math.min(#s, many) do local c = s:sub(i, i); color(tone[c]); box(12 + (i - 1) * 16.4, y, 14.5, 20); color(WHITE); text(c, 19 + (i - 1) * 16.4, y + 2, 11, 'c', 'b') end end
function draw()
  color(INK); text('DNA', 12, 2, 9); row(dna, 14, 18); if V.m > 0 then color(INK); frame(11 + (V.m + 2) * 16.4, 12, 16.5, 24) end; local rna = dna:gsub('.', pairs2); color(INK); text('RNA', 12, 46, 9); row(rna, 58, math.floor(n)); color(INK); text('Protein', 12, 92, 9)
  local done = false; for i = 1, 6 do if n >= 18 + i * 1.5 and not done then local a = amino[rna:sub(i * 3 - 2, i * 3)]; local x = 12 + (i - 1) * 49.2; if a == '*' then done = true; color(GREY) else color(PURPLE) end; if a ~= '*' then disc(x + 23, 122, 17) end; color(a == '*' and INK or WHITE); text(full[a], x + 23, 114, 11, 'c', 'b') end end
  color(INK); text(n >= 28 and 'Change one letter: the protein may change, stop early, or stay the same.' or '', 12, 150, 9)
end`);

/* ---------- numbers and algebra ---------- */
A('fractions', 'Compare fractions', N, 'Two fractions as parts of the same whole, and on one number line.', [['a', 'Top', 1, 0, 12, 1, '', 0, 1], ['b', 'Bottom', 2, 1, 12, 1, '', 0, 1], ['c', 'Top', 2, 0, 12, 1, '', 0, 1], ['d', 'Bottom', 4, 1, 12, 1, '', 0, 1]], STILL + `
local function gcd(a, b) while b > 0 do a, b = b, a % b end; return a end
function draw()
  local function bar(y, a, b, c) for k = 0, 1 do local w = 130; for i = 0, b - 1 do local x = 40 + k * 136 + i * w / b; if k * b + i < a then color(c) else color(240, 243, 246) end; box(x, y, w / b, 24); color(GREY); frame(x, y, w / b, 24) end; if a <= b and V.a <= V.b and V.c <= V.d then break end end; color(c); text(a, 20, y - 6, 13, 'c', 'b'); line(11, y + 12, 29, y + 12); text(b, 20, y + 13, 13, 'c', 'b') end
  bar(14, V.a, V.b, BLUE); bar(56, V.c, V.d, RED); local p, q = V.a / V.b, V.c / V.d; local top = math.max(1, math.ceil(math.max(p, q))); local function x(v) return 20 + v / top * 278 end; color(INK); line(20, 116, 298, 116); for i = 0, math.min(top, 12) do line(x(i), 111, x(i), 121); text(i, x(i), 122, 9, 'c') end; color(BLUE); disc(x(p), 113, 4); color(RED); disc(x(q), 119, 4)
  color(INK); local same = V.a * V.d == V.b * V.c; local function low(a, b) local g = gcd(a, b); return a / g .. '/' .. b / g end; text(V.a .. '/' .. V.b .. (same and ' = ' or p > q and ' > ' or ' < ') .. V.c .. '/' .. V.d, 159, 138, 16, 'c', 'b'); if gcd(V.a, V.b) > 1 then text('= ' .. low(V.a, V.b), 20, 142, 10) end; if gcd(V.c, V.d) > 1 then text('= ' .. low(V.c, V.d), 298, 142, 10, 'r') end
end`);
A('area', 'Multiply with areas', N, 'Split a multiplication into four easy rectangles.', [['a', 'Across', 14, 1, 40, 1, '', 0, 1], ['b', 'Down', 12, 1, 40, 1, '', 0, 1]], STILL + `
function draw()
  local a1, b1 = math.floor(V.a / 10) * 10, math.floor(V.b / 10) * 10; local a2, b2 = V.a - a1, V.b - b1; local s = math.min(190 / V.a, 128 / V.b); local x, y = 40, 24; local c = {{120, 180, 230}, {170, 215, 150}, {250, 205, 130}, {240, 160, 150}}
  local function part(px, py, w, h, col) if w == 0 or h == 0 then return end; color(col); box(x + px * s, y + py * s, w * s, h * s); color(WHITE); if s > 2.5 then for i = 1, w - 1 do line(x + (px + i) * s, y + py * s, x + (px + i) * s, y + (py + h) * s) end; for i = 1, h - 1 do line(x + px * s, y + (py + i) * s, x + (px + w) * s, y + (py + i) * s) end end; color(INK); if w * s > 18 and h * s > 13 then text(w * h, x + (px + w / 2) * s, y + (py + h / 2) * s - 8, 11, 'c', 'b') end end
  part(0, 0, a1, b1, c[1]); part(a1, 0, a2, b1, c[2]); part(0, b1, a1, b2, c[3]); part(a1, b1, a2, b2, c[4]); color(INK); if a1 > 0 then text(a1, x + a1 / 2 * s, 8, 10, 'c') end; if a2 > 0 then text(a2, x + (a1 + a2 / 2) * s, 8, 10, 'c') end; if b1 > 0 then text(b1, 36, y + b1 / 2 * s - 7, 10, 'r') end; if b2 > 0 then text(b2, 36, y + (b1 + b2 / 2) * s - 7, 10, 'r') end
  text(V.a .. ' × ' .. V.b, 312, 26, 13, 'r', 'b'); local n = 46; for _, p in ipairs({a1 * b1, a2 * b1, a1 * b2, a2 * b2}) do if p > 0 then text(p, 312, n, 11, 'r'); n = n + 15 end end; line(270, n + 1, 312, n + 1); text(V.a * V.b, 312, n + 4, 14, 'r', 'b')
end`);
A('jump', 'Jumps on a number line', N, 'Add or take away with positive and negative numbers.', [['a', 'Start', -3, -10, 10, 1, '', 0, 1], ['b', 'Jump', 5, -10, 10, 1, '', 0, 1]], STILL + `
function draw()
  local c = V.a + V.b; local function x(v) return 159 + v * 7.2 end; color(INK); arrow(159, 104, 312, 104); arrow(159, 104, 6, 104); for i = -20, 20 do line(x(i), i % 5 == 0 and 98 or 101, x(i), i % 5 == 0 and 110 or 107); if i % 5 == 0 then text(i < 0 and '−' .. -i or i, x(i), 112, 10, 'c') end end
  if V.b ~= 0 then color(V.b > 0 and GREEN or RED); pen('medium'); local p = {}; for i = 0, 20 do p[#p + 1] = x(V.a + V.b * i / 20); p[#p + 1] = 98 - 44 * math.sin(i * math.pi / 20) end; poly(p, true); arrow(p[#p - 3], p[#p - 2], p[#p - 1], p[#p]); pen('thin') end; color(BLUE); disc(x(V.a), 104, 5); color(PURPLE); disc(x(c), 104, 5)
  color(INK); local function n(v) return v < 0 and '−' .. -v or '' .. v end; text(n(V.a) .. (V.b < 0 and ' − ' .. -V.b or ' + ' .. V.b) .. ' = ' .. n(c), 159, 10, 18, 'c', 'b'); text('Distance between the two points: ' .. math.abs(V.b), 159, 140, 10, 'c')
end`);
A('scales', 'Solve on a balance', N, 'Whatever you do to one side, do to the other.', [['a', 'Bags', 2, 1, 5, 1, '', 0, 1], ['b', 'Loose', 3, 0, 9, 1, '', 0, 1], ['c', 'Right', 11, 0, 20, 1, '', 0, 1], ['x', 'In a bag', 2, 0, 10, 1, '', 0, 1]], STILL + `
function draw()
  local l = V.a * V.x + V.b; local q = math.max(-0.16, math.min(0.16, (V.c - l) * 0.03)); local dx, dy = 86 * math.cos(q), 86 * math.sin(q); color(110, 120, 130); poly({159, 40, 150, 150, 168, 150}); pen('thick'); line(159 - dx, 44 - dy, 159 + dx, 44 + dy); pen('thin')
  local function pan(x, y) color(110, 120, 130); line(x, y, x - 52, y + 62); line(x, y, x + 52, y + 62); box(x - 56, y + 62, 112, 4) end; pan(159 - dx, 44 - dy); pan(159 + dx, 44 + dy); local y1, y2 = 106 - dy, 106 + dy; for i = 1, V.a do color(ORANGE); box(159 - dx - 52 + (i - 1) % 3 * 19, y1 - 16 - math.floor((i - 1) / 3) * 18, 17, 16); color(WHITE); text('x', 159 - dx - 43.5 + (i - 1) % 3 * 19, y1 - 17 - math.floor((i - 1) / 3) * 18, 10, 'c', 'b') end
  color(BLUE); for i = 1, V.b do disc(159 - dx + 14 + (i - 1) % 4 * 10, y1 - 5 - math.floor((i - 1) / 4) * 10, 4.4) end; for i = 1, V.c do disc(159 + dx - 42 + (i - 1) % 9 * 10.4, y2 - 5 - math.floor((i - 1) / 9) * 10, 4.4) end
  color(INK); text((V.a == 1 and '' or V.a) .. 'x' .. (V.b > 0 and ' + ' .. V.b or '') .. ' = ' .. V.c, 159, 2, 15, 'c', 'b'); local s = (V.c - V.b) / V.a; text(l == V.c and 'Balanced: x = ' .. V.x or l > V.c and 'Left side is heavier' or 'Right side is heavier', 159, 154, 11, 'c', 'b')
end`);
A('ratio', 'Ratio', N, 'Keep the same ratio and the mixture keeps the same colour.', [['a', 'Red', 2, 0, 9, 1, '', 0, 1], ['b', 'White', 3, 0, 9, 1, '', 0, 1], ['k', 'Batches', 2, 1, 6, 1, '', 0, 1]], STILL + `
function draw()
  local a, b = V.a * V.k, V.b * V.k; for i = 0, a - 1 do color(RED); box(10 + i % 14 * 14, 12 + math.floor(i / 14) * 14, 11, 11) end; for i = 0, b - 1 do color(WHITE); box(10 + i % 14 * 14, 78 + math.floor(i / 14) * 14, 11, 11); color(GREY); frame(10 + i % 14 * 14, 78 + math.floor(i / 14) * 14, 11, 11) end
  local f = a + b > 0 and a / (a + b) or 0; color(255 - 41 * f, 255 - 186 * f, 255 - 190 * f); box(222, 14, 86, 56); color(GREY); frame(222, 14, 86, 56); color(INK); local function g(x, y) while y > 0 do x, y = y, x % y end; return math.max(1, x) end; local h = g(V.a, V.b); text(a .. ' : ' .. b, 265, 76, 16, 'c', 'b'); if h * V.k > 1 and a + b > 0 then text('= ' .. V.a / h .. ' : ' .. V.b / h, 265, 98, 12, 'c') end; if V.a > 0 then text('White for 1 red: ' .. show(V.b / V.a, 2), 265, 122, 9, 'c') end; text(show(f * 100, 0) .. '% red', 265, 136, 10, 'c')
end`);
A('machine', 'Function machine', N, 'Put a number in, follow the two steps, and see the pattern on a graph.', [['x', 'In', 2, -5, 5, 1, '', 0, 1], ['a', 'Times', 2, -3, 3, 1, '', 0, 1], ['b', 'Add', 1, -5, 5, 1, '', 0, 1]], STILL + `
function draw()
  local function n(v) return v < 0 and '−' .. -v or '' .. v end; local y = V.a * V.x + V.b; local function part(x, s, c, w) color(c); box(x, 24, w, 32); color(WHITE); text(s, x + w / 2, 31, 14, 'c', 'b') end; part(6, n(V.x), BLUE, 32); part(56, '× ' .. n(V.a), {90, 100, 110}, 44); part(118, (V.b < 0 and '− ' .. -V.b or '+ ' .. V.b), {90, 100, 110}, 44); color(INK); arrow(39, 40, 54, 40); arrow(101, 40, 116, 40); arrow(162, 40, 176, 40); text(n(V.x * V.a), 109, 58, 9, 'c'); text(n(y), 188, 58, 14, 'c', 'b'); color(PURPLE); disc(188, 40, 10)
  color(INK); text('in', 30, 84, 9, 'c'); text('out', 30, 112, 9, 'c'); for i = -3, 3 do text(n(i), 78 + i * 18 + 26, 82, 10, 'c'); text(n(V.a * i + V.b), 78 + i * 18 + 26, 110, 10, 'c', 'b') end; line(20, 103, 172, 103); text('out = ' .. n(V.a) .. ' × in ' .. (V.b < 0 and '− ' .. -V.b or '+ ' .. V.b), 96, 140, 11, 'c')
  local g = graph(208, 8, 104, 156, -5, 5, -20, 20); color(PALE); g.curve(function(v) return V.a * v + V.b end, 10); color(BLUE); for i = -5, 5 do disc(g.x(i), g.y(V.a * i + V.b), 1.8) end; color(PURPLE); disc(g.x(V.x), g.y(y), 4)
end`);
A('tens', 'Make ten', N, 'Fill a ten first, then count what is left.', [['a', 'First', 8, 0, 10, 1, '', 0, 1], ['b', 'Second', 5, 0, 10, 1, '', 0, 1]], STILL + `
function draw()
  for f = 0, 1 do for i = 0, 9 do local x, y = 14 + f * 150 + i % 5 * 27, 24 + math.floor(i / 5) * 27; color(248, 250, 252); box(x, y, 27, 27); color(GREY); frame(x, y, 27, 27); local n = f * 10 + i + 1; if n <= V.a then color(BLUE); disc(x + 13.5, y + 13.5, 10) elseif n <= V.a + V.b then color(ORANGE); disc(x + 13.5, y + 13.5, 10) end end end
  color(INK); text(V.a .. ' + ' .. V.b .. ' = ' .. V.a + V.b, 159, 94, 20, 'c', 'b'); if V.a < 10 and V.a + V.b > 10 then local n = 10 - V.a; text('Move ' .. n .. ' to make ten: 10 + ' .. V.b - n .. ' = ' .. V.a + V.b, 159, 128, 12, 'c') end
end`);

/* ---------- graphs and geometry ---------- */
const GRID = `local function paper(x0, x1, y0, y1) color(234, 238, 242); local w = 214; for v = x0, x1 do local x = 4 + (v - x0) / (x1 - x0) * w; line(x, 4, x, 166) end; for v = y0, y1 do local y = 166 - (v - y0) / (y1 - y0) * 162; line(4, y, 218, y) end; return graph(4, 4, w, 162, x0, x1, y0, y1) end\nlocal function n(v, p) return show(v, p or (v == math.floor(v) and 0 or 2)) end\n`;
A('line', 'Straight lines', F, 'Drag the two points. The slope and the crossing point follow.', [['x1', 'x₁', -4, -8, 8, 1, '', 0, 1], ['y1', 'y₁', -1, -6, 6, 1, '', 0, 1], ['x2', 'x₂', 4, -8, 8, 1, '', 0, 1], ['y2', 'y₂', 3, -6, 6, 1, '', 0, 1]], STILL + GRID + `
local g
function handles() return {{g.x(V.x1), g.y(V.y1)}, {g.x(V.x2), g.y(V.y2)}} end
function dragged(i, x, y) put('x' .. i, (x - 4) / 214 * 16 - 8); put('y' .. i, (166 - y) / 162 * 12 - 6) end
function draw()
  g = paper(-8, 8, -6, 6); local dx, dy = V.x2 - V.x1, V.y2 - V.y1; color(BLUE); pen('medium'); if dx == 0 then if dy ~= 0 then line(g.x(V.x1), 4, g.x(V.x1), 166) end else g.curve(function(x) return V.y1 + dy / dx * (x - V.x1) end, 400) end; pen('thin'); color(GREEN); line(g.x(V.x1), g.y(V.y1), g.x(V.x2), g.y(V.y1)); color(ORANGE); line(g.x(V.x2), g.y(V.y1), g.x(V.x2), g.y(V.y2)); color(RED); disc(g.x(V.x1), g.y(V.y1), 5); disc(g.x(V.x2), g.y(V.y2), 5)
  color(GREEN); text('across ' .. n(dx), 226, 10, 10); color(ORANGE); text('up ' .. n(dy), 226, 24, 10); color(INK); text('Slope', 226, 46, 10); text(dx == 0 and 'none' or n(dy / dx), 226, 58, 15, 'l', 'b'); if dx ~= 0 then local c = V.y1 - dy / dx * V.x1; text('Crosses y at', 226, 86, 10); text(n(c), 226, 98, 15, 'l', 'b'); text('y = ' .. n(dy / dx) .. 'x ' .. (c < 0 and '− ' or '+ ') .. n(math.abs(c)), 226, 128, 10, 'l', 'b') end
end`);
A('parabola', 'Parabolas', F, 'See what each number in y = ax² + bx + c does.', [['a', 'a', 0.5, -2, 2, 0.1, '', 1, 1], ['b', 'b', -1, -6, 6, 0.5, '', 1, 1], ['c', 'c', -4, -8, 8, 0.5, '', 1, 1]], STILL + GRID + `
function draw()
  local g = paper(-8, 8, -9, 9); color(BLUE); pen('medium'); g.curve(function(x) return V.a * x * x + V.b * x + V.c end, 400); pen('thin'); color(INK); text('a', 226, 8, 9); if math.abs(V.a) < 0.05 then text('A straight line', 226, 8, 10) return end
  local h = -V.b / 2 / V.a; local k = V.c - V.b ^ 2 / 4 / V.a; local d = V.b ^ 2 - 4 * V.a * V.c; if math.abs(h) <= 8 and math.abs(k) <= 9 then color(PALE); line(g.x(h), 4, g.x(h), 166); color(PURPLE); disc(g.x(h), g.y(k), 4) end; color(RED); local r = {}; if d >= 0 then r = {h - math.sqrt(d) / 2 / math.abs(V.a), h + math.sqrt(d) / 2 / math.abs(V.a)}; for _, v in ipairs(r) do if math.abs(v) <= 8 then disc(g.x(v), g.y(0), 4) end end end
  color(255, 255, 255); box(222, 4, 96, 20); color(PURPLE); text(V.a > 0 and 'Lowest point' or 'Highest point', 226, 8, 10); text('(' .. show(h, 2) .. ', ' .. show(k, 2) .. ')', 226, 21, 10, 'l', 'b'); color(RED); text('Crosses y = 0', 226, 48, 10); text(d < -1e-9 and 'nowhere' or d < 1e-9 and 'x = ' .. show(r[1], 2) or 'x = ' .. show(r[1], 2), 226, 61, 10, 'l', 'b'); if d > 1e-9 then text('x = ' .. show(r[2], 2), 226, 74, 10, 'l', 'b') end; color(INK); text('b² − 4ac', 226, 100, 10); text(show(d, 2), 226, 113, 10, 'l', 'b')
end`);
A('circle', 'Unit circle', F, 'Sine and cosine are the height and width of a point on a circle.', [['a', 'Angle', 35, -360, 360, 5, '°', 0, 1], ['f', 'Graph', 1, 1, 3, 1, '', 0, 1, ['Graph: sine', 'Graph: cosine', 'Graph: tangent']]], STILL + `
function handles() local a = math.rad(V.a); return {{74 + 56 * math.cos(a), 84 - 56 * math.sin(a)}} end
function dragged(_, x, y) local a = math.deg(math.atan2(84 - y, x - 74)); a = a + 360 * math.floor((V.a - a) / 360 + 0.5); put('a', a) end
function draw()
  local a = math.rad(V.a); local c, s = math.cos(a), math.sin(a); color(GREY); line(8, 84, 140, 84); line(74, 18, 74, 150); ring(74, 84, 56); local x, y = 74 + 56 * c, 84 - 56 * s; color(PALE); arc(74, 84, 14, 0, V.a); pen('medium'); color(GREEN); line(74, 84, x, 84); color(RED); line(x, 84, x, y); color(INK); line(74, 84, x, y); pen('thin'); color(PURPLE); disc(x, y, 5)
  local g = graph(156, 28, 154, 112, -360, 360, -2, 2); local f = ({math.sin, math.cos, math.tan})[V.f]; color(({RED, GREEN, BLUE})[V.f]); pen('medium'); g.curve(function(v) if V.f == 3 and math.abs(math.cos(math.rad(v))) < 0.05 then return 9 end; return f(math.rad(v)) end, 240); pen('thin'); local v = f(a); color(PURPLE); if math.abs(v) <= 2 then disc(g.x(V.a), g.y(v), 4) end
  color(RED); text('sin = ' .. show(s, 3), 156, 2, 11, 'l', 'b'); color(GREEN); text('cos = ' .. show(c, 3), 312, 2, 11, 'r', 'b'); color(BLUE); text('tan = ' .. (math.abs(c) < 1e-9 and 'none' or show(s / c, 3)), 156, 150, 11, 'l', 'b'); color(INK); text(show(V.a / 180, 2) .. ' π', 312, 150, 10, 'r')
end`);
A('slope', 'Slope and area', F, 'One curve, its gradient and the area under it, all at the same place.', [['f', 'Curve', 1, 1, 4, 1, '', 0, 1, ['y = x²/4 − 1', 'y = sin x', 'y = x³/12 − x', 'y = eˣ/8']], ['x', 'At x', 1, -4, 4, 0.1, '', 1, 1]], STILL + `
local F = {function(x) return x * x / 4 - 1 end, math.sin, function(x) return x ^ 3 / 12 - x end, function(x) return math.exp(x) / 8 end}
local D = {function(x) return x / 2 end, math.cos, function(x) return x * x / 4 - 1 end, F[4]}
local I = {function(x) return x ^ 3 / 12 - x end, function(x) return 1 - math.cos(x) end, function(x) return x ^ 4 / 48 - x * x / 2 end, function(x) return (math.exp(x) - 1) / 8 end}
function draw()
  local f, d, a = F[V.f], D[V.f], I[V.f]; local g = graph(6, 4, 214, 84, -4, 4, -3, 3); color(200, 226, 246); local p = {g.x(0), g.y(0)}; for i = 0, 24 do local x = V.x * i / 24; p[#p + 1] = g.x(x); p[#p + 1] = g.y(math.max(-3, math.min(3, f(x)))) end; p[#p + 1] = g.x(V.x); p[#p + 1] = g.y(0); if V.x ~= 0 then poly(p) end
  color(BLUE); pen('medium'); g.curve(f, 200); pen('thin'); color(RED); g.curve(function(x) return math.abs(x - V.x) < 1.6 and f(V.x) + d(V.x) * (x - V.x) or 99 end, 200); if math.abs(f(V.x)) <= 3 then disc(g.x(V.x), g.y(f(V.x)), 4) end
  local function small(x, k, c, n) local q = graph(x, 104, 104, 48, -4, 4, -3, 3); color(c); q.curve(k, 120); if math.abs(k(V.x)) <= 3 then disc(q.x(V.x), q.y(k(V.x)), 3) end; text(n, x, 153, 9) end; small(6, d, RED, 'gradient'); small(116, a, GREEN, 'area from 0')
  color(INK); text('Height', 230, 10, 10); text(show(f(V.x), 3), 230, 22, 13, 'l', 'b'); color(RED); text('Gradient', 230, 52, 10); text(show(d(V.x), 3), 230, 64, 13, 'l', 'b'); color(GREEN); text('Area from 0', 230, 94, 10); text(show(a(V.x), 3), 230, 106, 13, 'l', 'b')
end`);
A('quad', 'Four-sided shapes', F, 'Drag the corners and see which kind of shape you make.', [['g', 'Snap', 2, 1, 2, 1, '', 0, 1, ['Move freely', 'Snap to dots']]], `
still = true
function start() P = {{40, 40}, {160, 40}, {200, 140}, {80, 140}} end
function step() end
function handles() return P end
function dragged(i, x, y) if V.g == 2 then x, y = math.floor(x / 20 + 0.5) * 20, math.floor(y / 20 + 0.5) * 20 end; P[i] = {math.max(10, math.min(220, x)), math.max(8, math.min(160, y))} end
function draw()
  color(220, 225, 230); for x = 20, 220, 20 do for y = 20, 160, 20 do disc(x, y, 1) end end; local l, u, w, t = {}, {}, {}, 0; for i = 1, 4 do local a, b = P[i], P[i % 4 + 1]; u[i] = {b[1] - a[1], b[2] - a[2]}; l[i] = math.sqrt(u[i][1] ^ 2 + u[i][2] ^ 2) end
  local turn = {}; for i = 1, 4 do local a, b = u[(i + 2) % 4 + 1], u[i]; local x = a[1] * b[2] - a[2] * b[1]; turn[i] = x; w[i] = math.deg(math.acos(math.max(-1, math.min(1, -(a[1] * b[1] + a[2] * b[2]) / math.max(1, l[(i + 2) % 4 + 1] * l[i]))))) end
  local convex = (turn[1] > 0 and turn[2] > 0 and turn[3] > 0 and turn[4] > 0) or (turn[1] < 0 and turn[2] < 0 and turn[3] < 0 and turn[4] < 0); color(200, 226, 246); if convex then poly({P[1][1], P[1][2], P[2][1], P[2][2], P[3][1], P[3][2], P[4][1], P[4][2]}) end; color(BLUE); pen('medium'); for i = 1, 4 do line(P[i][1], P[i][2], P[i % 4 + 1][1], P[i % 4 + 1][2]) end; pen('thin')
  local function par(i, j) return math.abs(u[i][1] * u[j][2] - u[i][2] * u[j][1]) < 0.02 * l[i] * l[j] end; local function eq(a, b) return math.abs(a - b) < 1.5 end; local a, b = par(1, 3), par(2, 4); local right = eq(w[1], 90) and eq(w[2], 90) and eq(w[3], 90); local all = eq(l[1], l[2]) and eq(l[2], l[3]) and eq(l[3], l[4])
  local name = not convex and 'Not convex' or a and b and (right and all and 'Square' or right and 'Rectangle' or all and 'Rhombus' or 'Parallelogram') or (a or b) and 'Trapezium' or (eq(l[1], l[2]) and eq(l[3], l[4]) or eq(l[2], l[3]) and eq(l[4], l[1])) and 'Kite' or 'Quadrilateral'
  for i = 1, 4 do color(RED); disc(P[i][1], P[i][2], 5); color(INK); text(('ABCD'):sub(i, i), P[i][1] + 7, P[i][2] - 14, 10, 'l', 'b') end; text(name, 230, 8, 13, 'l', 'b'); for i = 1, 4 do text(('ABCD'):sub(i, i) .. '  ' .. (convex and show(w[i], 0) .. '°' or ''), 230, 30 + i * 14, 10); text(({'AB', 'BC', 'CD', 'DA'})[i] .. '  ' .. show(l[i] / 20), 230, 92 + i * 14, 10) end
end`);

/* ---------- chance and data ---------- */
A('coin', 'Heads or tails', D, 'Short runs vary a lot. Long runs settle near the true chance.', [['p', 'Chance', 50, 0, 100, 5, '%'], ['s', 'Speed', 2, 1, 3, 1, '', 0, 1, ['Speed: slow', 'Speed: medium', 'Speed: fast']]], `
function start() n, h, last, log, w = 0, 0, {}, {}, 0 end
function step(dt) w = w + dt * ({4, 25, 200})[V.s]; while w >= 1 do w = w - 1; n = n + 1; local up = math.random() * 100 < V.p; if up then h = h + 1 end; last[#last + 1] = up; if #last > 48 then table.remove(last, 1) end; if n <= 500 then log[#log + 1] = {n, h / n * 100} end end; if n >= 5000 then stop() end end
function draw()
  for i, u in ipairs(last) do local x, y = 14 + (i - 1) % 12 * 12, 30 + math.floor((i - 1) / 12) * 14; color(u and ORANGE or PALE); disc(x, y, 5); color(INK); text(u and 'H' or 'T', x, y - 6, 9, 'c') end; color(INK); text(n .. ' tosses', 8, 4, 11, 'l', 'b'); text('Heads ' .. h .. '   Tails ' .. n - h, 8, 96, 11); text(n > 0 and show(h / n * 100) .. '% heads' or '', 8, 114, 14, 'l', 'b')
  local g = graph(180, 14, 130, 136, 0, 500, 0, 100); color(PALE); line(180, g.y(V.p), 310, g.y(V.p)); color(RED); pen('medium'); g.list(log); pen('thin'); color(GREY); text('100%', 176, 8, 9, 'r'); text('0', 176, 143, 9, 'r'); text('500', 310, 152, 9, 'r')
end`);
A('pegs', 'Falling through pegs', D, 'Each peg sends a ball left or right by chance. Together they make a hill shape.', [['r', 'Rows', 10, 2, 14, 1, ''], ['p', 'Right', 50, 0, 100, 5, '%'], ['s', 'Speed', 2, 1, 3, 1, '', 0, 1, ['Speed: slow', 'Speed: medium', 'Speed: fast']]], `
function start() bins, n, balls, w = {}, 0, {}, 0; for i = 0, V.r do bins[i] = 0 end end
local function gap() return 200 / (V.r + 1) end
function step(dt)
  w = w + dt * ({1.5, 6, 30})[V.s]; while w >= 1 do w = w - 1; balls[#balls + 1] = {0, 0, 0} end
  for i = #balls, 1, -1 do local b = balls[i]; b[1] = b[1] + dt * ({6, 10, 30})[V.s]; while b[2] < V.r and b[1] > b[2] + 1 do b[2] = b[2] + 1; if math.random() * 100 < V.p then b[3] = b[3] + 1 end end; if b[1] >= V.r + 1 then bins[b[3]] = bins[b[3]] + 1; n = n + 1; table.remove(balls, i) end end; if n >= 2000 then stop() end
end
function draw()
  local g = gap(); local dy = 78 / V.r; color(150, 156, 162); for r = 0, V.r - 1 do for i = 0, r do disc(105 + (i - r / 2) * g, 10 + r * dy, 1.6) end end; color(RED); for _, b in ipairs(balls) do disc(105 + (b[3] - b[2] / 2) * g, 6 + b[1] * dy, 3) end
  local top = 1; for i = 0, V.r do top = math.max(top, bins[i]) end; for i = 0, V.r do color(BLUE); local h = bins[i] / top * 62; box(105 + (i - V.r / 2 - 0.45) * g, 164 - h, g * 0.9, h) end; if n > 0 then local q, l = (1 - V.p / 100) ^ V.r, {}; color(ORANGE); for i = 0, V.r do local c = 1; for k = 1, i do c = c * (V.r - k + 1) / k end; local e = n * c * (V.p / 100) ^ i * (1 - V.p / 100) ^ (V.r - i); l[#l + 1] = 105 + (i - V.r / 2) * g; l[#l + 1] = 164 - math.min(1.1, e / top) * 62 end; pen('medium'); poly(l, true); pen('thin') end
  local m = 0; for i = 0, V.r do m = m + i * bins[i] end; color(INK); text(n .. ' balls', 226, 10, 13, 'l', 'b'); text('Average ' .. (n > 0 and show(m / n, 2) or '–'), 226, 32, 10); text('Expected ' .. show(V.r * V.p / 100, 2), 226, 46, 10); color(ORANGE); text('Orange: expected', 226, 70, 9)
end`);
A('mean', 'Mean and median', D, 'Drag the bars. The mean levels them out, the median is the middle one.', [['n', 'Values', 5, 2, 9, 1, '', 0, 1]], `
still = true
function start() P = P or {3, 7, 4, 9, 2, 6, 5, 8, 1} end
function step() end
local function X(i) return 30 + (i - 0.5) * 190 / V.n end
function handles() local h = {}; for i = 1, V.n do h[i] = {X(i), 150 - P[i] * 13} end; return h end
function dragged(i, x, y) P[i] = math.max(0, math.min(10, math.floor((150 - y) / 13 * 2 + 0.5) / 2)) end
function draw()
  local s, l = 0, {}; color(GREY); line(30, 150, 224, 150); for i = 0, 10, 5 do text(i, 25, 143 - i * 13, 9, 'r') end; for i = 1, V.n do s = s + P[i]; l[i] = P[i]; color(120, 180, 230); local w = 150 / V.n; box(X(i) - w / 2, 150 - P[i] * 13, w, P[i] * 13); color(BLUE); box(X(i) - w / 2, 149 - P[i] * 13, w, 4); color(INK); text(show(P[i], P[i] % 1 == 0 and 0 or 1), X(i), 152, 9, 'c') end
  table.sort(l); local m = s / V.n; local h = V.n % 2 == 1 and l[(V.n + 1) / 2] or (l[V.n / 2] + l[V.n / 2 + 1]) / 2; color(RED); pen('medium', 'dashed'); line(30, 150 - m * 13, 224, 150 - m * 13); color(GREEN); line(30, 150 - h * 13, 224, 150 - h * 13); pen('thin'); text('Median', 234, 60, 10); text(show(h, 2), 234, 73, 14, 'l', 'b'); color(RED); text('Mean', 234, 14, 10); text(show(m, 2), 234, 27, 14, 'l', 'b'); color(INK); text('Total ' .. show(s), 234, 106, 10); text('Range ' .. show(l[V.n] - l[1]), 234, 120, 10)
end`);
A('fit', 'Line of best fit', D, 'Drag the points. The line keeps the squares as small as possible.', [['q', 'Squares', 1, 1, 2, 1, '', 0, 1, ['Squares: show', 'Squares: hide']]], `
still = true
function start() P = {{40, 130}, {74, 96}, {100, 110}, {134, 66}, {160, 78}, {196, 36}} end
function step() end
function handles() return P end
function dragged(i, x, y) P[i] = {math.max(10, math.min(216, x)), math.max(8, math.min(160, y))} end
function draw()
  local g = graph(6, 6, 212, 158, 0, 10.6, 0, 7.9); local n, sx, sy, xx, xy, yy = #P, 0, 0, 0, 0, 0; for _, p in ipairs(P) do local x, y = (p[1] - 6) / 20, (164 - p[2]) / 20; sx = sx + x; sy = sy + y; xx = xx + x * x; xy = xy + x * y; yy = yy + y * y end; local d = n * xx - sx * sx; if d < 1e-9 then d = 1e-9 end; local m = (n * xy - sx * sy) / d; local b = (sy - m * sx) / n; local e = 0
  for _, p in ipairs(P) do local x = (p[1] - 6) / 20; local y = g.y(m * x + b); e = e + ((y - p[2]) / 20) ^ 2; if V.q == 1 then local s = y - p[2]; color(255, 224, 190); local a, c = math.min(p[1], p[1] + s), math.min(p[2], y); if a > 0 then box(a, c, math.abs(s), math.abs(s)) end; color(ORANGE); line(p[1], p[2], p[1], y) end end; color(BLUE); pen('medium'); g.curve(function(x) return m * x + b end, 200); pen('thin'); for _, p in ipairs(P) do color(RED); disc(p[1], p[2], 5) end
  color(INK); local r = (n * xy - sx * sy) / math.sqrt(d * math.max(1e-9, n * yy - sy * sy)); text('y = ' .. show(m, 2) .. 'x ' .. (b < 0 and '− ' or '+ ') .. show(math.abs(b), 2), 226, 14, 10, 'l', 'b'); text('Correlation r', 226, 42, 10); text(show(r, 3), 226, 54, 14, 'l', 'b'); text('Sum of squares', 226, 84, 10); text(show(e, 2), 226, 96, 14, 'l', 'b')
end`);
A('sample', 'Averages of samples', D, 'The bigger the sample, the closer its average is to the true one.', [['n', 'Dice', 5, 1, 30, 1, ''], ['s', 'Speed', 2, 1, 3, 1, '', 0, 1, ['Speed: slow', 'Speed: medium', 'Speed: fast']]], `
function start() bins, k, s, q, last, w = {}, 0, 0, 0, {}, 0; for i = 0, 50 do bins[i] = 0 end end
function step(dt) w = w + dt * ({2, 20, 150})[V.s]; while w >= 1 do w = w - 1; local t = 0; last = {}; for i = 1, V.n do last[i] = math.random(6); t = t + last[i] end; local m = t / V.n; k = k + 1; s = s + m; q = q + m * m; local b = math.floor((m - 1) * 10 + 0.5); bins[b] = bins[b] + 1 end; if k >= 3000 then stop() end end
function draw()
  color(INK); text('Latest throw', 8, 2, 9); for i, v in ipairs(last) do local x, y = 8 + (i - 1) % 15 * 14, 15 + math.floor((i - 1) / 15) * 14; color(248, 250, 252); box(x, y, 12, 12); color(GREY); frame(x, y, 12, 12); color(INK); text(v, x + 6, y - 0.5, 9, 'c') end
  local top = 1; for i = 0, 50 do top = math.max(top, bins[i]) end; for i = 0, 50 do color(BLUE); local h = bins[i] / top * 88; box(12 + i * 4, 148 - h, 3.6, h) end; color(GREY); line(8, 148, 222, 148); for i = 1, 6 do text(i, 14 + (i - 1) * 40, 150, 9, 'c') end; color(RED); line(114, 52, 114, 148)
  color(INK); text(k .. ' samples', 232, 10, 12, 'l', 'b'); text('Average', 232, 40, 9); text(k > 0 and show(s / k, 2) or '–', 232, 51, 13, 'l', 'b'); text('Spread', 232, 78, 9); text(k > 1 and show(math.sqrt(math.max(0, q / k - (s / k) ^ 2)), 2) or '–', 232, 89, 13, 'l', 'b'); text('Expected ' .. show(1.708 / math.sqrt(V.n), 2), 232, 110, 9)
end`);
})(self.Venus);
