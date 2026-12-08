/* Wanted Chauffeur · ponto de entrada da página (carregado como módulo pelo index.html). */
import { aplicarIdioma, iniciarTroca } from './idioma.js';
import { iniciarMenu } from './menu.js';
import { iniciarFormulario } from './formulario.js';
import { iniciarEventos } from './eventos.js';
import { iniciarAtalho } from './atalho.js';

aplicarIdioma(); // antes de tudo: os outros módulos só escrevem texto depois
iniciarTroca();
iniciarMenu();
iniciarAtalho();
iniciarEventos();
iniciarFormulario();
