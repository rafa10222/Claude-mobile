# Motion Feijoada — Fornaria (Meta Ads Stories/Reels)

Remotion 4 · 1080x1920 · 30fps · 12s (360 frames)

## Compositions
- `FeijoadaStories`: base segura 20% (384px)
- `FeijoadaReels`: base segura 35% (672px)
- Prop `showSafeZone` (default `false`) desenha a área segura por cima.

## Rodar no PC
```bash
npm install
npm run studio                 # preview interativo
npm run render                 # gera out/feijoada-stories.mp4 e out/feijoada-reels.mp4 (H.264, crf 18)
# still com área segura:
npx remotion still FeijoadaStories out/previews/teste.png --frame=200 --props='{"showSafeZone":true}'
```
No PC o Remotion baixa o Chrome headless e as fontes do Google Fonts sozinho.
Sem internet ou atrás de proxy: `REMOTION_LOCAL_FONTS=1 npm run render` (usa as fontes OFL em `public/fonts/`).

## Assets
`python3 scripts/prepare_assets.py` regenera `public/feijoada/{bg,tigela,logo,ifood-tag}.png`
a partir de `original.png`, `cena-sem-texto.png` e `fundo.png` (requer `rembg`, `scipy`, `pillow`).
Conferência: `out/previews/assets-check.png`.

## Estrutura
`src/feijoada/components/`: Background, Bowl, Steam, LightDrift, Logo, Headline, Tape, IfoodTag, SafeZoneOverlay.
Layout por versão e margens seguras: `src/feijoada/layout.ts`.


---

# Vídeo de posicionamento — Axé do Paraíso (Artigos Religiosos)

Reels/Stories 1080x1920 · 30fps · 29,7s (891 frames). Composição Remotion `AxeDoParaisoReels`.
Dissolves lentos centrados nas batidas da trilha (98,2 BPM) e poucos efeitos sonoros, só nos momentos-chave.

## Como foi montado
- **HyperFrames** (`hyperframes-axe/`): vinhetas em HTML + GSAP renderizadas em `public/axe/hf/vinhetas.mp4`
  - 0–3,2s abertura (hook "Sua fé merece um lugar à altura dela.")
  - 3,2–8,2s tipografia cinética "FÉ. AXÉ. PROTEÇÃO." (lema do perfil)
  - 8,2–15,7s card final: logo dourado + "Sua fé, nossa missão." + @__axedoparaiso
- **Remotion** (`src/axe/`): edição das fotos da loja (Ken Burns, grade quente, títulos animados),
  dissolves suaves de 20 frames, um light leak leve na placa, trilha e 4 efeitos sonoros
  (brilho na abertura, impacto no "FÉ.", swell e brilho no logo).
- Logo e lótus extraídos da placa da fachada (correção de perspectiva + recorte do dourado).
- Imagens de IA (ElevenLabs, gpt-image 2.5): `public/axe/img/ia-*.jpg` (guias/pulseira, ervas/defumação, N. Sra. Aparecida).
- SFX: pacote do HyperFrames media-use (Pixabay Content License).
- Trilha: MusicGen medium gerada localmente (instrumental afro-brasileiro, atabaques), normalizada a -15 LUFS.

## Rodar
```bash
npm install
REMOTION_LOCAL_FONTS=1 npx remotion studio
REMOTION_LOCAL_FONTS=1 npx remotion render AxeDoParaisoReels out/axe-do-paraiso-reels.mp4 --codec=h264 --crf=18
# vinhetas HyperFrames (opcional, já renderizadas):
cd hyperframes-axe && npx hyperframes render --output ../public/axe/hf/vinhetas.mp4 --fps 30 --crf 16
```
Trocar a trilha: substitua `public/axe/music/trilha.mp3` (mantenha ~30s) e renderize de novo.
