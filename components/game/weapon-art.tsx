import type { WeaponId } from '@/lib/game/data'
import { WEAPONS } from '@/lib/game/data'

export function WeaponArt({ id, className }: { id: WeaponId; className?: string }) {
  const color = WEAPONS.find((w) => w.id === id)?.color ?? '#2ee6ff'
  const gid = `wg-${id}`
  return (
    <svg viewBox="0 0 460 320" className={className} aria-hidden="true">
      <defs>
        {/* Brushed Gunmetal & Machined Steel */}
        <linearGradient id={`${gid}-steel-top`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#6c7886" />
          <stop offset="30%" stopColor="#3c4552" />
          <stop offset="70%" stopColor="#1f252e" />
          <stop offset="100%" stopColor="#0f1318" />
        </linearGradient>
        <linearGradient id={`${gid}-steel-side`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#353f4b" />
          <stop offset="50%" stopColor="#1b2129" />
          <stop offset="100%" stopColor="#0b0e13" />
        </linearGradient>
        <linearGradient id={`${gid}-polymer`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#2c3138" />
          <stop offset="60%" stopColor="#181b20" />
          <stop offset="100%" stopColor="#0b0d10" />
        </linearGradient>
        <linearGradient id={`${gid}-barrel`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#1a2028" />
          <stop offset="35%" stopColor="#778494" />
          <stop offset="55%" stopColor="#303843" />
          <stop offset="100%" stopColor="#0d1116" />
        </linearGradient>
        {/* Realistic Tactical Glove Leather / Neoprene + Skin/Sleeve */}
        <linearGradient id={`${gid}-glove`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#58493c" />
          <stop offset="38%" stopColor="#362c24" />
          <stop offset="80%" stopColor="#1d1814" />
          <stop offset="100%" stopColor="#0f0c0a" />
        </linearGradient>
        <linearGradient id={`${gid}-glove-hi`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#6f5d4d" />
          <stop offset="100%" stopColor="#261f19" />
        </linearGradient>
        <linearGradient id={`${gid}-carbon`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#424a54" />
          <stop offset="50%" stopColor="#1c2026" />
          <stop offset="100%" stopColor="#0e1014" />
        </linearGradient>
        <linearGradient id={`${gid}-sleeve`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#2c3540" />
          <stop offset="55%" stopColor="#181e26" />
          <stop offset="100%" stopColor="#0c1015" />
        </linearGradient>
        <linearGradient id={`${gid}-optic`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.45" />
          <stop offset="50%" stopColor={color} stopOpacity="0.14" />
          <stop offset="100%" stopColor="#06121b" stopOpacity="0.55" />
        </linearGradient>
        <filter id={`${gid}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* === LEFT SUPPORT FOREARM & GLOVED HAND (UNDER HANDGUARD) === */}
      <g>
        {/* Tactical Jacket Forearm Sleeve */}
        <path
          d="M 18,320 L 72,226 C 84,206 106,192 132,188 L 166,216 C 148,246 130,282 114,320 Z"
          fill={`url(#${gid}-sleeve)`}
          stroke="#090c10"
          strokeWidth="2.2"
        />
        {/* Sleeve seam folds */}
        <path d="M 48,308 C 72,265 92,232 122,202" fill="none" stroke="#3c4755" strokeWidth="1.6" opacity="0.5" />
        <path d="M 76,318 C 96,280 112,248 138,218" fill="none" stroke="#080a0e" strokeWidth="2.4" opacity="0.65" />
        {/* Wrist Tactical Chrono / Cuff */}
        <polygon points="94,218 144,186 158,200 108,234" fill={`url(#${gid}-carbon)`} stroke="#090b0f" strokeWidth="1.8" />
        <polygon points="108,214 134,197 141,204 115,221" fill="#08121a" stroke={color} strokeWidth="1.2" />
        <line x1="115" y1="212" x2="132" y2="201" stroke={color} strokeWidth="2" filter={`url(#${gid}-glow)`} />

        {/* Left Gloved Palm & Thumb Wrapping Forend */}
        <path
          d="M 122,190 C 138,166 164,148 194,145 L 210,165 C 194,185 182,205 162,218 Z"
          fill={`url(#${gid}-glove)`}
          stroke="#0a0806"
          strokeWidth="2"
        />
        {/* Molded Carbon Knuckle Guard */}
        <path
          d="M 140,174 C 154,158 172,150 189,149 L 194,160 C 176,162 162,170 150,183 Z"
          fill={`url(#${gid}-carbon)`}
          stroke="#08090c"
          strokeWidth="1.5"
        />
        {/* Articulated Gloved Fingers Gripping Rail */}
        {[
          { x: 162, y: 152, w: 32, h: 11, rot: -16 },
          { x: 170, y: 164, w: 34, h: 11, rot: -13 },
          { x: 175, y: 176, w: 32, h: 10, rot: -10 },
          { x: 174, y: 187, w: 28, h: 9.5, rot: -7 },
        ].map((f, idx) => (
          <g key={idx} transform={`rotate(${f.rot} ${f.x} ${f.y})`}>
            <rect
              x={f.x}
              y={f.y}
              width={f.w}
              height={f.h}
              rx="4.5"
              fill={`url(#${gid}-glove-hi)`}
              stroke="#0c0907"
              strokeWidth="1.5"
            />
            <line x1={f.x + 12} y1={f.y + 2} x2={f.x + 12} y2={f.y + f.h - 2} stroke="#14100d" strokeWidth="1.2" />
          </g>
        ))}
      </g>

      {/* === WEAPON MODELS (ANGLED FIRST-PERSON PERSPECTIVE) === */}
      {id === 'pulse' && (
        <g>
          {/* Muzzle Brake & Threaded Barrel */}
          <polygon points="212,24 234,20 238,50 214,54" fill={`url(#${gid}-barrel)`} stroke="#090c10" strokeWidth="1.8" />
          <rect x="215" y="13" width="18" height="12" rx="2" fill="#181e26" stroke="#090c10" strokeWidth="1.6" />
          <line x1="217" y1="18" x2="231" y2="18" stroke="#5c6876" strokeWidth="1.4" />
          {/* Vented Shroud & Gas Tube */}
          <polygon points="204,50 244,44 256,122 198,128" fill={`url(#${gid}-steel-top)`} stroke="#0a0e13" strokeWidth="2" />
          {[62, 74, 86, 98].map((y) => (
            <g key={y}>
              <rect x="206" y={y} width="9" height="4" rx="1" fill="#0a0d11" />
              <rect x="236" y={y - 2} width="9" height="4" rx="1" fill="#0a0d11" />
            </g>
          ))}
          {/* Illuminated Cooling Spine */}
          <polygon points="220,52 229,50 233,118 223,120" fill="#0a121a" />
          <line x1="225" y1="54" x2="228" y2="116" stroke={color} strokeWidth="3.2" filter={`url(#${gid}-glow)`} />

          {/* Upper Receiver & Picatinny Rail */}
          <polygon points="190,122 264,114 316,262 206,274" fill={`url(#${gid}-steel-top)`} stroke="#090c10" strokeWidth="2.2" />
          <polygon points="190,122 206,274 186,264 176,134" fill={`url(#${gid}-steel-side)`} stroke="#090c10" strokeWidth="2" />
          {/* Rail Notches */}
          {[132, 146, 160, 174, 188, 202].map((y, idx) => (
            <rect
              key={y}
              x={216 + idx * 4.5}
              y={y}
              width="22"
              height="4"
              rx="1"
              fill="#0d1117"
              transform={`rotate(-5 ${216 + idx * 4.5} ${y})`}
            />
          ))}

          {/* Holographic Reflex Sight (EOTech style) */}
          <g>
            <polygon points="204,96 254,90 262,138 206,144" fill={`url(#${gid}-polymer)`} stroke="#090c10" strokeWidth="2" />
            <polygon points="212,100 246,96 250,124 214,128" fill={`url(#${gid}-optic)`} stroke={color} strokeWidth="1.2" opacity="0.92" />
            {/* Glowing Holographic Reticle inside optic glass */}
            <circle cx="231" cy="112" r="7" fill="none" stroke={color} strokeWidth="1.4" filter={`url(#${gid}-glow)`} />
            <circle cx="231" cy="112" r="1.8" fill="#ffffff" />
            <line x1="221" y1="112" x2="226" y2="112" stroke={color} strokeWidth="1.2" />
            <line x1="236" y1="112" x2="241" y2="112" stroke={color} strokeWidth="1.2" />
          </g>

          {/* Tactical Side Energy Strip & Ammo Readout */}
          <polygon points="222,196 274,190 284,226 230,232" fill="#0b1118" stroke="#364250" strokeWidth="1.5" />
          <rect x="232" y="204" width="38" height="4.5" rx="2" fill={color} filter={`url(#${gid}-glow)`} transform="rotate(-6 250 206)" />
          <text x="238" y="222" fill={color} fontSize="11" fontFamily="monospace" fontWeight="bold" transform="rotate(-6 250 220)">
            30/∞
          </text>
          {/* Ejection Port & Bolt Carrier */}
          <polygon points="268,142 284,140 294,174 278,176" fill="#10151c" stroke="#475362" strokeWidth="1.4" />
          <polygon points="274,150 282,149 286,164 278,165" fill="#707d8d" />
          {/* Stock Butt / Cheek Rest */}
          <polygon points="212,268 314,256 348,320 226,320" fill={`url(#${gid}-polymer)`} stroke="#090c10" strokeWidth="2.2" />
        </g>
      )}

      {id === 'plasma' && (
        <g>
          {/* Compact Twin-Port Plasma Suppressor */}
          <polygon points="204,48 248,42 254,84 202,90" fill={`url(#${gid}-barrel)`} stroke="#090c10" strokeWidth="2" />
          <rect x="208" y="34" width="36" height="14" rx="3" fill="#181f27" stroke="#0a0e13" strokeWidth="1.8" />
          {/* Glowing Plasma Radiator Fins */}
          {[54, 65, 76].map((y) => (
            <rect key={y} x="210" y={y} width="32" height="5.5" rx="2" fill={color} filter={`url(#${gid}-glow)`} opacity="0.92" transform={`rotate(-6 226 ${y})`} />
          ))}

          {/* Bulky CQB Receiver Chassis */}
          <polygon points="182,88 274,78 326,258 202,272" fill={`url(#${gid}-steel-top)`} stroke="#090c10" strokeWidth="2.4" />
          <polygon points="182,88 202,272 178,256 168,104" fill={`url(#${gid}-steel-side)`} stroke="#090c10" strokeWidth="2" />

          {/* Exposed Pressurized Plasma Core Chamber */}
          <ellipse cx="242" cy="166" rx="26" ry="26" fill="#0c1118" stroke="#44505f" strokeWidth="3.5" />
          <ellipse cx="242" cy="166" rx="20" ry="20" fill="#1a0d09" stroke={color} strokeWidth="2.5" filter={`url(#${gid}-glow)`} />
          <ellipse cx="242" cy="166" rx="10" ry="10" fill={color} opacity="0.95" />
          <ellipse cx="238" cy="162" rx="4" ry="3.5" fill="#fff5ea" opacity="0.9" />

          {/* Low-Profile Micro Red-Dot Optic */}
          <polygon points="208,94 252,89 258,120 210,126" fill={`url(#${gid}-polymer)`} stroke="#090c10" strokeWidth="2" />
          <polygon points="215,98 245,95 248,114 217,117" fill={`url(#${gid}-optic)`} stroke={color} strokeWidth="1.2" />
          <circle cx="231" cy="106" r="3" fill={color} filter={`url(#${gid}-glow)`} />

          {/* Side Drum Cell */}
          <polygon points="274,116 322,126 330,174 286,168" fill={`url(#${gid}-polymer)`} stroke="#090c10" strokeWidth="2" />
          <line x1="286" y1="130" x2="316" y2="136" stroke={color} strokeWidth="3" filter={`url(#${gid}-glow)`} />
          <line x1="289" y1="146" x2="319" y2="152" stroke={color} strokeWidth="2.4" opacity="0.7" />
          <polygon points="208,266 324,254 358,320 226,320" fill={`url(#${gid}-polymer)`} stroke="#090c10" strokeWidth="2.2" />
        </g>
      )}

      {id === 'rail' && (
        <g>
          {/* Twin Electromagnetic Accelerator Rails */}
          <polygon points="206,6 218,4 224,122 208,124" fill={`url(#${gid}-steel-top)`} stroke="#090c10" strokeWidth="1.8" />
          <polygon points="234,2 246,0 254,118 238,120" fill={`url(#${gid}-steel-top)`} stroke="#090c10" strokeWidth="1.8" />
          {/* Charged Magnetic Beam Gap */}
          <line x1="226" y1="8" x2="232" y2="120" stroke={color} strokeWidth="4.5" filter={`url(#${gid}-glow)`} />
          <line x1="226" y1="8" x2="232" y2="120" stroke="#ffffff" strokeWidth="1.4" opacity="0.9" />
          {/* Capacitor Bridge Clamps */}
          {[22, 48, 74, 98].map((y) => (
            <g key={y}>
              <rect x="200" y={y} width="54" height="8" rx="1.5" fill="#28313d" stroke="#0b0f14" strokeWidth="1.5" transform={`rotate(-5 227 ${y})`} />
              <circle cx="206" cy={y + 4} r="1.7" fill={color} />
              <circle cx="248" cy={y + 1} r="1.7" fill={color} />
            </g>
          ))}

          {/* Precision Heavy Marksman Receiver */}
          <polygon points="190,118 268,110 318,264 206,276" fill={`url(#${gid}-steel-top)`} stroke="#090c10" strokeWidth="2.4" />
          <polygon points="190,118 206,276 184,262 174,132" fill={`url(#${gid}-steel-side)`} stroke="#090c10" strokeWidth="2" />

          {/* Long-Range Digital Marksman Scope */}
          <polygon points="200,82 260,76 268,136 202,144" fill={`url(#${gid}-carbon)`} stroke="#090c10" strokeWidth="2.2" />
          <rect x="208" y="88" width="46" height="34" rx="4" fill={`url(#${gid}-optic)`} stroke={color} strokeWidth="1.6" transform="rotate(-5 231 105)" />
          {/* Digital Rangefinder Crosshair */}
          <line x1="214" y1="106" x2="248" y2="103" stroke={color} strokeWidth="1" opacity="0.85" />
          <line x1="231" y1="92" x2="233" y2="119" stroke={color} strokeWidth="1" opacity="0.85" />
          <circle cx="232" cy="105" r="9" fill="none" stroke={color} strokeWidth="1.3" strokeDasharray="3 2" />

          {/* Charge Capacitor Bars */}
          <polygon points="218,176 280,170 292,226 226,234" fill="#0b1017" stroke="#45505e" strokeWidth="1.6" />
          {[0, 1, 2, 3, 4].map((idx) => (
            <rect
              key={idx}
              x={227 + idx * 10}
              y={184 - idx * 0.8}
              width="7"
              height="32"
              rx="1.5"
              fill={color}
              opacity={0.45 + idx * 0.13}
              filter={idx >= 3 ? `url(#${gid}-glow)` : undefined}
              transform="rotate(-5 250 200)"
            />
          ))}
          <polygon points="212,270 318,258 352,320 226,320" fill={`url(#${gid}-polymer)`} stroke="#090c10" strokeWidth="2.2" />
        </g>
      )}

      {/* === RIGHT TRIGGER HAND & ARMORED FOREARM === */}
      <g>
        {/* Forearm Tactical Sleeve */}
        <path
          d="M 442,320 L 382,228 C 366,204 344,190 316,188 L 284,224 C 306,256 326,288 342,320 Z"
          fill={`url(#${gid}-sleeve)`}
          stroke="#090c10"
          strokeWidth="2.2"
        />
        <path d="M 410,312 C 384,270 364,238 334,206" fill="none" stroke="#3c4755" strokeWidth="1.6" opacity="0.5" />
        <polygon points="304,196 356,226 344,242 292,212" fill={`url(#${gid}-carbon)`} stroke="#090b0f" strokeWidth="1.8" />

        {/* Gloved Right Hand on Pistol Grip & Receiver */}
        <path
          d="M 332,200 C 316,174 294,160 264,162 L 246,194 C 258,218 278,236 302,240 Z"
          fill={`url(#${gid}-glove)`}
          stroke="#0a0806"
          strokeWidth="2"
        />
        {/* Carbon Knuckle Armor Plate */}
        <path
          d="M 314,186 C 300,172 284,166 266,168 L 262,180 C 280,179 294,185 306,196 Z"
          fill={`url(#${gid}-carbon)`}
          stroke="#090a0d"
          strokeWidth="1.5"
        />
        {/* Thumb resting along safety selector */}
        <path
          d="M 278,176 C 260,168 242,172 238,184 C 236,192 246,198 264,196 Z"
          fill={`url(#${gid}-glove-hi)`}
          stroke="#0b0907"
          strokeWidth="1.6"
        />
        {/* Trigger Finger & Grip Fingers */}
        {[
          { x: 244, y: 196, w: 30, h: 10.5, rot: 14 },
          { x: 250, y: 208, w: 30, h: 10.5, rot: 16 },
          { x: 258, y: 220, w: 28, h: 10, rot: 18 },
        ].map((f, idx) => (
          <rect
            key={idx}
            x={f.x}
            y={f.y}
            width={f.w}
            height={f.h}
            rx="4.5"
            fill={`url(#${gid}-glove-hi)`}
            stroke="#0c0907"
            strokeWidth="1.5"
            transform={`rotate(${f.rot} ${f.x} ${f.y})`}
          />
        ))}
      </g>
    </svg>
  )
}

export function FistArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 240" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fist-leather" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#655344" />
          <stop offset="45%" stopColor="#382d24" />
          <stop offset="100%" stopColor="#14100d" />
        </linearGradient>
        <linearGradient id="fist-carbon" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#4c5663" />
          <stop offset="50%" stopColor="#20262e" />
          <stop offset="100%" stopColor="#0e1217" />
        </linearGradient>
        <linearGradient id="fist-sleeve" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#2d3642" />
          <stop offset="100%" stopColor="#0f131a" />
        </linearGradient>
      </defs>

      {/* Tactical Armored Forearm */}
      <path d="M 60,146 L 160,146 L 176,240 L 44,240 Z" fill="url(#fist-sleeve)" stroke="#090c10" strokeWidth="2.4" />
      <rect x="54" y="148" width="112" height="16" rx="4" fill="url(#fist-carbon)" stroke="#0a0d11" strokeWidth="2" />
      <rect x="66" y="153" width="88" height="5" rx="2" fill="#2ee6ff" opacity="0.85" />

      {/* Main Clenched Gloved Fist */}
      <path
        d="M 40,86 C 36,46 66,30 112,30 C 158,30 184,48 180,86 L 174,132 C 170,152 150,158 112,158 C 72,158 50,150 46,132 Z"
        fill="url(#fist-leather)"
        stroke="#0a0806"
        strokeWidth="2.5"
      />

      {/* Molded Carbon-Fiber Knuckle Plate */}
      <path
        d="M 48,66 C 58,42 162,42 172,66 L 168,86 C 148,78 72,78 52,86 Z"
        fill="url(#fist-carbon)"
        stroke="#090c10"
        strokeWidth="2"
      />
      {/* Four Knuckle Domes */}
      {[68, 96, 124, 152].map((cx) => (
        <ellipse key={cx} cx={cx} cy="56" rx="13" ry="9" fill="#525d6b" stroke="#0d1116" strokeWidth="1.6" />
      ))}

      {/* Curled Fingers + Thumb Lock */}
      {[56, 84, 112, 140].map((x) => (
        <rect key={x} x={x} y="76" width="26" height="36" rx="10" fill="url(#fist-leather)" stroke="#0b0806" strokeWidth="1.8" />
      ))}
      <path
        d="M 46,104 C 68,94 114,96 130,112 C 134,122 122,134 94,132 L 52,126 Z"
        fill="#4b3d31"
        stroke="#0a0806"
        strokeWidth="2.2"
      />
      <line x1="64" y1="68" x2="156" y2="68" stroke="#2ee6ff" strokeWidth="2.4" opacity="0.7" />
    </svg>
  )
}
