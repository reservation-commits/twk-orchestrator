#!/usr/bin/env node
'use strict';
/**
 * Sobe a Central Wanted LOCALMENTE para desenvolvimento e verificação visual (não é o caminho de produção).
 *   node orchestrator/wanted-central/dev-local.cjs      → http://localhost:8791  (login: julien / marlon, senha "twk")
 * Estado numa pasta temporária (nada do estado real é tocado), sem WANTED_TOKEN (chave de máquina desligada),
 * rotinas desligadas, Studio com dados de ENSAIO e modelo de mentira.
 */
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const st = path.join(os.tmpdir(), 'twk-wanted-dev-state');
fs.mkdirSync(st, { recursive: true });
process.env.PORT = process.env.PORT || '8791';
process.env.STATE_DIR = st;
process.env.NODE_ENV = 'development';
delete process.env.WANTED_TOKEN; delete process.env.WANTED_USUARIOS; delete process.env.IG_ACCESS_TOKEN;
process.env.ROTINAS_ENABLED = 'off';
process.env.WANTED_URL = `http://localhost:${process.env.PORT}`;
process.env.CHAUFFEUR_CONFIRMA_SECRET = 'dev-local';
process.env.CHAUFFEUR_ORIGINS = `http://localhost:${process.env.PORT},http://localhost:8080,http://127.0.0.1:8080`;
process.env.ESTUDIO_LLM_SIMULADO = '1';
try { require('../agents/estudio-viral/dev-seed.js').semear(st, { log: console.log }).catch((e) => console.log('[dev-seed] falhou:', e.message)); } catch (e) { console.log('[dev-seed] ausente:', e.message); }
console.log(`[dev-local] Central Wanted em http://localhost:${process.env.PORT} · estado em ${st} · login julien ou marlon, senha "twk"`);
require('./server.js').iniciar();
