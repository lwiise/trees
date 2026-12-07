import { STAGE_PRESET_NAMES } from "../stage/presets";

/**
 * The stills path: when WebGL is missing or the machine is too slow, the stage
 * is one transparent picture per camera look, cross-faded by the film over the
 * same stage colours. Only mounted when it is needed, so no visitor with a
 * working stage downloads these files.
 */
export default function Fallback({ tall }: { tall: boolean }) {
  return (
    <div className="tps-stills" aria-hidden="true">
      {STAGE_PRESET_NAMES.map((name, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={name} data-still={name} src={`/tpi/stills/${name}-${tall ? "tall" : "wide"}.webp`} alt="" decoding="async" loading={i === 0 ? "eager" : "lazy"} draggable={false} />
      ))}
    </div>
  );
}
