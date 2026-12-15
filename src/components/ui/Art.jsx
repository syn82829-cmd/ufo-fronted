import { memo, useEffect, useRef, useState } from "react"
import Lottie from "lottie-react"

const cache = new Map()

function requestArt(url) {
  if (!cache.has(url)) {
    const request = fetch(url).then(response => {
      if (!response.ok) throw new Error("Missing animation")
      return response.json()
    }).catch(error => {
      cache.delete(url)
      throw error
    })
    if (cache.size >= 8) cache.delete(cache.keys().next().value)
    cache.set(url, request)
  }
  return cache.get(url)
}

// Show the local still while Lottie is loading or if a WebView refuses the file.
function Art({ url, image, active, showStill = false, loop = false, className = "", initialSegment }) {
  const [animation, setAnimation] = useState(null)
  const lottie = useRef()
  useEffect(() => {
    if ((!active && !showStill) || !url) return
    let disposed = false
    requestArt(url).then(data => {
      if (!disposed) setAnimation({ url, data })
    }).catch(() => {})
    return () => { disposed = true }
  }, [url, active, showStill])

  useEffect(() => {
    if (!active) lottie.current?.pause()
    else lottie.current?.play()
  }, [active, animation])

  return (
    <div className={'art ' + className} aria-hidden="true">
      {url && animation?.url === url
        ? <Lottie lottieRef={lottie} animationData={animation.data} autoplay={active} loop={loop} initialSegment={initialSegment}
            rendererSettings={{ progressiveLoad: true, preserveAspectRatio: "xMidYMid meet" }} />
        : image && <img src={image} alt="" draggable={false} />}
    </div>
  )
}

export default memo(Art)
