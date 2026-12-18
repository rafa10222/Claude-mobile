import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import { AbsoluteFill, interpolate } from "remotion";

type NoProps = Record<string, never>;

/** Zoom-through: a cena que sai acelera pra dentro da câmera, a que entra chega grande e assenta. */
const ZoomThroughComponent: React.FC<TransitionPresentationComponentProps<NoProps>> = ({
  children,
  presentationDirection,
  presentationProgress: p,
}) => {
  if (presentationDirection === "exiting") {
    return (
      <AbsoluteFill
        style={{
          scale: interpolate(p, [0, 1], [1, 1.9]),
          opacity: interpolate(p, [0.45, 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          filter: `blur(${interpolate(p, [0, 1], [0, 22])}px)`,
        }}
      >
        {children}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill
      style={{
        scale: interpolate(p, [0, 1], [1.35, 1]),
        opacity: interpolate(p, [0, 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        filter: `blur(${interpolate(p, [0, 1], [18, 0])}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const zoomThrough = (): TransitionPresentation<NoProps> => ({ component: ZoomThroughComponent, props: {} });

/** Whip vertical: as duas cenas correm pra cima juntas com borrão de movimento só no eixo Y. */
const WhipUpComponent: React.FC<TransitionPresentationComponentProps<NoProps>> = ({
  children,
  presentationDirection,
  presentationProgress: p,
}) => {
  const blur = interpolate(p, [0, 0.5, 1], [0, 26, 0]);
  const y = presentationDirection === "exiting" ? interpolate(p, [0, 1], [0, -100]) : interpolate(p, [0, 1], [100, 0]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ translate: `0 ${y}%`, filter: `blur(${blur * 0.35}px)` }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const whipUp = (): TransitionPresentation<NoProps> => ({ component: WhipUpComponent, props: {} });

/** Flash dourado: a cena que sai estoura em luz quente, a que entra nasce dessa luz. */
const GoldFlashComponent: React.FC<TransitionPresentationComponentProps<NoProps>> = ({
  children,
  presentationDirection,
  presentationProgress: p,
}) => {
  if (presentationDirection === "exiting") {
    return (
      <AbsoluteFill>
        {children}
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle at 50% 45%, #fff6dc 0%, #f1cd85 55%, #c98d3c 100%)",
            opacity: interpolate(p, [0, 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}
        />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ opacity: interpolate(p, [0.5, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
      {children}
    </AbsoluteFill>
  );
};

export const goldFlash = (): TransitionPresentation<NoProps> => ({ component: GoldFlashComponent, props: {} });
