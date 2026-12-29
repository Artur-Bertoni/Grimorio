/* ---------- TELA DE QUADRO ---------- */

let quem = 0

function aplica(): void {
  const liga = quem > 0
  document.body.classList.toggle('board', liga)
  document.getElementById('view')?.classList.toggle('board', liga)
}

export function marcaQuadro(): () => void {
  quem++
  aplica()
  let solto = false
  return () => {
    if (solto) return
    solto = true
    quem--
    aplica()
  }
}
