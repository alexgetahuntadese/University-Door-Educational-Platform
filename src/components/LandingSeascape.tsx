// Decorative sky and ocean for the landing page.
const stars = Array.from({ length: 145 }, (_, i) => ({
  x: ((i * 73 + 19) % 997) / 10,
  y: ((i * 137 + 31) % 773) / 10,
  size: i % 13 === 0 ? 4 : i % 5 === 0 ? 2.5 : 1.4,
  delay: -(i % 17) * 0.37,
  color: i % 7 === 0 ? "#a5e7ff" : i % 11 === 0 ? "#ffd6a1" : "#e4eaff",
}));

function Airplane({ variant }: { variant: "near" | "far" }) {
  return (
    <div className={`landing-seascape__flight landing-seascape__flight--${variant}`}>
      <svg viewBox="0 0 200 72" className="landing-seascape__plane">
        <defs>
          <linearGradient id={`trail-${variant}`}>
            <stop offset="0" stopColor="#b9d9ff" stopOpacity="0" />
            <stop offset="1" stopColor="#d6ebff" stopOpacity=".65" />
          </linearGradient>
        </defs>
        <path d="M0 32 L133 32 M0 40 L133 40" stroke={`url(#trail-${variant})`} strokeWidth="2" fill="none" />
        <g fill="#dbeafe" stroke="#93c5fd" strokeWidth=".7">
          <path d="M119 34 L111 24 L116 24 L131 33 L149 32 L137 6 L143 6 L166 31 L184 32 Q198 33 199 36 Q198 39 184 40 L166 41 L143 66 L137 66 L149 40 L131 39 L116 48 L111 48 L119 38 Z" />
          <path d="M174 33 Q183 32 187 35 L174 35Z" fill="#466d9d" stroke="none" />
        </g>
        <circle cx="141" cy="7" r="1.6" fill="#fb7185" />
        <circle cx="141" cy="65" r="1.6" fill="#4ade80" />
      </svg>
    </div>
  );
}

export default function LandingSeascape({ subtle = false }: { subtle?: boolean }) {
  return (
    <div className={`landing-seascape ${subtle ? "landing-seascape--subtle" : ""}`} aria-hidden="true">
      <div className="landing-seascape__sky" />
      <div className="landing-seascape__aurora" />
      <div className="landing-seascape__cloud landing-seascape__cloud--one" />
      <div className="landing-seascape__cloud landing-seascape__cloud--two" />
      {stars.map((star, i) => (
        <span key={i} className={star.size === 4 ? "landing-seascape__star landing-seascape__star--bright" : "landing-seascape__star"} style={{
          left: `${star.x}%`, top: `${star.y}%`,
          width: star.size, height: star.size, backgroundColor: star.color, animationDelay: `${star.delay}s`,
        }} />
      ))}
      <div className="landing-seascape__meteor" />
      <div className="landing-seascape__meteor landing-seascape__meteor--second" />
      <Airplane variant="near" />
      <Airplane variant="far" />
      <div className="landing-seascape__horizon" />
      <svg className="landing-seascape__waves" viewBox="0 0 1440 240" preserveAspectRatio="none">
        <g className="landing-seascape__wave landing-seascape__wave--back">
          <path d="M-1440 80 Q-1080 30 -720 80 T0 80 T720 80 T1440 80 T2160 80 T2880 80 V260 H-1440Z" fill="#342675" fillOpacity=".65" />
        </g>
        <g className="landing-seascape__wave landing-seascape__wave--middle">
          <path d="M-1440 125 Q-1080 75 -720 125 T0 125 T720 125 T1440 125 T2160 125 T2880 125 V260 H-1440Z" fill="#172b65" fillOpacity=".85" />
        </g>
        <g className="landing-seascape__wave landing-seascape__wave--front">
          <path d="M-1440 170 Q-1080 120 -720 170 T0 170 T720 170 T1440 170 T2160 170 T2880 170 V260 H-1440Z" fill="#102348" />
        </g>
      </svg>
    </div>
  );
}
