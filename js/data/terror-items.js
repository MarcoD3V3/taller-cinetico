'use strict';
// Objetos y jefes de las 20 historias de terror (sim/terror.js)
{
  const I = (id, n, c, s, d) => { if (!ITEMS[id]) ITEMS[id] = { n, c, s, cat: 7, d }; };
  // 1 Casa del reloj parado
  I('retratoCambiante', 'Retrato que cambia', '#8a6a5a', 'sheet', 'Cuando no lo miras, la cara es otra.');
  I('llaveCuerda', 'Llave de cuerda oxidada', '#a07a4a', 'hook', 'Da cuerda al gran reloj de la mansión. Está tibia.');
  I('diarioFamilia', 'Diario de la familia', '#5a3a2a', 'book', '«Paré el tiempo para que no se fuera. Perdóname, hija.»');
  I('relojDetenido', 'Relojito de bolsillo detenido', '#c8c8e0', 'cog', 'Llévalo en la mano y pulsa F: congela a los enemigos cercanos 2 segundos (cada 30 s).');
  // 2 Pozo que susurra
  I('dienteViejo', 'Diente viejo', '#e8e0c8', 'fang', 'Salió del pozo. No es de ningún animal.');
  I('munecaRota', 'Muñeca rota', '#d8a8a8', 'totem', 'Le falta un ojo. El otro te sigue.');
  I('cartaTuLetra', 'Carta con tu letra', '#e8dcb8', 'sheet', 'Pone una sola palabra: «baja».');
  I('corazonAcumuladora', 'Corazón de la Acumuladora', '#7a5a8a', 'orb', 'Late con el ruido de mil cosas perdidas.');
  // 3 Espantapájaros
  I('notaGranero', 'Nota del granero', '#d8c8a0', 'sheet', '«No lo mires a los ojos. No le des la espalda.»');
  I('antorchaBrea', 'Antorcha de brea', '#ff7a2a', 'rod', 'Arde con fuego negro. Lo único que lo quema.');
  I('ropaGranjero', 'Ropa del granjero', '#7a6a4a', 'chestA', 'Estaba dentro del espantapájaros.');
  I('pajaMaldita', 'Paja maldita', '#c8a850', 'herb', 'Se mueve sola si la dejas en el suelo.');
  // 4 Huellas
  I('huellaYeso', 'Molde de huella', '#e0e0e0', 'rock', 'Un pie descalzo. Más grande que el tuyo.');
  I('rosarioHueso', 'Rosario de hueso', '#e8dcc0', 'amulet', 'Se hace con huesos junto a la tumba abierta.');
  I('tierraTumba', 'Tierra de tumba', '#4a3a2a', 'dust', 'Fría aunque haga sol.');
  // 5 Pueblo que sonríe
  I('fotoSonriente', 'Retrato sonriente', '#d8c0a0', 'sheet', 'Eres tú. No recuerdas haber sonreído así.');
  I('mascaraAlegria', 'Máscara de la Alegría (rota)', '#f0e0c0', 'helm', 'Controlaba a todo un pueblo. Ahora es solo yeso.');
  I('polvoAgradecido', 'Polvo agradecido', '#e8e0f0', 'dust', 'Brilla un poco cuando dices «gracias».');
  // 6 Faro de los ahogados
  I('lenteMaldita', 'Lente maldita', '#3a6a5a', 'gem', 'Su luz llama a los barcos hacia las rocas.');
  I('lenteClara', 'Lente clara', '#c8f0ff', 'gem', 'Se talla con 3 de vidrio y 1 perla en el faro de los ahogados.');
  I('gorraMarinero', 'Gorra de marinero mojada', '#2a3a5a', 'helm', 'Nunca se seca.');
  I('anclaFarero', 'Ancla del farero', '#5a5a6a', 'hook', 'Pesa como una promesa rota.');
  // 7 Niebla roja
  I('farolilloSal', 'Farolillo de sal', '#fff0e0', 'orb', 'Su luz blanca abre la niebla roja.');
  I('brujulaLoca', 'Brújula loca', '#c84a3a', 'coin', 'Gira sin parar. Señala algo que se mueve.');
  I('salBendita', 'Sal bendita', '#f8f8ff', 'dust', 'Lo que no es de este mundo no la cruza.');
  // 8 Muñeco del ático
  I('munecoTrapo', 'Muñeco de trapo', '#c89a7a', 'totem', '«Llévame a casa.» Cada noche se mueve. Devuélvelo a la casa de la niña.');
  I('lazoRosa', 'Lazo rosa', '#ff9ac0', 'ring', 'De la niña a la que perteneció el muñeco.');
  I('dibujoInfantil', 'Dibujo infantil', '#f0e8d0', 'sheet', 'Una niña y su muñeco, de la mano. Pone «gracias».');
  // 9 Mina de las voces
  I('menaSusurrante', 'Mena susurrante', '#2a2030', 'ore', 'Muy valiosa. Si la acercas al oído, te llama.');
  I('cascoFantasma', 'Casco de minero fantasma', '#c8b060', 'helm', 'Su lámpara se enciende sola en la oscuridad.');
  I('tablonAviso', 'Tablón «NO ESCUCHÉIS»', '#7a5a3a', 'plank', 'Lo clavaron los últimos que salieron.');
  I('cargaMinera', 'Carga minera', '#c83a2a', 'cell', 'Explosivo viejo. Sirve para sellar la veta.');
  // 10 Bosque de los ojos
  I('saviaRoja', 'Savia roja', '#a01a1a', 'drop', 'Los árboles del bosque de los ojos sangran.');
  I('espinaPlata', 'Espina de plata', '#e8f0ff', 'dagger', 'Se forja con plata en el árbol del gran ojo.');
  I('maderaVigilante', 'Madera vigilante', '#6a4a3a', 'log', 'Tiene vetas en forma de ojo. Nota cuando algo se acerca.');
  I('ojoCorteza', 'Ojo de corteza', '#e0d0a0', 'eye', 'Se cerró para siempre.');
  // 11 Tren fantasma
  I('billetePerdido', 'Billete perdido', '#e0c890', 'sheet', 'El maquinista del tren negro lo necesita para bajar.');
  I('farolTren', 'Farol del tren', '#ffb050', 'orb', 'Da una luz verde, de otro tiempo.');
  I('relojEstacion', 'Reloj de estación', '#d8d0c0', 'cog', 'Siempre marca las 0:00.');
  // 12 Lago quieto
  I('pezPodrido', 'Pez podrido', '#6a7a5a', 'fang', 'Lo pescaste en el lago quieto. Huele a ti.');
  I('espejoNegro', 'Espejo negro', '#1a1a2a', 'gem', 'Llévalo en la mano: los enemigos brillan aunque esté oscuro.');
  I('aguaQuieta', 'Agua quieta', '#3a4a5a', 'drop', 'No se mueve aunque agites el frasco.');
  // 13 Capilla de las campanas
  I('campanaMano', 'Campana de mano', '#c8a050', 'totem', 'Solo suena cuando el monje perdido está cerca.');
  I('cuentaRosario', 'Cuenta de rosario', '#8a6a4a', 'coin', 'Una de siete. La séptima falta.');
  I('habitoMonje', 'Hábito de monje', '#4a3a2a', 'chestA', 'Huele a incienso y a tierra.');
  // 14 Velas del camino
  I('velaNegra', 'Vela negra', '#2a2020', 'rod', 'Se apaga sola cuando algo pasa cerca.');
  I('ceraRitual', 'Cera de ritual', '#d8c8a8', 'drop', 'Lleva tu nombre grabado.');
  I('pergaminoAltar', 'Pergamino del altar', '#c8b890', 'scroll', 'El ritual se rompe apagando las velas al revés.');
  // 15 Hospital de campaña
  I('botiquinCampana', 'Botiquín de campaña', '#e8e0d0', 'potion', 'Cura mucho, pero esa noche sueñas con trincheras.');
  I('medallaRegimiento', 'Medalla del regimiento', '#c8a040', 'coin', 'Del regimiento que nunca se retiró.');
  I('cartaSoldado', 'Carta de un soldado', '#e0d8c0', 'sheet', '«Mamá: volveré en Navidad.»');
  I('ordenRetirada', 'Orden de retirada', '#d8c8a0', 'scroll', 'Nunca llegó. Léela en el hospital de campaña.');
  // 16 Vecino nuevo
  I('regaloVecino', 'Regalo del vecino', '#c86a8a', 'tool', 'Un paquete envuelto con cuidado. Dentro hay algo que perdiste.');
  I('fotoDurmiendo', 'Foto tuya durmiendo', '#8a8a9a', 'sheet', 'Está hecha desde dentro de tu casa.');
  I('llaveTunel', 'Llave del túnel', '#7a7a8a', 'hook', 'Abre una trampilla en el sótano del vecino.');
  // 17 Cueva de los dibujos
  I('pigmentoRojo', 'Pigmento antiguo rojo', '#c84a2a', 'dust', 'Ocre de las cuevas. Con tres colores puedes pintar otro final.');
  I('pigmentoNegro', 'Pigmento antiguo negro', '#2a2a2a', 'dust', 'Carbón de hogueras de hace diez mil años.');
  I('pigmentoBlanco', 'Pigmento antiguo blanco', '#f0f0e0', 'dust', 'Caliza molida. Brilla en la oscuridad.');
  I('pinturaFinal', 'Pintura de tu final', '#d8a060', 'sheet', 'Lo que pintaste, pasó.');
  // 18 Carnaval de medianoche
  I('fichaFeria', 'Ficha de feria', '#ffd040', 'coin', 'Las atracciones las aceptan. Cuestan un recuerdo.');
  I('frascoRecuerdo', 'Frasco de recuerdos', '#c8a0ff', 'potion', 'Dentro flota algo que olvidaste.');
  I('sombreroCopa', 'Sombrero de copa', '#1a1a1a', 'helm', 'Del dueño del carnaval. Aún está caliente.');
  // 19 Señal de radio
  I('radioVieja', 'Radio vieja', '#6a6a5a', 'chip', 'Solo capta una emisora. De noche da coordenadas.');
  I('cintaGrabada', 'Cinta grabada', '#3a3a3a', 'coil', 'Tu voz. Diciendo cosas que aún no has dicho.');
  I('valvulaMaquina', 'Válvula de la máquina', '#ff8a3a', 'cell', 'Brillaba cuando la voz hablaba.');
  // 20 Última noche
  I('lamparaAmanecer', 'Lámpara del amanecer', '#ffe0a0', 'orb', 'Llevarla te rodea de luz por la noche. El terror no se acerca.');
  I('cenizaNoche', 'Ceniza de la última noche', '#5a5060', 'dust', 'Quedó de las criaturas al salir el sol.');

  // ---------- Jefes de terror (tier 99: no salen solos, los despiertan las historias) ----------
  const J = (k, o) => { if (BOSSES[k]) return; BOSSES[k] = { tier: 99, ...o }; };
  J('hAcumuladora', { n: 'La Acumuladora', shape: 'blob', c: '#5a4a5a', c2: '#c8a0ff', s: 46, hp: 1400, dmg: 18, v: 1.3, ab: [['summon', 'ghost', 4], ['ring', 14], ['pull'], ['hazard']], drops: [['corazonAcumuladora', 1, 1], ['coin', 120, 1], ['goldIngot', 3, 1], ['munecaRota', 1, 1]] });
  J('hEspantapajaros', { n: 'El Espantapájaros', shape: 'hum', c: '#c8a850', c2: '#ff3a1a', s: 36, hp: 1200, dmg: 20, v: 2.4, ab: [['teleport'], ['summon', 'vampbat', 5], ['charge'], ['hazard']], night: 1, drops: [['ropaGranjero', 1, 1], ['pajaMaldita', 4, 1], ['coin', 100, 1]] });
  J('hCaminante', { n: 'El Caminante', shape: 'skel', c: '#b8b0a0', c2: '#6a5aff', s: 34, hp: 1300, dmg: 20, v: 2.8, ab: [['teleport'], ['summon', 'skeletonShadow', 3], ['charge'], ['clone']], night: 1, drops: [['huellaYeso', 1, 1], ['tierraTumba', 3, 1], ['coin', 110, 1]] });
  J('hFarero', { n: 'El Farero Ahogado', shape: 'hum', c: '#2a4a5a', c2: '#a0ffd0', s: 40, hp: 1600, dmg: 22, v: 1.6, ab: [['beam'], ['summon', 'ghostFrost', 4], ['pull'], ['ring', 16]], drops: [['anclaFarero', 1, 1], ['gorraMarinero', 1, 1], ['pearl', 3, 1], ['coin', 130, 1]] });
  J('hOjoBosque', { n: 'El Árbol del Gran Ojo', shape: 'blob', c: '#4a3222', c2: '#ffe060', s: 54, hp: 2000, dmg: 24, v: 0.6, ab: [['beam'], ['summon', 'treant', 2], ['ring', 18], ['pull']], drops: [['maderaVigilante', 12, 1], ['ojoCorteza', 1, 1], ['coin', 150, 1]] });
  J('hReflejo', { n: 'Tu Reflejo', shape: 'hum', c: '#3a4a6a', c2: '#c8e0ff', s: 30, hp: 1500, dmg: 22, v: 2.8, ab: [['clone'], ['charge'], ['teleport'], ['spiral']], night: 1, drops: [['espejoNegro', 1, 1], ['aguaQuieta', 2, 1], ['coin', 140, 1]] });
  J('hMonje', { n: 'El Monje Perdido', shape: 'skel', c: '#4a3a2a', c2: '#ffd080', s: 34, hp: 1400, dmg: 20, v: 2, ab: [['summon', 'wraith', 3], ['teleport'], ['ring', 14], ['heal']], drops: [['habitoMonje', 1, 1], ['cuentaRosario', 1, 1], ['coin', 120, 1]] });
  J('hVecino', { n: 'El Vecino', shape: 'hum', c: '#c8c0b8', c2: '#1a1a1a', s: 32, hp: 1500, dmg: 22, v: 2.6, ab: [['teleport'], ['clone'], ['charge'], ['summon', 'shade', 3]], night: 1, drops: [['fotoDurmiendo', 1, 1], ['coin', 150, 1], ['goldIngot', 2, 1]] });
  J('hDuenoFeria', { n: 'El Dueño del Carnaval', shape: 'hum', c: '#5a1a3a', c2: '#ffd040', s: 38, hp: 1800, dmg: 22, v: 2, crown: 1, ab: [['summon', 'imp', 4], ['ring', 18], ['teleport'], ['meteor', 5]], night: 1, drops: [['sombreroCopa', 1, 1], ['frascoRecuerdo', 3, 1], ['coin', 200, 1]] });
  J('hMaquina', { n: 'La Máquina de la Radio', shape: 'golem', c: '#5a5a4a', c2: '#ff8a3a', s: 50, hp: 2200, dmg: 26, v: 0.9, ab: [['beam'], ['summon', 'drone', 4], ['shield'], ['ring', 20]], drops: [['valvulaMaquina', 1, 1], ['cintaGrabada', 1, 1], ['coin', 180, 1], ['redstone', 10, 1]] });
}
