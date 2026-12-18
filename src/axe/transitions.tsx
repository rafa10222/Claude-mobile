import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import { AbsoluteFill, interpolate } from "remotion";

/**
 * Dissolve suave: a cena que entra surge por cima da que sai (sem "buraco" de brilho),
 * com um leve desfoque e um respiro de escala. A que sai segue viva por baixo, só derivando.
 */
const SoftDissolveComponent: React.FC<TransitionPresentationComponentProps<{ drift: number }>> = ({
  children,
  presentationDirection,
  presentationProgress: p,
  passedProps: { drift },
}) => {
  if (presentationDirection === "exiting") {
    return (
      <AbsoluteFill style={{ scale: interpolate(p, [0, 1], [1, 1 + drift]), filter: `blur(${interpolate(p, [0, 1], [0, 4])}px)` }}>
        {children}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill
      style={{
        opacity: p,
        scale: interpolate(p, [0, 1], [1 + drift, 1]),
        filter: `blur(${interpolate(p, [0, 1], [8, 0])}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const softDissolve = (drift = 0.04): TransitionPresentation<{ drift: number }> => ({
  component: SoftDissolveComponent,
  props: { drift },
});
