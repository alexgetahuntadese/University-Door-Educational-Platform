// Decorative sky and ocean for the landing page.
const stars = Array.from({ length: 75 }, (_, i) => ({
  x: ((i * 73 + 19) % 997) / 10,
  y: ((i * 137 + 31) % 601) / 10,
  size: i % 9 === 0 ? 3 : i % 3 === 0 ? 2 : 1,
  delay: -(i % 13) * 0.45,
}));

export default function LandingSeascape() {
  return (
    <div className="landing-seascape" aria-hidden="true">
      <div className="landing-seascape__sky" />
      {stars.map((star, i) => (
        <span key={i} className="landing-seascape__star" style={{
          left: `${star.x}%`, top: `${star.y}%`,
          width: star.size, height: star.size, animationDelay: `${star.delay}s`,
        }} />
      ))}
      <div className="landing-seascape__meteor" />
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
