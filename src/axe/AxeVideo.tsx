import "./fonts";
import { Audio, Video } from "@remotion/media";
import { lightLeak } from "@remotion/effects/light-leak";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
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
import { softDissolve } from "./transitions";

export const AXE_FPS = 30;
export const AXE_W = 1080;
export const AXE_H = 1920;

const INK = "#f6efe2";
const GOLD_GRADIENT = "linear-gradient(180deg, #fff0c4 0%, #e2bd72 52%, #a8742f 100%)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1); // expo-out: chegada com cauda longa
const SOFT = Easing.bezier(0.45, 0, 0.55, 1); // in-out suave dos dissolves

/* ----------------------------------------------------------------------------
 * Linha do tempo (frames @30fps). Trilha a 98,2 BPM (uma batida ≈ 18,3 frames).
 * Todas as passagens são dissolves lentos de TR frames, centrados numa batida:
 * cada cena começa TR/2 antes da batida e a anterior se dissolve por baixo dela.
 * Vinhetas HyperFrames (public/axe/hf/vinhetas.mp4): 0–3.2s abertura · 3.2–8.2s valores · 8.2–15.7s card final.
 * -------------------------------------------------------------------------- */
const TR = 20;
const START = {
  intro: 0,
  fachada: 76, // dissolve sai da abertura enquanto o texto dela some (2.5–3.2s)
  guias: 168 - TR / 2, // b8
  barro: 223 - TR / 2, // b11
  ervas: 278 - TR / 2, // b14
  aparecida: 332 - TR / 2, // b17
  velas: 406 - TR / 2, // b21
  valores: 459, // "FÉ." pousa 0,7s depois, na batida b25 (480)
  placa: 590 - TR / 2, // b31
  final: 681 - TR / 2, // b36
};
const TOTAL = 891; // a trilha tem 29,99s
type Scene = keyof typeof START;
const ORDER: Scene[] = ["intro", "fachada", "guias", "barro", "ervas", "aparecida", "velas", "valores", "placa", "final"];
// duração de cada cena = até a próxima começar + o dissolve por cima
const D = Object.fromEntries(
  ORDER.map((k, i) => [k, i < ORDER.length - 1 ? START[ORDER[i + 1]] + TR - START[k] : TOTAL - START[k]]),
) as Record<Scene, number>;
const S = { ...START, total: TOTAL };

export const AXE_DURATION = TOTAL;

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
  // saída: o texto se desfaz junto com o dissolve para a próxima cena
  const exit = interpolate(frame, [durationInFrames - TR, durationInFrames - 6], [1, 0], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const exitBlur = interpolate(frame, [durationInFrames - TR, durationInFrames - 6], [0, 8], clamp);

  const words1 = line1.split(" ");
  const renderLine1 = () => {
    if (entrance === "letters") {
      return line1.split("").map((ch, i) => (
        <span
          key={i}
          style={{
            display: "inline-block",
            whiteSpace: "pre",
            opacity: interpolate(f, [i * 1.5, i * 1.5 + 9], [0.0, 1], clamp),
            filter: `blur(${interpolate(f, [i * 1.5, i * 1.5 + 9], [6, 0], clamp)}px)`,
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
            opacity: interpolate(f, [i * 3, i * 3 + 9], [0, 1], clamp),
            filter: `blur(${interpolate(f, [i * 3, i * 3 + 9], [8, 0], clamp)}px)`,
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
              translate: `0 ${interpolate(f, [0, 18], [110, 0], { ...clamp, easing: OUT })}%`,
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
          opacity: interpolate(f, [0, 10], [0, 1], clamp),
          scale: String(interpolate(f, [0, 20], [1.1, 1], { ...clamp, easing: OUT })),
          filter: `blur(${interpolate(f, [0, 12], [12, 0], clamp)}px)`,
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

  const l2Start = entrance === "letters" ? line1.length * 1.5 + 2 : 10;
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
            scale: `${interpolate(f, [l2Start - 4, l2Start + 14], [0, 1], { ...clamp, easing: OUT })} 1`,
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
            opacity: interpolate(f, [l2Start, l2Start + 10], [0, 1], clamp),
            filter: `blur(${interpolate(f, [l2Start, l2Start + 10], [8, 0], clamp)}px)`,
          }}
        >
          {line2}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------- Light leak -------------------------------- */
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
  // impacto: transiente em 0.045s · brilho: 0.02s · impact-bass-2: swell com pico em 1.986s
  const impactAt = (hitFrame: number) => hitFrame + 1 - 0.045 * fps;
  return (
    <>
      <Sequence name="Trilha" layout="none">
        <Audio
          src={staticFile("axe/music/trilha.mp3")}
          volume={(f) => interpolate(f, [0, 8, S.total - 45, S.total - 2], [0, 0.75, 0.75, 0], clamp)}
        />
      </Sequence>
      {/* poucos efeitos, só nos momentos-chave */}
      <Sfx at={sec(0.95)} name="sparkle" volume={0.25} name2="SFX brilho (abertura)" />
      <Sfx at={impactAt(S.valores + sec(0.7))} name="impact-bass-1" volume={0.32} name2="SFX impacto (FÉ.)" />
      <Sfx at={S.final + sec(1.25) - sec(1.986)} name="impact-bass-2" volume={0.26} name2="SFX swell (logo)" />
      <Sfx at={S.final + sec(1.3)} name="sparkle" volume={0.28} name2="SFX brilho (logo)" />
    </>
  );
};

/* ------------------------------- Vídeo ------------------------------------- */
export const AxeVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0605" }}>
      <TransitionSeries>
        <TransitionSeries.Sequence name="Abertura (HyperFrames)" durationInFrames={D.intro}>
          <HF fromSec={0} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve(0.03)} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Fachada" durationInFrames={D.fachada}>
          <Photo src="fachada.jpg" origin="50% 18%" from={{ scale: 1.04, x: 0, y: 0 }} to={{ scale: 1.14, x: 0, y: 20 }} shade={0.92} />
          <Title line1="Um novo endereço" line2="para a sua fé." entrance="words" delay={12} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve()} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Guias e pulseiras (IA)" durationInFrames={D.guias}>
          <Photo vertical src="ia-guias.jpg" origin="45% 35%" from={{ scale: 1.16, x: 0, y: 0 }} to={{ scale: 1.06, x: 0, y: 0 }} />
          <Title line1="Guias e pulseiras" line2="de proteção" entrance="words" delay={9} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve()} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Barro" durationInFrames={D.barro}>
          <Photo src="barro.jpg" origin="60% 52%" from={{ scale: 1.3, x: 20, y: 0 }} to={{ scale: 1.2, x: -15, y: 0 }} />
          <Title line1="Louças de barro" line2="alguidares e quartinhas" entrance="rise" delay={9} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve()} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Ervas e defumação (IA)" durationInFrames={D.ervas}>
          <Photo vertical src="ia-ervas.jpg" origin="50% 30%" from={{ scale: 1.06, x: 0, y: 20 }} to={{ scale: 1.16, x: 0, y: -10 }} />
          <Title line1="Ervas e defumação" line2="para limpar e abençoar" entrance="blur" delay={9} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve()} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Imagens sagradas (IA)" durationInFrames={D.aparecida}>
          <Photo vertical src="ia-aparecida.jpg" origin="62% 28%" from={{ scale: 1.2, x: -40, y: 0 }} to={{ scale: 1.08, x: -20, y: 0 }} />
          <Title line1="Imagens sagradas" line2="para o seu altar" entrance="words" delay={9} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve()} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Velas e essências" durationInFrames={D.velas}>
          <Photo src="oferendas.jpg" origin="78% 22%" from={{ scale: 1.6, x: 0, y: 0 }} to={{ scale: 1.48, x: 0, y: 0 }} />
          <Title line1="Velas, essências" line2="e muito mais." entrance="blur" delay={9} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve()} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Valores (HyperFrames)" durationInFrames={D.valores}>
          <HF fromSec={3.2} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve()} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Placa" durationInFrames={D.placa}>
          <Photo src="placa.jpg" origin="52% 22%" from={{ scale: 1.08, x: 0, y: 40 }} to={{ scale: 1.18, x: 0, y: 10 }} shade={0.95} />
          <Title line1="Venha sentir" line2="essa energia de perto." entrance="blur" delay={10} top={1030} />
          <Sequence name="Light leak" from={4} durationInFrames={40} layout="none">
            <AbsoluteFill style={{ opacity: 0.35 }}>
              <LightLeak seed={11} />
            </AbsoluteFill>
          </Sequence>
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={softDissolve(0.03)} timing={linearTiming({ durationInFrames: TR, easing: SOFT })} />

        <TransitionSeries.Sequence name="Card final (HyperFrames)" durationInFrames={D.final}>
          <HF fromSec={8.2} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Soundtrack />
    </AbsoluteFill>
  );
};
