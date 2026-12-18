import "./fonts";
import { Audio, Video } from "@remotion/media";
import { lightLeak } from "@remotion/effects/light-leak";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  Sequence,
  Solid,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { GARAMOND, PLAYFAIR } from "./fonts";
import { goldFlash, whipUp, zoomThrough } from "./transitions";

export const AXE_FPS = 30;
export const AXE_W = 1080;
export const AXE_H = 1920;

const INK = "#f6efe2";
const GOLD_GRADIENT = "linear-gradient(180deg, #fff0c4 0%, #e2bd72 52%, #a8742f 100%)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1); // expo-out: chegada com cauda longa

/* ----------------------------------------------------------------------------
 * Linha do tempo (frames @30fps), cortes na batida da trilha (98,2 BPM, 0,611s).
 * Batidas usadas (s → frame): b4 3.135→94 · b8 5.595→168 · b11 7.425→223 · b14 9.265→278
 * b18 11.705→351 · b22 14.155→425 · b23 →443 · b24 →461 · b25 15.985→480 · b31 19.655→590 · b36 22.705→681
 * Vinhetas HyperFrames (public/axe/hf/vinhetas.mp4): 0–3s abertura · 3–7s valores · 7–14s card final.
 * -------------------------------------------------------------------------- */
const T = { zoom1: 10, whip: 8, fade1: 8, zoom2: 10, flash1: 8, fade2: 10, flash2: 12 };
const D = {
  intro: 94,
  fachada: 168 - 94 + T.zoom1,
  guias: 223 - 168 + T.whip,
  barro: 278 - 223 + T.fade1,
  ervas: 351 - 278, // light leak por cima do corte (não encurta)
  aparecida: 425 - 351 + T.zoom2,
  montagem: 480 - 425 + T.flash1,
  valores: 590 - 480 + T.fade2,
  placa: 681 - 590 + T.flash2,
  final: 210,
};

// início absoluto de cada cena (para posicionar trilha e efeitos sonoros)
const S = (() => {
  const s: Record<keyof typeof D, number> = {} as never;
  let t = 0;
  s.intro = t; t += D.intro; // corte seco: a vinheta termina num flash dourado
  s.fachada = t; t += D.fachada - T.zoom1;
  s.guias = t; t += D.guias - T.whip;
  s.barro = t; t += D.barro - T.fade1;
  s.ervas = t; t += D.ervas;
  s.aparecida = t; t += D.aparecida - T.zoom2;
  s.montagem = t; t += D.montagem - T.flash1;
  s.valores = t; t += D.valores - T.fade2;
  s.placa = t; t += D.placa - T.flash2;
  s.final = t; t += D.final;
  return { ...s, total: t };
})();

export const AXE_DURATION = S.total;

/* ------------------------------- Foto com Ken Burns ------------------------ */
type Move = { scale: number; x: number; y: number };
const Photo: React.FC<{
  src: string;
  from: Move;
  to: Move;
  origin?: string;
  /** escurece a base para o texto respirar */
  shade?: number;
  /** fotos da loja são 3:4; imagens de IA já vêm em 9:16 */
  vertical?: boolean;
}> = ({ src, from, to, origin = "50% 50%", shade = 0.9, vertical = false }) => {
  const w = vertical ? AXE_W : 1440;
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const k = interpolate(frame, [0, durationInFrames], [0, 1], { ...clamp, easing: Easing.bezier(0.33, 0, 0.2, 1) });
  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0605", overflow: "hidden" }}>
      <Img
        src={staticFile(`axe/img/${src}`)}
        style={{
          position: "absolute",
          left: (AXE_W - w) / 2,
          top: 0,
          width: w,
          height: 1920,
          objectFit: "cover",
          transformOrigin: origin,
          scale: String(from.scale + (to.scale - from.scale) * k),
          translate: `${from.x + (to.x - from.x) * k}px ${from.y + (to.y - from.y) * k}px`,
          filter: "contrast(1.07) saturate(1.1) brightness(0.96)",
        }}
      />
      {/* grade quente da marca */}
      <AbsoluteFill style={{ background: "rgba(255,170,80,0.10)", mixBlendMode: "soft-light" }} />
      {/* vinheta + base escura para leitura */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 80% at 50% 35%, rgba(10,6,5,0) 40%, rgba(10,6,5,0.55) 100%),
            linear-gradient(0deg, rgba(10,6,5,${shade}) 0%, rgba(10,6,5,${shade * 0.75}) 30%, rgba(10,6,5,0) 58%)`,
        }}
      />
      {/* sombra macia atrás do bloco de texto (y≈1000–1240) */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(70% 13% at 50% 58.5%, rgba(10,6,5,0.78) 0%, rgba(10,6,5,0.45) 55%, rgba(10,6,5,0) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/* ------------------------------- Títulos ----------------------------------- */
type Entrance = "words" | "letters" | "rise" | "blur";

const Title: React.FC<{
  line1: string;
  line2: string;
  entrance: Entrance;
  delay?: number;
  top?: number;
}> = ({ line1, line2, entrance, delay = 6, top = 1000 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const f = frame - delay;
  // saída: blur + fade nos últimos 7 frames (mais curta que a entrada)
  const exit = interpolate(frame, [durationInFrames - 9, durationInFrames - 2], [1, 0], clamp);
  const exitBlur = interpolate(frame, [durationInFrames - 9, durationInFrames - 2], [0, 10], clamp);

  const words1 = line1.split(" ");
  const renderLine1 = () => {
    if (entrance === "letters") {
      return line1.split("").map((ch, i) => (
        <span
          key={i}
          style={{
            display: "inline-block",
            whiteSpace: "pre",
            opacity: interpolate(f, [i * 1.5, i * 1.5 + 6], [0.0, 1], clamp),
            filter: `blur(${interpolate(f, [i * 1.5, i * 1.5 + 6], [6, 0], clamp)}px)`,
            background: GOLD_GRADIENT,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {ch}
        </span>
      ));
    }
    if (entrance === "words") {
      return words1.map((w, i) => (
        <span
          key={i}
          style={{
            display: "inline-block",
            margin: "0 0.12em",
            opacity: interpolate(f, [i * 3, i * 3 + 5], [0, 1], clamp),
            filter: `blur(${interpolate(f, [i * 3, i * 3 + 5], [8, 0], clamp)}px)`,
            background: GOLD_GRADIENT,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {w}
        </span>
      ));
    }
    if (entrance === "rise") {
      return (
        <span style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.1em" }}>
          <span
            style={{
              display: "inline-block",
              translate: `0 ${interpolate(f, [0, 14], [110, 0], { ...clamp, easing: OUT })}%`,
              background: GOLD_GRADIENT,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            {line1}
          </span>
        </span>
      );
    }
    return (
      <span
        style={{
          display: "inline-block",
          opacity: interpolate(f, [0, 6], [0, 1], clamp),
          scale: String(interpolate(f, [0, 16], [1.15, 1], { ...clamp, easing: OUT })),
          filter: `blur(${interpolate(f, [0, 8], [12, 0], clamp)}px)`,
          background: GOLD_GRADIENT,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
        }}
      >
        {line1}
      </span>
    );
  };

  const l2Start = entrance === "letters" ? line1.length * 1.5 + 2 : 9;
  return (
    <AbsoluteFill style={{ opacity: exit, filter: `blur(${exitBlur}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 110,
          right: 110,
          top,
          textAlign: "center",
          filter: "drop-shadow(0 6px 28px rgba(0,0,0,0.65))",
        }}
      >
        <div style={{ fontFamily: PLAYFAIR, fontWeight: 900, fontSize: line1.length > 14 ? 90 : 104, lineHeight: 1.06 }}>
          {renderLine1()}
        </div>
        <div
          style={{
            width: 260,
            height: 3,
            margin: "22px auto 20px",
            background: "linear-gradient(90deg, transparent, #d9b26a, transparent)",
            scale: `${interpolate(f, [l2Start - 4, l2Start + 12], [0, 1], { ...clamp, easing: OUT })} 1`,
          }}
        />
        <div
          style={{
            fontFamily: GARAMOND,
            fontStyle: "italic",
            fontWeight: 500,
            fontSize: 66,
            lineHeight: 1.12,
            color: INK,
            opacity: interpolate(f, [l2Start, l2Start + 7], [0, 1], clamp),
            filter: `blur(${interpolate(f, [l2Start, l2Start + 7], [8, 0], clamp)}px)`,
          }}
        >
          {line2}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* --------------------- Overlay: flash de entrada / light leak --------------- */
const FlashIn: React.FC<{ frames?: number }> = ({ frames = 12 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 50%, #fff4d6 0%, #f2cf86 60%, #d39b45 100%)",
        opacity: interpolate(frame, [0, frames], [1, 0], { ...clamp, easing: Easing.bezier(0.33, 1, 0.68, 1) }),
      }}
    />
  );
};

const LightLeak: React.FC<{ seed?: number }> = ({ seed = 3 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <Solid
      width={AXE_W}
      height={AXE_H}
      style={{ mixBlendMode: "screen" }}
      effects={[lightLeak({ seed, hueShift: 0, progress: interpolate(frame, [0, durationInFrames - 1], [0, 1], clamp) })]}
    />
  );
};

/* --------------------- Montagem rápida (cortes no ritmo) ------------------- */
const Montage: React.FC = () => {
  const shots: { src: string; origin: string; s0: number; s1: number }[] = [
    { src: "oferendas.jpg", origin: "78% 22%", s0: 1.55, s1: 1.7 },
    { src: "prateleiras.jpg", origin: "30% 18%", s0: 1.5, s1: 1.62 },
    { src: "interior2.jpg", origin: "60% 38%", s0: 1.3, s1: 1.42 },
  ];
  // cortes nas batidas b23 (443) e b24 (461)
  const cuts = [0, 443 - 425, 461 - 425, D.montagem];
  return (
    <AbsoluteFill>
      {shots.map((sh, i) => (
        <Sequence key={sh.src} name={`Montagem ${i + 1}`} from={cuts[i]} durationInFrames={cuts[i + 1] - cuts[i]}>
          <Photo src={sh.src} origin={sh.origin} from={{ scale: sh.s0, x: 0, y: 0 }} to={{ scale: sh.s1, x: 0, y: 0 }} />
        </Sequence>
      ))}
      <Title line1="Velas, essências" line2="e muito mais." entrance="blur" delay={2} />
    </AbsoluteFill>
  );
};

/* ----------------------------- Vinheta HyperFrames ------------------------- */
const HF: React.FC<{ fromSec: number }> = ({ fromSec }) => (
  <AbsoluteFill>
    <Video src={staticFile("axe/hf/vinhetas.mp4")} trimBefore={Math.round(fromSec * AXE_FPS)} muted />
  </AbsoluteFill>
);

/* ------------------------------- Áudio ------------------------------------- */
const sfx = (name: string) => staticFile(`axe/sfx/${name}.mp3`);
const sec = (s: number) => Math.round(s * AXE_FPS);

const Sfx: React.FC<{ at: number; name: string; volume: number; rate?: number; trimBefore?: number; name2?: string }> = ({
  at,
  name,
  volume,
  rate = 1,
  trimBefore,
  name2,
}) => (
  <Sequence name={name2 ?? `SFX ${name}`} from={Math.max(0, Math.round(at))} layout="none">
    <Audio src={sfx(name)} volume={volume} playbackRate={rate} trimBefore={trimBefore} />
  </Sequence>
);

const Soundtrack: React.FC = () => {
  const { fps } = useVideoConfig();
  // whoosh: transiente forte em 0.065s · impacto: 0.045s · brilho: 0.02s
  // cada efeito entra 1 frame depois da imagem (a luz chega antes do som)
  const whooshAt = (cutFrame: number) => cutFrame + 1 - 0.065 * fps;
  const impactAt = (hitFrame: number) => hitFrame + 1 - 0.045 * fps;
  const valHit = (s: number) => S.valores + sec(s);
  return (
    <>
      <Sequence name="Trilha" layout="none">
        <Audio
          src={staticFile("axe/music/trilha.mp3")}
          volume={(f) =>
            interpolate(f, [0, 8, S.total - 45, S.total - 2], [0, 0.72, 0.72, 0], clamp)
          }
        />
      </Sequence>
      {/* abertura: brilho quando "à altura dela." pousa */}
      <Sfx at={sec(0.95)} name="sparkle" volume={0.3} />
      {/* whoosh cinematográfico com pico (2.50s) no flash de saída da abertura */}
      <Sfx at={sec(2.95) - sec(2.503)} name="whoosh-cinematic" volume={0.5} />
      <Sfx at={whooshAt(S.guias + T.zoom1 / 2)} name="whoosh" volume={0.55} />
      <Sfx at={whooshAt(S.barro + T.whip / 2)} name="whoosh-short" volume={0.55} rate={1.18} />
      <Sfx at={whooshAt(S.ervas + T.fade1 / 2)} name="whoosh" volume={0.35} rate={0.85} />
      <Sfx at={S.aparecida - 10} name="sparkle" volume={0.22} rate={0.9} />
      <Sfx at={whooshAt(S.montagem + T.zoom2 / 2)} name="whoosh" volume={0.5} rate={1.05} />
      <Sfx at={whooshAt(443)} name="whoosh-short" volume={0.3} rate={1.3} />
      <Sfx at={whooshAt(461)} name="whoosh" volume={0.3} rate={1.15} />
      {/* riser cresce até o primeiro golpe (FÉ.) */}
      <Sfx at={valHit(0) - sec(3.5)} name="riser" volume={0.26} trimBefore={sec(6.5)} />
      {/* FÉ. · AXÉ. · PROTEÇÃO. — um golpe por batida */}
      <Sfx at={impactAt(valHit(0))} name="impact-bass-1" volume={0.42} />
      <Sfx at={impactAt(valHit(0.611))} name="impact-bass-1" volume={0.3} rate={1.12} />
      <Sfx at={impactAt(valHit(1.222))} name="impact-bass-1" volume={0.42} rate={0.9} />
      <Sfx at={whooshAt(S.placa + T.fade2 / 2)} name="whoosh-short" volume={0.4} rate={0.95} />
      {/* card final: impacto com swell (pico em 1.986s) no logo completo; brilho no reflexo */}
      <Sfx at={S.final + sec(1.25) - sec(1.986)} name="impact-bass-2" volume={0.3} />
      <Sfx at={S.final + sec(1.3)} name="sparkle" volume={0.35} />
      <Sfx at={S.final + sec(4.45)} name="sparkle" volume={0.2} rate={1.1} />
    </>
  );
};

/* ------------------------------- Vídeo ------------------------------------- */
export const AxeVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0605" }}>
      <TransitionSeries>
        <TransitionSeries.Sequence name="Abertura (HyperFrames)" durationInFrames={D.intro}>
          <Sequence name="Vinheta" durationInFrames={90} layout="none">
            <HF fromSec={0} />
          </Sequence>
          {/* a vinheta termina estourando em luz: segura o flash até a batida b4 */}
          <Sequence name="Segura o flash" from={88} layout="none">
            <FlashIn frames={999} />
          </Sequence>
        </TransitionSeries.Sequence>

        <TransitionSeries.Sequence name="Fachada" durationInFrames={D.fachada}>
          <Photo src="fachada.jpg" origin="50% 18%" from={{ scale: 1.02, x: 0, y: 0 }} to={{ scale: 1.16, x: 0, y: 20 }} shade={0.92} />
          <Title line1="Em breve" line2="um novo endereço para a sua fé." entrance="letters" delay={8} />
          <FlashIn frames={14} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={zoomThrough()} timing={linearTiming({ durationInFrames: T.zoom1, easing: Easing.bezier(0.7, 0, 0.84, 0) })} />

        <TransitionSeries.Sequence name="Guias e pulseiras (IA)" durationInFrames={D.guias}>
          <Photo vertical src="ia-guias.jpg" origin="45% 35%" from={{ scale: 1.18, x: 0, y: 0 }} to={{ scale: 1.06, x: 0, y: 0 }} />
          <Title line1="Guias e pulseiras" line2="de proteção" entrance="words" delay={6} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={whipUp()} timing={linearTiming({ durationInFrames: T.whip, easing: Easing.bezier(0.65, 0, 0.35, 1) })} />

        <TransitionSeries.Sequence name="Barro" durationInFrames={D.barro}>
          <Photo src="barro.jpg" origin="60% 52%" from={{ scale: 1.32, x: 30, y: 0 }} to={{ scale: 1.18, x: -20, y: 0 }} />
          <Title line1="Louças de barro" line2="alguidares e quartinhas" entrance="rise" delay={6} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: T.fade1 })} />

        <TransitionSeries.Sequence name="Ervas e defumação (IA)" durationInFrames={D.ervas}>
          <Photo vertical src="ia-ervas.jpg" origin="50% 30%" from={{ scale: 1.05, x: 0, y: 30 }} to={{ scale: 1.2, x: 0, y: -10 }} />
          <Title line1="Ervas e defumação" line2="para limpar e abençoar" entrance="blur" delay={6} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Overlay durationInFrames={30}>
          <LightLeak seed={5} />
        </TransitionSeries.Overlay>

        <TransitionSeries.Sequence name="Imagens sagradas (IA)" durationInFrames={D.aparecida}>
          <Photo vertical src="ia-aparecida.jpg" origin="62% 28%" from={{ scale: 1.22, x: -40, y: 0 }} to={{ scale: 1.08, x: -20, y: 0 }} />
          <Title line1="Imagens sagradas" line2="para o seu altar" entrance="words" delay={8} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={zoomThrough()} timing={linearTiming({ durationInFrames: T.zoom2, easing: Easing.bezier(0.7, 0, 0.84, 0) })} />

        <TransitionSeries.Sequence name="Montagem" durationInFrames={D.montagem}>
          <Montage />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={goldFlash()} timing={linearTiming({ durationInFrames: T.flash1 })} />

        <TransitionSeries.Sequence name="Valores (HyperFrames)" durationInFrames={D.valores}>
          <HF fromSec={3} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: T.fade2 })} />

        <TransitionSeries.Sequence name="Placa" durationInFrames={D.placa}>
          <Photo src="placa.jpg" origin="52% 22%" from={{ scale: 1.08, x: 0, y: 40 }} to={{ scale: 1.2, x: 0, y: 10 }} shade={0.95} />
          <Title line1="Venha sentir" line2="essa energia de perto." entrance="blur" delay={10} top={1030} />
          <Sequence name="Light leak" durationInFrames={28} layout="none">
            <LightLeak seed={11} />
          </Sequence>
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={goldFlash()} timing={linearTiming({ durationInFrames: T.flash2 })} />

        <TransitionSeries.Sequence name="Card final (HyperFrames)" durationInFrames={D.final}>
          <HF fromSec={7} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Soundtrack />
    </AbsoluteFill>
  );
};
