/* More simulations: motion, energy, waves, electricity, atoms. Each is original work for Venus. */
(function (G) {
'use strict';
const A = G.addSim, M = 'Motion and forces', E = 'Energy and heat', W = 'Waves and light', C = 'Electricity', Q = 'Atoms and quantum', STILL = 'still = true\nfunction start() end\nfunction step() end\n';

/* ---------- motion and forces ---------- */
A('push', 'Push a crate', M, 'A crate only speeds up when the forces on it are unbalanced.', [['F', 'Push', 200, -500, 500, 10, 'N', 0, 1], ['mu', 'Friction', 0.2, 0, 0.8, 0.05, '', 2, 1], ['m', 'Mass', 50, 20, 150, 10, 'kg', 0, 1]], `
local function still_push() local most = V.mu * V.m * 9.8; if v == 0 then f = -math.max(-most, math.min(most, V.F)) end end
function start() x, v = 0, 0; still_push() end
function changed() still_push() end
function step(dt)
  local most = V.mu * V.m * 9.8
  if math.abs(v) < 0.02 and math.abs(V.F) <= most then v = 0; f = -V.F return end
  local way = math.abs(v) >= 0.02 and v or V.F
  f = -most * (way > 0 and 1 or -1)
  local n = v + (V.F + f) / V.m * dt
  if v * n < 0 and math.abs(V.F) <= most then n = 0 end
  v = math.max(-20, math.min(20, n)); x = x + v * dt
end
function draw()
  color(226, 232, 214); box(0, 130, 318, 40); color(170, 180, 150)
  for i = 0, 9 do local p = (i * 40 - x * 20) % 400 - 40; line(p, 130, p - 8, 140) end
  local s = 22 + V.m / 6; color(190, 140, 80); box(159 - s, 130 - 1.4 * s, 2 * s, 1.4 * s); color(120, 80, 40); frame(159 - s, 130 - 1.4 * s, 2 * s, 1.4 * s); color(WHITE); text(V.m .. ' kg', 159, 123 - 0.7 * s, 10, 'c')
  pen('medium'); local y = 120 - 0.7 * s
  if V.F ~= 0 then color(BLUE); local d = V.F > 0 and 1 or -1; arrow(159 + d * s, y, 159 + d * s + V.F / 5, y) end
  if math.abs(f) > 1 then color(RED); arrow(159, 134, 159 + f / 5, 134) end; pen('thin')
  color(INK); text('Speed ' .. show(v) .. ' m/s', 8, 5, 10); text('Push ' .. V.F .. ' N', 118, 5, 10); text('Friction ' .. show(f, 0) .. ' N', 212, 5, 10)
  text('Total force ' .. show(V.F + f, 0) .. ' N', 8, 20, 10); text('Acceleration ' .. show((V.F + f) / V.m, 2) .. ' m/s²', 118, 20, 10)
end`);
A('walk', 'Walk and graph', M, 'Walk forwards and back. See distance, displacement and the position graph.', [['v', 'Velocity', 1, -3, 3, 0.5, 'm/s', 1, 1]], `
function start() x, far, log = 0, 0, {{0, 0}} end
function step(dt)
  local n = math.max(-10, math.min(10, x + V.v * dt)); far = far + math.abs(n - x); x = n; log[#log + 1] = {time + dt, x}; if time >= 19.95 then stop() end
end
function draw()
  local function X(v) return 159 + v * 14.6 end
  color(226, 232, 214); box(0, 42, 318, 12); color(GREY); for i = -10, 10, 5 do line(X(i), 42, X(i), 48); text(i == 0 and 'home' or show(i, 0) .. ' m', X(i), 54, 9, 'c') end
  color(PALE); line(X(0), 36, X(x), 36); color(PURPLE); if math.abs(x) > 0.4 then arrow(X(0), 37, X(x), 37) end; color(BLUE); disc(X(x), 13, 5); box(X(x) - 4, 18, 8, 14); local s = V.v ~= 0 and running_leg() or 0; line(X(x) - 2, 32, X(x) - 2 - s, 42); line(X(x) + 2, 32, X(x) + 2 + s, 42)
  local g = graph(30, 74, 150, 88, 0, 20, -10, 10); color(RED); pen('medium'); g.list(log); pen('thin'); color(GREY); text('10 m', 27, 68, 9, 'r'); text('−10', 27, 155, 9, 'r'); text('20 s', 180, 120, 9, 'r')
  color(INK); text('Time ' .. show(time) .. ' s', 196, 74, 10); text('Distance ' .. show(far) .. ' m', 196, 90, 10); color(PURPLE); text('Displacement ' .. show(x) .. ' m', 196, 104, 10); color(INK); if time > 0.1 then text('Average speed ' .. show(far / time, 2) .. ' m/s', 196, 124, 9); text('Average velocity ' .. show(x / time, 2) .. ' m/s', 196, 137, 9) end
end
function running_leg() return 4 * math.sin(time * 8) end`);
A('seesaw', 'Balance a beam', M, 'Mass times distance decides which side goes down.', [['m1', 'Left', 4, 1, 10, 1, 'kg', 0, 1], ['d1', 'at', 2, 0.5, 4, 0.5, 'm', 1, 1], ['m2', 'Right', 2, 1, 10, 1, 'kg', 0, 1], ['d2', 'at', 3, 0.5, 4, 0.5, 'm', 1, 1]], STILL + `
function draw()
  local a, b = V.m1 * V.d1, V.m2 * V.d2
  local q = math.max(-0.22, math.min(0.22, (b - a) * 0.03)); local c, s = math.cos(q), math.sin(q)
  color(226, 232, 214); box(0, 145, 318, 25); color(100, 110, 120); poly({159, 104, 145, 145, 173, 145})
  local function at(d, up) return 159 + d * 34 * c + up * s, 100 + d * 34 * s - up * c end
  local x1, y1 = at(-4.2, 0); local x2, y2 = at(4.2, 0); color(150, 100, 50); pen('thick'); line(x1, y1, x2, y2); pen('thin')
  for i = -4, 4 do local x, y = at(i, 0); line(x, y, x - 5 * s, y + 5 * c) end
  local function load(d, m, col) local r = 7 + m; local x, y = at(d, r); color(col); disc(x, y, r); color(WHITE); text(m, x, y - 6, 10, 'c') end
  load(-V.d1, V.m1, BLUE); load(V.d2, V.m2, RED)
  color(BLUE); text(V.m1 .. ' × ' .. show(V.d1) .. ' = ' .. show(a) .. ' kg m', 8, 5, 11); color(RED); text(V.m2 .. ' × ' .. show(V.d2) .. ' = ' .. show(b) .. ' kg m', 310, 5, 11, 'r')
  color(INK); text(a == b and 'Balanced' or a > b and 'Turns to the left' or 'Turns to the right', 159, 24, 12, 'c', 'b')
end`);
A('crash', 'Collisions', M, 'Momentum is kept in every collision. Kinetic energy may not be.', [['a', 'Mass A', 2, 1, 10, 1, 'kg'], ['b', 'Mass B', 1, 1, 10, 1, 'kg'], ['u', 'Speed', 2, 0.5, 4, 0.5, 'm/s', 1], ['e', 'Bounce', 100, 0, 100, 10, '%']], `
function start() x1, x2, v1, v2, hit = 50, 170, V.u, 0, false end
function step(dt)
  x1 = x1 + v1 * 40 * dt; x2 = x2 + v2 * 40 * dt
  if not hit and x2 - x1 <= 24 + V.a + V.b then
    local p, r = V.a * v1 + V.b * v2, V.e / 100 * (v1 - v2); hit = true
    v1 = (p - V.b * r) / (V.a + V.b); v2 = (p + V.a * r) / (V.a + V.b)
  end
  if x1 < -20 or x1 > 330 or x2 > 330 then stop() end
end
local function cart(x, m, v, col, n)
  local w = 12 + m; color(col); box(x - w, 62 - m, 2 * w, 18 + m); color(60, 60, 60); disc(x - w / 2, 82, 4); disc(x + w / 2, 82, 4); color(WHITE); text(n, x, 64 - m / 2, 11, 'c', 'b')
  color(INK); if v ~= 0 then arrow(x, 52 - m, x + v * 14, 52 - m) end
end
function draw()
  color(170, 176, 182); box(0, 86, 318, 3); cart(x1, V.a, v1, BLUE, 'A'); cart(x2, V.b, v2, RED, 'B')
  local function row(y, n, v, m) color(INK); text(n, 20, y, 10, 'l', 'b'); text(show(v, 2) .. ' m/s', 120, y, 10, 'r'); text(show(m * v, 2) .. ' kg m/s', 205, y, 10, 'r'); text(show(m * v * v / 2, 2) .. ' J', 290, y, 10, 'r') end
  color(GREY); text('speed', 120, 98, 9, 'r'); text('momentum', 205, 98, 9, 'r'); text('kinetic energy', 290, 98, 9, 'r')
  row(111, 'A', v1, V.a); row(126, 'B', v2, V.b); color(PALE); line(20, 141, 290, 141); color(INK)
  text('Total', 20, 144, 10, 'l', 'b'); text(show(V.a * v1 + V.b * v2, 2) .. ' kg m/s', 205, 144, 10, 'r'); text(show(V.a * v1 ^ 2 / 2 + V.b * v2 ^ 2 / 2, 2) .. ' J', 290, 144, 10, 'r')
end`);
A('vectors', 'Adding vectors', M, 'Drag the ends of the arrows and watch their sum.', [['ax', 'a across', 4, -7, 7, 1, '', 0, 1], ['ay', 'a up', 1, -5, 5, 1, '', 0, 1], ['bx', 'b across', 1, -7, 7, 1, '', 0, 1], ['by', 'b up', 3, -5, 5, 1, '', 0, 1]], STILL + `
local function at(x, y) return 110 + x * 12, 90 - y * 12 end
function handles() local a, b = at(V.ax, V.ay); local c, d = at(V.bx, V.by); return {{a, b}, {c, d}} end
function dragged(i, x, y) local n = i == 1 and 'a' or 'b'; put(n .. 'x', (x - 110) / 12); put(n .. 'y', (90 - y) / 12) end
function draw()
  color(232, 236, 240); for i = -9, 9 do local x = at(i, 0); line(x, 6, x, 166) end; for j = -6, 7 do local _, y = at(0, j); line(2, y, 218, y) end
  color(GREY); line(2, 90, 218, 90); line(110, 6, 110, 166); local x0, y0 = at(0, 0); local a, b = at(V.ax, V.ay); local c, d = at(V.bx, V.by); local e, f = at(V.ax + V.bx, V.ay + V.by)
  color(PALE); line(a, b, e, f); line(c, d, e, f); pen('medium'); color(BLUE); arrow(x0, y0, a, b); color(RED); arrow(x0, y0, c, d); color(PURPLE); arrow(x0, y0, e, f); pen('thin')
  local function say(y, n, u, w, col) color(col); text(n .. ' = (' .. show(u, 0) .. ', ' .. show(w, 0) .. ')', 224, y, 11, 'l', 'b'); color(INK); local g = math.deg(math.atan2(w, u)); text('length ' .. show(math.sqrt(u * u + w * w), 2), 224, y + 14, 9); text('angle ' .. show(g, 0) .. '°', 224, y + 26, 9) end
  say(8, 'a', V.ax, V.ay, BLUE); say(60, 'b', V.bx, V.by, RED); say(112, 'a+b', V.ax + V.bx, V.ay + V.by, PURPLE)
end`);
A('orbit', 'Orbits', M, 'Change the starting speed: the planet falls in, circles or escapes.', [['s', 'Speed', 100, 40, 150, 5, '%'], ['m', 'Star mass', 1, 0.5, 2, 0.1, '×', 1], ['r', 'Distance', 50, 30, 70, 5, '']], `
local function GM() return V.m * 45000 end
function start() x, y = V.r, 0; vx, vy = 0, -math.sqrt(GM() / V.r) * V.s / 100; trail = {159 + x, 84 + y}; far = V.r; near = V.r end
function step(dt)
  for _ = 1, 8 do
    local r = math.sqrt(x * x + y * y); local a = -GM() / r ^ 3; vx = vx + a * x * dt / 8; vy = vy + a * y * dt / 8; x = x + vx * dt / 8; y = y + vy * dt / 8
    far = math.max(far, r); near = math.min(near, r); if r < 9 then stop() return end
  end
  trail[#trail + 1] = 159 + x; trail[#trail + 1] = 84 + y; if #trail > 700 then table.remove(trail, 1); table.remove(trail, 1) end
  if far > 600 then stop() end
end
function draw()
  color(18, 24, 44); box(0, 0, 318, 170); color(110, 130, 170); if #trail >= 4 then poly(trail, true) end
  color(255, 205, 90); disc(159, 84, 6 + 2 * V.m); color(120, 190, 255); disc(159 + x, 84 + y, 4)
  color(120, 230, 140); arrow(159 + x, 84 + y, 159 + x + vx * 0.6, 84 + y + vy * 0.6); color(255, 130, 120); local r = math.sqrt(x * x + y * y); local f = math.min(40, GM() / r / r * 1.2); arrow(159 + x, 84 + y, 159 + x - x / r * f, 84 + y - y / r * f)
  color(230, 236, 244); text('Nearest ' .. show(near, 0) .. '   Farthest ' .. show(far, 0), 6, 4, 10); text(V.s == 100 and 'A circle' or V.s >= 142 and 'Fast enough to escape' or 'An ellipse', 312, 4, 10, 'r')
  text('green: velocity   red: pull of the star', 6, 155, 9)
end`);
A('areas', 'Equal areas', M, 'A planet sweeps out equal areas in equal times, so it moves fastest near its star.', [['a', 'Orbit size', 1, 0.5, 1.5, 0.1, 'AU', 1, 1], ['e', 'Stretch', 0.5, 0, 0.8, 0.05, '', 2, 1]], `
function start() m = 0 end
function step(dt) m = (m + dt * 1.2 / V.a ^ 1.5) % (2 * math.pi) end
local function spot(m) local q = m; for _ = 1, 12 do q = q - (q - V.e * math.sin(q) - m) / (1 - V.e * math.cos(q)) end; local A = V.a * 72; return 159 + A * V.e * 0.5 + A * (math.cos(q) - V.e), 84 - A * math.sqrt(1 - V.e ^ 2) * math.sin(q) * 0.7 end
function draw()
  color(18, 24, 44); box(0, 0, 318, 170); local sx, sy = 159 + V.a * 72 * V.e * 0.5, 84
  for i = 0, 7 do local p = {sx, sy}; for j = 0, 8 do local x, y = spot((i + j / 8) * math.pi / 4); p[#p + 1] = x; p[#p + 1] = y end; if i % 2 == 0 then color(50, 90, 140) else color(38, 60, 104) end; poly(p) end
  color(255, 205, 90); disc(sx, sy, 7); local x, y = spot(m); color(120, 230, 140); disc(x, y, 5)
  color(230, 236, 244); text('Each slice takes the same time', 6, 4, 10); text('Year = ' .. show(V.a ^ 1.5, 2) .. ' Earth years', 312, 154, 10, 'r')
end`);
A('gravity', 'Pull of gravity', M, 'The force between two masses depends on both masses and on distance squared.', [['a', 'Mass A', 200, 50, 1000, 50, 'kg', 0, 1], ['b', 'Mass B', 400, 50, 1000, 50, 'kg', 0, 1], ['r', 'Distance', 4, 2, 10, 0.5, 'm', 1, 1]], STILL + `
function draw()
  local F = 66.74 * V.a * V.b / V.r ^ 2 / 1000; local x1, x2 = 159 - V.r * 12, 159 + V.r * 12; local r1, r2 = 5 + 1.4 * V.a ^ (1 / 3), 5 + 1.4 * V.b ^ (1 / 3)
  color(BLUE); disc(x1, 82, r1); color(RED); disc(x2, 82, r2); color(INK); text('A', x1, 76, 10, 'c'); text('B', x2, 76, 10, 'c')
  pen('medium'); color(GREEN); local n = math.min(math.max(4, 14 * math.log(1 + F)), 60, V.r * 12 - 3); arrow(x1, 50, x1 + n, 50); arrow(x2, 50, x2 - n, 50); pen('thin')
  color(GREY); line(x1, 118, x2, 118); line(x1, 114, x1, 122); line(x2, 114, x2, 122); text(show(V.r) .. ' m', 159, 121, 10, 'c')
  color(INK); text('Force on each = ' .. show(F, 2) .. ' micronewtons', 159, 8, 12, 'c', 'b'); text('F = G × A × B ÷ distance²', 159, 26, 10, 'c'); text('Both feel the same force. Double the distance: a quarter of the force.', 159, 150, 9, 'c')
end`);
A('float', 'Float or sink', M, 'Compare the density of a block with the liquid it is in.', [['d', 'Block', 0.6, 0.1, 3, 0.1, 'g/cm³', 1, 1], ['l', 'Liquid', 1, 0.7, 2, 0.1, 'g/cm³', 1, 1], ['v', 'Volume', 4, 1, 8, 1, 'L', 0, 1]], STILL + `
function draw()
  local s = 20 * V.v ^ (1 / 3); local part = math.min(1, V.d / V.l); local top = 60
  color(196, 222, 240); box(30, top, 160, 90); color(100, 110, 120); pen('medium'); line(30, 40, 30, 150); line(190, 40, 190, 150); line(30, 150, 190, 150); pen('thin')
  local y = V.d > V.l and 150 - s or top + part * s - s; color(200, 140, 70); box(110 - s / 2, y, s, s); color(120, 80, 40); frame(110 - s / 2, y, s, s)
  if part < 1 then color(BLUE); line(30, top, 190, top) end
  local W, B = V.d * V.v * 9.8, V.l * V.v * part * 9.8; local k = 45 / math.max(W, B, 40); pen('medium'); color(RED); arrow(104, y + s / 2, 104, y + s / 2 + W * k); color(GREEN); arrow(116, y + s / 2, 116, y + s / 2 - B * k); pen('thin')
  color(INK); text(V.d > V.l and 'Sinks' or V.d == V.l and 'Hangs in the liquid' or 'Floats', 202, 14, 14, 'l', 'b'); text('Mass ' .. show(V.d * V.v) .. ' kg', 202, 40, 10); color(RED); text('Weight ' .. show(W) .. ' N', 202, 56, 10); color(GREEN); text('Upthrust ' .. show(B) .. ' N', 202, 72, 10); color(INK); text(show(part * 100, 0) .. '% under the surface', 202, 92, 10)
end`);
A('depth', 'Pressure and depth', M, 'Drag the gauge down. Pressure grows with depth and with the density of the liquid.', [['h', 'Depth', 3, 0, 10, 0.1, 'm', 1, 1], ['d', 'Density', 1000, 700, 1400, 50, 'kg/m³', 0, 1], ['g', 'Gravity', 9.8, 1.6, 24.8, 0.1, '', 1, 1]], STILL + `
function handles() return {{110, 26 + V.h * 13}} end
function dragged(_, x, y) put('h', (y - 26) / 13) end
function draw()
  for i = 0, 9 do color(200 - i * 10, 226 - i * 9, 244 - i * 5); box(40, 26 + i * 13, 150, 13.5) end
  color(100, 110, 120); pen('medium'); line(40, 14, 40, 158); line(190, 14, 190, 158); line(40, 158, 190, 158); pen('thin')
  color(GREY); for i = 0, 10, 2 do line(34, 26 + i * 13, 40, 26 + i * 13); text(i .. ' m', 32, 19 + i * 13, 9, 'r') end
  local y = 26 + V.h * 13; local P = V.d * V.g * V.h / 1000; color(RED); disc(110, y, 6); color(INK); for i = 0, 5 do local a = i * math.pi / 3; local n = 8 + P / 14; arrow(110 + (8 + n) * math.cos(a), y + (8 + n) * math.sin(a), 110 + 8 * math.cos(a), y + 8 * math.sin(a)) end
  text('From the liquid', 204, 20, 10); text(show(P) .. ' kPa', 204, 34, 14, 'l', 'b'); text('With the air above', 204, 62, 10); text(show(P + 101.3) .. ' kPa', 204, 76, 14, 'l', 'b'); text('density × g × depth', 204, 106, 9); text('Same in every direction', 204, 122, 9)
end`);
A('pipe', 'Flow in a pipe', M, 'Liquid speeds up in the narrow part, and its pressure drops there.', [['q', 'Flow', 5, 1, 10, 1, 'L/s', 0, 1], ['w', 'Narrow part', 4, 2, 8, 0.5, 'cm', 1, 1]], `
local function wide(x) local t = math.max(0, 1 - math.abs(x - 159) / 60); t = t * t * (3 - 2 * t); return 8 + (V.w - 8) * t end
local function speed(x) return V.q / 1000 / (math.pi * (wide(x) / 200) ^ 2) end
function start() dots = {}; for i = 1, 60 do dots[i] = {math.random() * 318, math.random() * 1.8 - 0.9} end end
function step(dt) for _, d in ipairs(dots) do d[1] = d[1] + speed(d[1]) * 25 * dt; if d[1] > 318 then d[1] = 0; d[2] = math.random() * 1.8 - 0.9 end end end
function draw()
  local p = {}; for x = 0, 318, 6 do p[#p + 1] = x; p[#p + 1] = 84 - wide(x) * 5 end; for x = 318, 0, -6 do p[#p + 1] = x; p[#p + 1] = 84 + wide(x) * 5 end; color(200, 226, 244); poly(p); color(BLUE)
  for _, d in ipairs(dots) do disc(d[1], 84 + d[2] * wide(d[1]) * 5 * 0.95, 2) end
  local a, b = speed(0), speed(159); color(INK); text('Wide: ' .. show(a, 2) .. ' m/s', 6, 6, 10); text('Narrow: ' .. show(b, 2) .. ' m/s', 159, 6, 10, 'c'); text('Pressure here is ' .. show((b * b - a * a) / 2, 2) .. ' kPa lower', 159, 20, 10, 'c'); text('Area × speed is the same all along the pipe', 159, 150, 9, 'c')
end`);
A('hooke', 'Stretch a spring', M, 'Force against stretch is a straight line. The area under it is the stored energy.', [['F', 'Force', 20, 0, 50, 1, 'N', 0, 1], ['k', 'Stiffness', 200, 100, 500, 20, 'N/m', 0, 1]], STILL + `
function draw()
  local x = V.F / V.k; local n = 40 + x * 200; color(110, 120, 130); box(4, 30, 5, 40); color(60, 60, 60); local p = {9, 50}; for i = 1, 14 do p[#p + 1] = 9 + n * i / 15; p[#p + 1] = 50 + (i % 2 == 0 and 8 or -8) end; p[#p + 1] = 9 + n; p[#p + 1] = 50; poly(p, true)
  if V.F > 0 then pen('medium'); color(RED); arrow(9 + n, 50, 9 + n + V.F * 0.8, 50); pen('thin') end
  color(INK); text('Stretch ' .. show(x * 100) .. ' cm', 8, 94, 11, 'l', 'b'); text('Energy ' .. show(V.F * x / 2, 2) .. ' J', 8, 112, 11); text('F = stiffness × stretch', 8, 132, 9)
  local g = graph(196, 14, 112, 130, 0, 0.5, 0, 50); color(255, 224, 190); poly({g.x(0), g.y(0), g.x(x), g.y(0), g.x(x), g.y(V.F)}); color(BLUE); pen('medium'); g.curve(function(a) return a * V.k end); pen('thin'); color(RED); disc(g.x(x), g.y(V.F), 3.5); color(GREY); text('50 N', 193, 8, 9, 'r'); text('50 cm', 308, 147, 9, 'r')
end`);
A('beads', 'Beads on a string', M, 'Beads joined by springs can only settle into certain patterns, called modes.', [['n', 'Beads', 3, 1, 10, 1, ''], ['p', 'Pattern', 1, 1, 10, 1, ''], ['a', 'Size', 30, 5, 45, 5, '', 0, 1]], `
function start() p = math.min(V.p, V.n) end
function step() end
function draw()
  local w = 6 * math.sin(p * math.pi / 2 / (V.n + 1)); local c = math.cos(w * time); local l = {14, 90}; color(PALE); line(14, 90, 304, 90)
  for i = 1, V.n do l[#l + 1] = 14 + 290 * i / (V.n + 1); l[#l + 1] = 90 - V.a * math.sin(i * p * math.pi / (V.n + 1)) * c end; l[#l + 1] = 304; l[#l + 1] = 90
  color(110, 120, 130); poly(l, true); box(10, 76, 4, 28); box(304, 76, 4, 28); color(BLUE); for i = 3, #l - 2, 2 do disc(l[i], l[i + 1], 7) end
  color(INK); text('Pattern ' .. p .. ' of ' .. V.n, 8, 6, 11, 'l', 'b'); text('Frequency ' .. show(w / 2 / math.pi, 2) .. ' Hz', 310, 6, 11, 'r'); text(V.n .. (V.n == 1 and ' bead has 1 pattern' or ' beads have ' .. V.n .. ' patterns'), 159, 152, 9, 'c')
end`);

/* ---------- energy and heat ---------- */
A('track', 'Ball on a track', E, 'A ball rolls on a curved track, swapping potential and kinetic energy.', [['s', 'Track', 1, 1, 2, 1, '', 0, 0, ['Track: valley', 'Track: two dips']], ['h', 'Start', 4, 1, 4.5, 0.5, 'm', 1], ['f', 'Friction', 0, 0, 0.3, 0.02, '', 2, 1]], `
local function up(x) if V.s == 1 then return 0.18 * x * x end; return 0.02 * (x * x - 10) ^ 2 end
local function tilt(x) if V.s == 1 then return 0.36 * x end; return 0.08 * x * (x * x - 10) end
function start() x = V.s == 1 and -math.sqrt(V.h / 0.18) or -math.sqrt(10 + math.sqrt(V.h / 0.02)); v = 0; h0 = up(x) end
function step(dt)
  for _ = 1, 10 do
    local q = tilt(x); local n = math.sqrt(1 + q * q); local a = -9.8 * q / n; local f = V.f * 9.8 / n
    if math.abs(v) < 0.01 and math.abs(a) <= f then v = 0 else v = v + a * dt / 10; local w = v - f * dt / 10 * (v > 0 and 1 or -1); v = v * w < 0 and 0 or w end
    x = x + v / n * dt / 10; if math.abs(x) > 5.05 then x = 5.05 * (x > 0 and 1 or -1); v = 0 end
  end
end
function draw()
  local function P(x, y) return 108 + x * 20, 150 - y * 28 end
  local p = {}; for i = -25, 25 do local a, b = P(i / 5, up(i / 5)); p[#p + 1] = a; p[#p + 1] = b end; color(90, 100, 110); pen('medium'); poly(p, true); pen('thin')
  local q = tilt(x); local n = math.sqrt(1 + q * q); local a, b = P(x, up(x)); color(RED); disc(a - q / n * 7, b - 7 / n, 7)
  color(INK); text('Height ' .. show(up(x)) .. ' m', 60, 5, 10); text('Speed ' .. show(math.abs(v)) .. ' m/s', 60, 19, 10)
  local pe, ke, e = 9.8 * up(x), v * v / 2, 9.8 * h0; bars({{'PE', pe, 214, 69, 65}, {'KE', ke, 40, 150, 80}, {'Heat', math.max(0, e - pe - ke), 240, 150, 40}}, math.max(1, e), 224, 24, 90, 126)
end`);
A('rub', 'Heat from rubbing', E, 'Rubbing two surfaces makes their particles shake faster.', [['v', 'Rubbing', 3, 0, 10, 1, '', 0, 1], ['p', 'Push', 5, 1, 10, 1, '', 0, 1]], `
function start() T, s = 20, 0 end
function step(dt) s = s + V.v * dt; T = T + (V.v * V.p * 0.22 - (T - 20) * 0.08) * dt end
function draw()
  local d = math.sin(s) * 40; local j = (T - 10) / 40
  local function layer(y, dx, col) for r = 0, 2 do for i = 0, 12 do local a = i * 2.1 + r * 5; color(col); disc(68 + i * 15 + r % 2 * 7 + dx + j * math.sin(time * 40 + a), y + r * 13 + j * math.cos(time * 37 + a * 1.7), 6) end end end
  layer(48, d, ORANGE); layer(94, 0, BLUE); color(INK); text('Temperature ' .. show(T, 0) .. ' °C', 8, 6, 12, 'l', 'b'); text('Movement energy becomes heat', 159, 150, 9, 'c'); if V.v > 0 then color(RED); pen('medium'); arrow(159 + d, 36, 159 + d + 26 * math.cos(s), 36); pen('thin') end
end`);
A('warm', 'Heating curve of water', E, 'Temperature stops rising while ice melts and while water boils.', [['p', 'Heater', 500, 100, 1000, 50, 'W', 0, 1], ['m', 'Mass', 100, 50, 300, 10, 'g']], `
function start() J, t, log = 0, 0, {} end
local function state()
  local m, q = V.m, J; local a, b, c, d = 2.1 * 20 * m, 334 * m, 418 * m, 2260 * m
  if q < a then return -20 + q / m / 2.1, 'Ice', 0 end; q = q - a; if q < b then return 0, 'Melting', q / b end; q = q - b
  if q < c then return q / m / 4.18, 'Water', 0 end; q = q - c; if q < d then return 100, 'Boiling', q / d end; return 100 + (q - d) / m / 2, 'Steam', 0
end
function step(dt) J = J + V.p * dt * 60; t = t + dt; local T = state(); log[#log + 1] = {t, T}; if T >= 120 or #log > 2000 then stop() end end
function draw()
  local T, n, f = state(); local all = math.max(5, t * 1.02, (42 + 334 + 418 + 2260 + 40) * V.m / V.p / 60); local g = graph(40, 10, 180, 138, 0, all, -20, 120)
  color(GREY); for _, v in ipairs({0, 50, 100}) do text(v .. ' °C', 36, g.y(v) - 7, 9, 'r') end; text(show(all, 0) .. ' min', 220, 151, 9, 'r'); color(232, 236, 240); line(40, g.y(100), 220, g.y(100)); color(RED); pen('medium'); g.list(log); pen('thin')
  color(INK); text(n, 232, 14, 14, 'l', 'b'); text(show(T, 0) .. ' °C', 232, 34, 12); text(show(t) .. ' min', 232, 52, 10); text(show(J / 1000, 0) .. ' kJ', 232, 66, 10); if f > 0 then color(PALE); box(232, 86, 76, 8); color(BLUE); box(232, 86, 76 * f, 8); color(INK); text(show(f * 100, 0) .. '% done', 232, 97, 9) end
end`);
A('states', 'Solid, liquid, gas', E, 'The same particles as a solid, a liquid and a gas, moved by the forces between them.', [['t', 'Temp', 20, 5, 200, 5, '%', 0, 1]], `
function start() ps = {}; for r = 0, 4 do for i = 0, 5 do ps[#ps + 1] = {x = 60 + i * 15.7 + r % 2 * 7.8, y = 132 - r * 13.6, vx = math.random() - 0.5, vy = math.random() - 0.5, fx = 0, fy = 0} end end end
local function forces()
  for _, p in ipairs(ps) do p.fx, p.fy, p.n = 0, 40, 0 end
  for i = 1, #ps - 1 do local a = ps[i]; for j = i + 1, #ps do
    local b = ps[j]; local dx, dy = b.x - a.x, b.y - a.y; local r2 = dx * dx + dy * dy
    if r2 < 1225 then if r2 < 110 then r2 = 110 end; if r2 < 440 then a.n = a.n + 1; b.n = b.n + 1 end; local s = 196 / r2; s = s * s * s; local f = 48000 * s * (s - 0.5) / r2; a.fx = a.fx - f * dx; a.fy = a.fy - f * dy; b.fx = b.fx + f * dx; b.fy = b.fy + f * dy end
  end end
end
function step(dt)
  local h = dt / 3
  for _ = 1, 3 do
    forces(); local e = 0
    for _, p in ipairs(ps) do
      p.vx = p.vx + p.fx * h; p.vy = p.vy + p.fy * h; p.x = p.x + p.vx * h; p.y = p.y + p.vy * h; e = e + p.vx ^ 2 + p.vy ^ 2
      if p.x < 17 then p.x = 17; p.vx = math.abs(p.vx) elseif p.x > 213 then p.x = 213; p.vx = -math.abs(p.vx) end; if p.y < 17 then p.y = 17; p.vy = math.abs(p.vy) elseif p.y > 143 then p.y = 143; p.vy = -math.abs(p.vy) end
    end
    local want = 2 * #ps * 1000 * V.t / 100; local k = math.sqrt(math.max(0.8, math.min(1.2, 1 + (want / math.max(e, 1) - 1) * 0.1))); for _, p in ipairs(ps) do p.vx = p.vx * k; p.vy = p.vy * k end
  end
end
function draw()
  color(245, 248, 250); box(10, 10, 210, 140); color(60, 60, 60); pen('medium'); frame(10, 10, 210, 140); pen('thin'); local n = 0; for _, p in ipairs(ps) do n = n + (p.n or 5); color(BLUE); disc(p.x, p.y, 6.5) end; n = n / #ps; avg = avg and time > 0 and avg * 0.95 + n * 0.05 or n
  color(INK); text(avg > 3.9 and 'Solid' or avg > 1.6 and 'Liquid' or 'Gas', 230, 14, 16, 'l', 'b'); text(avg > 3.9 and 'packed, shaking' or avg > 1.6 and 'close, sliding' or 'far apart, free', 230, 40, 9); text('Each particle has', 230, 66, 9); text(show(avg) .. ' neighbours', 230, 78, 11)
end`);
A('mix', 'Diffusion', E, 'Open the gap and two gases mix by random motion alone.', [['g', 'Gap', 1, 1, 2, 1, '', 0, 1, ['Gap: closed', 'Gap: open']], ['t', 'Temp', 300, 100, 900, 50, 'K', 0, 1], ['n', 'Each side', 30, 5, 50, 5, '']], `
function start() ps = {}; for i = 1, 2 * V.n do local r = i > V.n; local a = math.random() * 6.283; ps[i] = {x = (r and 164 or 14) + math.random() * 138, y = 20 + math.random() * 118, a = math.cos(a), b = math.sin(a), s = 0.6 + math.random() * 0.8, r = r} end end
function step(dt)
  local v = math.sqrt(V.t) * 5
  for _, p in ipairs(ps) do
    local x = p.x + p.a * v * p.s * dt; if V.g == 1 or p.y < 50 or p.y > 110 then if (p.x < 159) ~= (x < 159) then p.a = -p.a; x = p.x end end; p.x = x; p.y = p.y + p.b * v * p.s * dt
    if p.x < 13 then p.x = 13; p.a = math.abs(p.a) elseif p.x > 305 then p.x = 305; p.a = -math.abs(p.a) end; if p.y < 19 then p.y = 19; p.b = math.abs(p.b) elseif p.y > 141 then p.y = 141; p.b = -math.abs(p.b) end
  end
end
function draw()
  color(245, 248, 250); box(10, 16, 298, 128); color(60, 60, 60); pen('medium'); frame(10, 16, 298, 128); if V.g == 1 then line(159, 16, 159, 144) else line(159, 16, 159, 50); line(159, 110, 159, 144) end; pen('thin')
  local n = {0, 0, 0, 0}; for _, p in ipairs(ps) do color(p.r and RED or BLUE); disc(p.x, p.y, 3); local k = (p.r and 3 or 1) + (p.x > 159 and 1 or 0); n[k] = n[k] + 1 end
  color(INK); text('Left: ' .. n[1] .. ' blue, ' .. n[3] .. ' red', 12, 148, 10); text('Right: ' .. n[2] .. ' blue, ' .. n[4] .. ' red', 306, 148, 10, 'r')
end`);
A('warming', 'Greenhouse effect', E, 'Sunlight comes in. Greenhouse gases send part of the heat back down.', [['g', 'Gases', 78, 0, 100, 2, '%', 0, 1], ['r', 'Reflected', 30, 0, 60, 5, '%', 0, 1], ['s', 'Sunlight', 100, 80, 120, 1, '%', 0, 1]], `
local function goal() return (1361 * V.s / 100 * (1 - V.r / 100) / 4 / (5.67e-8 * (1 - V.g / 200))) ^ 0.25 - 273.15 end
function start() T, l, wait = goal(), {}, 0 end
function step(dt)
  T = T + (goal() - T) * dt * 0.5; wait = wait + dt; if wait > 0.12 then wait = 0; l[#l + 1] = {math.random() * 200 + 8, 0, 1, false}; l[#l + 1] = {math.random() * 200 + 8, 138, -1, true} end
  for i = #l, 1, -1 do
    local p = l[i]; local y = p[2] + p[3] * 90 * dt
    if p[4] and p[3] < 0 and p[2] > 60 and y <= 60 and math.random() < V.g / 200 then p[3] = 1 end
    if not p[4] and y > 138 and not p[5] then if math.random() < V.r / 100 then p[3] = -1; p[5] = true else y = 999 end end
    p[2] = y; if y < -5 or y > 142 then table.remove(l, i) end
  end
end
function draw()
  for i = 0, 6 do color(120 + i * 18, 170 + i * 11, 225 + i * 4); box(0, i * 20, 216, 20.5) end; color(170 - V.g / 2, 190 - V.g / 2, 200 - V.g / 2); box(0, 58, 216, 2 + V.g / 25); color(110, 150, 90); box(0, 140, 216, 30)
  pen('medium'); for _, p in ipairs(l) do if p[4] then color(RED) else color(255, 225, 90) end; line(p[1], p[2], p[1], p[2] - 9 * p[3]) end; pen('thin')
  color(INK); text('Surface', 226, 10, 10); text(show(T) .. ' °C', 226, 24, 16, 'l', 'b'); text('Yellow: sunlight', 226, 60, 9); text('Red: heat from', 226, 74, 9); text('the ground', 226, 85, 9); text('With no gases it', 226, 108, 9); text('would be about', 226, 119, 9); text('−18 °C.', 226, 130, 9)
end`);

/* ---------- waves and light ---------- */
A('string', 'Wave on a string', W, 'Shake one end. The wave comes back from a fixed end upside down.', [['f', 'Shaking', 1.5, 0, 5, 0.1, 'Hz', 1, 1], ['d', 'Damping', 5, 0, 50, 5, '%', 0, 1], ['e', 'End', 1, 1, 3, 1, '', 0, 0, ['End: fixed', 'End: loose', 'End: none']]], `
local N = 75
function start() u, o = {}, {}; for i = 0, N do u[i], o[i] = 0, 0 end; ph = 0 end
function step(dt)
  for _ = 1, 4 do
    local n = {}; local k = V.d / 100 * 0.06; ph = ph + 2 * math.pi * V.f * dt / 4; for i = 1, N - 1 do n[i] = (2 - k) * u[i] - (1 - k) * o[i] + 0.81 * (u[i - 1] - 2 * u[i] + u[i + 1]) end
    n[0] = 14 * math.sin(ph); n[N] = V.e == 1 and 0 or V.e == 2 and n[N - 1] or u[N - 1] + (0.9 - 1) / (0.9 + 1) * (n[N - 1] - u[N]); o, u = u, n
  end
end
function draw()
  color(PALE); line(10, 84, 310, 84); color(RED); for i = 0, N do local y = math.max(6, math.min(162, 84 - u[i])); if i % 10 == 5 then color(GREEN) else color(RED) end; disc(10 + i * 4, y, 3) end
  color(90, 100, 110); box(4, 80 - u[0], 6, 8); if V.e == 1 then box(310, 70, 5, 28) elseif V.e == 2 then line(310, 20, 310, 150) end; color(INK); text('The green beads only move up and down', 159, 152, 9, 'c')
end`);
A('ripple', 'Two ripples meet', W, 'Two sources make waves that add up in some places and cancel in others.', [['l', 'Wavelength', 24, 12, 48, 2, '', 0, 1], ['d', 'Gap', 60, 0, 110, 5, '', 0, 1]], `
function start() end
function step() end
function draw()
  local k = 2 * math.pi / V.l; local w = time * 5; local y1, y2 = 84 - V.d / 2, 84 + V.d / 2
  for i = 0, 39 do for j = 0, 20 do local x, y = i * 8 + 4 - 30, j * 8 + 4; local a = math.sin(k * math.sqrt(x * x + (y - y1) ^ 2) - w) + math.sin(k * math.sqrt(x * x + (y - y2) ^ 2) - w); local s = 128 + a * 60; color(s * 0.55, s * 0.85, 90 + s * 0.6); box(i * 8, j * 8, 9.6, 9.6) end end
  color(WHITE); disc(30, y1, 4); disc(30, y2, 4)
end`);
A('slits', 'Light through two slits', W, 'Bright and dark bands appear where the two beams add or cancel.', [['l', 'Light', 600, 400, 700, 10, 'nm', 0, 1], ['d', 'Slit gap', 20, 5, 50, 1, 'µm', 0, 1], ['a', 'Slit width', 4, 1, 10, 1, 'µm', 0, 1]], STILL + `
function draw()
  local r, g, b = light(V.l); local function I(x) local s = x / 1000; local q = math.pi * V.a * 1000 / V.l * s; local e = math.abs(q) < 1e-6 and 1 or math.sin(q) / q; return (e * math.cos(math.pi * V.d * 1000 / V.l * s)) ^ 2 end
  color(BLACK); box(8, 12, 302, 44); for i = 0, 150 do local v = math.sqrt(I((i - 75) * 1.33)); color(r * v, g * v, b * v); box(8 + i * 2, 14, 3.4, 40) end
  local p = graph(8, 66, 302, 74, -100, 100, 0, 1.05); color(r * 0.85, g * 0.7, b); pen('medium'); p.curve(I, 300); pen('thin'); color(INK); text('Bands on a screen 1 m away, 20 cm wide', 159, -1, 9, 'c'); text('Space between bands = wavelength × distance ÷ gap = ' .. show(V.l / V.d / 1, 1) .. ' mm', 159, 148, 10, 'c')
end`);
A('beats', 'Beats', W, 'Two tones close in pitch get louder and softer together.', [['a', 'Tone A', 10, 5, 20, 1, 'Hz', 0, 1], ['b', 'Tone B', 12, 5, 20, 1, 'Hz', 0, 1]], `
function start() end
function step() end
function draw()
  local function show3(y, n, f, col, h) local g = graph(8, y, 302, h, 0, 2, -2.1, 2.1); color(col); g.curve(function(t) return f(t + time * 0.2) end, 300); color(INK); text(n, 10, y - 4, 9) end; local t = 2 * math.pi
  show3(6, 'Tone A', function(x) return math.sin(t * V.a * x) end, BLUE, 40); show3(46, 'Tone B', function(x) return math.sin(t * V.b * x) end, GREEN, 40); show3(88, 'Together', function(x) return math.sin(t * V.a * x) + math.sin(t * V.b * x) end, RED, 62)
  color(INK); text('Beats: ' .. math.abs(V.a - V.b) .. ' each second', 308, 152, 11, 'r', 'b'); text('2 seconds shown', 10, 154, 9)
end`);
A('recipe', 'Build a wave shape', W, 'Any repeating shape is a mix of simple waves. Try 1, 0, 0.33 and 0.2 for a square wave.', [['a', '1st', 1, -1, 1, 0.05, '', 2, 1], ['b', '2nd', 0, -1, 1, 0.05, '', 2, 1], ['c', '3rd', 0.35, -1, 1, 0.05, '', 2, 1], ['d', '5th', 0.2, -1, 1, 0.05, '', 2, 1]], STILL + `
function draw()
  local g = graph(8, 4, 302, 70, 0, 2, -1.1, 1.1); local h = 2 * math.pi; for _, q in ipairs({{V.a, 1, BLUE}, {V.b, 2, GREEN}, {V.c, 3, ORANGE}, {V.d, 5, PURPLE}}) do color(q[3]); g.curve(function(x) return q[1] * math.sin(h * q[2] * x) end, 150) end
  g = graph(8, 84, 302, 78, 0, 2, -2, 2); pen('medium'); color(RED); g.curve(function(x) return V.a * math.sin(h * x) + V.b * math.sin(2 * h * x) + V.c * math.sin(3 * h * x) + V.d * math.sin(5 * h * x) end, 240); pen('thin'); color(INK); text('Sum', 12, 82, 10, 'l', 'b')
end`);
A('mixlight', 'Mixing coloured light', W, 'Red, green and blue light add up to every colour on a screen.', [['r', 'Red', 100, 0, 100, 5, '%', 0, 1], ['g', 'Green', 100, 0, 100, 5, '%', 0, 1], ['b', 'Blue', 100, 0, 100, 5, '%', 0, 1]], STILL + `
function draw()
  color(20, 20, 24); box(0, 0, 210, 170); local c = {{105, 58, V.r}, {78, 104, V.g}, {132, 104, V.b}}
  for j = 0, 41 do local y = j * 4 + 2; for i = 0, 52 do local x = i * 4 + 2; local q = {0, 0, 0}; local on = false; for k = 1, 3 do if (x - c[k][1]) ^ 2 + (y - c[k][2]) ^ 2 < 2300 then q[k] = c[k][3] * 2.55; on = true end end; if on then color(q); box(x - 2, y - 2, 5.6, 5.6) end end end
  color(V.r * 2.55, V.g * 2.55, V.b * 2.55); box(222, 34, 84, 60); color(GREY); frame(222, 34, 84, 60); color(INK); text('All together', 222, 18, 10); local function n(v) return math.floor(v * 2.55 + 0.5) end; text('red ' .. n(V.r), 222, 102, 10); text('green ' .. n(V.g), 222, 116, 10); text('blue ' .. n(V.b), 222, 130, 10)
end`);
A('hot', 'Colour of hot objects', W, 'The hotter the object, the shorter the wavelength it glows brightest at.', [['t', 'Temp', 5800, 2000, 12000, 100, 'K', 0, 1]], STILL + `
function draw()
  local function B(n) return 1 / (n / 1000) ^ 5 / (math.exp(math.min(700, 14388 / (n / 1000) / V.t)) - 1) end; local top = 2897.8 / V.t * 1000; local m = B(top)
  for n = 400, 698, 6 do color(light(n)); box(40 + (n - 100) / 2400 * 262, 24, 0.9, 118) end; local g = graph(40, 24, 262, 118, 100, 2500, 0, 1.05); color(INK); pen('medium'); g.curve(function(n) return B(n) / m end, 160); pen('thin')
  local r, gg, b = B(620), B(540), B(450); local s = math.max(r, gg, b); color(255 * r / s, 255 * gg / s, 255 * b / s); disc(270, 58, 20); color(GREY); ring(270, 58, 20)
  color(INK); text('Brightest at ' .. show(top, 0) .. ' nm', 40, 4, 11, 'l', 'b'); text('Power ' .. show(5.67e-14 * V.t ^ 4, 1) .. ' MW/m²', 302, 5, 10, 'r'); color(GREY); text('500', g.x(500), 144, 9, 'c'); text('1000', g.x(1000), 144, 9, 'c'); text('2000 nm', g.x(2000), 144, 9, 'c'); text('strength', 36, 24, 9, 'r')
end`);
A('photon', 'Light meets molecules', W, 'Some molecules take in some kinds of light. That is why some gases warm the air.', [['k', 'Light', 2, 1, 4, 1, '', 0, 1, ['Microwaves', 'Infrared', 'Visible light', 'Ultraviolet']], ['m', 'Gas', 3, 1, 4, 1, '', 0, 1, ['Nitrogen, N₂', 'Water, H₂O', 'Carbon dioxide, CO₂', 'Ozone, O₃']]], `
local does = {{0, 0, 0, 0}, {1, 2, 0, 0}, {0, 2, 0, 0}, {1, 2, 0, 3}}
function start() p, act, t0 = -10, 0, 0 end
function changed() start() end
function step(dt)
  p = p + 110 * dt; t0 = t0 + dt; if p > 159 and act == 0 and does[V.m][V.k] > 0 then act = does[V.m][V.k]; t0 = 0; p = 400 end; if p > 330 and (act == 0 or t0 > 3.5) then p, act = -10, 0 end
end
function draw()
  local a, bend, far, turn = 0, 0, 0, 0; if act == 1 then turn = t0 * 4 elseif act == 2 then bend = 7 * math.sin(t0 * 18) elseif act == 3 then far = t0 * 40 end
  local at = V.m == 1 and {{-11, 0, BLUE, 12}, {11, 0, BLUE, 12}} or V.m == 2 and {{0, -5 - bend, RED, 13}, {-14, 8 + bend, PALE, 8}, {14, 8 + bend, PALE, 8}} or V.m == 3 and {{0, bend, {80, 80, 80}, 12}, {-23, -bend, RED, 12}, {23, -bend, RED, 12}} or {{0, -7 - bend, RED, 12}, {-20, 6 + bend, RED, 12}, {20 + far, 6 + bend - far / 2, RED, 12}}
  for _, q in ipairs(at) do local x, y = q[1] * math.cos(turn) - q[2] * math.sin(turn), q[1] * math.sin(turn) + q[2] * math.cos(turn); color(q[3]); disc(159 + x, 84 + y, q[4]); color(GREY); ring(159 + x, 84 + y, q[4]) end
  local col = ({ORANGE, RED, {230, 190, 0}, PURPLE})[V.k]; color(col); local l = {}; for i = 0, 24 do l[#l + 1] = p - i * 1.6; l[#l + 1] = 84 + 6 * math.sin((p - i * 1.6) / ({6, 3, 2, 1.2})[V.k]) end; pen('medium'); if p < 330 then poly(l, true) end; pen('thin')
  color(INK); text(({[0] = 'No effect: this light passes straight through', 'Absorbed: the molecule turns', 'Absorbed: the molecule vibrates and warms the air', 'Absorbed: the molecule breaks apart'})[does[V.m][V.k]], 159, 10, 11, 'c', 'b')
end`);
A('bragg', 'X-rays and crystals', W, 'X-rays bounce strongly off layers of atoms only at certain angles.', [['a', 'Angle', 20, 5, 85, 1, '°', 0, 1], ['l', 'X-ray', 0.15, 0.05, 0.25, 0.01, 'nm', 2, 1], ['d', 'Layer gap', 0.28, 0.2, 0.5, 0.02, 'nm', 2, 1]], STILL + `
function draw()
  local q = math.rad(V.a); local e = V.d * 100; local y1, y2 = 74, 74 + e; for r = 0, 2 do for i = 0, 13 do color(120, 150, 180); if y1 + r * e < 140 then disc(12 + i * 22.6, y1 + r * e, 4) end end end
  local c, s = math.cos(q), math.sin(q); color(RED); line(159 - 66 / s * c, y1 - 66, 159, y1); line(159, y1, 159 + 66 / s * c, y1 - 66); color(BLUE); local n = y2 - 8; line(159 - n / s * c, y2 - n, 159, y2); line(159, y2, 159 + n / s * c, y2 - n)
  local way = 2 * V.d * s; local m = way / V.l; local I = math.cos(math.pi * m) ^ 2; if I > 0.999 and m < 0.6 then I = 0 end; color(PALE); box(8, 146, 302, 8); color(GREEN); box(8, 146, 302 * I ^ 2, 8)
  color(INK); text('Extra path ' .. show(way, 3) .. ' nm = ' .. show(m, 2) .. ' wavelengths', 159, -1, 10, 'c', 'b'); text('Strength of the reflection: strongest at a whole number', 8, 156, 9)
end`);

/* ---------- electricity ---------- */
A('field', 'Electric field', C, 'Drag two charges and see which way a positive charge would be pushed.', [['a', 'Charge A', 3, -5, 5, 1, 'µC', 0, 1], ['b', 'Charge B', -3, -5, 5, 1, 'µC', 0, 1]], `
still = true
function start() P = {{105, 84}, {213, 84}} end
function step() end
function handles() return P end
function dragged(i, x, y) P[i] = {x, y} end
function draw()
  for i = 0, 15 do for j = 0, 8 do
    local x, y, ex, ey = 9 + i * 20, 6 + j * 19.5, 0, 0; local near = false
    for k, q in ipairs({V.a, V.b}) do local dx, dy = x - P[k][1], y - P[k][2]; local r2 = dx * dx + dy * dy; if r2 < 130 then near = true end; local f = q / math.max(r2, 60) ^ 1.5; ex = ex + f * dx; ey = ey + f * dy end
    local e = math.sqrt(ex * ex + ey * ey); if e > 0 and not near then local s = math.max(40, 205 - 26 * math.log(1 + e * 60000)); color(s, s, s); arrow(x - ex / e * 7, y - ey / e * 7, x + ex / e * 7, y + ey / e * 7) end
  end end
  for k, q in ipairs({V.a, V.b}) do color(q > 0 and RED or q < 0 and BLUE or GREY); disc(P[k][1], P[k][2], 10); color(WHITE); text(q > 0 and '+' or q < 0 and '−' or '0', P[k][1], P[k][2] - 8, 12, 'c', 'b') end
end`);
A('charge', 'Force between charges', C, 'Like charges push apart, unlike charges pull together.', [['a', 'Charge A', 4, -10, 10, 1, 'µC', 0, 1], ['b', 'Charge B', -6, -10, 10, 1, 'µC', 0, 1], ['r', 'Distance', 5, 2, 10, 0.5, 'cm', 1, 1]], STILL + `
function draw()
  local F = 8.99 * V.a * V.b / V.r ^ 2 * 10; local x1, x2 = 159 - V.r * 11, 159 + V.r * 11; local function ball(x, q, n) color(q > 0 and RED or q < 0 and BLUE or GREY); disc(x, 82, 14); color(WHITE); text((q > 0 and '+' or '') .. show(q, 0), x, 74, 11, 'c', 'b'); color(INK); text(n, x, 99, 10, 'c') end; ball(x1, V.a, 'A'); ball(x2, V.b, 'B')
  if F ~= 0 then local n = math.min(34, 5 + 6 * math.log(1 + math.abs(F))) * (F > 0 and -1 or 1); pen('medium'); color(GREEN); arrow(x1, 54, x1 + n, 54); arrow(x2, 54, x2 - n, 54); pen('thin') end
  color(INK); text('Force on each = ' .. show(math.abs(F), 1) .. ' N', 159, 8, 12, 'c', 'b'); text(F > 0 and 'They push apart' or F < 0 and 'They pull together' or 'No force', 159, 26, 10, 'c'); color(GREY); line(x1, 122, x2, 122); text(show(V.r) .. ' cm', 159, 125, 10, 'c'); text('F = k × A × B ÷ distance²', 159, 150, 9, 'c')
end`);
A('static', 'Static charge', C, 'Rub a plastic rod with a cloth, then bring it near bits of paper.', [['n', 'Rubs', 0, 0, 20, 1, '', 0, 1], ['d', 'Rod height', 8, 1, 10, 1, 'cm', 0, 1]], STILL + `
function draw()
  local y = 118 - V.d * 8.5; color(190, 90, 150); box(20, 18, 60, 60); color(WHITE); text('cloth', 50, 40, 10, 'c'); color(80, 140, 200); box(120, y - 14, 170, 14); color(INK); text('rod', 283, y - 28, 9, 'r')
  for i = 1, V.n do color(BLUE); text('−', 122 + (i - 1) * 8, y - 16, 11, 'l', 'b'); color(RED); text('+', 22 + (i - 1) % 7 * 8, 18 + math.floor((i - 1) / 7) * 18, 11, 'l', 'b') end
  local pull = V.n / V.d ^ 2 * 10; for i = 0, 9 do local need = 1.5 + i * 1.6; local up = pull > need; local x = 130 + i * 16; color(245, 235, 200); local v = up and y or 146; box(x, v, 10, 5); color(GREY); frame(x, v, 10, 5) end; color(170, 140, 110); box(110, 152, 190, 6)
  color(INK); text(V.n == 0 and 'Rub the rod: electrons move from the cloth to the rod' or V.n .. ' units of charge moved from the cloth to the rod', 8, 2, 9); text('Cloth is ' .. (V.n > 0 and '+' or 'neutral'), 20, 84, 9)
end`);
A('plates', 'Capacitor', C, 'Bigger plates closer together hold more charge for the same voltage.', [['v', 'Battery', 6, 0, 12, 0.5, 'V', 1, 1], ['a', 'Plates', 200, 100, 400, 20, 'mm²', 0, 1], ['d', 'Gap', 4, 1, 10, 0.5, 'mm', 1, 1]], STILL + `
function draw()
  local K = 8.854e-3 * V.a / V.d; local q = K * V.v; local w = 3.6 * math.sqrt(V.a); local h = V.d * 6; local y1, y2 = 84 - h / 2, 84 + h / 2; color(60, 60, 60); pen('medium'); line(24, 74, 24, 20); line(24, 20, 110, 20); line(110, 20, 110, y1); line(24, 94, 24, 150); line(24, 150, 110, 150); line(110, 150, 110, y2); line(12, 74, 36, 74); line(17, 94, 31, 94); pen('thin')
  color(170, 178, 186); box(110 - w / 2, y1 - 5, w, 5); box(110 - w / 2, y2, w, 5); local n = math.floor(q * 2 + 0.5); for i = 1, math.min(n, 24) do local x = 110 - w / 2 + w * (i - 0.5) / math.min(n, 24); color(RED); text('+', x, y1 - 18, 9, 'c', 'b'); color(BLUE); text('−', x, y2 + 4, 9, 'c', 'b') end
  local m = math.floor(V.v / V.d * 4 + 0.5); color(GREEN); for i = 1, math.min(m, 16) do local x = 110 - w / 2 + w * (i - 0.5) / math.min(m, 16); arrow(x, y1 + 1, x, y2 - 1) end
  color(INK); text('Capacitance', 206, 16, 10); text(show(K, 2) .. ' pF', 206, 29, 13, 'l', 'b'); text('Charge ' .. show(q, 2) .. ' pC', 206, 54, 10); text('Energy ' .. show(q * V.v / 2, 2) .. ' pJ', 206, 69, 10); text('Field ' .. show(V.v / V.d, 2) .. ' V/mm', 206, 84, 10)
end`);
A('charging', 'Charging a capacitor', C, 'The voltage rises quickly at first, then more and more slowly.', [['s', 'Switch', 1, 1, 2, 1, '', 0, 1, ['Switch: charge', 'Switch: discharge']], ['r', 'Resistor', 10, 1, 50, 1, 'kΩ', 0, 1], ['c', 'Capacitor', 200, 50, 500, 50, 'µF', 0, 1]], `
function start() v, log = 0, {{0, 0}} end
function step(dt) local goal = V.s == 1 and 9 or 0; v = goal + (v - goal) * math.exp(-dt / (V.r * V.c / 1000)); log[#log + 1] = {time, v}; if time > 20 then stop() end end
function draw()
  local g = graph(34, 24, 200, 122, 0, 20, 0, 9.5); color(232, 236, 240); line(34, g.y(9), 234, g.y(9)); color(GREY); text('9 V', 31, g.y(9) - 7, 9, 'r'); text('20 s', 234, 149, 9, 'r'); color(RED); pen('medium'); g.list(log); pen('thin')
  local tau = V.r * V.c / 1000; color(INK); text('Voltage ' .. show(v, 2) .. ' V', 34, 4, 11, 'l', 'b'); text('Time ' .. show(time) .. ' s', 234, 5, 10, 'r'); local i = ((V.s == 1 and 9 or 0) - v) / V.r; text('Current', 244, 30, 9); text(show(i, 3) .. ' mA', 244, 42, 11); text('R × C', 244, 66, 9); text(show(tau, 1) .. ' s', 244, 78, 11); text('63% of the', 244, 100, 9); text('change in', 244, 111, 9); text('this time', 244, 122, 9)
end`);
A('resist', 'Resistance of a wire', C, 'Long, thin wires resist more than short, thick ones.', [['p', 'Material', 0.5, 0.05, 1, 0.05, 'Ω cm', 2, 1], ['l', 'Length', 10, 1, 20, 1, 'cm', 0, 1], ['a', 'Area', 5, 1, 15, 0.5, 'cm²', 1, 1]], STILL + `
function draw()
  local h = 13 * math.sqrt(V.a); local w = 12 * V.l; local x = 159 - w / 2; color(225, 170, 110); box(x, 88 - h / 2, w, h); color(200, 140, 80); disc(x, 88, h / 2.4); color(240, 195, 140); disc(x + w, 88, h / 2.4)
  color(90, 60, 30); local n = math.floor(V.p * w * h / 60); for i = 1, n do disc(x + (i * 61.8 * 7) % w, 88 - h / 2 + 3 + (i * 38.2 * 3) % math.max(1, h - 6), 1.4) end; color(INK); text('Resistance = ' .. show(V.p * V.l / V.a, 2) .. ' Ω', 159, 6, 14, 'c', 'b'); text('material × length ÷ area', 159, 28, 10, 'c'); text('More dots: a material that conducts less well', 159, 150, 9, 'c')
end`);
A('magnet', 'Magnet and compass', C, 'Drag the compass around the magnet. The red end points along the field.', [['s', 'Strength', 60, 10, 100, 5, '%', 0, 1], ['f', 'Poles', 1, 1, 2, 1, '', 0, 1, ['Poles: S to N', 'Poles: N to S']]], `
still = true
function start() P = {{236, 44}} end
function step() end
function handles() return P end
function dragged(_, x, y) P[1] = {x, y} end
local function B(x, y) local s = V.f == 1 and 1 or -1; local ex, ey = 0, 0; for _, q in ipairs({{189, s}, {129, -s}}) do local dx, dy = x - q[1], y - 84; local r = math.max(dx * dx + dy * dy, 30) ^ 1.5; ex = ex + q[2] * dx / r; ey = ey + q[2] * dy / r end; return ex, ey end
local function needle(x, y, n) local a, b = B(x, y); local e = math.sqrt(a * a + b * b); if e == 0 then return end; a, b = a / e * n, b / e * n; pen(n > 9 and 'medium' or 'thin'); color(RED); line(x, y, x + a, y + b); color(120, 130, 140); line(x, y, x - a, y - b); pen('thin'); return e end
function draw()
  for i = 0, 13 do for j = 0, 7 do local x, y = 12 + i * 22.6, 10 + j * 21.5; if not (x > 114 and x < 204 and y > 66 and y < 102) then needle(x, y, 7) end end end
  local n = V.f == 1; color(n and BLUE or RED); box(119, 70, 40, 28); color(n and RED or BLUE); box(159, 70, 40, 28); color(WHITE); text(n and 'S' or 'N', 139, 76, 12, 'c', 'b'); text(n and 'N' or 'S', 179, 76, 12, 'c', 'b')
  local x, y = P[1][1], P[1][2]; color(WHITE); disc(x, y, 17); color(60, 60, 60); ring(x, y, 17); local e = needle(x, y, 14) or 0; color(255, 255, 255); box(214, 156, 104, 13); color(INK); text('Field ' .. show(e * V.s * 100, 1) .. ' units', 314, 156, 9, 'r')
end`);
A('coil', 'Magnet through a coil', C, 'A moving magnet makes a voltage. A magnet at rest makes none.', [['v', 'Moving', 3, 0, 8, 0.5, '', 1, 1], ['n', 'Turns', 5, 1, 10, 1, '', 0, 1], ['s', 'Strength', 60, 10, 100, 10, '%', 0, 1]], `
local function flux(x) return 1 / (1 + (x / 34) ^ 2) ^ 1.5 end
function start() a, e, log = 0, 0, {}; x = -100 end
function step(dt) local o = flux(x); a = a + V.v * dt * 0.7; x = -100 * math.cos(a); e = -(flux(x) - o) / dt * V.n * V.s / 100; log[#log + 1] = e; if #log > 280 then table.remove(log, 1) end end
function draw()
  local n = math.min(1, math.abs(e) / 5); color(255, 255 - 20 * n, 255 - 215 * n); disc(159, 16, 9 + 4 * n); color(60, 60, 60); ring(159, 16, 9); color(200, 120, 50); pen('medium'); for i = 1, V.n do arc(159 - V.n * 4 + i * 8 - 10, 58, 28, 90, 180) end
  color(60, 60, 60); line(159 - 6, 24, 159 - V.n * 4, 30); line(159 + 6, 24, 159 + V.n * 4 - 2, 30); pen('thin'); color(BLUE); box(159 + x - 26, 50, 26, 16); color(RED); box(159 + x, 50, 26, 16); color(WHITE); text('S', 146 + x, 51, 10, 'c', 'b'); text('N', 172 + x, 51, 10, 'c', 'b')
  color(200, 120, 50); pen('medium'); for i = 1, V.n do arc(159 - V.n * 4 + i * 8 - 10, 58, 28, -90, 180) end; pen('thin'); local g = graph(16, 98, 292, 64, 0, 280, -12, 12); color(GREEN); local l = {}; for i, v in ipairs(log) do l[i] = {i, math.max(-12, math.min(12, v))} end; pen('medium'); g.list(l); pen('thin'); color(INK); text('Voltage ' .. show(e, 1), 20, 94, 10, 'l', 'b')
end`);
A('dynamo', 'Generator', C, 'A coil turning in a magnetic field makes alternating voltage.', [['w', 'Turning', 1, 0.2, 3, 0.1, '/s', 1, 1], ['n', 'Turns', 50, 10, 100, 10, '', 0, 1], ['b', 'Field', 0.2, 0.1, 0.5, 0.05, 'T', 2, 1]], `
function start() a, log = 0, {} end
local function volts() return V.n * V.b * 0.02 * 2 * math.pi * V.w * math.sin(a) end
function step(dt) a = a + 2 * math.pi * V.w * dt; log[#log + 1] = volts(); if #log > 190 then table.remove(log, 1) end end
function draw()
  color(BLUE); box(6, 40, 18, 80); color(RED); box(98, 40, 18, 80); color(WHITE); text('S', 15, 72, 12, 'c', 'b'); text('N', 107, 72, 12, 'c', 'b'); color(PALE); for i = 0, 4 do arrow(96, 48 + i * 16, 27, 48 + i * 16) end
  local x, y = 28 * math.cos(a), 28 * math.sin(a); color(200, 120, 50); pen('thick'); line(61 - x, 80 - y, 61 + x, 80 + y); pen('thin'); disc(61 - x, 80 - y, 4); disc(61 + x, 80 + y, 4); color(60, 60, 60); disc(61, 80, 3)
  local top = V.n * V.b * 0.02 * 2 * math.pi * V.w; local g = graph(130, 24, 180, 120, 0, 190, -20, 20); color(GREEN); pen('medium'); local l = {}; for i, v in ipairs(log) do l[i] = {i, v} end; g.list(l); pen('thin'); color(INK); text('Now ' .. show(volts(), 2) .. ' V', 130, 4, 11, 'l', 'b'); text('Highest ' .. show(top, 2) .. ' V', 310, 4, 10, 'r'); color(GREY); text('20 V', 127, 18, 9, 'r')
end`);

/* ---------- atoms and quantum ---------- */
const EL = `local names = {'Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron', 'Carbon', 'Nitrogen', 'Oxygen', 'Fluorine', 'Neon'}
local signs = {'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'}\n`;
A('atom', 'Make an atom', Q, 'Protons decide the element, neutrons the isotope, electrons the charge.', [['p', 'Protons', 6, 1, 10, 1, '', 0, 1], ['n', 'Neutrons', 6, 0, 12, 1, '', 0, 1], ['e', 'Electrons', 6, 0, 10, 1, '', 0, 1]], EL + `local firm = {{0, 1}, {1, 2}, {3, 4}, {5}, {5, 6}, {6, 7}, {7, 8}, {8, 9, 10}, {10}, {10, 11, 12}}
` + STILL + `
function draw()
  color(PALE); ring(90, 84, 38); ring(90, 84, 68); for i = 1, V.e do local s = i <= 2; local a = (s and i * math.pi or (i - 2) * math.pi / 4) - math.pi / 2; local r = s and 38 or 68; color(BLUE); disc(90 + r * math.cos(a), 84 + r * math.sin(a), 4) end
  local p, n = V.p, V.n; for i = 1, V.p + V.n do local up = (i % 2 == 1 and p > 0) or n == 0; if up then p = p - 1; color(RED) else n = n - 1; color(150, 156, 162) end; local r = 4.1 * math.sqrt(i - 1); disc(90 + r * math.cos(i * 2.4), 84 + r * math.sin(i * 2.4), 5) end
  local ok = false; for _, v in ipairs(firm[V.p]) do ok = ok or v == V.n end; local c = V.p - V.e; color(INK); text(names[V.p], 190, 10, 14, 'l', 'b'); color(GREY); frame(190, 36, 74, 62); color(INK); text(signs[V.p], 227, 50, 24, 'c', 'b'); text(V.p + V.n, 194, 38, 11); text(V.p, 194, 82, 11); text(c == 0 and '' or (math.abs(c) > 1 and math.abs(c) or '') .. (c > 0 and '+' or '−'), 260, 38, 11, 'r')
  text('Mass number ' .. V.p + V.n, 190, 106, 10); text(c == 0 and 'Neutral atom' or c > 0 and 'Positive ion' or 'Negative ion', 190, 120, 10); text(ok and 'Stable nucleus' or 'Unstable nucleus', 190, 134, 10)
end`);
A('bond', 'Two atoms and a bond', Q, 'Atoms pull together, then push back when they get too close.', [['e', 'Attraction', 60, 20, 100, 10, '', 0, 0], ['s', 'Atom size', 30, 20, 40, 2, ''], ['r', 'Start gap', 55, 34, 110, 1, '']], `
local function U(r) local q = (V.s / r) ^ 6; return 4 * V.e * q * (q - 1) end
local function F(r) local q = (V.s / r) ^ 6; return 24 * V.e * q * (2 * q - 1) / r end
function start() r, v = math.max(V.r, V.s * 1.02), 0 end
function step(dt) for _ = 1, 20 do v = v + F(r) * 6 * dt / 20; r = r + v * dt / 20 end; if r > 250 then stop() end end
function draw()
  color(BLUE); disc(60, 34, V.s / 2); color(RED); disc(60 + r, 34, V.s / 2); pen('medium'); color(GREEN); local f = math.max(-40, math.min(40, F(r) * 8)); if math.abs(f) > 1 then arrow(60 + r, 34, 60 + r + f, 34) end; pen('thin')
  local g = graph(60, 66, 250, 88, 0.1, 250, -105, 105); color(INK); pen('medium'); local l = {}; for x = V.s * 0.9, 250, 1.5 do l[#l + 1] = {x, U(x)} end; g.list(l); pen('thin'); color(RED); disc(g.x(r), g.y(math.min(105, U(r))), 4); color(PALE); local e = U(r) + v * v / 12; if e < 105 then line(60, g.y(e), 310, g.y(e)) end
  color(GREY); text('energy', 56, 64, 9, 'r'); text('gap', 310, 112, 9, 'r'); color(INK); text(F(r) > 0 and 'Pushing apart' or 'Pulling together', 310, 4, 10, 'r'); text('Best gap ' .. show(V.s * 1.1225, 1), 310, 154, 9, 'r')
end`);
A('levels', 'Light from hydrogen', Q, 'An electron drops to a lower level and gives out light of one exact colour.', [['h', 'From level', 3, 2, 7, 1, '', 0, 1], ['l', 'To level', 2, 1, 6, 1, '', 0, 1]], `
function start() t = 0 end
function step(dt) t = (t + dt) % 2.4 end
function changed() t = 0 end
function draw()
  local lo = math.min(V.l, V.h - 1); local nm = 91.127 / (1 / lo ^ 2 - 1 / V.h ^ 2); local function y(n) return 20 + 120 / n ^ 1.2 end; color(GREY); for n = 1, 7 do line(40, y(n), 130, y(n)); if n < 5 then text(n, 36, y(n) - 7, 9, 'r') end end
  local s = math.min(1, t / 0.8); local e = y(V.h) + (y(lo) - y(V.h)) * s; color(PURPLE); pen('medium'); arrow(85, y(V.h), 85, y(lo)); pen('thin'); color(BLUE); disc(85, e, 5)
  if nm > 750 or nm < 380 then color(130, 130, 130) else color(light(nm)) end; if t > 0.8 then local l = {}; for i = 0, 30 do l[#l + 1] = 100 + (t - 0.8) * 130 + i * 1.6; l[#l + 1] = e + 7 * math.sin(i * 0.9) end; pen('medium'); poly(l, true); pen('thin') end
  color(INK); text(show(nm, 0) .. ' nm', 312, 14, 16, 'r', 'b'); text(nm < 380 and 'Ultraviolet' or nm > 750 and 'Infrared' or 'You can see this light', 312, 33, 10, 'r'); text('Energy ' .. show(1239.8 / nm, 2) .. ' eV', 312, 45, 10, 'r'); text('Level ' .. V.h .. ' to level ' .. lo, 40, 154, 10)
  for n = 400, 700, 4 do color(light(n)); box(180 + (n - 380) * 0.36, 124, 2.8, 14) end; if nm >= 380 and nm <= 750 then color(BLACK); box(180 + (nm - 380) * 0.36 - 0.7, 118, 1.6, 26) end
end`);
A('knock', 'Light knocks out electrons', Q, 'Below a certain frequency no electrons leave the metal, however bright the light.', [['l', 'Light', 350, 200, 700, 10, 'nm', 0, 1], ['i', 'Brightness', 50, 0, 100, 10, '%', 0, 1], ['m', 'Metal', 1, 1, 3, 1, '', 0, 1, ['Sodium', 'Zinc', 'Copper']]], `
local need = {2.28, 4.3, 4.65}
function start() es, ps, w = {}, {}, 0 end
function step(dt)
  w = w + dt * V.i / 100 * 12; while w > 1 do w = w - 1; ps[#ps + 1] = {70 + math.random() * 60, 10, 20 + math.random() * 100} end
  for i = #ps, 1, -1 do local p = ps[i]; p[1] = p[1] - 120 * dt * (p[1] - 26) / 80 - 20 * dt; p[2] = p[2] + (p[3] - p[2]) * 3 * dt; if p[1] < 26 then table.remove(ps, i); local E = 1239.8 / V.l - need[V.m]; if E > 0 and math.random() < 0.6 then es[#es + 1] = {26, p[3], 70 * math.sqrt(E)} end end end
  for i = #es, 1, -1 do es[i][1] = es[i][1] + es[i][3] * dt; if es[i][1] > 210 then table.remove(es, i) end end
end
function draw()
  color(150, 156, 162); box(10, 14, 16, 140); if V.l < 380 then color(PURPLE) else color(light(V.l)) end; for _, p in ipairs(ps) do line(p[1], p[2], p[1] + 9, p[2] - 5) end; color(BLUE); for _, e in ipairs(es) do disc(e[1], e[2], 3) end
  local E = 1239.8 / V.l; color(INK); text('Each photon', 222, 12, 9); text(show(E, 2) .. ' eV', 222, 23, 12, 'l', 'b'); text('Needed to escape', 222, 46, 9); text(show(need[V.m], 2) .. ' eV', 222, 57, 12, 'l', 'b'); text('Electron keeps', 222, 80, 9); text(E > need[V.m] and show(E - need[V.m], 2) .. ' eV' or 'none leave', 222, 91, 12, 'l', 'b'); text(({'Sodium', 'Zinc', 'Copper'})[V.m], 34, 144, 9); text('needs light under', 222, 118, 9); text(show(1239.8 / need[V.m], 0) .. ' nm', 222, 129, 11)
end`);
A('scatter', 'Inside the atom', Q, 'Most alpha particles pass through gold. A few bounce off the tiny nucleus.', [['z', 'Protons', 79, 20, 100, 1, '', 0, 1], ['u', 'Energy', 100, 50, 200, 10, '%', 0, 1]], `
function start() ps, old, all, back = {}, {}, 0, 0; w = 0 end
function step(dt)
  w = w + dt * 4; if w > 1 then w = w - 1; ps[#ps + 1] = {x = 4, y = 84 + (math.random() - 0.5) * 130, vx = 130 * math.sqrt(V.u / 100), vy = 0, t = {}} end
  for i = #ps, 1, -1 do local p = ps[i]
    for _ = 1, 4 do local dx, dy = p.x - 180, p.y - 84; local r = math.max(3, math.sqrt(dx * dx + dy * dy)); local f = V.z * 1500 / r ^ 3; p.vx = p.vx + f * dx * dt / 4; p.vy = p.vy + f * dy * dt / 4; p.x = p.x + p.vx * dt / 4; p.y = p.y + p.vy * dt / 4 end
    p.t[#p.t + 1] = p.x; p.t[#p.t + 1] = p.y; if p.x < 2 or p.x > 316 or p.y < 2 or p.y > 168 then all = all + 1; if p.vx < 0 then back = back + 1 end; old[#old + 1] = p.t; if #old > 14 then table.remove(old, 1) end; table.remove(ps, i) end
  end
end
function draw()
  color(PALE); for _, t in ipairs(old) do if #t >= 4 then poly(t, true) end end; color(BLUE); for _, p in ipairs(ps) do if #p.t >= 4 then poly(p.t, true) end end; color(RED); for _, p in ipairs(ps) do disc(p.x, p.y, 3) end; color(ORANGE); disc(180, 84, 3 + V.z / 30)
  color(INK); text('Fired ' .. all .. '   Came back ' .. back, 6, 4, 10, 'l', 'b')
end`);
A('well', 'Particle in a box', Q, 'A trapped electron can only have certain energies.', [['n', 'Level', 2, 1, 6, 1, '', 0, 1], ['w', 'Box width', 1, 0.5, 2, 0.1, 'nm', 1, 1]], `
function start() end
function step() end
function draw()
  local E = 0.376 * V.n ^ 2 / V.w ^ 2; local w = 100 * V.w; local x = 159 - w / 2; local function wave(s) return math.sin(V.n * math.pi * s / V.w) end
  color(90, 100, 110); box(x - 5, 20, 5, 138); box(x + w, 20, 5, 138); local g = graph(x, 22, w, 62, 0, V.w, -1.1, 1.1); color(BLUE); pen('medium'); local c = math.cos(time * (1 + V.n)); g.curve(function(s) return wave(s) * c end, 80); g = graph(x, 92, w, 64, 0, V.w, 0, 1.1); color(RED); g.curve(function(s) return wave(s) ^ 2 end, 80); pen('thin')
  color(INK); text('Energy ' .. show(E, 2) .. ' eV', 159, 3, 12, 'c', 'b'); if x > 52 then text('wave', x - 10, 46, 9, 'r'); text('chance of', x - 10, 108, 9, 'r'); text('finding it', x - 10, 119, 9, 'r') end
end`);
})(self.Venus);
