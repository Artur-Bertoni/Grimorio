export const CORPO = "\"Spectral\", Georgia, \"Times New Roman\", serif"

export type Estilo = { nome: string; disp: string; body?: string }
export type Tema = { nome: string; estilo: string; esquema: "dark" | "light"; segue?: boolean; v: Record<string, string> }

export const ESTILOS: Record<string, Estilo> = {
  "fantasia": {
    "nome": "Fantasia",
    "disp": "\"Almendra\", \"Cinzel\", Georgia, serif"
  },
  "terror": {
    "nome": "Terror",
    "disp": "\"Cinzel\", Georgia, serif"
  },
  "misterio": {
    "nome": "Mistério",
    "disp": "\"Cormorant Garamond\", \"Spectral\", Georgia, serif"
  },
  "investigacao": {
    "nome": "Investigação",
    "disp": "\"Special Elite\", \"Courier New\", monospace"
  },
  "ficcao": {
    "nome": "Ficção científica",
    "disp": "\"Oxanium\", \"Barlow Condensed\", sans-serif",
    "body": "\"Segoe UI\", system-ui, -apple-system, Roboto, sans-serif"
  }
}

export const TEMAS: Record<string, Tema> = {
  "sangue": {
    "nome": "Sangue",
    "estilo": "terror",
    "esquema": "dark",
    "v": {
      "bg": "#0a0708",
      "bg2": "#130d0f",
      "bg3": "#1c1416",
      "bg4": "#241a1d",
      "line": "#322328",
      "line2": "#48313a",
      "fg": "#ece4d9",
      "fg2": "#b7a9a2",
      "fg3": "#8f817d",
      "blood": "#b3122a",
      "blood2": "#e5455a",
      "blood-dim": "#5e0f1c",
      "gold": "#c9a227",
      "gold2": "#e8c45a",
      "sobre-gold": "#140e02",
      "ok": "#7ba36f",
      "warn": "#d08a2c",
      "sobre-blood": "#ffffff",
      "campo-borda": "#736063"
    }
  },
  "abismo": {
    "nome": "Abismo",
    "estilo": "terror",
    "esquema": "dark",
    "v": {
      "bg": "#060a0d",
      "bg2": "#0d141a",
      "bg3": "#141e26",
      "bg4": "#1b2832",
      "line": "#223039",
      "line2": "#334a59",
      "fg": "#e2ebf1",
      "fg2": "#a6b8c4",
      "fg3": "#7d909d",
      "blood": "#1f6f8b",
      "blood2": "#3fa5c6",
      "blood-dim": "#113f52",
      "gold": "#c9a227",
      "gold2": "#e8c45a",
      "sobre-gold": "#071216",
      "ok": "#5fae92",
      "warn": "#d08a2c",
      "sobre-blood": "#ffffff",
      "campo-borda": "#5a6d7a"
    }
  },
  "floresta": {
    "nome": "Floresta",
    "estilo": "fantasia",
    "esquema": "dark",
    "v": {
      "bg": "#070a08",
      "bg2": "#0f150f",
      "bg3": "#172017",
      "bg4": "#1f2b1f",
      "line": "#243325",
      "line2": "#364b37",
      "fg": "#e6ece1",
      "fg2": "#aebaa6",
      "fg3": "#85927e",
      "blood": "#2f6b45",
      "blood2": "#55a271",
      "blood-dim": "#1a3d27",
      "gold": "#c0a13a",
      "gold2": "#ddc268",
      "sobre-gold": "#0b1409",
      "ok": "#7ba36f",
      "warn": "#cf9032",
      "sobre-blood": "#ffffff",
      "campo-borda": "#5d6e5c"
    }
  },
  "cinza": {
    "nome": "Aço",
    "estilo": "ficcao",
    "esquema": "dark",
    "v": {
      "bg": "#0c0e10",
      "bg2": "#14171a",
      "bg3": "#1c2126",
      "bg4": "#252b31",
      "line": "#2b3238",
      "line2": "#3e4852",
      "fg": "#e8ecef",
      "fg2": "#adb6bd",
      "fg3": "#8b939c",
      "blood": "#3a6ea5",
      "blood2": "#5e95cd",
      "blood-dim": "#1f3f61",
      "gold": "#b9c0c7",
      "gold2": "#dde3e8",
      "sobre-gold": "#0c0e10",
      "ok": "#5fa97f",
      "warn": "#d49a3c",
      "sobre-blood": "#ffffff",
      "campo-borda": "#636c75"
    }
  },
  "neon": {
    "nome": "Neon",
    "estilo": "ficcao",
    "esquema": "dark",
    "v": {
      "bg": "#07060e",
      "bg2": "#0e0b19",
      "bg3": "#161124",
      "bg4": "#1e1830",
      "line": "#271f3d",
      "line2": "#3b2f5c",
      "fg": "#eae6fb",
      "fg2": "#b3a9d2",
      "fg3": "#877ea7",
      "blood": "#b4249b",
      "blood2": "#ef4fd2",
      "blood-dim": "#5e1151",
      "gold": "#27cdbf",
      "gold2": "#5ff0e2",
      "sobre-gold": "#06121a",
      "ok": "#44d18a",
      "warn": "#e0a53a",
      "sobre-blood": "#ffffff",
      "campo-borda": "#695f85"
    }
  },
  "pergaminho": {
    "nome": "Pergaminho",
    "estilo": "fantasia",
    "esquema": "light",
    "v": {
      "bg": "#f2e8d6",
      "bg2": "#eaddc6",
      "bg3": "#e0d0b4",
      "bg4": "#d5c2a1",
      "line": "#cbb795",
      "line2": "#b09c78",
      "fg": "#2a2218",
      "fg2": "#4e4234",
      "fg3": "#5b5040",
      "blood": "#8c2f1f",
      "blood2": "#9c3b2c",
      "blood-dim": "#d9b9ab",
      "gold": "#664e12",
      "gold2": "#6d5412",
      "sobre-gold": "#f6efe0",
      "ok": "#3b6237",
      "warn": "#7c5110",
      "sobre-blood": "#ffffff",
      "campo-borda": "#827357"
    }
  },
  "taverna": {
    "nome": "Taverna",
    "estilo": "fantasia",
    "esquema": "dark",
    "v": {
      "bg": "#0f0a06",
      "bg2": "#1a120b",
      "bg3": "#241a10",
      "bg4": "#2f2216",
      "line": "#3a2a1a",
      "line2": "#54402a",
      "fg": "#f0e4cf",
      "fg2": "#c2b196",
      "fg3": "#9a8a72",
      "blood": "#a8521c",
      "blood2": "#d9772f",
      "blood-dim": "#54290e",
      "gold": "#d4a83a",
      "gold2": "#f0cb6a",
      "sobre-gold": "#1a1004",
      "ok": "#86a35f",
      "warn": "#d08a2c",
      "sobre-blood": "#ffffff",
      "campo-borda": "#76644e"
    }
  },
  "veu": {
    "nome": "Véu",
    "estilo": "misterio",
    "esquema": "dark",
    "v": {
      "bg": "#0b0812",
      "bg2": "#130e1d",
      "bg3": "#1b1429",
      "bg4": "#241b36",
      "line": "#2d2242",
      "line2": "#44345f",
      "fg": "#ebe4f5",
      "fg2": "#b5a8cc",
      "fg3": "#8d82a5",
      "blood": "#6d3fb3",
      "blood2": "#9f74e6",
      "blood-dim": "#36205c",
      "gold": "#c9b06a",
      "gold2": "#e6d397",
      "sobre-gold": "#120c1c",
      "ok": "#6fae96",
      "warn": "#d39a45",
      "sobre-blood": "#ffffff",
      "campo-borda": "#6c5e83"
    }
  },
  "luar": {
    "nome": "Luar",
    "estilo": "misterio",
    "esquema": "dark",
    "v": {
      "bg": "#070a12",
      "bg2": "#0d1220",
      "bg3": "#141b2d",
      "bg4": "#1c253b",
      "line": "#232e47",
      "line2": "#364564",
      "fg": "#e4eaf6",
      "fg2": "#a9b5cf",
      "fg3": "#828ea8",
      "blood": "#3f5fae",
      "blood2": "#7393e0",
      "blood-dim": "#1e2f5c",
      "gold": "#c3cde0",
      "gold2": "#e8eef8",
      "sobre-gold": "#0a0f1a",
      "ok": "#62ab8d",
      "warn": "#d1a04a",
      "sobre-blood": "#ffffff",
      "campo-borda": "#5c6984"
    }
  },
  "noir": {
    "nome": "Noir",
    "estilo": "investigacao",
    "esquema": "dark",
    "segue": true,
    "v": {
      "bg": "#0b0b0a",
      "bg2": "#141412",
      "bg3": "#1d1c19",
      "bg4": "#272521",
      "line": "#302e29",
      "line2": "#4a463e",
      "fg": "#e9e4d8",
      "fg2": "#b3ad9e",
      "fg3": "#918c7f",
      "blood": "#a3261f",
      "blood2": "#da5a50",
      "blood-dim": "#4f1512",
      "gold": "#d9a441",
      "gold2": "#f1c56c",
      "sobre-gold": "#151003",
      "ok": "#7d9f6c",
      "warn": "#d08a2c",
      "sobre-blood": "#ffffff",
      "campo-borda": "#6d6960"
    }
  },
  "dossie": {
    "nome": "Dossiê",
    "estilo": "investigacao",
    "esquema": "light",
    "v": {
      "bg": "#e9dfc6",
      "bg2": "#f1e9d4",
      "bg3": "#e0d4b6",
      "bg4": "#d3c5a3",
      "line": "#c7b892",
      "line2": "#a89871",
      "fg": "#23201a",
      "fg2": "#4a4436",
      "fg3": "#595243",
      "blood": "#a32218",
      "blood2": "#a82f23",
      "blood-dim": "#e0bdb0",
      "gold": "#2f4a6b",
      "gold2": "#1f3550",
      "sobre-gold": "#f3ecd9",
      "ok": "#3b6537",
      "warn": "#7f5311",
      "sobre-blood": "#ffffff",
      "campo-borda": "#837659"
    }
  }
}
