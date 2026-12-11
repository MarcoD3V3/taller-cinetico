'use strict';
// Objetos de las historias del mundo (sim/historias.js) y de las maravillas (sim/maravillas.js)
{
  const I = (id, n, c, s, d) => { if (!ITEMS[id]) ITEMS[id] = { n, c, s, cat: 7, d }; };
  I('piezaAntigua', 'Pieza antigua de reloj', '#c8a050', 'cog', 'Un engranaje diminuto de bronce, de antes de la Herrumbre. El viejo relojero de la torre las busca.');
  I('cartaAntigua', 'Carta sin entregar', '#e8dcb8', 'sheet', 'Una carta sellada que lleva siglos esperando. Llévala a la casa en ruinas que dice el sobre.');
  I('respuestaAntigua', 'Respuesta escondida', '#d8c8a0', 'sheet', 'La respuesta a una carta antigua. Alguien la escribió y nunca supo si llegaría.');
  I('notaPiedra', 'Piedra con una nota grabada', '#a8a8b8', 'rock', 'Una nota musical tallada en piedra. El bardo sin voz la necesita para recordar su canción.');
  I('collarViejo', 'Collar de perro gastado', '#a05a3a', 'ring', 'Tiene grabado un nombre: «Brasa». El cazador del bosque lo reconocerá.');
  I('diarioAventurero', 'Diario del aventurero', '#8a5a3a', 'sheet', 'Se escribe solo con lo que vives. Llévalo en la mano y pulsa F para leerlo.');
  I('botellaMensaje', 'Mensaje en una botella', '#9ad0c8', 'drop', 'Un papel enrollado dentro de una botella que trajo el mar.');
  I('relojBolsillo', 'Reloj de bolsillo del relojero', '#e0c060', 'cog', 'El último reloj del último relojero. Hace tic-tac aunque nadie le dé cuerda.');
  I('chalGuardiana', 'Chal de la guardiana del faro', '#7a9ac0', 'sheet', 'Huele a sal y a espera. La guardiana te lo dejó al marcharse en paz.');
  I('laudBardo', 'Laúd del bardo', '#c08a4a', 'rod', 'El bardo recuperó su voz y te regaló su laúd. Todavía suena la canción del pueblo.');
  I('plumaCartografo', 'Pluma del cartógrafo', '#3a2a1a', 'rod', 'Dibujó marcas en tu mapa durante años. Ahora es tuya.');
  I('mapaRival', 'Mapa del rival', '#d8c090', 'sheet', 'El otro aventurero te dio su mapa. Está lleno de tachones y de rutas que no conocías.');
  I('frascoNiebla', 'Frasco de niebla', '#d0d8e8', 'drop', 'Niebla de una mañana que nunca existió. Del Mercado de Medianoche.');
  I('relojArena', 'Reloj de arena al revés', '#e8c890', 'gem', 'La arena sube en vez de caer. Nadie sabe hacia dónde cuenta.');
  I('plumaLuna', 'Pluma de luna', '#e8f0ff', 'rod', 'Brilla un poco en la oscuridad. Dicen que es de un pájaro que vive en la luna.');
  I('llaveSinPuerta', 'Llave sin puerta', '#b89040', 'rod', 'Abre algo, en algún sitio. Todavía no sabes qué.');
  I('semillaEstrella', 'Semilla de estrella', '#fff0a0', 'gem', 'Cayó con una estrella fugaz. Está tibia.');
  I('caracolaEco', 'Caracola de los ecos', '#f0c8b0', 'gem', 'Si la acercas al oído, oyes voces de gente que vivió aquí hace mucho.');
  I('campanita', 'Campanita del valle', '#d8b860', 'ring', 'Una campana pequeña que sacaste de la tierra. Suena sola cuando sopla el viento.');
  I('dibujoNina', 'Dibujo de la niña', '#f0e8d8', 'sheet', 'Un dibujo hecho con carbón. Lo que muestra todavía no ha pasado.');
}
