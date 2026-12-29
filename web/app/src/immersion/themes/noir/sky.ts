import type { Ceu } from '@/immersion/types'

const ceu: Ceu = {
  cores: ['fg3', 'fg2', 'gold', 'blood', 'bg', 'line2'],
  frag: `
float voluta(vec2 uv, float ox, float t, float semente) {
  float asp = u_res.x / u_res.y;
  float h = uv.y;
  float x = (uv.x - ox) * asp;
  float sobe = h * 3.2 - t * 0.22;
  float curva = (fbm3(vec2(sobe, semente)) - 0.5) * 0.5 * h + sin(h * 6.0 - t * 0.5 + semente) * 0.035 * h;
  float torce = (fbm3(vec2(x * 7.0, h * 5.0 - t * 0.35 + semente)) - 0.5) * 0.12 * h;
  float w = 0.006 + 0.075 * h * h + 0.02 * h;
  float d = (x - curva - torce) / w;
  float corpo = exp(-d * d);
  float fios = 1.0 - abs(sin(d * 2.2 + fbm3(vec2(d * 0.6, sobe * 1.4)) * 5.0));
  fios = smoothstep(0.55, 1.0, fios);
  float rasga = smoothstep(0.35, 0.7, fbm3(vec2(d * 0.4 + semente, sobe * 2.2)));
  float vida = smoothstep(0.0, 0.06, h) * smoothstep(0.95, 0.35, h);
  return corpo * (0.35 + 0.65 * fios) * mix(0.45, 1.0, rasga) * vida;
}
float chuva(vec2 uv, float t, float colunas, float vel, float comp, float semente) {
  vec2 q = vec2(uv.x * u_res.x / u_res.y, uv.y);
  q = vec2(q.x + q.y * 0.28, q.y);
  float cx = q.x * colunas;
  float id = floor(cx);
  float fx = fract(cx);
  float r = hash(vec2(id, semente));
  float y = q.y * 2.5 + t * vel * (0.8 + 0.5 * r) + r * 17.0;
  float seg = fract(y);
  float fio = seg < comp ? 1.0 - seg / comp : 0.0;
  float largura = smoothstep(0.22, 0.0, abs(fx - 0.5));
  return fio * largura * step(0.45, hash(vec2(id, semente + floor(y))));
}
vec4 cena(vec2 uv, vec2 p) {
  float ag = agito();
  float t = u_t;
  vec2 j = uv - vec2(0.72, 0.62);
  vec2 janela = vec2(j.x * 0.9 + j.y * 0.45, j.y - j.x * 0.2);
  float area = smoothstep(0.5, 0.05, length(janela * vec2(2.0, 1.4))) * (0.7 + 0.3 * fbm3(janela * 3.0 + 2.0));
  float frestas = smoothstep(0.25, 0.75, abs(fract((janela.y + janela.x * 0.15) * 11.0) - 0.5) * 2.0);
  float persiana = area * frestas * (1.0 - 0.5 * luto());
  vec4 r = camada(mix(u_cor[1], u_cor[2], 0.25), persiana * 0.1);
  float pisca = step(0.2, fbm3(vec2(t * 3.0, 0.0))) * 0.7 + 0.3;
  float neon = exp(-pow(length((uv - vec2(1.05, 0.25)) * vec2(1.0, 1.6)), 2.0) * 4.0) * pisca;
  r = sobre(r, camada(u_cor[3], neon * 0.22 * (0.6 + 0.4 * ag)));
  vec2 q = vec2(p.x * 1.6 + sin(t * 0.1) * 0.2, p.y * 1.2 - t * 0.04);
  vec2 w = vec2(fbm3(q * 1.3 + t * 0.03), fbm3(q * 1.3 - 2.0));
  float f = fbm(q + w * 2.0);
  float fumo = smoothstep(0.55, 0.9, f) * smoothstep(-0.1, 0.6, uv.y);
  r = sobre(r, camada(u_cor[0], fumo * (0.1 + persiana * 0.35)));
  float gotas = chuva(uv, t, 70.0, 1.9, 0.09, 3.0) * 0.6 + chuva(uv, t, 130.0, 1.3, 0.06, 9.0) * 0.35;
  r = sobre(r, camada(u_cor[1], gotas * (0.16 + area * 0.24) * (0.5 + 0.5 * ag) * (1.0 - 0.6 * luto())));
  float fumaca = voluta(uv, 0.14, t, 1.3) + voluta(uv, 0.9, t * 0.85, 7.1) * 0.6;
  r = sobre(r, camada(mix(u_cor[0], u_cor[1], 0.35 + persiana * 2.0), fumaca * 0.3));
  r = sobre(r, camada(u_cor[4], (1.0 - vinheta(uv, 0.35)) * 0.6));
  float grao = hash(gl_FragCoord.xy + floor(t * 24.0) * 17.0);
  r = sobre(r, camada(u_cor[1], (grao - 0.5) * (grao - 0.5) * 0.22));
  return r;
}
`,
}

export default ceu
