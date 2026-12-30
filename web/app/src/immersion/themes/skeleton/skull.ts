/* ---------- A CAVEIRA GRAVADA ---------- */

const CRANIO =
  'M100 20C57 20 35 50 35 87C35 107 41 117 49 125C53 129 53 137 55 145C57 151 65 152 70 149L73 164H127L130 149C135 152 143 151 145 145C147 137 147 129 151 125C159 117 165 107 165 87C165 50 143 20 100 20Z'
const OLHO = 'M57 96C57 82 69 77 80 79C90 81 95 91 92 102C89 114 78 118 68 114C60 111 57 104 57 96Z'
const NARIZ = 'M100 111L89 131C93 136 98 132 100 127C102 132 107 136 111 131Z'
const QUEIXO = 'M64 156C64 176 76 192 100 192C124 192 136 176 136 156L128 160 125 174H75L72 160Z'
const DENTES = 'M80 151V164M88 152V164M96 153V164M104 153V164M112 152V164M120 151V164M73 158H127'
const DENTES2 = 'M82 174V182M91 174V184M100 174V184M109 174V184M118 174V182'
const RUGAS =
  'M122 27L113 43L123 51L115 65M47 74Q53 58 66 50M55 124Q62 122 66 128M145 124Q138 122 134 128M70 132Q66 140 70 148M130 132Q134 140 130 148M86 34Q100 29 113 32'

export function caveira(extra = ''): string {
  return (
    '<svg viewBox="0 0 200 200" fill="none"><g class="sk-queixo">' +
    `<path class="sk-osso" d="${QUEIXO}"/><path class="sk-fio" d="${DENTES2}"/></g>` +
    `<path class="sk-osso" d="${CRANIO}"/>` +
    `<g class="sk-furo"><path d="${OLHO}"/><path d="${OLHO}" transform="matrix(-1 0 0 1 200 0)"/><path d="${NARIZ}"/></g>` +
    `<path class="sk-fio" d="${DENTES}"/><path class="sk-fio" d="${RUGAS}"/>` +
    `<g class="sk-olhar"><circle cx="76" cy="98" r="7"/><circle cx="124" cy="98" r="7"/></g>${extra}</svg>`
  )
}

export const COROA =
  '<g class="sk-coroa"><path d="M44 38L38 -8L64 14L80 -18L100 10L120 -18L136 14L162 -8L156 38Q100 20 44 38Z"/><circle cx="38" cy="-10" r="4"/><circle cx="80" cy="-20" r="4"/><circle cx="120" cy="-20" r="4"/><circle cx="162" cy="-10" r="4"/><path class="sk-faixa" d="M46 30Q100 12 154 30"/></g>'
