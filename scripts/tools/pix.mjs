function campo(id, valor) {
  return id + String(valor.length).padStart(2, "0") + valor;
}

export function crc16(texto) {
  let crc = 0xffff;
  for (const b of Buffer.from(texto, "utf8")) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const semAcento = s => s.normalize("NFD").replaceAll(/\p{M}/gu, "").replaceAll(/[^A-Za-z0-9 ]/g, "").trim();

export function brcode(chave, nome, cidade, txid = "***", descricao = "") {
  const n = semAcento(nome).slice(0, 25), c = semAcento(cidade).slice(0, 15);
  if (!chave || !n || !c) throw new Error("chave, nome e cidade sao obrigatorios");
  const id = txid === "***" ? txid : semAcento(txid).replaceAll(" ", "").slice(0, 25), d = semAcento(descricao).slice(0, 40);
  const corpo = campo("00", "01")
    + campo("26", campo("00", "br.gov.bcb.pix") + campo("01", chave) + (d ? campo("02", d) : ""))
    + campo("52", "0000") + campo("53", "986") + campo("58", "BR")
    + campo("59", n) + campo("60", c)
    + campo("62", campo("05", id || "***"))
    + "6304";
  return corpo + crc16(corpo);
}

if (process.argv[1]?.endsWith("pix.mjs")) {
  if (crc16("123456789") !== "29B1") throw new Error("CRC16 errado");
  const exemplo = "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304";
  if (crc16(exemplo) !== "1D3D") throw new Error("CRC do exemplo do BCB nao bate");
  const [chave, nome, cidade, txid, descricao] = process.argv.slice(2);
  if (chave) console.log(brcode(chave, nome, cidade, txid || "***", descricao || ""));
  else console.log("uso: node scripts/tools/pix.mjs <chave> <nome> <cidade> [identificador] [descricao]");
}
