import "./CaseRoulette.css"
import "./CaseRouletteOverrides.css"
import "./CaseRouletteAtmosphere.css"

function CaseRoulette({
  isSpinning,
  phase,
  wrapRef,
  lineRef,
  reelRef,
  reelItems,
  dropMap,
  dropLightTones,
  pngSrcByDrop,
}) {
  if (!isSpinning) return null

  return (
    <div
      ref={wrapRef}
      className={"roulette-window roulette-window--premium" +
        (phase === "spinning" ? " roulette-window--moving" : "")}
      role="status"
      aria-label="Рулетка открывает кейс"
    >
      <div className="roulette-atmosphere" aria-hidden="true">
        <span className="roulette-atmosphere__orbit" />
        <span className="roulette-atmosphere__orbit roulette-atmosphere__orbit--outer" />
      </div>
      <div className="roulette-center-aura" aria-hidden="true" />

      <div className="roulette-viewport">
        <div ref={reelRef} className="roulette-reel roulette-reel--premium">
          {reelItems.map((dropId, index) => {
            const drop = dropMap[dropId]
            if (!drop) return null

            return (
              <div
                key={index}
                className={"roulette-item roulette-item--premium drop-tone--" + (dropLightTones?.[dropId] || "ice")}
                data-index={index}
              >
                <img
                  src={pngSrcByDrop(drop)}
                  className="roulette-png roulette-png--premium"
                  alt=""
                  loading="eager"
                  decoding="async"
                  draggable={false}
                />
              </div>
            )
          })}
        </div>
      </div>

      <div ref={lineRef} className="roulette-line roulette-line--premium" aria-hidden="true">
        <span className="roulette-line-cap roulette-line-cap--top" />
        <span className="roulette-line-core" />
        <span className="roulette-line-cap roulette-line-cap--bottom" />
      </div>
    </div>
  )
}

export default CaseRoulette
