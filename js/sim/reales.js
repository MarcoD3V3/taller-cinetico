'use strict';
// =====================================================================================
//  20 historias inspiradas en hechos reales. Cada una tiene una estructura (lugar con F), tres restos que
//  explorar cerca, 12 objetos propios, un jefe (o un reto) y una recompensa con efecto.
//  Flujo: F en la estructura (empieza) → explorar los 3 restos marcados → F en la estructura (jefe/reto) → premio.
//  Usa el armazón de lugares de sim/historias.js. Se guarda en S.reales.
// =====================================================================================
const RL = { last: 0, rumT: 90, silT: 0, cd: {}, reto: null };
const rlD = () => S.reales || (S.reales = { h: {}, pend: {}, dia: -1, rum: {} });
const RL_HIST = [
  { k: 'titanic', t: 'El barco que no podía hundirse', real: 'el Titanic (1912)', est: 'barco', ok: 'costa', c1: '#1a1a22', c2: '#e8e0d0',
    intro: 'Un transatlántico gigante encallado contra un iceberg, partido en dos. Los relojes del salón marcan las 2:20. En la cubierta aún se ve la partitura que tocaba la orquesta mientras se hundía.',
    restos: ['El puesto del vigía: faltan los prismáticos que nunca le dieron. Quizá con ellos habría visto el hielo a tiempo.', 'Los camarotes de tercera clase, junto a las rejas que tardaron en abrirse. Una carta de un emigrante que soñaba con América.', 'La sala de radio: el último telegrama, «CQD SOS, hemos chocado con un iceberg», repetido hasta el final.'],
    jefe: { n: 'El Iceberg Vivo', shape: 'golem', c: '#c8e8ff', c2: '#5ab8ff', s: 56, hp: 2200, dmg: 24, v: 0.8, el: 'frost', ab: [['ring', 18], ['summon', 'iceWraith', 3], ['slam'], ['pull']] },
    fin: 'El hielo se rompe en mil pedazos. Por un instante, en la niebla, oyes a la orquesta tocar su última canción.',
    premio: ['silbatoVigia', 'Silbato del Vigía', '#d8c890', 'totem', 'Te avisa cuando hay enemigos cerca. Lo que le faltó al vigía.', 'silbato'],
    items: ['Billete de primera clase', 'Billete de tercera clase', 'Prismáticos del vigía', 'Menú de la última cena', 'Partitura de la orquesta', 'Collar de zafiro', 'Telegrama SOS', 'Remo de bote salvavidas', 'Reloj parado a las 2:20', 'Carta de un emigrante', 'Llave del camarote', 'Chaleco salvavidas'] },
  { k: 'pompeya', t: 'La ciudad bajo la ceniza', real: 'Pompeya (año 79)', est: 'ciudad', ok: 'monte', c1: '#a89070', c2: '#c84a2a',
    intro: 'Una ciudad romana medio enterrada en ceniza, al pie de un volcán que parece dormido. En la panadería el pan se quedó en el horno; en la puerta de una casa, un mosaico avisa: «Cave Canem».',
    restos: ['Las termas: un estrígilo, una lucerna de aceite y grafitis en la pared, alguien se quejaba del precio del vino.', 'La casa del perro: un collar de bronce y una tablilla de cera con la lista de la compra de aquel día.', 'El foro: una moneda del emperador Tito y un fresco arrancado por la fuerza del volcán.'],
    jefe: { n: 'El Corazón del Volcán', shape: 'blob', c: '#5a1a0a', c2: '#ff6a1a', s: 54, hp: 2400, dmg: 26, v: 1, el: 'fire', ab: [['meteor', 8], ['hazard'], ['summon', 'magmaSlug', 3], ['ring', 16]] },
    fin: 'El corazón de lava se enfría hasta volverse piedra pómez. La ceniza deja de caer sobre la ciudad.',
    premio: ['mascaraVulcano', 'Máscara de Vulcano', '#ff7a3a', 'helm', 'Llevarla reduce a la mitad el daño de fuego y quemaduras.', 'vulcano'],
    items: ['Pan carbonizado', 'Mosaico «Cave Canem»', 'Estrígilo de bronce', 'Lucerna de aceite', 'Grafiti de la pared', 'Collar de perro romano', 'Tablilla de cera', 'Estatuilla de lar', 'Moneda de Tito', 'Fresco arrancado', 'Ánfora de vino', 'Piedra pómez'] },
  { k: 'oro', t: 'La fiebre del oro', real: 'la fiebre del oro del Klondike (1896)', est: 'pueblo', ok: 'nieve', c1: '#6a4a2a', c2: '#e0b040',
    intro: 'Un pueblo minero de madera junto a un río helado. La cantina sigue abierta y en la pizarra pone: «Se busca: el Bandido del Paso. Robó el oro de todo el pueblo».',
    restos: ['El río aurífero: una batea, una pepita y un permiso de minero a nombre de alguien que nunca volvió.', 'La mina del claim: un pico gastado, una lámpara de carburo y el mapa de la concesión.', 'La cabaña del buscador: botas de nieve, una carta a casa y una balanza para pesar oro.'],
    jefe: { n: 'El Bandido del Paso', shape: 'hum', c: '#4a3a2a', c2: '#e0b040', s: 32, hp: 1500, dmg: 20, v: 2.6, ab: [['summon', 'bandit', 4], ['charge'], ['meteor', 4], ['teleport']] },
    fin: 'El bandido cae en la nieve. Entre sus alforjas está todo el oro robado del pueblo… y un diente de oro.',
    premio: ['bateaDorada', 'Batea dorada', '#e0b040', 'coin', 'Cada amanecer encuentras pepitas de oro en ella.', 'batea'],
    items: ['Saco de harina', 'Batea de minero', 'Pepita de oro', 'Permiso de minero', 'Pico gastado', 'Lámpara de carburo', 'Mapa del claim', 'Botas de nieve', 'Carta a casa', 'Balanza de oro', 'Diente de oro', 'Billete del vapor'] },
  { k: 'mineros', t: 'Los 33 de la mina', real: 'el rescate de los mineros de Chile (2010)', est: 'mina', ok: 'monte', c1: '#5a524a', c2: '#ffd040',
    intro: 'Una mina derrumbada. Desde el fondo, una sonda trae una nota escrita en rojo: «Estamos bien en el refugio los 33». Llevan diecisiete días bajo tierra.',
    restos: ['La sonda: latas de atún, raciones de agua y un cable de comunicaciones para hablar con las familias.', 'El campamento Esperanza: cartas de las familias, una bandera y gafas de sol para cuando salgan a la luz.', 'El taladro de rescate: cascos, linternas frontales y un tornillo de la cápsula que los subirá uno a uno.'],
    jefe: { n: 'El Derrumbe', shape: 'golem', c: '#6a5a4a', c2: '#ffd040', s: 52, hp: 2000, dmg: 24, v: 0.9, ab: [['meteor', 9], ['slam'], ['summon', 'stoneGolem', 2], ['hazard']] },
    fin: 'Contienes el último derrumbe. La cápsula sube y baja treinta y tres veces. Arriba, todo el campamento canta.',
    premio: ['capsulaFenix', 'Cápsula Fénix', '#c8d0d8', 'cell', 'Llévala en la mano y pulsa F: vuelves a tu base (cada 2 minutos).', 'capsula'],
    items: ['Nota «Estamos bien»', 'Sonda de rescate', 'Lata de atún', 'Ración de agua', 'Cable de comunicaciones', 'Carta de la familia', 'Bandera del campamento', 'Gafas de sol', 'Casco minero', 'Linterna frontal', 'Tornillo de la cápsula', 'Taladro'] },
  { k: 'peste', t: 'La gran peste', real: 'la peste negra (1348)', est: 'fuerte', ok: null, c1: '#6a6458', c2: '#2a2a2a',
    intro: 'Un pueblo amurallado en cuarentena. Las puertas tienen cruces pintadas. Un médico con máscara de pico te para: «Las ratas… todo empezó con las ratas. Hay un rey entre ellas».',
    restos: ['La botica: hierbas aromáticas, vinagre de los cuatro ladrones y un ungüento que no cura nada.', 'La casa marcada: una cruz pintada, una vela de sebo y una carta sellada que nadie se atrevió a abrir.', 'El carro de los muertos: la campana que tocaba y una bolsa de monedas de cobre olvidada.'],
    jefe: { n: 'El Rey de las Ratas', shape: 'quad', c: '#3a3028', c2: '#c83a2a', s: 40, hp: 1700, dmg: 20, v: 2.4, venom: 1, ab: [['summon', 'scarab', 6], ['hazard'], ['charge'], ['ring', 12]] },
    fin: 'Las ratas huyen sin su rey. El médico se quita la máscara por primera vez en meses y respira hondo.',
    premio: ['mascaraPico', 'Máscara de pico', '#e8e0c8', 'helm', 'Llevarla reduce mucho el daño de venenos y picaduras.', 'pico'],
    items: ['Máscara de médico', 'Diario del médico', 'Hierbas aromáticas', 'Vinagre de los cuatro ladrones', 'Ungüento', 'Cruz pintada', 'Vela de sebo', 'Carta sellada', 'Campana del carro', 'Bolsa de monedas de cobre', 'Vara del médico', 'Cola de rata'] },
  { k: 'alejandria', t: 'La torre de luz', real: 'el faro de Alejandría', est: 'torre', ok: 'costa', c1: '#d8ccb0', c2: '#e0a040',
    intro: 'Las ruinas de una torre altísima junto al mar. Arriba aún queda un espejo de bronce que, dicen, se veía a cincuenta kilómetros. A sus pies, rollos quemados de una gran biblioteca.',
    restos: ['El puerto: un ancla de piedra, un ánfora de grano y una carta náutica del Mediterráneo.', 'La biblioteca: un papiro quemado, un rollo que se salvó y un astrolabio de latón.', 'La base de la torre: una placa de bronce, una moneda de los Ptolomeos y el sello real.'],
    jefe: { n: 'El Guardián de Bronce', shape: 'golem', c: '#a07a3a', c2: '#ffe080', s: 50, hp: 2200, dmg: 24, v: 1.1, ab: [['beam'], ['shield'], ['summon', 'automaton', 3], ['ring', 16]] },
    fin: 'El gigante de bronce se arrodilla. Al caer, gira el espejo y la luz del sol vuelve a brillar sobre el mar.',
    premio: ['espejoSolar', 'Espejo solar', '#ffe080', 'gem', 'De día, llévalo en la mano y pulsa F: quema a los enemigos cercanos con luz (cada 20 s).', 'espejo'],
    items: ['Placa de bronce', 'Lámpara de aceite', 'Ancla de piedra', 'Ánfora de grano', 'Carta náutica', 'Papiro quemado', 'Rollo de la biblioteca', 'Astrolabio', 'Moneda ptolemaica', 'Sello real', 'Espejo pulido', 'Estatuilla del dios del mar'] },
  { k: 'franklin', t: 'La expedición perdida', real: 'la expedición de Franklin al Ártico (1845)', est: 'barco', ok: 'nieve', c1: '#3a2a1a', c2: '#e8e8f0',
    intro: 'Dos barcos de madera atrapados en el hielo, cubiertos de escarcha. Ciento veintinueve hombres salieron a buscar un paso entre los hielos. Ninguno volvió.',
    restos: ['El mojón de piedras: dentro, una nota con la letra temblorosa de un oficial, una brújula congelada y un sextante.', 'El campamento: latas de conserva, un trineo cargado de cosas inútiles y una cuchara de plata.', 'El poblado inuit: un arpón, unas gafas de hueso para la nieve y un mapa incompleto que nadie quiso escuchar.'],
    jefe: { n: 'El Oso Blanco Ancestral', shape: 'quad', c: '#f0f4ff', c2: '#5ab8ff', s: 48, hp: 2300, dmg: 26, v: 2, el: 'frost', ab: [['charge'], ['slam'], ['summon', 'wvIceWolf', 3], ['ring', 14]] },
    fin: 'El oso se aleja hacia el hielo. Junto a los barcos dejas una piedra con los nombres de todos. Por fin alguien los encontró.',
    premio: ['abrigoExplorador', 'Abrigo del explorador', '#8a6a4a', 'chestA', 'Llevarlo reduce a la mitad el daño de frío.', 'abrigo'],
    items: ['Cuaderno de bitácora', 'Botón de oficial', 'Nota del mojón', 'Brújula congelada', 'Sextante', 'Lata de conserva', 'Trineo pequeño', 'Cuchara de plata', 'Arpón inuit', 'Gafas de hueso', 'Mapa incompleto', 'Bandera de la expedición'] },
  { k: 'pirata', t: 'El tesoro del pirata', real: 'la época dorada de la piratería (s. XVIII)', est: 'fuerte', ok: 'costa', c1: '#6a5a48', c2: '#1a1a1a',
    intro: 'Un fuerte en ruinas frente al mar con una bandera negra hecha jirones. En la pared, el código de los piratas. Alguien dejó un mapa con una X… roto en tres trozos.',
    restos: ['La cueva del acantilado: un catalejo, una botella de ron vacía y el primer trozo del mapa.', 'El barco hundido en la playa: un cañón pequeño, un barril de pólvora y doblones españoles.', 'La tumba del contramaestre: un parche, un garfio y un loro disecado que aún «habla».'],
    jefe: { n: 'El Capitán Barba de Humo', shape: 'hum', c: '#2a2020', c2: '#ffd040', s: 36, hp: 1800, dmg: 22, v: 2.4, crown: 1, ab: [['summon', 'ghostCaptain', 2], ['meteor', 6], ['charge'], ['ring', 14]] },
    fin: 'El capitán fantasma suelta una carcajada que se convierte en humo. Bajo sus botas está el cofre del tesoro.',
    premio: ['sombreroCapitan', 'Sombrero del capitán', '#2a2020', 'helm', 'Cada amanecer, un loro te trae unas monedas.', 'sombrero'],
    items: ['Código de los piratas', 'Bandera negra', 'Catalejo', 'Botella de ron', 'Trozo de mapa', 'Cañón pequeño', 'Barril de pólvora', 'Doblón español', 'Parche', 'Garfio', 'Loro disecado', 'Cofre del tesoro'] },
  { k: 'lisboa', t: 'La ciudad que tembló', real: 'el terremoto de Lisboa (1755)', est: 'ciudad', ok: 'costa', c1: '#d8c8b0', c2: '#3a6ac8',
    intro: 'Una ciudad junto al mar con las iglesias derrumbadas. Fue un día de fiesta: primero tembló la tierra, luego vino el fuego y después el mar entró en las calles.',
    restos: ['La iglesia mayor: una campana rota, una vela de iglesia y azulejos azules por el suelo.', 'El puerto: la cadena de un ancla, un mapa del puerto y un libro de registros empapado.', 'La plaza: un péndulo que alguien colgó para medir los temblores y los planos de la nueva ciudad.'],
    jefe: { n: 'La Gran Ola', shape: 'blob', c: '#2a5a8a', c2: '#c8f0ff', s: 58, hp: 2300, dmg: 24, v: 1.4, ab: [['pull'], ['ring', 20], ['summon', 'slimeTide', 4], ['charge']] },
    fin: 'El agua vuelve al mar. Entre las ruinas, la gente empieza a reconstruir la ciudad, más fuerte que antes.',
    premio: ['botasSismo', 'Botas del sismógrafo', '#6a5a4a', 'bootsA', 'Llevarlas reduce a la mitad el daño de golpes y caídas.', 'sismo'],
    items: ['Azulejo azul', 'Moneda portuguesa', 'Campana rota', 'Vela de iglesia', 'Ladrillo', 'Cadena del ancla', 'Mapa del puerto', 'Libro de registros', 'Péndulo de medir temblores', 'Plano de la nueva ciudad', 'Reloj de torre', 'Viga quemada'] },
  { k: 'vuelta', t: 'La primera vuelta al mundo', real: 'la expedición de Magallanes y Elcano (1519-1522)', est: 'barco', ok: 'costa', c1: '#6a4a2a', c2: '#e8d8b0',
    intro: 'Una nao vieja varada en la playa, con las velas rotas. Salieron cinco barcos y doscientos treinta y nueve hombres. Volvió uno, con dieciocho. Pero dieron la vuelta al mundo.',
    restos: ['El puerto de las especias: clavo, canela y un cofre que valía más que el barco entero.', 'El estrecho: una brújula, una cuerda de cáñamo y el diario del cronista con todo lo que vieron.', 'La isla del adiós: galletas de barco agusanadas, un mapa de las islas y una carta del rey.'],
    jefe: { n: 'La Tormenta del Estrecho', shape: 'fly', c: '#3a4a6a', c2: '#f0f05a', s: 50, hp: 2100, dmg: 22, v: 2.6, el: 'storm', ab: [['spiral'], ['meteor', 7], ['pull'], ['summon', 'stormWisp', 4]] },
    fin: 'Las nubes se abren. Por fin, un mar en calma: el Pacífico. La nao puede seguir su viaje.',
    premio: ['naoVictoria', 'Maqueta de la Nao Victoria', '#8a6a3a', 'totem', 'Cada amanecer trae un pequeño cargamento del mar.', 'nao'],
    items: ['Vela de lona', 'Bandera de la nao', 'Clavo de especia', 'Canela', 'Cofre de especias', 'Brújula de marear', 'Cuerda de cáñamo', 'Diario del cronista', 'Galleta de barco', 'Mapa de las islas', 'Carta del rey', 'Astrolabio de navegante'] },
  { k: 'muralla', t: 'Las torres de humo', real: 'la Gran Muralla china', est: 'muralla', ok: 'monte', c1: '#8a7a68', c2: '#c83a2a',
    intro: 'Un tramo de muralla que serpentea por las montañas, con torres cada pocos cientos de pasos. Cuando venía un ejército, encendían hogueras: el humo avisaba de torre en torre hasta la capital.',
    restos: ['La primera torre: una antorcha de señal y estiércol de lobo, que hace un humo negro que se ve desde lejos.', 'El cuartel: una armadura laminar, una ballesta y un cuenco de arroz frío.', 'La puerta del paso: un sello de jade, un pergamino de órdenes y un farolillo rojo.'],
    jefe: { n: 'El General de la Horda', shape: 'hum', c: '#5a3a2a', c2: '#ffd040', s: 40, hp: 2000, dmg: 24, v: 2.2, crown: 1, ab: [['summon', 'sgRaider', 4], ['charge'], ['meteor', 5], ['summon', 'sgArcher', 3]] },
    fin: 'El general cae y su horda se retira. En todas las torres arden las hogueras: esta vez, para celebrar.',
    premio: ['tamborAlarma', 'Tambor de alarma', '#c83a2a', 'totem', 'Llévalo en la mano y pulsa F: tus mascotas acuden a tu lado.', 'tambor'],
    items: ['Ladrillo de muralla', 'Cometa', 'Antorcha de señal', 'Estiércol de lobo', 'Té verde', 'Armadura laminar', 'Ballesta', 'Cuenco de arroz', 'Sello de jade', 'Pergamino de órdenes', 'Farolillo rojo', 'Bandera de la torre'] },
  { k: 'tera', t: 'La isla del toro', real: 'la erupción de Tera y la civilización minoica', est: 'ciudad', ok: 'costa', c1: '#e8d8c0', c2: '#3a8ac8',
    intro: 'Una isla con forma de anillo: el centro se lo tragó el mar cuando explotó el volcán. Bajo la ceniza hay un palacio con frescos de delfines y saltadores de toros.',
    restos: ['La casa del almirante: el fresco de los delfines, una vasija pintada y una lámpara.', 'El taller: tablillas escritas en una lengua que nadie ha logrado leer y un sello minoico.', 'El santuario: una estatuilla de la diosa de las serpientes, un anillo de oro y un hacha doble.'],
    jefe: { n: 'El Toro del Laberinto', shape: 'quad', c: '#4a2a1a', c2: '#ffd040', s: 46, hp: 2100, dmg: 26, v: 2.8, horns: 1, ab: [['charge'], ['charge'], ['slam'], ['summon', 'ogre', 2]] },
    fin: 'El toro se detiene, resopla y se tumba tranquilo. Ahora puedes cruzar el palacio sin miedo.',
    premio: ['hachaLabrys', 'Hacha doble labrys', '#ffd040', 'baxe', 'Hacha de dos filos del palacio del toro. Golpea en amplio arco.', 'labrys'],
    items: ['Cuerno de toro', 'Piedra volcánica', 'Fresco del delfín', 'Vasija pintada', 'Lámpara de barro', 'Tablilla escrita', 'Sello minoico', 'Ánfora minoica', 'Estatuilla de serpientes', 'Anillo de oro', 'Collar de oro', 'Hacha ceremonial'] },
  { k: 'wright', t: 'El primer vuelo', real: 'el primer vuelo de los hermanos Wright (1903)', est: 'taller', ok: 'arena', c1: '#a07a50', c2: '#e8e0d0',
    intro: 'Un taller de bicicletas en mitad de unas dunas donde siempre sopla el viento. Dentro, un aparato de madera y tela con alas. «Doce segundos», pone en una pizarra. «Solo necesitamos doce segundos.»',
    restos: ['La duna del viento: un catavientos, una cuerda tensora y un trozo de tela de ala rota en un intento fallido.', 'El taller: una rueda de bicicleta, una llave inglesa y un cuaderno lleno de cálculos.', 'El túnel de viento casero: un motor ligero y una hélice de madera tallada a mano.'],
    jefe: { n: 'La Ráfaga', shape: 'fly', c: '#c8d8e8', c2: '#ffffff', s: 44, hp: 1700, dmg: 20, v: 3.2, ab: [['spiral'], ['pull'], ['summon', 'harpy', 3], ['charge']] },
    fin: 'El viento se calma lo justo. El aparato despega, vuela doce segundos y aterriza. La primera vez de la historia.',
    premio: ['planeador', 'Planeador', '#e8e0d0', 'feather', 'Llévalo en la mano y pulsa F: das un salto planeando hacia delante (cada 8 s).', 'planeador'],
    items: ['Foto del primer vuelo', 'Telegrama «Éxito»', 'Catavientos', 'Cuerda tensora', 'Tela de ala', 'Rueda de bicicleta', 'Llave inglesa', 'Cuaderno de cálculos', 'Motor ligero', 'Hélice de madera', 'Gafas de piloto', 'Maqueta del aparato'] },
  { k: 'ronin', t: 'Los 47 leales', real: 'la historia de los 47 rōnin (Japón, 1703)', est: 'castillo', ok: null, c1: '#5a3a2a', c2: '#c82a2a',
    intro: 'Un castillo con tejados curvos y un templo con cuarenta y siete tumbas. Su señor fue obligado a morir por una ofensa injusta. Sus samuráis esperaron dos años para hacer justicia.',
    restos: ['La posada: sake, un abanico y la carta en la que juraron no olvidar.', 'El templo: incienso, una máscara y una flor de cerezo que nunca se marchita.', 'La muralla del castillo: una cuerda para escalar, un tambor de ataque y el sello del clan.'],
    jefe: { n: 'El Señor del Castillo', shape: 'hum', c: '#3a2a3a', c2: '#ffd040', s: 36, hp: 1900, dmg: 24, v: 2.6, crown: 1, ab: [['teleport'], ['clone'], ['charge'], ['summon', 'sgRaider', 3]] },
    fin: 'El señor injusto cae. En el templo, cuarenta y siete varillas de incienso se encienden solas.',
    premio: ['katanaLeal', 'Katana leal', '#e8e8f0', 'sword', 'La espada del último de los 47. Rápida y afilada.', 'katana'],
    items: ['Armadura de samurái', 'Tumba de piedra en miniatura', 'Sake', 'Abanico', 'Carta de juramento', 'Incienso', 'Máscara de teatro', 'Flor de cerezo', 'Cuerda de escalar', 'Tambor de ataque', 'Sello del clan', 'Daga corta'] },
  { k: 'tregua', t: 'La tregua de Navidad', real: 'la tregua de Navidad de 1914', est: 'trinchera', ok: null, c1: '#5a5a3a', c2: '#e8e8e8',
    intro: 'Dos trincheras frente a frente, separadas por una tierra de nadie nevada. Una Nochebuena, los soldados de ambos lados dejaron de disparar, cantaron villancicos y jugaron al fútbol entre los cráteres.',
    restos: ['La trinchera de un lado: un casco, cartas de soldados y una foto familiar arrugada.', 'La trinchera del otro: un villancico escrito a lápiz, una vela y un abeto pequeño decorado.', 'La tierra de nadie: un balón de cuero, chocolate y tabaco que se intercambiaron.'],
    reto: 'tregua',
    fin: 'Ha pasado la noche entera y nadie ha disparado. Al amanecer, un soldado de cada lado se dan la mano en mitad de la nieve.',
    premio: ['bufandaTregua', 'Bufanda de la tregua', '#c83a3a', 'amulet', 'Llevarla reduce un poco todo el daño que recibes. La paz protege.', 'bufanda'],
    items: ['Bandera blanca', 'Medalla', 'Casco de soldado', 'Carta de un soldado', 'Foto familiar', 'Villancico escrito', 'Vela de Navidad', 'Abeto pequeño', 'Balón de cuero', 'Chocolate', 'Tabaco', 'Botón de uniforme'] },
  { k: 'londres', t: 'El gran incendio', real: 'el gran incendio de Londres (1666)', est: 'pueblo', ok: null, c1: '#5a3a22', c2: '#ff6a1a',
    intro: 'Una ciudad de casas de madera pegadas unas a otras. Todo empezó en una panadería, una noche de viento. Ardió durante cuatro días.',
    restos: ['La panadería: la llave, pan quemado y el horno que nadie apagó.', 'La casa del vecino que escribía: su diario, y un queso enterrado en el jardín para salvarlo del fuego (de verdad lo hizo).', 'La plaza de la catedral: cubos de cuero, ganchos para tirar casas y cortar el fuego, y los planos de la catedral nueva.'],
    jefe: { n: 'El Gran Fuego', shape: 'blob', c: '#8a2a0a', c2: '#ffe040', s: 56, hp: 2200, dmg: 24, v: 1.3, el: 'fire', ab: [['hazard'], ['meteor', 8], ['summon', 'emberImp', 4], ['spiral']] },
    fin: 'El fuego se apaga por fin. De las cenizas nacerá una ciudad de piedra, con calles más anchas.',
    premio: ['cubetaInfinita', 'Cubeta infinita', '#8a5a3a', 'drop', 'Llévala en la mano y pulsa F: te refresca y te cura un poco (cada minuto).', 'cubeta'],
    items: ['Mapa del incendio', 'Campana de alarma', 'Llave de la panadería', 'Pan quemado', 'Pala', 'Diario de un vecino', 'Queso enterrado', 'Moneda de la ciudad', 'Cubo de cuero', 'Gancho de bombero', 'Planos de la catedral', 'Ladrillo ennegrecido'] },
  { k: 'krakatoa', t: 'El volcán que rugió', real: 'la erupción del Krakatoa (1883)', est: 'volcan', ok: 'costa', c1: '#4a3a32', c2: '#ff5a2a',
    intro: 'Una isla volcánica con una estación de telégrafo. Su explosión se oyó a cuatro mil kilómetros. Durante meses, los atardeceres de todo el mundo fueron rojos.',
    restos: ['La estación de telégrafo: un barómetro que se volvió loco, un telegrama a medio enviar y un sismógrafo.', 'El puerto: la campana del puerto, una boya arrastrada tierra adentro y el diario de un capitán.', 'La ladera: ceniza, piedra pómez que flota y un cuadro de un cielo rojo pintado al otro lado del mundo.'],
    jefe: { n: 'El Volcán que Ruge', shape: 'golem', c: '#3a2a22', c2: '#ff5a2a', s: 60, hp: 2600, dmg: 28, v: 0.7, el: 'fire', ab: [['meteor', 10], ['ring', 20], ['summon', 'magmaGolem', 2], ['hazard']] },
    fin: 'El volcán se calma. Esa tarde, el atardecer es rojo y precioso.',
    premio: ['barometroRojo', 'Barómetro rojo', '#c83a2a', 'cog', 'Cada mañana te dice qué tiempo viene.', 'barometro'],
    items: ['Mapa de la isla', 'Linterna de señales', 'Barómetro', 'Telegrama a medio enviar', 'Sismógrafo de mano', 'Campana del puerto', 'Boya', 'Diario del capitán', 'Ceniza volcánica', 'Piedra pómez flotante', 'Cuadro del cielo rojo', 'Cuerda de amarre'] },
  { k: 'hachi', t: 'El perro que esperó', real: 'Hachikō, el perro de la estación de Shibuya (1925-1935)', est: 'estacion', ok: null, c1: '#7a6a5a', c2: '#e8c890',
    intro: 'Una pequeña estación de tren. Un perro blanco espera cada tarde en la salida, mirando a los pasajeros. Su dueño, un profesor, murió un día en el trabajo y nunca volvió. El perro siguió esperando diez años.',
    restos: ['La casa del profesor: su foto, su sombrero y un paraguas que nadie volvió a abrir.', 'El puesto de comida de la estación: un cuenco, un hueso y una campanilla que tocaban para él.', 'El banco del andén: flores que deja la gente, un billete de tren y una carta de un niño.'],
    reto: 'hachi',
    fin: 'Después de diez días contigo, el perro te mira, mueve la cola y por fin se levanta del andén. Ha decidido acompañarte.',
    premio: ['collarHachi', 'Collar de Hachi', '#c83a3a', 'ring', 'Hachi, el perro más leal del mundo, te acompaña.', 'hachi'],
    items: ['Estatua de bronce en miniatura', 'Banco de la estación', 'Foto del profesor', 'Sombrero del profesor', 'Paraguas', 'Cuenco de comida', 'Hueso', 'Campanilla', 'Flores del andén', 'Billete de tren', 'Carta de un niño', 'Correa'] },
  { k: 'everest', t: 'El techo del mundo', real: 'la primera subida al Everest (1953)', est: 'campamento', ok: 'monte', c1: '#c84a2a', c2: '#e8e8f0',
    intro: 'Un campamento base al pie de la montaña más alta del mundo. Dos escaladores, uno de cada lado del mundo, subieron juntos hasta la cima. Ninguno quiso decir quién llegó primero.',
    restos: ['El campamento 2: una tienda, una bombona de oxígeno y un termo de té.', 'El campamento 4: crampones, un piolet y gafas de nieve.', 'El escalón de roca: una cuerda fija, una carta para casa y una piedra de la cumbre.'],
    jefe: { n: 'El Yeti de la Cima', shape: 'hum', c: '#f0f4ff', c2: '#5ab8ff', s: 48, hp: 2300, dmg: 26, v: 1.8, el: 'frost', ab: [['slam'], ['ring', 16], ['summon', 'yeti', 2], ['meteor', 5]] },
    fin: 'Llegas a la cumbre. El viento se calma un momento y ves el mundo entero bajo tus pies.',
    premio: ['banderaCumbre', 'Bandera de la cumbre', '#c84a2a', 'sheet', 'Llévala en la mano y pulsa F: marca en el mapa las historias reales cercanas.', 'bandera'],
    items: ['Mapa de la ruta', 'Foto en la cima', 'Tienda de montaña', 'Bombona de oxígeno', 'Termo de té', 'Crampones', 'Piolet', 'Gafas de nieve', 'Cuerda fija', 'Carta para casa', 'Piedra de la cumbre', 'Bandera de montaña'] },
  { k: 'semillas', t: 'El arca de las semillas', real: 'la Bóveda Global de Semillas de Svalbard (2008)', est: 'bunker', ok: 'nieve', c1: '#8a8a90', c2: '#7af0ff',
    intro: 'Una puerta de hormigón clavada en una montaña helada. Dentro, a dieciocho grados bajo cero, se guardan semillas de casi todas las plantas del mundo, por si un día hacen falta.',
    restos: ['La caseta de acceso: una tarjeta de acceso, un termómetro y el código de la puerta.', 'El túnel: una caja sellada, un mapa del búnker y un sobre con el sello de muchos países.', 'La cámara helada: semillas de trigo, arroz y maíz, cada una en su sobre plateado.'],
    jefe: { n: 'El Gólem de Escarcha', shape: 'golem', c: '#c8e8f8', c2: '#7af0ff', s: 52, hp: 2200, dmg: 24, v: 1, el: 'frost', ab: [['beam'], ['ring', 16], ['shield'], ['summon', 'wvSentinel', 2]] },
    fin: 'El guardián de hielo se aparta. Las semillas del mundo están a salvo.',
    premio: ['semillaMadre', 'Semilla madre', '#7af0a0', 'herb', 'Mientras la lleves, tus cultivos crecen un 50% más rápido.', 'semilla'],
    items: ['Llave de hielo', 'Semilla de manzana', 'Tarjeta de acceso', 'Termómetro', 'Código de la puerta', 'Caja sellada', 'Mapa del búnker', 'Sobre de muchos países', 'Semilla de trigo', 'Semilla de arroz', 'Semilla de maíz', 'Semilla de patata'] },
];

// ---------- Objetos ----------
const rlForma = n => /billete|carta|mapa|menú|partitura|telegrama|nota|diario|permiso|pergamino|papiro|rollo|tablilla|plano|foto|código|sobre|tarjeta|bandera|tela|vela de lona|villancico|cuaderno|libro|grafiti|fresco|mosaico|cuadro/i.test(n) ? 'sheet'
  : /moneda|doblón|botón|medalla|sello|pepita/i.test(n) ? 'coin' : /collar|anillo/i.test(n) ? 'ring' : /reloj|brújula|sextante|astrolabio|barómetro|sismógrafo|termómetro|péndulo|balanza|motor|hélice|rueda/i.test(n) ? 'cog'
  : /casco|sombrero|máscara|gafas|parche|armadura/i.test(n) ? 'helm' : /botas|crampones/i.test(n) ? 'bootsA' : /ánfora|botella|vino|vinagre|ron|sake|té|termo|agua|bombona|ungüento|vasija|cuenco|lata|ración/i.test(n) ? 'potion'
  : /pan|galleta|harina|arroz|chocolate|queso|clavo|canela|semilla|hierba|flor|incienso|tabaco|abeto/i.test(n) ? 'herb' : /piedra|ladrillo|pómez|ceniza|azulejo|estiércol|tumba/i.test(n) ? 'rock'
  : /katana|daga|garfio|arpón|ballesta|piolet|pico|taladro|hacha|vara|llave|gancho|pala|remo|cañón/i.test(n) ? 'tool' : /cuerda|cable|cadena|correa/i.test(n) ? 'coil' : /lámpara|lucerna|linterna|vela|antorcha|farolillo|lucero/i.test(n) ? 'orb' : 'totem';
const rlId = (h, i) => 'rl_' + h.k + '_' + i;
if (typeof weapon === 'function') { try { if (!WEAPONS.hachaLabrys) weapon('hachaLabrys', 'Hacha doble labrys', '#ffd040', 'baxe', { dmg: 9, reach: 0, sweep: 64 }, 'Hacha de dos filos del palacio del toro.'); if (!WEAPONS.katanaLeal) weapon('katanaLeal', 'Katana leal', '#e8e8f0', 'sword', { dmg: 10, reach: 0, chain: 2 }, 'La espada del último de los 47 leales.'); } catch (e) { console.warn('reales armas', e); } }
for (const h of RL_HIST) { h.items.forEach((n, i) => { const id = rlId(h, i); if (!ITEMS[id]) ITEMS[id] = { n, c: [h.c2, h.c1, '#c8a060', '#a8a8b8'][i % 4], s: rlForma(n), cat: 7, d: `De la historia «${h.t}», inspirada en ${h.real}.` }; });
  const [pid, pn, pc, ps, pd] = h.premio; if (!ITEMS[pid]) ITEMS[pid] = { n: pn, c: pc, s: ps, cat: 7, d: pd + ` Recompensa de «${h.t}».` };
  if (h.jefe) { const bk = 'rl_' + h.k; if (!BOSSES[bk]) BOSSES[bk] = { tier: 99, ...h.jefe, drops: [[rlId(h, 11), 1, 1], ['coin', 150 + Math.round(h.jefe.hp / 15), 1], ['goldIngot', 2, 1]] }; } }

// ---------- Estructuras en píxeles ----------
const RL_TAM = { barco: [6, 3], ciudad: [6, 3], pueblo: [6, 3], mina: [3, 2], fuerte: [6, 3], torre: [3, 3], muralla: [8, 2], taller: [5, 2], castillo: [5, 3], trinchera: [7, 2], volcan: [6, 3], estacion: [6, 2], campamento: [5, 2], bunker: [3, 2] };
function rlDibujo(c, s, t, h, fin) { const X = s.x * T, Y = s.cy - 4, W = s.def.w * T, c1 = h.c1, c2 = h.c2, R = (x, y, w, hh, col) => { c.fillStyle = col; c.fillRect(Math.round(X + x), Math.round(Y + y), Math.round(w), Math.round(hh)); };
  R(0, -3, W, 7, 'rgba(0,0,0,.28)');
  switch (h.est) {
    case 'barco': R(10, -30, W - 30, 26, c1); R(20, -4, W - 50, 4, c1); R(W - 24, -26, 14, 18, c1); R(14, -34, W - 40, 4, c2); for (let i = 0; i < 8; i++) R(20 + i * 18, -24, 4, 4, '#ffe0a0');
      if (h.k === 'titanic') { for (let i = 0; i < 3; i++) { R(40 + i * 36, -60, 12, 26, '#c8a040'); R(40 + i * 36, -60, 12, 6, '#1a1a1a'); } R(W - 40, -70, 34, 40, '#e0f0ff'); R(W - 34, -80, 20, 12, '#f0f8ff'); }
      else { for (let i = 0; i < 2; i++) { R(50 + i * 70, -90, 3, 60, '#5a3a22'); R(36 + i * 70, -84, 30, 22, h.k === 'franklin' ? '#e8e8f0' : '#d8c8a0'); R(38 + i * 70, -58, 26, 16, '#d8c8a0'); } }
      if (h.k === 'franklin') { R(0, -8, W, 8, 'rgba(230,240,250,.8)'); } break;
    case 'ciudad': for (let i = 0; i < 5; i++) { const x = 6 + i * 36, hh = 18 + (i * 7) % 16; R(x, -hh, 28, hh, c1); R(x, -hh, 28, 3, 'rgba(0,0,0,.2)'); R(x + 10, -12, 8, 12, '#2a1e14'); }
      for (let i = 0; i < 4; i++) R(20 + i * 40, -44, 5, 26, '#e8dcc8'); R(16, -48, 140, 5, '#d8ccb8'); R(0, -6, W, 6, h.k === 'pompeya' ? 'rgba(90,85,80,.7)' : 'rgba(0,0,0,.1)'); R(160, -14, 20, 8, c2); break;
    case 'pueblo': for (let i = 0; i < 4; i++) hisCasa(c, X + 6 + i * 46, Y - 2 - (i % 2) * 8, 38, 24, c1, h.k === 'londres' && !fin ? '#2a1a10' : '#4a3020', !!fin && h.k === 'londres');
      if (h.k === 'londres' && !fin) for (let i = 0; i < 10; i++) { const u = (t * 1.5 + i / 10) % 1; R(10 + i * 18, -34 - u * 30, 6 - u * 4, 8, `rgba(255,${120 + i * 10},40,${0.8 - u * 0.7})`); }
      if (h.k === 'oro') { R(0, 0, W, 6, '#6ab0d8'); R(W - 30, -40, 2, 40, '#5a3a22'); R(W - 30, -40, 14, 8, '#d8c8a0'); } break;
    case 'mina': R(4, -44, W - 8, 44, '#5a524a'); R(W / 2 - 14, -32, 28, 32, '#0a0806'); R(W / 2 - 18, -36, 36, 5, '#6a4a2a'); R(W / 2 - 18, -34, 4, 34, '#6a4a2a'); R(W / 2 + 14, -34, 4, 34, '#6a4a2a');
      R(W / 2 - 1, -60, 2, 24, '#8a8a90'); R(W / 2 - 12, -62, 24, 3, '#8a8a90'); R(8, -8, 18, 8, '#c8a050'); break;
    case 'fuerte': R(6, -40, W - 12, 40, c1); for (let i = 0; i < 8; i++) R(6 + i * 22, -46, 12, 6, c1); R(0, -60, 26, 60, c1); R(W - 26, -60, 26, 60, c1); R(W / 2 - 10, -22, 20, 22, '#1a1210');
      R(W - 14, -96, 2, 36, '#5a3a22'); R(W - 12, -96, 20, 12, c2); if (h.k === 'peste') for (let i = 0; i < 3; i++) { R(40 + i * 40, -30, 2, 12, '#c82a2a'); R(36 + i * 40, -26, 10, 2, '#c82a2a'); } break;
    case 'torre': R(W / 2 - 22, -30, 44, 30, c1); R(W / 2 - 16, -70, 32, 40, c1); R(W / 2 - 10, -96, 20, 26, c1); R(W / 2 - 6, -104, 12, 8, fin ? '#ffe080' : '#a07a3a'); R(W / 2 + 6, -96, 4, 96, 'rgba(0,0,0,.15)'); R(W / 2 - 5, -14, 10, 14, '#2a1e14'); break;
    case 'muralla': R(0, -26, W, 26, c1); for (let i = 0; i < 16; i++) R(i * 16, -32, 9, 6, c1); for (let i = 0; i < 2; i++) { const x = 30 + i * 150; R(x, -56, 36, 56, c1); R(x - 3, -60, 42, 5, '#5a4a3a'); if (fin || i === 0) for (let k = 0; k < 4; k++) { const u = (t * 0.7 + k / 4) % 1; R(x + 14 + u * 8, -70 - u * 34, 6 + u * 8, 6, `rgba(40,40,40,${0.6 * (1 - u)})`); } } break;
    case 'taller': hisCasa(c, X + 6, Y - 2, 60, 28, c1, '#5a4030', false); R(80, -24, 64, 3, c2); R(80, -12, 64, 3, c2); for (let i = 0; i < 4; i++) R(82 + i * 20, -24, 2, 15, '#7a5a3a'); R(108, -18, 10, 4, '#3a3a3a'); R(140, -20, 4, 6, '#7a5a3a'); R(0, 0, W, 5, '#e8d8a8'); break;
    case 'castillo': R(10, -26, W - 20, 26, '#e8e0d0'); R(6, -32, W - 12, 6, c1); R(26, -52, W - 52, 20, '#e8e0d0'); R(20, -58, W - 40, 6, c1); R(46, -74, W - 92, 16, '#e8e0d0'); R(40, -80, W - 80, 6, c1); R(W / 2 - 8, -18, 16, 18, '#2a1e14');
      R(4, -36, 6, 4, c1); R(W - 10, -36, 6, 4, c1); for (let i = 0; i < 6; i++) R(14 + i * 24, 2, 4, 4, '#8a8a8a'); break;
    case 'trinchera': R(0, -10, W, 10, '#4a3a2a'); for (let i = 0; i < 14; i++) R(i * 16, -16 - (i % 2) * 3, 14, 8, '#8a7a5a'); for (let i = 0; i < 10; i++) { R(i * 22 + 4, -30, 1, 14, '#5a5a5a'); R(i * 22, -28 + (i % 2), 22, 1, '#7a7a7a'); }
      R(0, 6, W, 4, 'rgba(240,240,250,.6)'); if (fin || hisNoche()) { R(W / 2 - 1, -40, 2, 24, '#2a4a2a'); R(W / 2 - 6, -36, 12, 10, '#3a6a3a'); R(W / 2 - 1, -42, 2, 2, '#ffe040'); } break;
    case 'volcan': for (let i = 0; i < 12; i++) R(10 + i * 7, -i * 8, W - 20 - i * 14, 8, i > 9 ? '#2a1a12' : c1); if (!fin) { R(W / 2 - 6, -98, 12, 4, '#ff5a2a'); for (let k = 0; k < 5; k++) { const u = (t * 0.4 + k / 5) % 1; R(W / 2 - 4 + u * 16, -104 - u * 50, 8 + u * 16, 8 + u * 8, `rgba(60,50,50,${0.6 * (1 - u)})`); } }
      hisCasa(c, X + W - 40, Y + 2, 30, 18, '#d8d0c0', '#4a4a4a', false); break;
    case 'estacion': R(0, -6, W, 6, '#8a8278'); R(10, -40, W - 20, 4, '#5a3a2a'); for (let i = 0; i < 4; i++) R(14 + i * ((W - 32) / 3), -36, 3, 30, '#5a3a2a'); R(40, -14, 34, 3, '#7a5a3a'); R(42, -11, 2, 5, '#7a5a3a'); R(70, -11, 2, 5, '#7a5a3a');
      { const DX = W - 50, d = rlD().h.hachi || {}; if (!(d.fin)) { R(DX, -14, 14, 8, '#f0e8d8'); R(DX + 10, -20, 7, 7, '#f0e8d8'); R(DX + 12, -22, 2, 3, '#e8d8c0'); R(DX + 15, -17, 1, 1, '#1a1a1a'); R(DX - 2, -12 + Math.round(Math.sin(t * 6)), 3, 2, '#f0e8d8'); } } R(W - 26, -60, 2, 20, '#3a3a40'); R(W - 31, -66, 12, 8, '#e8e0d0'); break;
    case 'campamento': for (let i = 0; i < 3; i++) { const x = 6 + i * 50, col = [c1, '#e8a030', '#3a6ac8'][i]; for (let j = 0; j < 10; j++) R(x + j * 2, -j * 2.2, 40 - j * 4, 2.2, col); } R(W - 20, -50, 2, 50, '#7a7a80'); R(W - 18, -50, 16, 10, c1); R(0, 2, W, 4, 'rgba(240,244,255,.7)'); break;
    case 'bunker': R(4, -30, W - 8, 30, '#8a8a90'); R(0, -34, W, 6, '#6a6a70'); R(W / 2 - 12, -24, 24, 24, '#3a4a50'); R(W / 2 - 10, -22, 20, 2, c2); R(W / 2 - 10, -16, 20, 1, c2); R(0, 0, W, 5, 'rgba(240,244,255,.8)'); break;
  }
}

// ---------- Lugares ----------
const rlOk = (h) => { if (!h.ok) return null; if (h.ok === 'costa') return (tx, ty) => { const f = HIS.tipos.find(d => d.id === 'faro'); return f ? f.ok(tx, ty) : true; };
  if (h.ok === 'monte') return (tx, ty) => { let mn = 99; for (let a = 0; a < 8; a++) mn = Math.min(mn, lvAt(tx + Math.round(Math.cos(a) * 10), ty + Math.round(Math.sin(a) * 10))); return lvAt(tx, ty) - mn >= 1; };
  const re = { nieve: /snow|ice|tundra|frost|glacier|taiga|cold|frozen|alpine/i, arena: /desert|dune|sand|savanna|mesa|badland|beach/i }[h.ok]; return (tx, ty) => re.test(hisBioma(tx, ty)); };
const rlH = k => rlD().h[k] || (rlD().h[k] = { e: 0, r: [], dias: [] });
function rlRestos(h, s) { const H = rlH(h.k); if (H.restos) return H.restos; const L = [];
  for (let i = 0; i < 3; i++) { const a = hash2(s.x + i, s.y, 31) * 6.28 + i * 2.1, d = 9 + i * 4; let x = s.x + Math.round(Math.cos(a) * d), y = s.y + Math.round(Math.sin(a) * d);
    for (let r = 0; r < 8 && !tePisable(x, y); r++) { x += (r % 2 ? 1 : -1) * r; y += r % 3 === 0 ? 1 : 0; } L.push({ x, y }); }
  H.restos = L; H.base = { x: s.x, y: s.y, k: s.k }; return L; }
for (const h of RL_HIST) { const [w, hh] = RL_TAM[h.est] || [4, 2];
  hisTipo({ id: 'rl_' + h.k, cell: 340, p: 0.42, w, h: hh, r: Math.max(2.6, w * 0.6), alto: 70, ok: rlOk(h), real: h,
    draw(c, s, t) { const H = rlH(h.k); rlDibujo(c, s, t, h, H.fin); hisEtiqueta(c, s, H.fin ? h.t : H.e === 0 ? `F: ${h.t}` : H.r.length < 3 ? `Explora los restos (${H.r.length}/3)` : h.reto === 'hachi' ? `F: esperar con el perro (${H.dias.length}/10)` : h.reto === 'tregua' ? (H.retoD === hisDia() ? 'No ataques a nadie hasta el amanecer' : 'F: proponer la tregua (de noche)') : 'F: el desafío final'); },
    f(s) { rlUsar(h, s); } }); }
function rlUsar(h, s) { const H = rlH(h.k), p = S.player;
  if (H.fin) { hisCuento(`📜 ${h.t}`, `Historia completada. Inspirada en ${h.real}.`, '#e8d8b0', 5); return; }
  if (H.e === 0) { H.e = 1; const R = rlRestos(h, s); R.forEach((q, i) => hisMarca(q.x, q.y, `📜 ${h.t} (${i + 1})`)); hisDar(rlId(h, 0), 1); hisDar(rlId(h, 1), 1);
    hisCuento(`📜 ${h.t}`, `${h.intro}\nHay tres lugares que explorar cerca: los marcas en el mapa.\n(Inspirada en ${h.real}.)`, '#e8d8b0', 12); hisDiario(`Encontré «${h.t}».`); return; }
  if (H.r.length < 3) { toast(`Aún quedan restos por explorar (${H.r.length}/3). Están marcados en tu mapa.`); return; }
  if (h.reto === 'hachi') { if (H.dias.includes(hisDia())) { toast('Hoy ya has esperado con él. Vuelve mañana por la tarde.'); return; } H.dias.push(hisDia()); if (typeof fxBurst === 'function') fxBurst(s.cx, s.cy - 20, 12, { col: '#ffd0e0', sp: 40, life: 1, size: 1.6, up: 20 });
    if (H.dias.length < 10) { hisCuento('🐕 El perro que esperó', `Te sientas a su lado en el andén. Llega un tren, bajan pasajeros… y él sigue mirando. Mueve un poco la cola al verte. (${H.dias.length}/10 días)`, '#e8c890', 7); return; } rlTerminar(h); return; }
  if (h.reto === 'tregua') { if (!hisNoche()) { toast('La tregua solo puede empezar al caer la noche.'); return; } if (H.retoD === hisDia()) { toast('La tregua ya ha empezado. No ataques a nadie hasta el amanecer.'); return; } H.retoD = hisDia(); RL.reto = { k: h.k };
    hisCuento('🕊 La tregua de Navidad', 'Cantas un villancico desde la trinchera. Al otro lado, alguien responde con la misma canción. Hasta el amanecer, no mates a nadie.', '#e8e8e8', 9); return; }
  if (typeof BOSS !== 'undefined' && BOSS) { toastErr('Ya hay un jefe despierto. Acaba con él primero.'); return; }
  const bk = 'rl_' + h.k; if (summonBoss(bk, false, { x: s.cx + 3 * T, y: s.cy + 2 * T })) { rlD().pend[bk] = 1; hisCuento(`⚔ ${h.jefe.n}`, 'Todo lo que has descubierto aquí lleva a esto. Prepárate.', '#ff9a6a', 6); } }
function rlTerminar(h) { const H = rlH(h.k); if (H.fin) return; H.fin = hisDia() + 1; const [pid, pn, , , , ef] = h.premio; hisDar(pid, 1); if (!invCount(rlId(h, 11))) hisDar(rlId(h, 11), 1);
  if (ef === 'hachi') { const sp = SPECIES.dog ? 'dog' : SPECIES.wolf ? 'wolf' : null; if (sp) { const hp = Math.round((60 + SPECIES[sp].s * 10) * (typeof CM === 'function' ? CM().petHp : 1)); (S.pets || (S.pets = [])).push({ sp, x: S.player.x + 16, y: S.player.y, hp, mhp: hp, mode: 'follow', prodT: 0, cd: 0, nombre: 'Hachi' }); } }
  hisSuelta([['coin', 80, 160], ['starShard', 0, 1]], S.player.x, S.player.y); hisCuento(`🏅 ${h.t}`, `${h.fin}\nRecompensa: ${pn}.`, '#ffe9a8', 11); hisDiario(`Completé «${h.t}». Me llevé: ${pn}.`);
  const n = RL_HIST.filter(q => rlH(q.k).fin).length; setTimeout(() => { if (S) toast(`📜 Historias reales completadas: ${n} de 20`, true); }, 3500); }

// ---------- Restos que explorar ----------
function rlObjs() { const out = []; for (const h of RL_HIST) { const H = rlD().h[h.k]; if (!H || !H.restos || H.fin) continue;
  H.restos.forEach((q, i) => { if (H.r.includes(i)) return; const X = q.x * T + 16, Y = q.y * T + 22; out.push({ x: X, y: Y, r: 1.8 * T,
    draw(c, t) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 12, Y - 1, 24, 4); c.fillStyle = h.c1; c.fillRect(X - 10, Y - 8, 20, 8); c.fillStyle = h.c2; c.fillRect(X - 6, Y - 12, 8, 5); c.fillStyle = '#8a7a5a'; c.fillRect(X + 3, Y - 10, 5, 3);
      if (Math.sin(t * 3 + i) > 0.8) { c.fillStyle = '#fff4b0'; c.fillRect(X + 1, Y - 13, 1, 1); } if (Math.hypot(S.player.x - X, S.player.y - Y) < 1.8 * T) { c.font = '6px monospace'; c.textAlign = 'center'; c.fillStyle = '#ffe9a8'; c.fillText('F: explorar', X, Y - 18); } },
    f() { H.r.push(i); for (let j = 0; j < 3; j++) hisDar(rlId(h, 2 + i * 3 + j), 1); hisSuelta([['coin', 15, 40]], X, Y); if (S.marks) S.marks = S.marks.filter(m => !(m.x === q.x && m.y === q.y));
      hisCuento(`📜 ${h.t} (${H.r.length}/3)`, h.restos[i] + (H.r.length >= 3 ? '\nYa lo sabes todo. Vuelve a la estructura principal.' : ''), '#e8d8b0', 10); if (H.r.length >= 3 && H.base) hisMarca(H.base.x, H.base.y, `📜 ${h.t}: final`); } }); }); }
  return out; }
function rlObjCerca() { const p = S.player; let best = null, bd = 1e9; for (const o of rlObjs()) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < o.r && d < bd) { bd = d; best = o; } } return best; }

// ---------- Efectos de las recompensas ----------
const rlTiene = id => invCount(id) > 0;
{ const h0 = hitPlayer; hitPlayer = (dmg, wound, cause, el, ...a) => { try { if (S && dmg > 0) { let m = 1; const w = String(wound || ''), e = String(el || '');
  if (rlTiene('mascaraVulcano') && (w === 'burn' || e === 'fire')) m *= 0.5; if (rlTiene('mascaraPico') && /sting|poison|venom/.test(w)) m *= 0.3; if (rlTiene('abrigoExplorador') && (/frost|chill|freeze/.test(w) || e === 'frost')) m *= 0.5;
  if (rlTiene('botasSismo') && /fracture|crush|fall/.test(w)) m *= 0.5; if (rlTiene('bufandaTregua')) m *= 0.9; dmg *= m; } } catch (er) { } return h0(dmg, wound, cause, el, ...a); }; }
{ const c0 = cropRate; cropRate = (b, ...a) => { const r = c0(b, ...a); try { if (S && r > 0 && rlTiene('semillaMadre')) return r * 1.5; } catch (e) { } return r; }; }
{ const k0 = killFoe; killFoe = (f, ...a) => { const r = k0(f, ...a); try { if (RL.reto && hisNoche()) { const H = rlH(RL.reto.k); RL.reto = null; H.retoD = -1; toast('🕊 Has roto la tregua. Vuelve a intentarlo otra noche.', true); } } catch (e) { } return r; }; }
{ const b0 = bossDefeated; bossDefeated = (f, ...a) => { const r = b0(f, ...a); try { const D = rlD(); if (D.pend[f.k]) { delete D.pend[f.k]; const h = RL_HIST.find(q => 'rl_' + q.k === f.k); if (h) setTimeout(() => { if (S) rlTerminar(h); }, 1500); } } catch (e) { console.warn('reales jefe', e); } return r; }; }
function rlAccion(id) { const p = S.player, now = performance.now(), cd = (k, s) => { if ((RL.cd[k] || 0) > now) { toastErr(`Aún no está listo (${Math.ceil((RL.cd[k] - now) / 1000)} s)`); return false; } RL.cd[k] = now + s * 1000; return true; };
  switch (id) {
    case 'capsulaFenix': { if (!cd(id, 120)) return true; const b = teBase(); p.x = b.x * T + 16; p.y = (b.y + 2) * T + 20; if (typeof screenFlash === 'function') screenFlash('#ffffff', 0.6); toast('🚀 La cápsula te sube de vuelta a casa'); return true; }
    case 'espejoSolar': { if (daylight() < 0.5) { toastErr('Necesita la luz del sol'); return true; } if (!cd(id, 20)) return true; let n = 0; for (const f of FOES.slice()) if (Math.hypot(f.x - p.x, f.y - p.y) < 6 * T) { damageFoe(f, 40 + (f.boss ? 0 : 20), 'fire'); n++; }
      if (typeof fxBurst === 'function') fxBurst(p.x, p.y - 14, 40, { col: '#ffe080', sp: 160, life: 0.6, size: 2 }); toast(`☀ El espejo concentra el sol${n ? ` (${n} quemados)` : ''}`); return true; }
    case 'tamborAlarma': { if (!cd(id, 10)) return true; let n = 0; for (const q of S.pets || []) { q.x = p.x + (Math.random() - 0.5) * 50; q.y = p.y + (Math.random() - 0.5) * 30; q.mode = 'follow'; n++; } if (typeof tone === 'function') for (let i = 0; i < 4; i++) tone(90, 0.15, 'square', 0.06, 0.6, i * 0.2); toast(n ? `🥁 Tus ${n} mascotas acuden` : '🥁 Retumba el tambor… pero no tienes mascotas'); return true; }
    case 'planeador': { if (!cd(id, 8)) return true; const a = pmove.ang; for (let i = 0; i < 8; i++) setTimeout(() => { if (S) movePlayer(Math.cos(a) * 16, Math.sin(a) * 16); }, i * 30); if (typeof dust === 'function') dust(p.x, p.y + 10); return true; }
    case 'cubetaInfinita': { if (!cd(id, 60)) return true; if (typeof atsHeal === 'function') atsHeal(20); if (typeof splash === 'function') splash(p.x, p.y, 6); toast('💧 Agua fresca'); return true; }
    case 'banderaCumbre': { if (!cd(id, 5)) return true; let n = 0; for (const d of HIS.tipos) if (d.real && !rlH(d.real.k).fin) for (const s of hisCerca(d, p.x, p.y, 400)) { hisMarca(s.x, s.y, `📜 ${d.real.t}`); n++; } toast(n ? `🚩 Marcas ${n} historias reales en el mapa` : '🚩 No ves ninguna historia cerca desde aquí. Explora más lejos.'); return true; }
  } return false; }
{ const i0 = interact; interact = (shift, ctrl) => { try { if (S && S.player && !ui.open) { const o = rlObjCerca(); if (o) { o.f(); return; } const sl = S.inv[S.sel]; if (sl && !teCerca() && rlAccion(sl.id)) return; } } catch (e) { console.warn('reales', e); } return i0(shift, ctrl); }; }
function rlTick(dt) { const p = S.player, D = rlD();
  if (RL.reto && daylight() > 0.5) { const h = RL_HIST.find(q => q.k === RL.reto.k); RL.reto = null; if (h) rlTerminar(h); }
  if (rlTiene('silbatoVigia') && (RL.silT -= dt) <= 0) { RL.silT = 3; const n = FOES.filter(f => Math.hypot(f.x - p.x, f.y - p.y) < 12 * T).length; if (n && !RL.silAv) { RL.silAv = 1; if (typeof tone === 'function') tone(1800, 0.25, 'square', 0.03, 1.05); toast(`📯 El silbato suena: ${n} enemigo${n > 1 ? 's' : ''} cerca`); } else if (!n) RL.silAv = 0; }
  if (D.dia !== hisDia() && daylight() > 0.5) { D.dia = hisDia(); const g = [];
    if (rlTiene('bateaDorada')) g.push(['goldNugget', 2, 4]); if (rlTiene('sombreroCapitan')) g.push(['coin', 15, 35]); if (rlTiene('naoVictoria')) g.push(['pearl', 1, 1], ['coin', 10, 20]); if (g.length) { hisSuelta(g, p.x, p.y); toast('🌅 Al amanecer, tus recuerdos de viaje te traen regalos'); }
    if (rlTiene('barometroRojo')) { const N = { rain: 'lluvia', storm: 'tormenta', snow: 'nieve', blizzard: 'ventisca', heat: 'calor fuerte', fog: 'niebla', clear: 'despejado' }; setTimeout(() => { if (S) toast(`🌡 El barómetro marca: ${N[WX.next] || WX.next || 'tiempo estable'}`); }, 2000); } }
  if ((RL.rumT -= dt) <= 0) { RL.rumT = 240; let best = null, bd = 1e9; for (const d of HIS.tipos) if (d.real && !rlH(d.real.k).e && !D.rum[d.real.k]) for (const s of hisCerca(d, p.x, p.y, 220)) { const dd = Math.hypot(s.cx - p.x, s.cy - p.y); if (dd < bd) { bd = dd; best = s; } }
    if (best) { D.rum[best.def.real.k] = 1; hisMarca(best.x, best.y, `📜 ${best.def.real.t}`); toast(`📜 Oyes hablar de un lugar: «${best.def.real.t}». Lo marcas en el mapa.`, true); } } }
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty); if (!front || !S || !S.player) return; const t = performance.now() / 1000;
  try { for (const o of rlObjs()) { if (o.x < x0 * T - 64 || o.x > x1 * T + 64 || o.y < y0 * T - 64 || o.y > y1 * T + 96) continue; items.push([o.y, () => o.draw(dc, t)]); } } catch (e) { if (!RL.err) { RL.err = e; console.warn('reales', e); } } }; }
{ const w0 = weatherTick; weatherTick = (dt, ...a) => { const r = w0(dt, ...a); try { if (S && S.player && S.gen) rlTick(Math.min(0.25, dt || 0)); } catch (e) { if (!RL.errT) { RL.errT = e; console.warn('reales tick', e); } } return r; }; }
window.rlProbar = { lista: () => RL_HIST.map(h => h.k), cerca: (R = 300) => HIS.tipos.filter(d => d.real).flatMap(d => hisCerca(d, S.player.x, S.player.y, R).map(s => d.id + ' ' + s.x + ',' + s.y)) };
