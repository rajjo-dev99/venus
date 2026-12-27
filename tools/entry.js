const { lua, lauxlib, lualib, to_luastring, to_jsstring } = require('fengari');
const base = require('fengari/src/lbaselib.js'), co = require('fengari/src/lcorolib.js'), ma = require('fengari/src/lmathlib.js'), st = require('fengari/src/lstrlib.js'), ta = require('fengari/src/ltablib.js'), db = require('fengari/src/ldblib.js');
module.exports = { lua, lauxlib, lualib, to_luastring, to_jsstring, libs: { _G: base.luaopen_base, coroutine: co.luaopen_coroutine, table: ta.luaopen_table, string: st.luaopen_string, math: ma.luaopen_math, debug: db.luaopen_debug } };
