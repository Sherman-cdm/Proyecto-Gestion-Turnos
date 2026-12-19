/**
 * Planos SVG Deportivos de Alta Estética (`src/components/marketing/CourtBlueprints.tsx`).
 *
 * Responsabilidad:
 *   Ilustraciones vectoriales nítidas para representar visualmente las particularidades
 *   de Pádel (Blindex/Panorámica/Luz LED) y Fútbol (Cancha Padre F8 divisible en 2× F5).
 */

interface FutbolPitchProps {
  activeMode?: "F8" | "F5_A" | "F5_B" | "NONE";
}

export function PadelCourtBlueprint() {
  return (
    <svg
      viewBox="0 0 360 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full rounded-xl"
      aria-label="Plano interactivo cancha de Pádel Blindex con iluminación LED"
    >
      <defs>
        <linearGradient
          id="padelTurf"
          x1="0"
          y1="0"
          x2="360"
          y2="200"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0C4A6E" />
          <stop offset="50%" stopColor="#0369A1" />
          <stop offset="100%" stopColor="#075985" />
        </linearGradient>
        <radialGradient id="ledGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Fondo de estadio */}
      <rect width="360" height="200" rx="14" fill="#06121F" />
      <circle cx="48" cy="26" r="34" fill="url(#ledGlow)" />
      <circle cx="312" cy="26" r="34" fill="url(#ledGlow)" />
      <circle cx="48" cy="174" r="34" fill="url(#ledGlow)" />
      <circle cx="312" cy="174" r="34" fill="url(#ledGlow)" />

      {/* Superficie Blindex azul pro */}
      <rect
        x="34"
        y="24"
        width="292"
        height="152"
        rx="8"
        fill="url(#padelTurf)"
        stroke="#38BDF8"
        strokeWidth="2.2"
      />
      {/* Paredes de cristal blindex en cabeceras */}
      <path
        d="M34 62V24H76M284 24H326V62M34 138V176H76M284 176H326V138"
        stroke="#67E8F9"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Líneas de servicio */}
      <line
        x1="94"
        y1="24"
        x2="94"
        y2="176"
        stroke="#E0F2FE"
        strokeWidth="1.5"
        strokeOpacity="0.9"
      />
      <line
        x1="266"
        y1="24"
        x2="266"
        y2="176"
        stroke="#E0F2FE"
        strokeWidth="1.5"
        strokeOpacity="0.9"
      />
      <line
        x1="94"
        y1="100"
        x2="266"
        y2="100"
        stroke="#E0F2FE"
        strokeWidth="1.5"
        strokeOpacity="0.9"
      />

      {/* Red central */}
      <line
        x1="180"
        y1="18"
        x2="180"
        y2="182"
        stroke="#F8FAFC"
        strokeWidth="2.5"
        strokeDasharray="4 3"
      />
      <circle cx="180" cy="18" r="3.5" fill="#10B981" />
      <circle cx="180" cy="182" r="3.5" fill="#10B981" />

      {/* Postes de luz LED */}
      <circle cx="48" cy="24" r="4" fill="#34D399" />
      <circle cx="312" cy="24" r="4" fill="#34D399" />
      <circle cx="48" cy="176" r="4" fill="#34D399" />
      <circle cx="312" cy="176" r="4" fill="#34D399" />

      {/* Trayectoria de pelota */}
      <path
        d="M112 68 Q180 34 246 132"
        stroke="#FDE047"
        strokeWidth="2"
        strokeDasharray="5 4"
        strokeLinecap="round"
      />
      <circle cx="246" cy="132" r="5" fill="#FDE047" />

      {/* Badges embebidos */}
      <rect x="46" y="148" width="96" height="20" rx="10" fill="#0F172A" fillOpacity="0.86" />
      <text x="94" y="161" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontWeight="700">
        BLINDEX · 90 MIN
      </text>
      <rect x="216" y="32" width="98" height="20" rx="10" fill="#0F172A" fillOpacity="0.86" />
      <text x="265" y="45" textAnchor="middle" fill="#FDE047" fontSize="9.5" fontWeight="700">
        ★ LUZ LED +19H
      </text>
    </svg>
  );
}

export function FutbolDivisiblePitchBlueprint({ activeMode = "F8" }: FutbolPitchProps) {
  const f8Active = activeMode === "F8";
  const f5aActive = activeMode === "F5_A";
  const f5bActive = activeMode === "F5_B";

  return (
    <svg
      viewBox="0 0 360 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full rounded-xl"
      aria-label="Plano de cancha divisible Fútbol 8 compuesta por dos canchas de Fútbol 5"
    >
      <defs>
        <linearGradient
          id="pitchTurf"
          x1="0"
          y1="0"
          x2="360"
          y2="200"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#064E3B" />
          <stop offset="50%" stopColor="#047857" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
      </defs>

      <rect width="360" height="200" rx="14" fill="#06121F" />

      {/* Césped sintético completo (Fútbol 8 Padre) */}
      <rect
        x="28"
        y="22"
        width="304"
        height="156"
        rx="8"
        fill="url(#pitchTurf)"
        stroke={f8Active ? "#A855F7" : "#34D399"}
        strokeWidth={f8Active ? "3" : "2"}
      />

      {/* Franjas de césped */}
      <rect x="78" y="23" width="50" height="154" fill="#10B981" fillOpacity="0.08" />
      <rect x="178" y="23" width="50" height="154" fill="#10B981" fillOpacity="0.08" />
      <rect x="278" y="23" width="53" height="154" fill="#10B981" fillOpacity="0.08" />

      {/* Resaltado dinámico de F5 A (izquierda) y F5 B (derecha) */}
      {f8Active ? (
        <>
          <rect x="30" y="24" width="148" height="152" rx="6" fill="#A855F7" fillOpacity="0.22" />
          <rect x="182" y="24" width="148" height="152" rx="6" fill="#A855F7" fillOpacity="0.22" />
        </>
      ) : null}
      {f5aActive ? (
        <rect
          x="30"
          y="24"
          width="148"
          height="152"
          rx="6"
          fill="#3B82F6"
          fillOpacity="0.28"
          stroke="#60A5FA"
          strokeWidth="2"
        />
      ) : null}
      {f5bActive ? (
        <rect
          x="182"
          y="24"
          width="148"
          height="152"
          rx="6"
          fill="#3B82F6"
          fillOpacity="0.28"
          stroke="#60A5FA"
          strokeWidth="2"
        />
      ) : null}

      {/* Líneas de cancha */}
      <line
        x1="180"
        y1="22"
        x2="180"
        y2="178"
        stroke="#F8FAFC"
        strokeWidth="2"
        strokeDasharray="6 4"
      />
      <circle cx="180" cy="100" r="24" stroke="#ECFDF5" strokeWidth="1.5" strokeOpacity="0.85" />
      <circle cx="180" cy="100" r="3" fill="#ECFDF5" />

      {/* Áreas chicas */}
      <rect
        x="28"
        y="62"
        width="32"
        height="76"
        stroke="#ECFDF5"
        strokeWidth="1.5"
        strokeOpacity="0.8"
      />
      <rect
        x="300"
        y="62"
        width="32"
        height="76"
        stroke="#ECFDF5"
        strokeWidth="1.5"
        strokeOpacity="0.8"
      />

      {/* Etiqueta F5 A */}
      <rect
        x="52"
        y="76"
        width="104"
        height="46"
        rx="9"
        fill="#0F172A"
        fillOpacity="0.88"
        stroke={f8Active ? "#C084FC" : f5aActive ? "#60A5FA" : "#34D399"}
        strokeWidth="1.2"
      />
      <text x="104" y="96" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="800">
        FÚTBOL 5 A
      </text>
      <text
        x="104"
        y="112"
        textAnchor="middle"
        fill={f8Active ? "#E9D5FF" : f5aActive ? "#93C5FD" : "#6EE7B7"}
        fontSize="8.8"
        fontWeight="700"
      >
        {f8Active ? "BLOQUEADA POR F8" : f5aActive ? "RESERVADA · BLOQ. F8" : "LIBRE · $25.000"}
      </text>

      {/* Etiqueta F5 B */}
      <rect
        x="204"
        y="76"
        width="104"
        height="46"
        rx="9"
        fill="#0F172A"
        fillOpacity="0.88"
        stroke={f8Active ? "#C084FC" : f5bActive ? "#60A5FA" : "#34D399"}
        strokeWidth="1.2"
      />
      <text x="256" y="96" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="800">
        FÚTBOL 5 B
      </text>
      <text
        x="256"
        y="112"
        textAnchor="middle"
        fill={f8Active ? "#E9D5FF" : f5bActive ? "#93C5FD" : "#6EE7B7"}
        fontSize="8.8"
        fontWeight="700"
      >
        {f8Active ? "BLOQUEADA POR F8" : f5bActive ? "RESERVADA · BLOQ. F8" : "LIBRE · $25.000"}
      </text>

      {/* Pill superior F8 */}
      <rect
        x="106"
        y="30"
        width="148"
        height="21"
        rx="10.5"
        fill={f8Active ? "#7E22CE" : "#0F172A"}
        fillOpacity="0.95"
      />
      <text x="180" y="44" textAnchor="middle" fill="#FFFFFF" fontSize="9.2" fontWeight="700">
        {f8Active ? "★ FÚTBOL 8 RESERVADA (PADRE)" : "FÚTBOL 8 = F5 A + F5 B"}
      </text>
    </svg>
  );
}
