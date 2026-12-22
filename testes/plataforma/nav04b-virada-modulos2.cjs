// NAV-04-B · segunda parte de nav04b-virada-modulos (Paradas, Waste, Administração), separada para rodar em outra fatia do CI.
process.env.NAV04B_MODULOS = 'paradas,perdas,portal';
require('./nav04b-virada-modulos.cjs');
