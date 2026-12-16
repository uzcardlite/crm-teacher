import { useEffect, useState } from "react";

// A short branded launch animation shown over the app on boot: the winter
// (snow-capped blue) hexagon pops in on a white field, the wordmark fades up,
// then the whole
// layer fades out to reveal the cabinet. Pure CSS (see index.css) so it stays
// light on low-end phones; skipped entirely under reduced-motion.
export default function Splash() {
  const [fadingOut, setFadingOut] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setFadingOut(true), 1050);
    const t2 = setTimeout(() => setGone(true), 1550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (gone) return null;

  return (
    <div className={`splash${fadingOut ? " splash--out" : ""}`} aria-hidden="true">
      <div className="splash__logo">
        <img src="/ustoz-logo-winter.png" alt="" />
      </div>
      <div className="splash__title">Ustoz</div>
    </div>
  );
}
