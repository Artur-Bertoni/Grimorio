declare module 'virtual:novidades' {
  export const ULTIMA_NOVIDADE: { id: string; titulo: string; data: string; destinos: string[] } | null
  export const TEXTOS_LEGAIS: { privacidade: string; termos: string }
}
