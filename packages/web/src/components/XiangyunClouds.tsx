import React from 'react';

export interface CloudProps {
  className?: string;
  id?: string;
}

/**
 * 1. Classical Auspicious Ruyi Cloud (祥云如意)
 * Iconic Chinese cloud motif with an elegant curling ruyi head and tapering trailing tail.
 */
export const XiangyunRuyi: React.FC<CloudProps> = ({ className = '', id = 'xy-ruyi' }) => (
  <svg
    viewBox="0 0 240 120"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
        <stop offset="50%" stopColor="currentColor" stopOpacity="0.16" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.04" />
      </linearGradient>
    </defs>
    {/* Body Fill */}
    <path
      d="M42 78 C25 78 12 65 12 49 C12 33 24 21 39 20 C42 10 52 2 65 2 C76 2 85 8 89 17 C96 11 106 8 116 11 C128 14 137 25 137 38 C148 38 158 45 161 56 C173 54 185 61 188 72 C194 72 222 72 232 75 C238 77 236 84 228 84 C205 84 182 82 165 82 C152 82 144 87 132 87 C122 87 115 82 106 82 C94 82 86 88 74 88 C60 88 42 78 42 78 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    {/* Outer Contour */}
    <path
      d="M42 78 C25 78 12 65 12 49 C12 33 24 21 39 20 C42 10 52 2 65 2 C76 2 85 8 89 17 C96 11 106 8 116 11 C128 14 137 25 137 38 C148 38 158 45 161 56 C173 54 185 61 188 72 C194 72 222 72 232 75 C238 77 236 84 228 84 C205 84 182 82 165 82 C152 82 144 87 132 87 C122 87 115 82 106 82 C94 82 86 88 74 88 C60 88 42 78 42 78 Z"
      strokeWidth="2.2"
    />
    {/* Inner Spiral Scroll (如意祥纹) */}
    <path
      d="M48 52 C48 38 60 28 73 30 C84 32 91 42 88 53 C85 63 74 68 64 65 C57 63 53 56 55 49 C57 43 63 40 68 42 C72 43 74 47 73 50"
      strokeWidth="1.8"
    />
    {/* Secondary Accent Curls */}
    <path
      d="M120 46 C124 38 133 34 141 37 C148 40 151 48 147 54 C143 59 135 60 130 57"
      strokeWidth="1.6"
    />
    <path d="M168 68 C174 65 181 67 184 73" strokeWidth="1.4" />
    {/* Trailing Wind Ribbon */}
    <path
      d="M85 96 C110 96 140 92 175 92 C200 92 220 95 235 98"
      strokeWidth="1.4"
      strokeDasharray="85 6"
    />
  </svg>
);

/**
 * 2. Double Ruyi Auspicious Cloud (双合如意祥云)
 * Balanced dual-swirl cloud cluster with traditional temple mural curves.
 */
export const XiangyunTwin: React.FC<CloudProps> = ({ className = '', id = 'xy-twin' }) => (
  <svg
    viewBox="0 0 260 130"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.30" />
        <stop offset="50%" stopColor="currentColor" stopOpacity="0.15" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
      </linearGradient>
    </defs>
    {/* Body Fill */}
    <path
      d="M18 75 C10 75 4 69 4 61 C4 52 11 46 20 46 C21 34 31 24 44 24 C50 24 56 27 60 31 C67 19 80 12 95 12 C108 12 119 18 126 27 C133 15 147 8 162 8 C180 8 196 18 201 34 C212 35 221 43 223 54 C234 55 242 63 242 73 C242 84 233 92 221 92 C200 92 185 86 168 86 C152 86 142 94 125 94 C108 94 98 86 80 86 C64 86 52 92 38 92 C26 92 18 84 18 75 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    {/* Outer Contour */}
    <path
      d="M18 75 C10 75 4 69 4 61 C4 52 11 46 20 46 C21 34 31 24 44 24 C50 24 56 27 60 31 C67 19 80 12 95 12 C108 12 119 18 126 27 C133 15 147 8 162 8 C180 8 196 18 201 34 C212 35 221 43 223 54 C234 55 242 63 242 73 C242 84 233 92 221 92 C200 92 185 86 168 86 C152 86 142 94 125 94 C108 94 98 86 80 86 C64 86 52 92 38 92 C26 92 18 84 18 75 Z"
      strokeWidth="2.2"
    />
    {/* Left Inner Spiral Scroll */}
    <path
      d="M72 48 C72 37 81 29 92 31 C101 33 107 41 104 50 C102 58 93 63 85 60 C79 58 76 53 78 47 C79 43 83 40 87 41 C90 42 91 45 90 48"
      strokeWidth="1.8"
    />
    {/* Right Inner Spiral Scroll */}
    <path
      d="M152 44 C152 32 163 23 175 25 C186 27 193 37 190 48 C187 58 176 64 166 61 C159 58 155 52 157 45 C159 40 164 37 169 39 C173 40 174 44 173 47"
      strokeWidth="1.8"
    />
    {/* Bottom Center Scroll Link */}
    <path d="M110 74 C116 68 126 68 132 74" strokeWidth="1.6" />
    {/* Lower Wind Whispers */}
    <path
      d="M45 104 C75 104 110 100 150 100 C190 100 225 105 252 108"
      strokeWidth="1.4"
    />
    <path
      d="M80 114 C115 114 145 111 185 111 C210 111 235 114 248 116"
      strokeWidth="1.1"
      strokeDasharray="60 8"
    />
  </svg>
);

/**
 * 3. Flowing Mist Ribbon Cloud (流云浮霭)
 * Elongated horizontal cloud evoking gentle mountain wind.
 */
export const XiangyunRibbon: React.FC<CloudProps> = ({ className = '', id = 'xy-ribbon' }) => (
  <svg
    viewBox="0 0 280 100"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
        <stop offset="60%" stopColor="currentColor" stopOpacity="0.14" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
      </linearGradient>
    </defs>
    {/* Fill */}
    <path
      d="M35 62 C20 62 8 51 8 38 C8 24 19 14 32 14 C35 6 44 1 54 1 C64 1 72 6 76 13 C82 8 90 5 99 7 C109 9 117 18 118 28 C126 26 135 29 140 36 C148 34 156 38 160 45 C170 43 205 43 245 46 C265 48 275 54 275 58 C275 63 262 65 240 65 C195 65 170 60 145 60 C125 60 115 66 95 66 C75 66 65 62 35 62 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    {/* Outline */}
    <path
      d="M35 62 C20 62 8 51 8 38 C8 24 19 14 32 14 C35 6 44 1 54 1 C64 1 72 6 76 13 C82 8 90 5 99 7 C109 9 117 18 118 28 C126 26 135 29 140 36 C148 34 156 38 160 45 C170 43 205 43 245 46 C265 48 275 54 275 58 C275 63 262 65 240 65 C195 65 170 60 145 60 C125 60 115 66 95 66 C75 66 65 62 35 62 Z"
      strokeWidth="2.0"
    />
    {/* Inner Wave Crest Details */}
    <path
      d="M38 38 C38 28 47 20 57 22 C65 24 70 31 68 39 C66 46 59 50 52 48 C47 46 45 41 46 37 C47 34 50 32 53 33"
      strokeWidth="1.6"
    />
    <path
      d="M102 33 C106 26 114 23 121 26 C127 28 130 35 127 41 C124 45 117 46 113 44"
      strokeWidth="1.5"
    />
    {/* Trailing Wind Streamers */}
    <path d="M150 52 C185 52 225 54 265 57" strokeWidth="1.4" />
    <path
      d="M60 76 C100 76 150 72 205 72 C240 72 265 76 278 78"
      strokeWidth="1.3"
    />
    <path
      d="M110 86 C155 86 195 83 240 83 C260 83 272 85 278 86"
      strokeWidth="1.0"
      strokeDasharray="45 6"
    />
  </svg>
);

/**
 * 4. Auspicious Tri-Lobe Cloudlet (瑞气三叠云)
 * Compact, delicate cloud cluster for subtle background accents.
 */
export const XiangyunCluster: React.FC<CloudProps> = ({ className = '', id = 'xy-cluster' }) => (
  <svg
    viewBox="0 0 180 110"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.30" />
        <stop offset="50%" stopColor="currentColor" stopOpacity="0.15" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
      </linearGradient>
    </defs>
    {/* Fill */}
    <path
      d="M28 68 C15 68 5 58 5 45 C5 32 15 22 28 22 C31 12 40 4 52 4 C62 4 70 9 74 18 C80 12 89 8 98 11 C109 14 116 24 116 35 C125 35 133 41 136 50 C146 51 154 58 154 67 C154 77 145 84 135 84 C120 84 112 78 98 78 C85 78 78 84 64 84 C50 84 40 78 28 68 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    {/* Outline */}
    <path
      d="M28 68 C15 68 5 58 5 45 C5 32 15 22 28 22 C31 12 40 4 52 4 C62 4 70 9 74 18 C80 12 89 8 98 11 C109 14 116 24 116 35 C125 35 133 41 136 50 C146 51 154 58 154 67 C154 77 145 84 135 84 C120 84 112 78 98 78 C85 78 78 84 64 84 C50 84 40 78 28 68 Z"
      strokeWidth="2.1"
    />
    {/* Center Ruyi Scroll */}
    <path
      d="M38 46 C38 34 47 26 58 28 C67 30 73 38 70 47 C68 55 59 60 51 57 C45 55 42 50 44 44 C45 40 49 38 52 39 C55 40 56 43 55 45"
      strokeWidth="1.8"
    />
    {/* Secondary Right Swirl */}
    <path
      d="M100 44 C104 38 111 35 117 38 C123 41 125 47 122 52 C119 56 113 57 109 54"
      strokeWidth="1.5"
    />
    {/* Bottom Wind Ribbon */}
    <path
      d="M40 94 C65 94 95 90 130 90 C150 90 168 93 176 95"
      strokeWidth="1.3"
    />
  </svg>
);

/**
 * 5. Wispy High Mountain Mist Cloud (紫气东来仙云)
 * Ascending celestial cloud with fine stylized mist tendrils.
 */
export const XiangyunMist: React.FC<CloudProps> = ({ className = '', id = 'xy-mist' }) => (
  <svg
    viewBox="0 0 250 115"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
        <stop offset="50%" stopColor="currentColor" stopOpacity="0.14" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
      </linearGradient>
    </defs>
    {/* Fill */}
    <path
      d="M22 66 C10 66 2 57 2 46 C2 34 11 25 23 25 C25 14 34 6 45 6 C54 6 62 11 66 19 C74 11 86 7 98 10 C110 13 118 23 120 34 C128 32 137 36 142 43 C151 40 162 45 166 54 C175 52 195 52 225 55 C240 57 248 61 248 65 C248 69 238 71 220 71 C185 71 165 67 140 67 C120 67 110 73 90 73 C72 73 62 68 40 68 C32 68 26 66 22 66 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    {/* Outline */}
    <path
      d="M22 66 C10 66 2 57 2 46 C2 34 11 25 23 25 C25 14 34 6 45 6 C54 6 62 11 66 19 C74 11 86 7 98 10 C110 13 118 23 120 34 C128 32 137 36 142 43 C151 40 162 45 166 54 C175 52 195 52 225 55 C240 57 248 61 248 65 C248 69 238 71 220 71 C185 71 165 67 140 67 C120 67 110 73 90 73 C72 73 62 68 40 68 C32 68 26 66 22 66 Z"
      strokeWidth="2.1"
    />
    {/* Primary Swirl */}
    <path
      d="M34 44 C34 32 44 24 56 26 C66 28 72 37 69 47 C66 56 56 61 48 58 C41 55 38 49 40 43 C42 38 46 36 50 37 C53 38 54 42 53 45"
      strokeWidth="1.9"
    />
    {/* Secondary Swirl */}
    <path
      d="M96 38 C100 30 110 26 118 30 C125 33 128 41 124 48 C120 53 113 55 108 52"
      strokeWidth="1.6"
    />
    <path d="M148 52 C152 47 159 46 164 49" strokeWidth="1.3" />
    {/* Mist Trails */}
    <path
      d="M50 82 C85 82 130 78 175 78 C210 78 238 82 248 84"
      strokeWidth="1.3"
    />
    <path
      d="M90 92 C125 92 165 89 205 89 C230 89 244 91 248 92"
      strokeWidth="1.0"
      strokeDasharray="40 5"
    />
  </svg>
);

/**
 * 6. Sacred Lingzhi Longevity Cloud (灵芝祥云)
 * Classic Chinese auspicious mushroom-shaped cloud cap with scroll filigree.
 */
export const XiangyunLingzhi: React.FC<CloudProps> = ({ className = '', id = 'xy-lingzhi' }) => (
  <svg
    viewBox="0 0 500 240"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
        <stop offset="60%" stopColor="currentColor" stopOpacity="0.12" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
      </linearGradient>
    </defs>
    <path
      d="M120 180 C80 180 50 150 50 115 C50 75 90 45 145 50 C180 15 240 10 280 40 C320 20 370 30 395 65 C435 65 465 95 460 135 C455 175 415 195 370 190 C340 215 280 220 230 195 C190 210 145 205 120 180 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    <path
      d="M120 180 C80 180 50 150 50 115 C50 75 90 45 145 50 C180 15 240 10 280 40 C320 20 370 30 395 65 C435 65 465 95 460 135 C455 175 415 195 370 190 C340 215 280 220 230 195 C190 210 145 205 120 180 Z"
      strokeWidth="3.2"
    />
    <path d="M145 50 C165 75 160 110 135 125 C115 138 90 130 85 110 C80 90 100 75 120 80" strokeWidth="2.4" />
    <path d="M280 40 C285 75 265 115 230 130 C200 142 170 130 165 105 C160 80 185 65 210 70" strokeWidth="2.4" />
    <path d="M395 65 C390 100 365 135 330 145 C300 155 275 140 270 118" strokeWidth="2.2" />
    <path d="M370 190 C410 195 450 175 470 150 C485 130 480 105 460 100" strokeWidth="2.0" />
    <path d="M75 145 C50 160 30 185 20 215 C15 230 25 240 40 235 C70 225 110 200 135 185" strokeWidth="2.0" />
  </svg>
);

/**
 * 7. Dynamic Double Vortex Swirl Cloud (双涡如意云)
 * Dual curling vortex waves representing auspicious winds of fortune.
 */
export const XiangyunSpiral: React.FC<CloudProps> = ({ className = '', id = 'xy-spiral' }) => (
  <svg
    viewBox="0 0 540 250"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.24" />
        <stop offset="50%" stopColor="currentColor" stopOpacity="0.11" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
      </linearGradient>
    </defs>
    <path
      d="M160 170 C110 170 70 135 70 90 C70 45 115 15 170 20 C225 10 275 35 295 80 C330 45 390 40 430 75 C470 60 515 85 520 130 C525 175 480 210 430 205 C370 235 290 230 240 190 C200 215 140 205 110 175 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    <path
      d="M160 170 C110 170 70 135 70 90 C70 45 115 15 170 20 C225 10 275 35 295 80 C330 45 390 40 430 75 C470 60 515 85 520 130 C525 175 480 210 430 205 C370 235 290 230 240 190 C200 215 140 205 110 175"
      strokeWidth="3.0"
    />
    <path d="M170 20 C140 30 115 55 120 90 C125 125 160 140 190 125 C220 110 220 75 195 60 C175 48 150 60 148 78 C146 92 160 102 175 98" strokeWidth="2.4" />
    <path d="M430 75 C410 85 385 110 390 140 C395 170 425 185 455 170 C480 155 480 125 460 110 C445 100 425 110 422 125" strokeWidth="2.4" />
    <path d="M30 140 C70 145 110 165 140 190 C170 215 220 225 270 215 C330 205 380 215 420 235" strokeWidth="2.0" />
    <path d="M15 170 C50 175 85 195 115 220 C135 235 165 240 195 230" strokeWidth="1.6" strokeDasharray="50 8" />
  </svg>
);

/**
 * 8. Triple Tiered Trefoil Auspicious Cloud (三叠如意祥云)
 * Tri-level cascading billowing lobes with traditional temple contouring.
 */
export const XiangyunTrefoil: React.FC<CloudProps> = ({ className = '', id = 'xy-trefoil' }) => (
  <svg
    viewBox="0 0 460 270"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
        <stop offset="60%" stopColor="currentColor" stopOpacity="0.10" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
      </linearGradient>
    </defs>
    <path
      d="M100 200 C60 200 30 170 30 130 C30 90 65 60 110 65 C135 30 180 15 225 30 C270 15 320 30 345 70 C390 65 430 95 430 140 C430 185 390 220 340 215 C305 245 250 250 205 230 C165 245 125 235 100 200 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    <path
      d="M100 200 C60 200 30 170 30 130 C30 90 65 60 110 65 C135 30 180 15 225 30 C270 15 320 30 345 70 C390 65 430 95 430 140 C430 185 390 220 340 215 C305 245 250 250 205 230 C165 245 125 235 100 200"
      strokeWidth="3.0"
    />
    <path d="M225 30 C240 60 235 95 210 115 C190 130 160 125 150 105 C140 85 155 65 178 65 C195 65 205 78 200 92" strokeWidth="2.4" />
    <path d="M110 65 C125 90 120 125 95 140 C75 152 52 142 50 125 C48 108 62 95 78 98" strokeWidth="2.2" />
    <path d="M345 70 C360 95 355 130 330 145 C310 158 285 148 280 130 C275 112 290 98 308 100" strokeWidth="2.2" />
    <path d="M80 170 C130 160 180 175 220 195 C260 175 310 165 360 180" strokeWidth="1.8" />
    <path d="M150 215 C190 205 230 210 270 230" strokeWidth="1.5" strokeDasharray="40 6" />
  </svg>
);

/**
 * 9. Cascading Horizontal Cloud Stream (长卷流云)
 * Wide, ethereal horizontal rolling cloud scroll for broad background coverage.
 */
export const XiangyunCascade: React.FC<CloudProps> = ({ className = '', id = 'xy-cascade' }) => (
  <svg
    viewBox="0 0 600 210"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${id}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
        <stop offset="50%" stopColor="currentColor" stopOpacity="0.09" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
      </linearGradient>
    </defs>
    <path
      d="M80 140 C40 140 15 115 15 80 C15 45 48 20 85 25 C120 5 170 10 195 40 C235 15 290 20 320 55 C360 25 420 30 455 70 C495 50 545 65 570 100 C590 125 585 155 555 170 C510 190 450 175 400 155 C340 180 270 185 210 160 C160 180 110 175 80 140 Z"
      fill={`url(#${id}-grad)`}
      stroke="none"
    />
    <path
      d="M15 80 C15 45 48 20 85 25 C120 5 170 10 195 40 C235 15 290 20 320 55 C360 25 420 30 455 70 C495 50 545 65 570 100 C590 125 585 155 555 170"
      strokeWidth="2.8"
    />
    <path d="M85 25 C100 45 95 75 75 90 C58 100 40 92 38 80 C36 68 48 58 60 60" strokeWidth="2.0" />
    <path d="M195 40 C210 65 200 95 175 110 C155 122 135 115 130 100 C125 85 140 72 155 75" strokeWidth="2.2" />
    <path d="M320 55 C335 80 325 115 295 130 C275 142 250 132 245 115 C240 98 258 85 275 88" strokeWidth="2.2" />
    <path d="M455 70 C470 95 460 130 430 145 C410 155 388 145 385 130" strokeWidth="2.0" />
    <path d="M20 125 C60 135 110 150 160 145 C220 140 280 155 340 170 C400 185 470 185 530 165 C565 150 585 125 595 105" strokeWidth="1.8" />
    <path d="M90 170 C140 185 200 195 260 190 C320 185 380 195 440 205" strokeWidth="1.4" strokeDasharray="60 8" />
  </svg>
);
