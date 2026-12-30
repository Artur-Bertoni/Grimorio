import type { Idioma } from '@/shared/i18n/i18n'

/* ---------- OS EMOJIS DA CONVERSA ---------- */

export type Emoji = readonly [simbolo: string, pt: string, en: string, es: string]
type Grupo = { id: string; capa: string; nomes: Record<Idioma, string>; lista: readonly Emoji[] }

export const GRUPOS: readonly Grupo[] = [
  {
    id: 'caras',
    capa: '😀',
    nomes: { pt: 'Carinhas', en: 'Smileys', es: 'Caritas' },
    lista: [
      ['😀', 'sorriso', 'grin', 'sonrisa'],
      ['😃', 'sorriso feliz', 'happy smile', 'sonrisa feliz'],
      ['😄', 'sorriso alegre', 'cheerful smile', 'sonrisa alegre'],
      ['😁', 'sorriso largo', 'beaming', 'sonrisa amplia'],
      ['😆', 'gargalhada', 'laughing', 'carcajada'],
      ['😅', 'riso de alívio', 'relieved laugh', 'risa de alivio'],
      ['😂', 'chorando de rir', 'tears of joy', 'llorando de risa'],
      ['🤣', 'rolando de rir', 'rolling on the floor laughing', 'muerto de risa'],
      ['🙂', 'sorriso leve', 'slight smile', 'sonrisa leve'],
      ['🙃', 'de ponta-cabeça', 'upside down', 'al revés'],
      ['😉', 'piscadinha', 'wink', 'guiño'],
      ['😊', 'sorriso tímido', 'blushing smile', 'sonrisa tímida'],
      ['😇', 'anjo', 'angel halo', 'ángel'],
      ['🥰', 'apaixonado', 'in love', 'enamorado'],
      ['😍', 'olhos de coração', 'heart eyes', 'ojos de corazón'],
      ['🤩', 'encantado, estrelas nos olhos', 'star struck', 'fascinado, ojos de estrella'],
      ['😘', 'beijo', 'kiss', 'beso'],
      ['😋', 'delícia', 'yummy', 'qué rico'],
      ['😜', 'língua para fora', 'tongue out', 'lengua afuera'],
      ['🤪', 'maluco', 'zany', 'loco'],
      ['🤨', 'desconfiado', 'raised eyebrow', 'ceja levantada'],
      ['🧐', 'investigando, monóculo', 'monocle', 'monóculo, investigando'],
      ['🤓', 'nerd', 'nerd', 'nerd'],
      ['😎', 'óculos escuros', 'sunglasses, cool', 'gafas de sol'],
      ['🥳', 'festa', 'party face', 'fiesta'],
      ['😏', 'malicioso', 'smirk', 'pícaro'],
      ['😒', 'sem graça', 'unamused', 'sin gracia'],
      ['😞', 'desapontado', 'disappointed', 'decepcionado'],
      ['😔', 'triste, pensativo', 'pensive', 'pensativo, triste'],
      ['😢', 'chorando', 'crying', 'llorando'],
      ['😭', 'chorando muito', 'sobbing', 'llorando mucho'],
      ['🥺', 'olhar de súplica', 'pleading', 'súplica'],
      ['😤', 'bufando', 'huffing', 'resoplando'],
      ['😠', 'bravo', 'angry', 'enojado'],
      ['😡', 'furioso', 'furious', 'furioso'],
      ['🤬', 'xingando', 'swearing', 'maldiciendo'],
      ['🤯', 'cabeça explodindo', 'mind blown', 'cabeza explotando'],
      ['😳', 'envergonhado', 'flushed', 'avergonzado'],
      ['😱', 'grito de medo', 'screaming', 'grito de miedo'],
      ['😨', 'com medo', 'fearful', 'con miedo'],
      ['😬', 'constrangido', 'grimace', 'incómodo'],
      ['🫣', 'espiando', 'peeking', 'espiando'],
      ['🤔', 'pensando', 'thinking', 'pensando'],
      ['🤫', 'silêncio, segredo', 'shush, secret', 'silencio, secreto'],
      ['🤥', 'mentira', 'lying', 'mentira'],
      ['😴', 'dormindo, sono', 'sleeping', 'durmiendo, sueño'],
      ['🤢', 'enjoo', 'nauseated', 'náusea'],
      ['🥶', 'frio', 'freezing', 'frío'],
      ['🥵', 'calor', 'hot', 'calor'],
      ['😈', 'diabinho', 'devil', 'diablillo'],
      ['🤡', 'palhaço', 'clown', 'payaso'],
      ['🙄', 'revirando os olhos', 'eye roll', 'ojos en blanco'],
    ],
  },
  {
    id: 'mesa',
    capa: '🎲',
    nomes: { pt: 'Mesa e aventura', en: 'Table and adventure', es: 'Mesa y aventura' },
    lista: [
      ['🎲', 'dado', 'die, dice', 'dado'],
      ['⚔️', 'espadas cruzadas, combate', 'crossed swords, combat', 'espadas cruzadas, combate'],
      ['🗡️', 'adaga', 'dagger', 'daga'],
      ['🛡️', 'escudo, defesa', 'shield, defense', 'escudo, defensa'],
      ['🏹', 'arco e flecha', 'bow and arrow', 'arco y flecha'],
      ['🪓', 'machado', 'axe', 'hacha'],
      ['🔨', 'martelo', 'hammer', 'martillo'],
      ['🪄', 'varinha, magia', 'wand, magic', 'varita, magia'],
      ['🔮', 'bola de cristal', 'crystal ball', 'bola de cristal'],
      ['🧪', 'poção', 'potion', 'poción'],
      ['📜', 'pergaminho', 'scroll', 'pergamino'],
      ['📖', 'livro', 'book', 'libro'],
      ['🗺️', 'mapa', 'map', 'mapa'],
      ['🧭', 'bússola', 'compass', 'brújula'],
      ['🗝️', 'chave antiga', 'old key', 'llave antigua'],
      ['🔦', 'lanterna', 'flashlight', 'linterna'],
      ['🕯️', 'vela', 'candle', 'vela'],
      ['🔍', 'lupa, pista', 'magnifier, clue', 'lupa, pista'],
      ['💰', 'saco de dinheiro, ouro', 'money bag, gold', 'bolsa de dinero, oro'],
      ['🪙', 'moeda', 'coin', 'moneda'],
      ['💎', 'joia, diamante', 'gem, diamond', 'joya, diamante'],
      ['👑', 'coroa, rei', 'crown, king', 'corona, rey'],
      ['🏰', 'castelo', 'castle', 'castillo'],
      ['⛺', 'acampamento, descanso', 'camp, rest', 'campamento, descanso'],
      ['🧙', 'mago', 'mage, wizard', 'mago'],
      ['🧝', 'elfo', 'elf', 'elfo'],
      ['🧛', 'vampiro', 'vampire', 'vampiro'],
      ['🧟', 'zumbi', 'zombie', 'zombi'],
      ['🧚', 'fada', 'fairy', 'hada'],
      ['🧜', 'sereia', 'mermaid', 'sirena'],
      ['🕵️', 'detetive', 'detective', 'detective'],
      ['🥷', 'ninja, ladino', 'ninja, rogue', 'ninja, pícaro'],
      ['🐉', 'dragão', 'dragon', 'dragón'],
      ['👹', 'ogro', 'ogre', 'ogro'],
      ['👻', 'fantasma', 'ghost', 'fantasma'],
      ['👽', 'alienígena', 'alien', 'extraterrestre'],
      ['🤖', 'robô', 'robot', 'robot'],
      ['💀', 'caveira, morte', 'skull, death', 'calavera, muerte'],
      ['☠️', 'ossos cruzados, veneno', 'crossbones, poison', 'huesos cruzados, veneno'],
      ['🩸', 'sangue', 'blood', 'sangre'],
      ['💣', 'bomba', 'bomb', 'bomba'],
      ['💥', 'explosão', 'explosion', 'explosión'],
      ['🪤', 'armadilha', 'trap', 'trampa'],
      ['🚀', 'foguete, nave', 'rocket, ship', 'cohete, nave'],
    ],
  },
  {
    id: 'gestos',
    capa: '👍',
    nomes: { pt: 'Gestos', en: 'Gestures', es: 'Gestos' },
    lista: [
      ['👍', 'joinha, sim', 'thumbs up, yes', 'pulgar arriba, sí'],
      ['👎', 'não gostei', 'thumbs down, no', 'pulgar abajo, no'],
      ['👏', 'palmas', 'clapping', 'aplausos'],
      ['🙌', 'mãos para cima, viva', 'raised hands, hooray', 'manos arriba, viva'],
      ['🙏', 'por favor, obrigado', 'please, thank you', 'por favor, gracias'],
      ['🤝', 'aperto de mão, acordo', 'handshake, deal', 'apretón de manos, trato'],
      ['👋', 'tchau, oi', 'wave, hello, bye', 'hola, adiós'],
      ['👌', 'perfeito, ok', 'perfect, ok', 'perfecto, ok'],
      ['✌️', 'paz, vitória', 'peace, victory', 'paz, victoria'],
      ['🤞', 'dedos cruzados, sorte', 'fingers crossed, luck', 'dedos cruzados, suerte'],
      ['🤘', 'rock', 'rock on', 'rock'],
      ['🤙', 'me liga', 'call me', 'llámame'],
      ['👊', 'soco', 'fist bump', 'puño'],
      ['💪', 'força', 'strength', 'fuerza'],
      ['👀', 'olhos, de olho', 'eyes, watching', 'ojos, mirando'],
      ['🫡', 'continência', 'salute', 'saludo militar'],
      ['🤷', 'sei lá', 'shrug', 'ni idea'],
      ['🤦', 'mão na testa', 'facepalm', 'mano en la frente'],
      ['🫶', 'mãos de coração', 'heart hands', 'manos de corazón'],
      ['✍️', 'escrevendo, anotando', 'writing', 'escribiendo'],
      ['👉', 'apontando para a direita', 'pointing right', 'señalando a la derecha'],
      ['👈', 'apontando para a esquerda', 'pointing left', 'señalando a la izquierda'],
    ],
  },
  {
    id: 'coracoes',
    capa: '❤️',
    nomes: { pt: 'Corações e símbolos', en: 'Hearts and symbols', es: 'Corazones y símbolos' },
    lista: [
      ['❤️', 'coração vermelho, amor', 'red heart, love', 'corazón rojo, amor'],
      ['🧡', 'coração laranja', 'orange heart', 'corazón naranja'],
      ['💛', 'coração amarelo', 'yellow heart', 'corazón amarillo'],
      ['💚', 'coração verde', 'green heart', 'corazón verde'],
      ['💙', 'coração azul', 'blue heart', 'corazón azul'],
      ['💜', 'coração roxo', 'purple heart', 'corazón morado'],
      ['🖤', 'coração preto', 'black heart', 'corazón negro'],
      ['🤍', 'coração branco', 'white heart', 'corazón blanco'],
      ['💔', 'coração partido', 'broken heart', 'corazón roto'],
      ['✨', 'brilhos', 'sparkles', 'destellos'],
      ['⭐', 'estrela', 'star', 'estrella'],
      ['🔥', 'fogo', 'fire', 'fuego'],
      ['💯', 'cem, nota máxima', 'hundred, perfect score', 'cien, nota máxima'],
      ['✅', 'feito, certo', 'done, check', 'hecho, correcto'],
      ['❌', 'errado, não', 'wrong, no', 'mal, no'],
      ['❓', 'pergunta', 'question', 'pregunta'],
      ['❗', 'exclamação, atenção', 'exclamation, attention', 'exclamación, atención'],
      ['⚠️', 'aviso, perigo', 'warning, danger', 'aviso, peligro'],
      ['💤', 'sono', 'sleep', 'sueño'],
      ['💬', 'conversa', 'chat', 'conversación'],
      ['⏰', 'despertador, hora', 'alarm clock, time', 'despertador, hora'],
      ['📅', 'calendário, data', 'calendar, date', 'calendario, fecha'],
      ['📌', 'alfinete, lembrete', 'pin, reminder', 'chincheta, recordatorio'],
      ['🎵', 'música', 'music', 'música'],
    ],
  },
  {
    id: 'natureza',
    capa: '🐺',
    nomes: { pt: 'Animais e natureza', en: 'Animals and nature', es: 'Animales y naturaleza' },
    lista: [
      ['🐺', 'lobo', 'wolf', 'lobo'],
      ['🐶', 'cachorro', 'dog', 'perro'],
      ['🐱', 'gato', 'cat', 'gato'],
      ['🐈‍⬛', 'gato preto', 'black cat', 'gato negro'],
      ['🦊', 'raposa', 'fox', 'zorro'],
      ['🐻', 'urso', 'bear', 'oso'],
      ['🦁', 'leão', 'lion', 'león'],
      ['🐴', 'cavalo', 'horse', 'caballo'],
      ['🦄', 'unicórnio', 'unicorn', 'unicornio'],
      ['🐀', 'rato', 'rat', 'rata'],
      ['🦇', 'morcego', 'bat', 'murciélago'],
      ['🦉', 'coruja', 'owl', 'búho'],
      ['🐦‍⬛', 'corvo', 'raven, crow', 'cuervo'],
      ['🦅', 'águia', 'eagle', 'águila'],
      ['🐍', 'cobra', 'snake', 'serpiente'],
      ['🕷️', 'aranha', 'spider', 'araña'],
      ['🦂', 'escorpião', 'scorpion', 'escorpión'],
      ['🐙', 'polvo', 'octopus', 'pulpo'],
      ['🦈', 'tubarão', 'shark', 'tiburón'],
      ['🐢', 'tartaruga', 'turtle', 'tortuga'],
      ['🌲', 'pinheiro, floresta', 'pine tree, forest', 'pino, bosque'],
      ['🍄', 'cogumelo', 'mushroom', 'hongo'],
      ['🌹', 'rosa', 'rose', 'rosa'],
      ['🍀', 'trevo, sorte', 'clover, luck', 'trébol, suerte'],
      ['🌙', 'lua', 'moon', 'luna'],
      ['☀️', 'sol', 'sun', 'sol'],
      ['⚡', 'raio', 'lightning', 'rayo'],
      ['❄️', 'neve, gelo', 'snow, ice', 'nieve, hielo'],
      ['🌊', 'onda, mar', 'wave, sea', 'ola, mar'],
      ['🌋', 'vulcão', 'volcano', 'volcán'],
    ],
  },
  {
    id: 'comida',
    capa: '🍕',
    nomes: { pt: 'Comida e festa', en: 'Food and party', es: 'Comida y fiesta' },
    lista: [
      ['🍕', 'pizza', 'pizza', 'pizza'],
      ['🍔', 'hambúrguer', 'burger', 'hamburguesa'],
      ['🍟', 'batata frita', 'fries', 'papas fritas'],
      ['🌭', 'cachorro-quente', 'hot dog', 'perro caliente'],
      ['🍿', 'pipoca', 'popcorn', 'palomitas'],
      ['🍖', 'carne', 'meat', 'carne'],
      ['🧀', 'queijo', 'cheese', 'queso'],
      ['🍎', 'maçã', 'apple', 'manzana'],
      ['🍪', 'biscoito', 'cookie', 'galleta'],
      ['🎂', 'bolo de aniversário', 'birthday cake', 'pastel de cumpleaños'],
      ['🍫', 'chocolate', 'chocolate', 'chocolate'],
      ['☕', 'café', 'coffee', 'café'],
      ['🧉', 'chimarrão, mate', 'mate', 'mate'],
      ['🥤', 'refrigerante', 'soda', 'refresco'],
      ['🍺', 'cerveja, taverna', 'beer, tavern', 'cerveza, taberna'],
      ['🍻', 'brinde', 'cheers', 'brindis'],
      ['🍷', 'vinho', 'wine', 'vino'],
      ['🎉', 'confete, parabéns', 'party popper, congratulations', 'confeti, felicidades'],
      ['🎁', 'presente', 'gift', 'regalo'],
      ['🎃', 'abóbora, Halloween', 'pumpkin, Halloween', 'calabaza, Halloween'],
      ['🎄', 'árvore de Natal', 'Christmas tree', 'árbol de Navidad'],
      ['🏆', 'troféu, vitória', 'trophy, victory', 'trofeo, victoria'],
      ['🎮', 'videogame', 'video game', 'videojuego'],
      ['🎧', 'fones, trilha', 'headphones, soundtrack', 'auriculares, banda sonora'],
    ],
  },
]

const TODOS = GRUPOS.flatMap((g) => g.lista)
const COLUNA: Record<Idioma, 1 | 2 | 3> = { pt: 1, en: 2, es: 3 }

export const nomeDoEmoji = (e: Emoji, idioma: Idioma): string => e[COLUNA[idioma]]

export const emojiDe = (simbolo: string): Emoji | undefined => TODOS.find((e) => e[0] === simbolo)

const semAcento = (s: string): string =>
  s
    .normalize('NFD')
    .replaceAll(/\p{Mn}/gu, '')
    .toLowerCase()

export function procuraEmojis(q: string, idioma: Idioma): Emoji[] {
  const termos = semAcento(q).split(/\s+/).filter(Boolean)
  if (!termos.length) return []
  return TODOS.filter((e) => {
    const palavras = semAcento(nomeDoEmoji(e, idioma)).split(/[\s,-]+/)
    return termos.every((tr) => palavras.some((p) => p.startsWith(tr)))
  })
}

/* ---------- OS ULTIMOS USADOS ---------- */

const MAX_RECENTES = 16

export function comRecente(lista: readonly string[], simbolo: string): string[] {
  return [simbolo, ...lista.filter((x) => x !== simbolo)].slice(0, MAX_RECENTES)
}

/* ---------- MENSAGEM SO DE EMOJI ---------- */

const MAX_GRANDES = 6
const SO_EMOJI = /^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}]|\u200d|\ufe0f|\s)+$/u

export function soEmoji(texto: string): boolean {
  const s = texto.trim()
  if (!s || !SO_EMOJI.test(s)) return false
  const letras = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s.replaceAll(/\s/g, ''))]
  return letras.length <= MAX_GRANDES
}
