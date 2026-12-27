/* Ready-made simulations. Each one is an ordinary Lua script for a script page, so it can be opened, changed and saved
   in a .tns document. The part every simulation shares (KIT) draws the sliders and buttons and scales the picture. */
(function (G) {
'use strict';
const { el } = G;
const KIT = String.raw`
------------------------------------------------------------
-- Shared part: sliders, buttons, drawing. Change with care.
------------------------------------------------------------
V, time, W, H = {}, 0, 318, 212
local running, picked, held, k, ox, oy, gc = false, 1, nil, 1, 0, 0, nil
local FONTS = {7, 9, 10, 11, 12, 16, 24}
for _, s in ipairs(set) do V[s.key] = s.v end

local function X(x) return math.floor(ox + x * k + 0.5) end
local function Y(y) return math.floor(oy + y * k + 0.5) end
local function L(d) return math.floor(d * k + 0.5) end
RED, GREEN, BLUE, PURPLE, ORANGE = {214, 69, 65}, {40, 150, 80}, {0, 121, 193}, {150, 80, 170}, {240, 150, 40}
INK, GREY, PALE, WHITE, BLACK = {40, 40, 40}, {150, 150, 150}, {215, 221, 227}, {255, 255, 255}, {0, 0, 0}
function color(r, g, b) if type(r) == 'table' then r, g, b = r[1], r[2], r[3] end; gc:setColorRGB(math.floor(r), math.floor(g), math.floor(b)) end
function pen(w, style) gc:setPen(w or 'thin', style or 'smooth') end
function line(a, b, c, d) gc:drawLine(X(a), Y(b), X(c), Y(d)) end
function box(x, y, w, h) gc:fillRect(X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y)) end
function frame(x, y, w, h) gc:drawRect(X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y)) end
function disc(x, y, r) gc:fillArc(X(x - r), Y(y - r), L(2 * r), L(2 * r), 0, 360) end
function ring(x, y, r) gc:drawArc(X(x - r), Y(y - r), L(2 * r), L(2 * r), 0, 360) end
function arc(x, y, r, from, sweep) gc:drawArc(X(x - r), Y(y - r), L(2 * r), L(2 * r), from, sweep) end
function poly(p, open)
  local q = {}
  for i = 1, #p, 2 do q[i] = X(p[i]); q[i + 1] = Y(p[i + 1]) end
  if open then gc:drawPolyLine(q) else gc:fillPolygon(q) end
end
-- the size is made smaller when the text wouldn't fit (room, or the edge of the screen)
function text(s, x, y, size, align, style, room)
  room = room or (align == 'c' and 2 * math.min(x, 318 - x) or align == 'r' and x or 318 - x) - 2
  local w
  for i = #FONTS, 1, -1 do
    if FONTS[i] <= (size or 9) * k + 0.5 or i == 1 then
      gc:setFont('sansserif', style or 'r', FONTS[i]); w = gc:getStringWidth(s)
      if w <= room * k then break end
    end
  end
  gc:drawString(s, X(x) - (align == 'c' and w / 2 or align == 'r' and w or 0), Y(y), 'top')
end
function arrow(a, b, c, d)
  line(a, b, c, d)
  local n = math.sqrt((c - a) ^ 2 + (d - b) ^ 2)
  if n < 3 then return end
  local p, q = (c - a) / n * 5, (d - b) / n * 5
  poly({c, d, c - p - q * 0.6, d - q + p * 0.6, c - p + q * 0.6, d - q - p * 0.6})
end
function show(v, places) return (string.format('%.' .. (places or 1) .. 'f', v):gsub('^%-', '\226\136\146')) end
-- bars({{'KE', 12, r, g, b}, ...}, largest, x, y, width, height)
function bars(l, top, x, y, w, h)
  local n, b = #l, w / #l
  color(110, 110, 110); line(x, y + h, x + w, y + h)
  for i, e in ipairs(l) do
    local t = math.max(0, math.min(1, e[2] / top)) * h
    color(e[3], e[4], e[5]); box(x + (i - 0.8) * b, y + h - t, b * 0.6, t)
    color(40, 40, 40); text(e[1], x + (i - 0.5) * b, y + h + 1, 9, 'c')
    text(show(e[2], 0), x + (i - 0.5) * b, y + h - t - 14, 9, 'c')
  end
end
function stop() running = false end
-- graph(x, y, width, height, x from, x to, y from, y to): axes, then g.x(v), g.y(v), g.curve(f), g.list({{x, y}, ...})
function graph(x, y, w, h, a, b, c, d)
  local g = {}
  function g.x(v) return x + (v - a) / (b - a) * w end
  function g.y(v) return y + h - (v - c) / (d - c) * h end
  function g.list(l)
    local q = {}
    for i = 1, #l + 1 do
      local p = l[i]
      if p and p[2] == p[2] and p[2] >= c - 1e-9 and p[2] <= d + 1e-9 then q[#q + 1] = g.x(p[1]); q[#q + 1] = g.y(p[2])
      else if #q >= 4 then poly(q, true) end; q = {} end
    end
  end
  function g.curve(f, n) local l = {}; n = n or 100; for i = 0, n do local v = a + (b - a) * i / n; l[i + 1] = {v, f(v)} end; g.list(l) end
  color(GREY); pen('thin')
  local ax, ay = math.max(a, math.min(b, 0)), math.max(c, math.min(d, 0))
  line(x, g.y(ay), x + w, g.y(ay)); line(g.x(ax), y, g.x(ax), y + h)
  return g
end
-- the colour of light with this wavelength in nm
function light(n)
  local r, g, b = 0, 0, 0
  if n < 380 or n > 750 then return 120, 120, 120 end
  if n < 440 then r, b = (440 - n) / 60, 1 elseif n < 490 then g, b = (n - 440) / 50, 1 elseif n < 510 then g, b = 1, (510 - n) / 20
  elseif n < 580 then r, g = (n - 510) / 70, 1 elseif n < 645 then r, g = 1, (645 - n) / 65 else r = 1 end
  local f = n < 420 and 0.5 + 0.5 * (n - 380) / 40 or n > 690 and 0.4 + 0.6 * (750 - n) / 60 or 1
  return 255 * r * f, 235 * g * f, 255 * b * f
end

local function layout()
  k = math.min(W / 318, H / 212)
  ox, oy = (W - 318 * k) / 2, (H - 212 * k) / 2
end
local function reset() running = false; time = 0; start() end
local function toggle() if not still then running = not running end end
local function place(i) local a = still and 8 or 70; local w = (314 - a) / #set; return a + (i - 1) * w, w - 10 end
local function change(i, v)
  local s = set[i]
  v = math.floor((v - s.lo) / s.step + 0.5) * s.step + s.lo
  v = math.max(s.lo, math.min(s.hi, v))
  if v == V[s.key] then return end
  V[s.key] = v
  if s.live then if changed then changed(s.key) end else reset() end
end
-- put(key, value) moves a slider from the script
function put(key, v) for i, s in ipairs(set) do if s.key == key then change(i, v) end end end
local function redraw() platform.window:invalidate() end

function on.construction() start() timer.start(0.04) end
function on.resize(w, h) W, H = w, h; layout() end
function on.timer() if running then for _ = 1, 2 do step(0.02); time = time + 0.02 end redraw() end end
function on.paint(g)
  gc = g
  W, H = platform.window:width(), platform.window:height(); layout()
  color(255, 255, 255); gc:fillRect(0, 0, W, H)
  color(0, 0, 0); pen('thin'); draw()
  color(236, 240, 244); box(0, 170, 318, 42); color(200, 206, 212); pen('thin'); line(0, 170, 318, 170)
  if not still then
    color(0, 121, 193); box(6, 176, 28, 30); color(90, 100, 110); box(38, 176, 28, 30); color(255, 255, 255)
    if running then box(14, 184, 4, 14); box(22, 184, 4, 14) else poly({14, 183, 28, 191, 14, 199}) end
    box(45, 184, 3, 14); poly({60, 184, 60, 198, 49, 191})
  end
  for i, s in ipairs(set) do
    local x, w = place(i)
    local p = (V[s.key] - s.lo) / (s.hi - s.lo)
    if k >= 0.8 or i == picked then color(40, 48, 56); text(s.names and s.names[V[s.key]] or s.name .. ' ' .. show(V[s.key], s.places or 0) .. (s.unit and ' ' .. s.unit or ''), k < 0.8 and (still and 8 or 70) or x, 173, 9, 'l', 'r', k < 0.8 and 240 or w + 8) end
    color(170, 178, 186); box(x, 194, w, 3)
    if i == picked then color(0, 121, 193) else color(90, 100, 110) end
    disc(x + p * w, 195.5, 6)
  end
end
local function at(x, y) return (x - ox) / k, (y - oy) / k end
function on.mouseDown(x, y)
  local a, b = at(x, y)
  if b >= 170 then
    if not still and a < 36 then toggle() elseif not still and a < 68 then reset()
    else for i, s in ipairs(set) do local p, w = place(i); if a > p - 6 and a < p + w + 6 then picked, held = i, i; change(i, s.lo + (a - p) / w * (s.hi - s.lo)) end end end
  elseif handles then
    local best = 16; grip = nil
    for i, p in ipairs(handles()) do local d = math.sqrt((p[1] - a) ^ 2 + (p[2] - b) ^ 2); if d < best then best, grip = d, i end end
  end
  redraw()
end
function on.mouseMove(x, y)
  local a, b = at(x, y)
  if held then local s = set[held]; local p, w = place(held); change(held, s.lo + (a - p) / w * (s.hi - s.lo)); redraw()
  elseif grip then dragged(grip, math.max(2, math.min(316, a)), math.max(2, math.min(167, b))); redraw() end
end
function on.mouseUp() held, grip = nil, nil; redraw() end
function on.enterKey() toggle(); redraw() end
function on.charIn(c) if c == ' ' then toggle(); redraw() end end
function on.escapeKey() reset(); redraw() end
function on.tabKey() picked = picked % math.max(1, #set) + 1; redraw() end
function on.arrowLeft() local s = set[picked]; if not s then return end; change(picked, V[s.key] - s.step); redraw() end
function on.arrowRight() local s = set[picked]; if not s then return end; change(picked, V[s.key] + s.step); redraw() end
function on.deactivate() running = false end
toolpalette.register({{'Simulation', {'Play or pause (enter)', function() toggle() redraw() end}, {'Reset (esc)', function() reset() redraw() end}}})
`;
const S = []; const add = G.addSim = (id, name, area, about, set, body) => S.push({ id, name, area, about, code: `platform.apiLevel = '2.0'
-- ${name}
-- ${about}

-- Sliders: starting value (v), lowest (lo), highest (hi) and step can be changed here.
-- live = true means the slider can move while the simulation runs.
set = {
${set.map(s => `  {key='${s[0]}', name='${s[1]}', v=${s[2]}, lo=${s[3]}, hi=${s[4]}, step=${s[5]}${s[6] ? `, unit='${s[6]}'` : ''}${s[7] ? `, places=${s[7]}` : ''}${s[8] ? ', live=true' : ''}${s[9] ? `, names={${s[9].map(n => `'${n}'`).join(', ')}}` : ''}},`).join('\n')}
}
${body.replace(/^\n+|\s+$/g, '')}
${KIT}`.replace(/\n{3,}/g, '\n\n') });

add('fall', 'Lift, drop and energy', 'Energy and heat', 'Potential energy turns into kinetic energy as a ball falls.', [['m', 'Mass', 2, 1, 5, 0.5, 'kg', 1], ['h', 'Height', 10, 2, 15, 1, 'm'], ['g', 'Gravity', 9.8, 1.6, 24.8, 0.1, '', 1]], `
function start() y, v = V.h, 0 end
function step(dt)
  v = v + V.g * dt; y = y - v * dt
  if y <= 0 then y = 0; v = math.sqrt(2 * V.g * V.h); time = math.sqrt(2 * V.h / V.g) - dt; stop() end
end
function draw()
  local s = 130 / 15
  color(230, 236, 214); box(0, 150, 200, 20)
  color(150, 150, 150)
  for i = 0, 15, 5 do line(32, 150 - i * s, 38, 150 - i * s); text(i .. ' m', 29, 143 - i * s, 9, 'r') end
  line(38, 150, 38, 150 - 15 * s)
  color(214, 69, 65); disc(100, 142 - y * s, 8)
  color(30, 140, 60); pen('medium'); arrow(100, 142 - y * s, 100, 142 - y * s + 12 + V.g * V.m / 6); pen('thin')
  color(40, 40, 40); text('Time ' .. show(time, 2) .. ' s', 125, 6, 10); text('Speed ' .. show(v) .. ' m/s', 125, 21, 10); text('Height ' .. show(y) .. ' m', 125, 36, 10)
  local pe, ke = V.m * V.g * y, V.m * v * v / 2
  bars({{'PE', pe, 214, 69, 65}, {'KE', ke, 40, 150, 80}, {'Total', pe + ke, 0, 121, 193}}, V.m * V.g * V.h, 215, 24, 96, 126)
end`);
add('shot', 'Projectile motion', 'Motion and forces', 'A ball is launched at an angle. Earlier paths stay on the screen, to compare.', [['a', 'Angle', 45, 5, 85, 5, '°'], ['u', 'Speed', 22, 5, 30, 1, 'm/s'], ['g', 'Gravity', 9.8, 1.6, 24.8, 0.1, '', 1]], `
paths = {}
function start() 
  if path and #path > 4 then table.insert(paths, path); if #paths > 4 then table.remove(paths, 1) end end
  x, y, top, path = 0, 0, 0, {}
  vx, vy = V.u * math.cos(math.rad(V.a)), V.u * math.sin(math.rad(V.a))
end
function step(dt)
  local y0, v0 = y, vy
  x = x + vx * dt; y = y + vy * dt - V.g * dt * dt / 2; vy = vy - V.g * dt
  top = math.max(top, y)
  if y <= 0 then
    y = 0; time = 2 * V.u * math.sin(math.rad(V.a)) / V.g - dt; x = vx * (time + dt); vy = v0; stop()
  end
  path[#path + 1] = x; path[#path + 1] = y
end
local function px(x, y) return 14 + x * 2.85, 150 - y * 2.85 end
local function trace(p) local q = {}; for i = 1, #p, 2 do q[i], q[i + 1] = px(p[i], p[i + 1]) end; if #q >= 4 then poly(q, true) end end
function draw()
  color(230, 236, 214); box(0, 150, 318, 20); color(120, 120, 120)
  for i = 0, 100, 20 do local a = px(i, 0); line(a, 150, a, 154); text(i == 100 and '100 m' or i, a, 155, 9, 'c', 'r', 40) end
  color(190, 200, 210); for _, p in ipairs(paths) do trace(p) end
  color(0, 121, 193); pen('medium'); trace(path)
  local a, b = px(x, y); color(214, 69, 65); disc(a, b, 5)
  color(30, 140, 60); arrow(a, b, a + vx, b); color(150, 80, 170); arrow(a, b, a, b - vy); pen('thin')
  color(40, 40, 40); text('Time ' .. show(time, 2) .. ' s   Distance ' .. show(x) .. ' m   Highest ' .. show(top) .. ' m', 8, 4, 10)
end`);
add('pendulum', 'Pendulum', 'Motion and forces', 'Does the time for one swing depend on length, angle or gravity?', [['l', 'Length', 1, 0.2, 1.5, 0.1, 'm', 1], ['a', 'Angle', 20, 5, 80, 5, '°'], ['g', 'Gravity', 9.8, 1.6, 24.8, 0.1, '', 1]], `
function start() q, w, last, period = math.rad(V.a), 0, nil, nil end
function step(dt)
  for i = 1, 10 do
    local before = q
    w = w - V.g / V.l * math.sin(q) * dt / 10; q = q + w * dt / 10
    if before < 0 and q >= 0 then local t = time + i * dt / 10; if last then period = t - last end; last = t end
  end
end
function draw()
  color(120, 120, 120); box(70, 12, 60, 4)
  local r = 85 * V.l; local x, y = 100 + r * math.sin(q), 16 + r * math.cos(q)
  color(210, 216, 222); line(100, 16, 100, 150); color(60, 60, 60); line(100, 16, x, y)
  color(214, 69, 65); disc(x, y, 9)
  color(40, 40, 40); text('Time ' .. show(time, 2) .. ' s', 200, 8, 10)
  text(period and 'One swing ' .. show(period, 2) .. ' s' or 'Play to time a swing', 200, 23, 10)
  local pe, ke = V.g * V.l * (1 - math.cos(q)), (w * V.l) ^ 2 / 2
  local e = V.g * V.l * (1 - math.cos(math.rad(V.a)))
  bars({{'PE %', pe / e * 100, 214, 69, 65}, {'KE %', ke / e * 100, 40, 150, 80}}, 100, 215, 58, 80, 92)
end`);
add('spring', 'Mass on a spring', 'Motion and forces', 'Oscillations with a graph of displacement against time, and optional damping.', [['m', 'Mass', 0.5, 0.1, 2, 0.1, 'kg', 1], ['k', 'Spring', 20, 5, 60, 5, 'N/m'], ['c', 'Damping', 0, 0, 1, 0.1, '', 1]], `
function start() x, v, log = 1, 0, {} end
function step(dt)
  for _ = 1, 5 do v = v - (V.k * x + V.c * v) / V.m * dt / 5; x = x + v * dt / 5 end
  log[#log + 1] = x; if #log > 400 then table.remove(log, 1) end
end
function draw()
  local y = 80 + x * 40
  color(120, 120, 120); box(20, 4, 60, 4); color(60, 60, 60)
  local p = {50, 8}; for i = 1, 14 do p[#p + 1] = 50 + (i % 2 == 0 and 9 or -9); p[#p + 1] = 8 + (y - 14) * i / 15 end
  p[#p + 1] = 50; p[#p + 1] = y - 4; poly(p, true)
  local s = 10 + V.m * 5; color(0, 121, 193); box(50 - s, y - 4, 2 * s, 16)
  color(150, 150, 150); line(110, 80, 312, 80); line(110, 30, 110, 130); text('time', 312, 82, 9, 'r')
  color(214, 69, 65); pen('medium'); local q = {}
  for i, a in ipairs(log) do q[2 * i - 1] = 110 + i / 2; q[2 * i] = 80 + a * 40 end
  if #q >= 4 then poly(q, true) end; pen('thin')
  color(40, 40, 40); text('Period 2π√(m/k) = ' .. show(2 * math.pi * math.sqrt(V.m / V.k), 2) .. ' s', 110, 6, 10); text('Time ' .. show(time, 2) .. ' s', 110, 148, 10)
end`);
add('wave', 'Waves', 'Waves and light', 'A transverse and a longitudinal wave side by side. Speed is frequency times wavelength.', [['a', 'Amplitude', 20, 5, 30, 1, 'mm', 0, 1], ['l', 'Wavelength', 8, 3, 15, 1, 'cm', 0, 1], ['f', 'Frequency', 0.5, 0.1, 2, 0.1, 'Hz', 1, 1]], `
function start() phase = 0 end
function step(dt) phase = phase + 2 * math.pi * V.f * dt end
function draw()
  local n = 2 * math.pi / (V.l * 10)
  color(200, 206, 212); line(0, 55, 318, 55)
  for x = 4, 314, 5 do
    local d = math.sin(n * x - phase) * V.a
    if x == 154 then color(214, 69, 65) else color(0, 121, 193) end
    disc(x, 55 - d, x == 154 and 4 or 2)
  end
  for x = 4, 314, 5 do
    local d = math.sin(n * x - phase) * V.a / 3
    if x == 154 then color(214, 69, 65) else color(120, 130, 140) end
    pen(x == 154 and 'medium' or 'thin'); line(x + d, 104, x + d, 140)
  end
  pen('thin'); color(40, 40, 40); text('Transverse', 4, 2, 9, 'l', 'b'); text('Longitudinal', 4, 90, 9, 'l', 'b')
  text('Speed = ' .. show(V.f) .. ' Hz × ' .. V.l .. ' cm = ' .. show(V.f * V.l) .. ' cm/s', 314, 2, 10, 'r')
  color(150, 80, 170); line(20, 148, 20 + V.l * 10, 148); line(20, 144, 20, 152); line(20 + V.l * 10, 144, 20 + V.l * 10, 152); text('one wavelength', 20, 153, 9)
end`);
add('gas', 'Gas in a box', 'Energy and heat', 'Particles hit the walls. Pressure is measured from those hits.', [['t', 'Temperature', 300, 100, 900, 50, 'K', 0, 1], ['n', 'Particles', 40, 10, 100, 10, ''], ['w', 'Volume', 200, 80, 200, 10, 'cm³', 0, 1]], `
function changed(key)
  if key == 't' then for _, p in ipairs(gas) do p.vx = p.vx * math.sqrt(V.t / was); p.vy = p.vy * math.sqrt(V.t / was) end; was = V.t end
  if key == 'w' then for _, p in ipairs(gas) do p.x = math.min(p.x, V.w - 3) end end
end
function start()
  gas, was, hits, clock, P = {}, V.t, 0, 0, nil
  for i = 1, V.n do local a, s = math.random() * 2 * math.pi, math.sqrt(-2 * math.log(1 - math.random() * 0.98)) * math.sqrt(V.t) * 4; gas[i] = {x = 4 + math.random() * (V.w - 8), y = 4 + math.random() * 132, vx = s * math.cos(a), vy = s * math.sin(a)} end
end
function step(dt)
  local h = 140
  for _, p in ipairs(gas) do
    p.x = p.x + p.vx * dt; p.y = p.y + p.vy * dt
    if p.x < 3 then p.x = 3; p.vx = math.abs(p.vx); hits = hits + 2 * p.vx elseif p.x > V.w - 3 then p.x = V.w - 3; p.vx = -math.abs(p.vx); hits = hits - 2 * p.vx end
    if p.y < 3 then p.y = 3; p.vy = math.abs(p.vy); hits = hits + 2 * p.vy elseif p.y > h - 3 then p.y = h - 3; p.vy = -math.abs(p.vy); hits = hits - 2 * p.vy end
  end
  clock = clock + dt
  if clock >= 0.5 then local now = hits / clock / (2 * (V.w + h)) * 14.6; P = P and P * 0.7 + now * 0.3 or now; hits, clock = 0, 0 end
end
function draw()
  color(245, 248, 250); box(10, 16, V.w, 140); color(60, 60, 60); pen('medium'); frame(10, 16, V.w, 140); color(150, 150, 150); box(10 + V.w, 70, 8, 32); pen('thin')
  for _, p in ipairs(gas) do local s = math.min(1, math.sqrt(p.vx ^ 2 + p.vy ^ 2) / 220); color(40 + 190 * s, 90, 220 - 180 * s); disc(10 + p.x, 16 + p.y, 3) end
  color(40, 40, 40); text('Pressure', 232, 16, 10, 'l', 'b'); text(P and show(P, 0) .. ' kPa' or 'press play', 232, 30, 12)
  text('from wall hits', 232, 47, 9); text('Expected', 232, 72, 10, 'l', 'b'); text(show(V.n * V.t / V.w * 100 / 60, 0) .. ' kPa', 232, 86, 12); text('from nT ÷ V', 232, 103, 9)
end`);
add('ramp', 'Ramp with friction', 'Motion and forces', 'A box slides down a slope. Friction turns some of the energy into heat.', [['a', 'Angle', 30, 10, 50, 5, '°'], ['mu', 'Friction', 0.2, 0, 1, 0.05, '', 2], ['m', 'Mass', 3, 1, 10, 1, 'kg']], `
function start() s, v = 0, 0; local r = math.rad(V.a); acc = 9.8 * (math.sin(r) - V.mu * math.cos(r)) end
function step(dt)
  if acc <= 0 then stop() return end
  v = v + acc * dt; s = s + v * dt
  if s >= 5 then s = 5; v = math.sqrt(2 * acc * 5); stop() end
end
function draw()
  local r = math.rad(V.a); local len = 135; local bx, by = 25, 150
  local dx, dy = math.cos(r), math.sin(r)
  color(240, 170, 80); poly({bx, by, bx + len * dx, by, bx, by - len * dy}); color(60, 60, 60); text(V.a .. '°', bx + len * dx - 54, by - 13, 10)
  local p = 8 + (len - 28) * s / 5; local x, y = bx + p * dx, by - len * dy + p * dy
  color(90, 100, 110); poly({x, y, x + 18 * dx, y + 18 * dy, x + 18 * dx + 14 * dy, y + 18 * dy - 14 * dx, x + 14 * dy, y - 14 * dx})
  local cx, cy = x + 9 * dx + 7 * dy, y + 9 * dy - 7 * dx
  pen('medium'); color(30, 140, 60); arrow(cx, cy, cx, cy + 26)
  if V.mu > 0 then local f = math.min(1, V.mu) * 34 * math.cos(r); color(150, 80, 170); arrow(cx, cy, cx - f * dx, cy - f * dy) end; pen('thin')
  color(40, 40, 40); text('Slope 5 m long', 118, 4, 10); text('Speed ' .. show(v) .. ' m/s', 118, 18, 10)
  text(acc <= 0 and 'Friction holds it still' or 'Acceleration ' .. show(acc) .. ' m/s²', 118, 32, 10)
  local e = V.m * 9.8 * 5 * dy; local pe = e * (1 - s / 5); local ke = V.m * v * v / 2
  bars({{'PE', pe, 214, 69, 65}, {'KE', ke, 40, 150, 80}, {'Heat', math.max(0, e - pe - ke), 240, 150, 40}}, e, 218, 62, 94, 88)
end`);
add('circuit', 'Series circuit', 'Electricity', 'Voltage, resistance and current with two lamps in series.', [['v', 'Battery', 6, 0, 12, 0.5, 'V', 1, 1], ['r1', 'Lamp A', 10, 5, 50, 5, 'Ω', 0, 1], ['r2', 'Lamp B', 20, 5, 50, 5, 'Ω', 0, 1]], `
function start() d = 0 end
function step(dt) d = (d + V.v / (V.r1 + V.r2) * 90 * dt) % 20 end
local function lamp(x, name, p, v)
  local g = math.min(1, p / 1.5)
  color(255, 255 - 20 * g, 255 - 200 * g); disc(x, 26, 14 + 4 * g); color(60, 60, 60); ring(x, 26, 12); line(x - 8, 18, x + 8, 34); line(x - 8, 34, x + 8, 18)
  color(40, 40, 40); text(name .. ': ' .. show(v) .. ' V, ' .. show(p, 2) .. ' W', x, 48, 9, 'c')
end
function draw()
  local i = V.v / (V.r1 + V.r2)
  color(60, 60, 60); pen('medium'); frame(30, 26, 258, 110); color(255, 255, 255); box(150, 128, 18, 16)
  color(60, 60, 60); line(150, 122, 150, 150); line(168, 129, 168, 143); text('+', 140, 116, 10); text(show(V.v) .. ' V', 159, 152, 10, 'c'); pen('thin')
  color(0, 121, 193)
  for s = d, 735, 20 do
    local x, y
    if s < 258 then x, y = 30 + s, 26 elseif s < 368 then x, y = 288, 26 + s - 258 elseif s < 626 then x, y = 288 - (s - 368), 136 else x, y = 30, 136 - (s - 626) end
    if not (y == 136 and x > 146 and x < 172) then disc(x, y, 2.5) end
  end
  lamp(95, 'Lamp A', i * i * V.r1, i * V.r1); lamp(222, 'Lamp B', i * i * V.r2, i * V.r2)
  color(40, 40, 40); text('Current = ' .. show(V.v) .. ' V ÷ ' .. (V.r1 + V.r2) .. ' Ω = ' .. show(i, 2) .. ' A', 159, 84, 11, 'c')
end`);
add('lens', 'Converging lens', 'Waves and light', 'Move the object and see where the image forms.', [['u', 'Object', 30, 5, 60, 1, 'cm', 0, 1], ['f', 'Focal length', 15, 5, 25, 1, 'cm', 0, 1], ['h', 'Height', 8, 2, 12, 1, 'cm', 0, 1]], `
still = true
function start() end
function step() end
function draw()
  local cx, cy, s = 159, 88, 2.4
  color(190, 196, 202); line(0, cy, 318, cy); color(210, 230, 245); poly({cx, cy - 62, cx + 6, cy - 30, cx + 8, cy, cx + 6, cy + 30, cx, cy + 62, cx - 6, cy + 30, cx - 8, cy, cx - 6, cy - 30})
  color(90, 100, 110); disc(cx - V.f * s, cy, 2.5); disc(cx + V.f * s, cy, 2.5); text('F', cx - V.f * s, cy + 3, 9, 'c'); text('F', cx + V.f * s, cy + 3, 9, 'c')
  local x, y = cx - V.u * s, cy - V.h * s
  color(214, 69, 65); pen('medium'); arrow(x, cy, x, y); pen('thin')
  local function ray(x1, y1, x2, y2, to) line(x1, y1, to, y1 + (y2 - y1) / (x2 - x1) * (to - x1)) end
  color(0, 121, 193); line(x, y, cx, y); ray(cx, y, cx + V.f * s, cy, 318); color(30, 140, 60); ray(x, y, cx, cy, 318)
  local msg
  if V.u == V.f then msg = 'Object at the focus: the rays leave parallel, so no image forms'
  else
    local v = V.u * V.f / (V.u - V.f); local m = -v / V.u; local ix, iy = cx + v * s, cy - m * V.h * s
    color(170, 176, 182); if v < 0 then pen('thin', 'dashed'); line(cx, y, ix, iy); line(x, y, ix, iy) end
    color(150, 80, 170); pen('medium', v < 0 and 'dashed' or 'smooth'); if math.abs(iy - cy) > 1 then arrow(ix, cy, ix, iy) end; pen('thin')
    msg = (v > 0 and 'Real, upside down' or 'Virtual, upright') .. ', ' .. show(math.abs(v)) .. ' cm from the lens, ' .. show(math.abs(m), 2) .. ' times the size'
  end
  color(40, 40, 40); text(msg, 159, 154, 10, 'c')
end`);
add('refract', 'Refraction', 'Waves and light', 'Light bends at a boundary, or reflects completely past the critical angle.', [['a', 'Angle in', 40, 0, 89, 1, '°', 0, 1], ['n1', 'Index above', 1, 1, 2.4, 0.05, '', 2, 1], ['n2', 'Index below', 1.5, 1, 2.4, 0.05, '', 2, 1]], `
still = true
function start() end
function step() end
function draw()
  local function shade(n) local q = (n - 1) / 1.4; color(250 - 110 * q, 252 - 60 * q, 255) end
  shade(V.n1); box(0, 0, 318, 82); shade(V.n2); box(0, 82, 318, 88)
  color(140, 146, 152); line(0, 82, 318, 82); pen('thin', 'dashed'); line(159, 6, 159, 164); pen('medium')
  local a = math.rad(V.a); local q = V.n1 * math.sin(a) / V.n2
  color(214, 69, 65); line(159 - 76 * math.sin(a), 82 - 76 * math.cos(a), 159, 82); arrow(159 - 76 * math.sin(a), 82 - 76 * math.cos(a), 159 - 34 * math.sin(a), 82 - 34 * math.cos(a))
  color(40, 40, 40)
  if q <= 1 then
    local b = math.asin(q); text('Angle out ' .. show(math.deg(b)) .. '°', 8, 152, 10)
    color(230, 130, 120); pen('thin'); line(159, 82, 159 + 76 * math.sin(a), 82 - 76 * math.cos(a)); color(214, 69, 65); pen('medium'); arrow(159, 82, 159 + 76 * math.sin(b), 82 + 76 * math.cos(b))
  else text('Total internal reflection', 8, 152, 10); color(214, 69, 65); arrow(159, 82, 159 + 76 * math.sin(a), 82 - 76 * math.cos(a)) end
  pen('thin'); color(40, 40, 40); text('Angle in ' .. V.a .. '°', 8, 6, 10)
  if V.n1 > V.n2 then text('Critical angle ' .. show(math.deg(math.asin(V.n2 / V.n1))) .. '°', 310, 6, 10, 'r') end
end`);
add('decay', 'Radioactive decay', 'Atoms and quantum', 'Each atom decays by chance, yet the total follows a smooth curve.', [['n', 'Atoms', 200, 50, 400, 50, ''], ['h', 'Half-life', 4, 1, 10, 0.5, 's', 1]], `
function start() atoms, left, log = {}, V.n, {V.n}; for i = 1, V.n do atoms[i] = true end; clock = 0 end
function step(dt)
  local p = 1 - 0.5 ^ (dt / V.h)
  for i = 1, V.n do if atoms[i] and math.random() < p then atoms[i] = false; left = left - 1 end end
  clock = clock + dt; if clock >= 0.1 then clock = clock - 0.1; log[#log + 1] = left end
  if left == 0 or #log > 400 then stop() end
end
function draw()
  for i = 1, V.n do if atoms[i] then color(214, 69, 65) else color(205, 210, 216) end; disc(10 + (i - 1) % 20 * 7, 24 + math.floor((i - 1) / 20) * 7, 2.8) end
  color(40, 40, 40); text(left .. ' of ' .. V.n .. ' atoms left', 6, 4, 10); text('Time ' .. show(time) .. ' s', 312, 4, 10, 'r')
  color(150, 150, 150); line(166, 152, 312, 152); line(166, 24, 166, 152); text('40 s', 312, 153, 9, 'r')
  color(190, 200, 210); local c = {}; for i = 0, 40 do c[#c + 1] = 166 + i * 3.6; c[#c + 1] = 152 - 124 * 0.5 ^ (i / V.h) end; poly(c, true)
  color(0, 121, 193); pen('medium'); local q = {}; for i, a in ipairs(log) do q[#q + 1] = 166 + (i - 1) * 0.36; q[#q + 1] = 152 - 124 * a / V.n end; if #q >= 4 then poly(q, true) end; pen('thin')
end`);
add('food', 'Rabbits and foxes', 'Biology', 'Two populations that depend on each other rise and fall in turn.', [['r', 'Rabbits', 40, 10, 100, 5, ''], ['f', 'Foxes', 10, 0, 40, 2, ''], ['b', 'Births', 0.8, 0.2, 1.5, 0.1, '/yr', 1]], `
function start() R, F, log = V.r, V.f, {{V.r, V.f}}; clock = 0 end
function step(dt)
  for _ = 1, 5 do local d = dt / 5; local r = V.b * R - 0.04 * R * F; local f = 0.01 * R * F - 0.4 * F; R = R + r * d; F = F + f * d end
  clock = clock + dt; if clock >= 0.1 then clock = clock - 0.1; log[#log + 1] = {R, F}; if #log > 300 then stop() end end
end
local function curve(i) local q, top = {}, 10; for _, p in ipairs(log) do top = math.max(top, p[1], p[2]) end; for n, p in ipairs(log) do q[#q + 1] = 34 + (n - 1) * 0.93; q[#q + 1] = 150 - 118 * p[i] / top end; if #q >= 4 then poly(q, true) end; return top end
function draw()
  color(150, 150, 150); line(34, 150, 314, 150); line(34, 30, 34, 150); text('30 years', 314, 152, 9, 'r')
  pen('medium'); color(0, 121, 193); local top = curve(1); color(214, 69, 65); curve(2); pen('thin')
  color(90, 90, 90); text(show(top, 0), 31, 28, 9, 'r'); text('0', 31, 142, 9, 'r')
  color(0, 121, 193); text('Rabbits ' .. show(R, 0), 36, 6, 11, 'l', 'b'); color(214, 69, 65); text('Foxes ' .. show(F, 0), 126, 6, 11, 'l', 'b'); color(40, 40, 40); text('Year ' .. show(time), 314, 6, 10, 'r')
end`);

/* ---------- picking one: every picture is the simulation itself, drawn once ---------- */
const state = s => ({ ...G.apps.code.init(), lang: 'Lua', name: s.name, text: s.code, api: '2.0', of: 'TI.ScriptApp' });
async function thumb(s, cv) { const vm = new G.lua.VM(state(s), { vars: {} }); vm.pics = {}; try { vm.start(318, 212, true); for (let i = 0; i < 12 && !vm.dead; i++) vm.event('timer'); const d = Math.min(2, devicePixelRatio || 1); cv.width = 318 * d; cv.height = 212 * d; vm.draw(cv.getContext('2d'), d); } finally { vm.end(); } }
G.sims = {
  list: S, state,
  add(id) { const s = S.find(q => q.id === id); G.ui.addPage('code', state(s)); },
  async pick() {
    const box = el('div', 'simgrid'), areas = ['All', ...new Set(S.map(s => s.area))], seg = el('div', 'simareas'), cards = [], find = el('input'); let shut, area = 'All'; find.type = 'search'; find.placeholder = 'Search'; find.setAttribute('aria-label', 'Search simulations'); const sift = () => { const q = find.value.trim().toLowerCase(); cards.forEach(([s, , c]) => { c.hidden = area !== 'All' && s.area !== area || !!q && !(s.name + ' ' + s.about + ' ' + s.area).toLowerCase().includes(q); }); none.hidden = cards.some(([, , c]) => !c.hidden); }, none = el('p', 'quiet', 'Nothing matches that. Try another word.'); none.hidden = true; find.addEventListener('input', sift);
    const card = (name, about, pic, act) => { const b = el('button', 'simcard', pic, el('b', '', name), el('span', '', about)); b.type = 'button'; b.addEventListener('click', () => { shut(null); act(); }); return b; };
    S.forEach(s => { const cv = el('canvas'); cv.width = 318; cv.height = 212; cv.setAttribute('aria-hidden', 'true'); const c = card(s.name, s.about, cv, () => G.sims.add(s.id)); c.dataset.area = s.area; cards.push([s, cv, c]); box.append(c); });
    const plus = el('span', 'simplus', '+'); box.append(card('Blank script', 'Write your own in Lua, starting from a short example.', plus, () => G.code.newLua()));
    areas.forEach((a, i) => { const b = G.btn({ text: a, pressed: !i, act: () => { seg.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); area = a; sift(); } }); seg.append(b); });
    G.dialog({ title: 'Add a simulation', cls: 'full', body: el('div', '', el('div', 'simtop', find, seg), box, none, el('p', 'quiet simweb', 'These are Venus’s own simulations. You can change their sliders and scripts after adding them. For the PhET collection, visit ', el('a', '', 'phet.colorado.edu'), '.')), ok: false, ready: async (d, close) => { shut = close; try { await G.lua.load(); await document.fonts.ready; const a = d.querySelector('.simweb a'); a.href = 'https://phet.colorado.edu/'; a.target = '_blank'; a.rel = 'noopener'; const wait = []; let busy = false; const go = async () => { if (busy) return; busy = true; while (wait.length && d.isConnected) { const [s, cv] = wait.shift(); await thumb(s, cv).catch(e => console.warn(s.id, e)); await new Promise(r => setTimeout(r)); } busy = false; }; const io = new IntersectionObserver(l => { l.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); wait.push(cards.find(c => c[1] === e.target)); } }); go(); }, { root: box, rootMargin: '300px' }); cards.forEach(c => io.observe(c[1])); } catch (e) { console.warn(e); } } });
  },
  /* the slider lines at the top of a script, so they can be changed without touching the code */
  sliders(st) { const m = /^set = \{\n([\s\S]*?)^\}/m.exec(st.text); if (!m) return null; const l = [...m[1].matchAll(/^\s*\{key='(\w+)', name='([^']*)', v=(-?[\d.]+), lo=(-?[\d.]+), hi=(-?[\d.]+), step=([\d.]+)/gm)]; return l.length ? l.map(q => ({ line: q[0], key: q[1], name: q[2], v: q[3], lo: q[4], hi: q[5], step: q[6] })) : null; },
  async change(st, done) {
    const l = G.sims.sliders(st), body = el('div', 'simset', ...['Slider', 'Start', 'Lowest', 'Highest', 'Step'].map(t => el('b', '', t))), get = []; if (!l) return;
    l.forEach(s => { const f = {}; [['name', 'Name'], ['v', 'Start'], ['lo', 'Lowest'], ['hi', 'Highest'], ['step', 'Step']].forEach(([k, n]) => { const i = el('input'); i.value = s[k]; i.setAttribute('aria-label', `${s.name}: ${n}`); if (k !== 'name') i.inputMode = 'decimal'; f[k] = i; body.append(i); }); get.push(f); });
    const read = f => Object.fromEntries(Object.entries(f).map(([k, i]) => [k, k === 'name' ? i.value.trim() : i.value.trim() === '' ? NaN : +i.value.replace('−', '-')]));
    const v = await G.dialog({ title: 'Sliders', body, ok: 'Apply', onok: () => { for (const f of get) { const q = read(f); if (!q.name || /['\\\n]/.test(q.name)) return 'Give each slider a name without quote marks'; if (![q.v, q.lo, q.hi, q.step].every(isFinite)) return `Use numbers for ${q.name}`; if (q.lo >= q.hi) return `${q.name}: the lowest value must be below the highest`; if (q.v < q.lo || q.v > q.hi) return `${q.name}: start between ${q.lo} and ${q.hi}`; if (q.step <= 0 || q.step > q.hi - q.lo) return `${q.name}: use a step above 0 that fits the range`; } } }); if (!v) return;
    let t = st.text; l.forEach((s, i) => { const q = read(get[i]); t = t.replace(s.line, () => s.line.replace(/name='[^']*', v=.*$/, `name='${q.name}', v=${q.v}, lo=${q.lo}, hi=${q.hi}, step=${q.step}`)); }); if (t !== st.text) { st.text = t; G.commit(); done(); }
  }
};
})(self.Venus);
