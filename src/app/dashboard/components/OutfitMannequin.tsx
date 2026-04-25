'use client'

import React from 'react'

// ─── Color mapping (descriptive name → hex) ───
const COLOR_MAP: Record<string, string> = {
    'black': '#1a1a1a',
    'white': '#f5f5f5',
    'red': '#c0392b',
    'blue': '#2980b9',
    'navy': '#1b2a4a',
    'navy blue': '#1b2a4a',
    'dark blue': '#1b3a5c',
    'light blue': '#7fb3d8',
    'sky blue': '#87ceeb',
    'green': '#27ae60',
    'dark green': '#1e6e3e',
    'olive': '#6b8e23',
    'khaki': '#c3b091',
    'beige': '#d4b896',
    'tan': '#d2b48c',
    'brown': '#6d4c2e',
    'dark brown': '#3e2723',
    'light brown': '#a0764a',
    'grey': '#7f8c8d',
    'gray': '#7f8c8d',
    'charcoal': '#36454f',
    'charcoal grey': '#36454f',
    'charcoal gray': '#36454f',
    'dark grey': '#4a4a4a',
    'dark gray': '#4a4a4a',
    'light grey': '#b0b0b0',
    'light gray': '#b0b0b0',
    'maroon': '#6b1c2a',
    'burgundy': '#722f37',
    'wine': '#722f37',
    'pink': '#e84393',
    'light pink': '#f5b7c5',
    'yellow': '#f1c40f',
    'mustard': '#d4a017',
    'orange': '#e67e22',
    'purple': '#8e44ad',
    'lavender': '#b39ddb',
    'teal': '#008080',
    'cream': '#fffdd0',
    'off-white': '#f0ead6',
    'ivory': '#fffff0',
    'coral': '#ff7f50',
    'salmon': '#fa8072',
    'gold': '#c9a94e',
    'silver': '#c0c0c0',
    'denim': '#4a6fa5',
    'indigo': '#3f51b5',
    'rust': '#b7410e',
    'peach': '#ffdab9',
    'mint': '#98ff98',
    'turquoise': '#40e0d0',
    'camel': '#c19a6b',
    'taupe': '#8b7d6b',
}

function resolveColor(colorName?: string): string {
    if (!colorName) return '#c0c0c0'
    const lower = colorName.toLowerCase().trim()
    if (COLOR_MAP[lower]) return COLOR_MAP[lower]
    if (lower.startsWith('#')) return lower
    for (const [key, value] of Object.entries(COLOR_MAP)) {
        if (lower.includes(key) || key.includes(lower)) return value
    }
    return '#c0c0c0'
}

function darken(hex: string, amount: number = 0.15): string {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    const nr = Math.max(0, Math.floor(r * (1 - amount)))
    const ng = Math.max(0, Math.floor(g * (1 - amount)))
    const nb = Math.max(0, Math.floor(b * (1 - amount)))
    return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`
}

const SKIN = '#d4a574'
const SKIN_SHADOW = '#c49464'
const HAIR_DARK = '#1a0e08'

interface OutfitMannequinProps {
    topColor?: string
    bottomColor?: string
    shoesColor?: string
    gender?: string
    size?: 'small' | 'large'
}

// ─── Female Fashion Illustration ───
function FemaleFigure({ topHex, bottomHex, shoesHex }: { topHex: string; bottomHex: string; shoesHex: string }) {
    const topShadow = darken(topHex)
    const bottomShadow = darken(bottomHex)
    const shoesShadow = darken(shoesHex)

    return (
        <svg viewBox="0 0 280 600" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
                <linearGradient id="skinGradF" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={SKIN} />
                    <stop offset="100%" stopColor={SKIN_SHADOW} />
                </linearGradient>
                <linearGradient id="hairGradF" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2c1810" />
                    <stop offset="100%" stopColor={HAIR_DARK} />
                </linearGradient>
            </defs>

            {/* ── Hair back (long flowing) ── */}
            <path d="M105 55 C95 55, 80 65, 78 80 C75 100, 72 130, 78 160 C80 170, 85 175, 90 172 C86 150, 84 120, 86 90 C88 75, 95 65, 105 60 Z" fill="url(#hairGradF)" />
            <path d="M175 55 C185 55, 200 65, 202 80 C205 100, 208 130, 202 160 C200 170, 195 175, 190 172 C194 150, 196 120, 194 90 C192 75, 185 65, 175 60 Z" fill="url(#hairGradF)" />

            {/* ── Head ── */}
            <ellipse cx="140" cy="52" rx="30" ry="36" fill="url(#skinGradF)" />
            {/* Chin */}
            <path d="M115 60 Q120 88, 140 92 Q160 88, 165 60" fill="url(#skinGradF)" />

            {/* ── Face details ── */}
            {/* Eyes */}
            <ellipse cx="128" cy="48" rx="5" ry="3" fill="white" />
            <ellipse cx="152" cy="48" rx="5" ry="3" fill="white" />
            <ellipse cx="129" cy="48" rx="3" ry="2.5" fill="#2c1810" />
            <ellipse cx="153" cy="48" rx="3" ry="2.5" fill="#2c1810" />
            <ellipse cx="130" cy="47.5" rx="1" ry="1" fill="white" />
            <ellipse cx="154" cy="47.5" rx="1" ry="1" fill="white" />
            {/* Eyelashes */}
            <path d="M122 46 Q125 44, 128 45" stroke="#1a0e08" strokeWidth="1.5" fill="none" />
            <path d="M134 45 Q131 44, 128 46" stroke="#1a0e08" strokeWidth="1" fill="none" />
            <path d="M146 46 Q149 44, 152 45" stroke="#1a0e08" strokeWidth="1.5" fill="none" />
            <path d="M158 45 Q155 44, 152 46" stroke="#1a0e08" strokeWidth="1" fill="none" />
            {/* Eyebrows */}
            <path d="M121 40 Q128 36, 135 39" stroke="#2c1810" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M145 39 Q152 36, 159 40" stroke="#2c1810" strokeWidth="2" fill="none" strokeLinecap="round" />
            {/* Nose */}
            <path d="M138 56 Q140 62, 142 56" stroke={SKIN_SHADOW} strokeWidth="1.2" fill="none" />
            {/* Lips */}
            <path d="M132 68 Q136 64, 140 66 Q144 64, 148 68" fill="#c47a7a" />
            <path d="M132 68 Q140 73, 148 68" fill="#b06868" />
            {/* Blush */}
            <ellipse cx="120" cy="60" rx="6" ry="3" fill="#e8a090" opacity="0.3" />
            <ellipse cx="160" cy="60" rx="6" ry="3" fill="#e8a090" opacity="0.3" />

            {/* ── Hair front (styled/bangs) ── */}
            <path d="M108 30 C108 12, 172 12, 172 30 C172 22, 165 16, 140 18 C115 16, 108 22, 108 30 Z" fill="url(#hairGradF)" />
            <path d="M108 30 C108 36, 110 42, 112 46 C114 40, 118 34, 122 30 C126 26, 132 24, 138 25 C132 22, 118 22, 110 28 Z" fill="url(#hairGradF)" />
            <path d="M172 30 C172 36, 170 42, 168 46 C166 40, 162 34, 158 30 C154 26, 148 24, 142 25 C148 22, 162 22, 170 28 Z" fill="url(#hairGradF)" />
            {/* Volume on top */}
            <path d="M115 22 C120 8, 160 8, 165 22 C160 16, 148 12, 140 13 C132 12, 120 16, 115 22 Z" fill="url(#hairGradF)" />

            {/* ── Neck ── */}
            <path d="M132 88 L132 108 Q132 112, 136 112 L144 112 Q148 112, 148 108 L148 88" fill="url(#skinGradF)" />

            {/* ── Shoulders / Top ── */}
            <path d="
        M100 120
        C100 114, 116 108, 140 108
        C164 108, 180 114, 180 120
        L186 140
        L188 165
        C188 172, 182 200, 180 210
        L172 240
        L108 240
        L100 210
        C98 200, 92 172, 92 165
        L94 140
        Z
      " fill={topHex} />
            {/* Top shadow/fold left */}
            <path d="M108 130 Q114 145, 110 175 Q108 190, 112 215" stroke={topShadow} strokeWidth="1.5" fill="none" opacity="0.5" />
            {/* Top shadow/fold right */}
            <path d="M172 130 Q166 145, 170 175 Q172 190, 168 215" stroke={topShadow} strokeWidth="1.5" fill="none" opacity="0.5" />
            {/* Center fold */}
            <path d="M140 120 L140 235" stroke={topShadow} strokeWidth="0.8" fill="none" opacity="0.3" />
            {/* Neckline — scoop/V-neck */}
            <path d="M122 112 Q130 108, 140 125 Q150 108, 158 112" fill="url(#skinGradF)" />
            {/* Collar bone hint */}
            <path d="M118 116 Q130 120, 140 118" stroke={SKIN_SHADOW} strokeWidth="0.8" fill="none" opacity="0.4" />
            <path d="M162 116 Q150 120, 140 118" stroke={SKIN_SHADOW} strokeWidth="0.8" fill="none" opacity="0.4" />

            {/* ── Left arm (resting at side) ── */}
            <path d="M94 122 C80 128, 68 150, 62 180 C58 200, 56 225, 58 245 C59 255, 62 260, 62 262" stroke="url(#skinGradF)" strokeWidth="14" fill="none" strokeLinecap="round" />
            {/* Left sleeve */}
            <path d="M96 122 C84 128, 76 142, 72 155" stroke={topHex} strokeWidth="16" fill="none" strokeLinecap="round" />
            <path d="M96 122 C84 128, 76 142, 72 155" stroke={topShadow} strokeWidth="16" fill="none" strokeLinecap="round" opacity="0.15" />
            {/* Left hand */}
            <path d="M58 258 Q56 268, 60 272 Q64 274, 66 270 L66 264 Q64 260, 60 258 Z" fill={SKIN} />

            {/* ── Right arm (hand on hip — fashion pose) ── */}
            <path d="M186 122 C196 128, 204 140, 206 155 C208 165, 204 185, 192 210 C186 222, 178 232, 175 236" stroke="url(#skinGradF)" strokeWidth="14" fill="none" strokeLinecap="round" />
            {/* Right sleeve */}
            <path d="M184 122 C194 128, 200 140, 202 152" stroke={topHex} strokeWidth="16" fill="none" strokeLinecap="round" />
            <path d="M184 122 C194 128, 200 140, 202 152" stroke={topShadow} strokeWidth="16" fill="none" strokeLinecap="round" opacity="0.15" />
            {/* Right hand (on hip) */}
            <path d="M172 232 Q170 240, 174 244 Q178 244, 180 240 L178 234 Q176 230, 172 232 Z" fill={SKIN} />

            {/* ── Waist definition ── */}
            <path d="M108 238 Q140 244, 172 238" stroke="rgba(0,0,0,0.12)" strokeWidth="2" fill="none" />

            {/* ── Bottom / Pants ── */}
            {/* Left leg */}
            <path d="
        M108 240
        L105 300
        L102 360
        C100 380, 98 430, 96 460
        L96 510
        L118 510
        L120 460
        C120 430, 122 380, 124 360
        L130 300
        L136 240
        Z
      " fill={bottomHex} />
            {/* Right leg */}
            <path d="
        M144 240
        L150 300
        L156 360
        C158 380, 158 430, 160 460
        L162 510
        L184 510
        C184 460, 182 430, 180 400
        L178 360
        L175 300
        L172 240
        Z
      " fill={bottomHex} />
            {/* Crotch area fill */}
            <path d="M136 240 L134 290 L140 310 L146 290 L144 240 Z" fill={bottomHex} />
            {/* Pants shadow folds */}
            <path d="M110 270 Q112 310, 108 360 Q106 400, 104 450" stroke={bottomShadow} strokeWidth="1.5" fill="none" opacity="0.4" />
            <path d="M170 270 Q168 310, 170 360 Q172 400, 174 450" stroke={bottomShadow} strokeWidth="1.5" fill="none" opacity="0.4" />
            <path d="M124 270 Q126 300, 124 340" stroke={bottomShadow} strokeWidth="1" fill="none" opacity="0.25" />
            <path d="M156 270 Q154 300, 156 340" stroke={bottomShadow} strokeWidth="1" fill="none" opacity="0.25" />
            {/* Knee highlights */}
            <path d="M106 400 Q110 395, 114 400" stroke="rgba(255,255,255,0.1)" strokeWidth="2" fill="none" />
            <path d="M166 400 Q170 395, 174 400" stroke="rgba(255,255,255,0.1)" strokeWidth="2" fill="none" />

            {/* ── Shoes (heeled) ── */}
            {/* Left shoe */}
            <path d="M92 508 L118 508 L120 514 Q120 524, 114 528 L84 528 Q78 528, 78 522 L80 514 Z" fill={shoesHex} />
            {/* Left heel */}
            <path d="M82 526 L86 526 L88 550 L82 550 Z" fill={shoesShadow} />
            <path d="M82 548 L92 548 L92 552 L82 552 Z" fill={shoesShadow} rx="1" />
            {/* Right shoe */}
            <path d="M158 508 L184 508 L186 514 Q186 524, 180 528 L150 528 Q144 528, 144 522 L146 514 Z" fill={shoesHex} />
            {/* Right heel */}
            <path d="M148 526 L152 526 L154 550 L148 550 Z" fill={shoesShadow} />
            <path d="M148 548 L158 548 L158 552 L148 552 Z" fill={shoesShadow} rx="1" />
            {/* Shoe shine */}
            <path d="M88 516 Q100 513, 112 516" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" fill="none" />
            <path d="M154 516 Q166 513, 178 516" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" fill="none" />
        </svg>
    )
}

// ─── Male Fashion Illustration ───
function MaleFigure({ topHex, bottomHex, shoesHex }: { topHex: string; bottomHex: string; shoesHex: string }) {
    const topShadow = darken(topHex)
    const bottomShadow = darken(bottomHex)
    const shoesShadow = darken(shoesHex)

    return (
        <svg viewBox="0 0 280 580" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
                <linearGradient id="skinGradM" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={SKIN} />
                    <stop offset="100%" stopColor={SKIN_SHADOW} />
                </linearGradient>
            </defs>

            {/* ── Hair ── */}
            <path d="M112 28 C112 10, 168 10, 168 28 L168 38 C165 30, 155 24, 140 24 C125 24, 115 30, 112 38 Z" fill={HAIR_DARK} />

            {/* ── Head ── */}
            <ellipse cx="140" cy="44" rx="28" ry="32" fill="url(#skinGradM)" />
            {/* Strong jawline */}
            <path d="M114 50 Q118 76, 140 82 Q162 76, 166 50" fill="url(#skinGradM)" />

            {/* ── Face details ── */}
            {/* Eyes */}
            <ellipse cx="128" cy="42" rx="4.5" ry="2.5" fill="white" />
            <ellipse cx="152" cy="42" rx="4.5" ry="2.5" fill="white" />
            <ellipse cx="129" cy="42" rx="2.8" ry="2.2" fill="#2c1810" />
            <ellipse cx="153" cy="42" rx="2.8" ry="2.2" fill="#2c1810" />
            <ellipse cx="130" cy="41.5" rx="1" ry="1" fill="white" />
            <ellipse cx="154" cy="41.5" rx="1" ry="1" fill="white" />
            {/* Eyebrows (thicker for male) */}
            <path d="M120 35 Q128 31, 136 34" stroke="#2c1810" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M144 34 Q152 31, 160 35" stroke="#2c1810" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            {/* Nose */}
            <path d="M137 50 Q140 58, 143 50" stroke={SKIN_SHADOW} strokeWidth="1.5" fill="none" />
            {/* Lips */}
            <path d="M133 64 Q137 61, 140 62 Q143 61, 147 64" fill="#b87070" />
            <path d="M133 64 Q140 67, 147 64" fill="#a06060" />

            {/* ── Neck (thicker for male) ── */}
            <path d="M129 78 L129 102 Q129 106, 133 106 L147 106 Q151 106, 151 102 L151 78" fill="url(#skinGradM)" />

            {/* ── Top / Shirt (broader shoulders) ── */}
            <path d="
        M86 116
        C86 110, 108 102, 140 102
        C172 102, 194 110, 194 116
        L200 140
        L202 170
        C202 178, 196 210, 194 220
        L186 246
        L94 246
        L86 220
        C84 210, 78 178, 78 170
        L80 140
        Z
      " fill={topHex} />
            {/* Collar */}
            <path d="M126 106 Q132 104, 140 110 Q148 104, 154 106" stroke={topShadow} strokeWidth="2" fill="none" opacity="0.5" />
            {/* Shadow folds */}
            <path d="M104 135 Q110 155, 106 185 Q104 200, 108 230" stroke={topShadow} strokeWidth="1.5" fill="none" opacity="0.4" />
            <path d="M176 135 Q170 155, 174 185 Q176 200, 172 230" stroke={topShadow} strokeWidth="1.5" fill="none" opacity="0.4" />
            <path d="M140 115 L140 240" stroke={topShadow} strokeWidth="0.8" fill="none" opacity="0.2" />

            {/* ── Left arm ── */}
            <path d="M80 118 C64 126, 52 150, 46 185 C42 210, 40 235, 42 258" stroke="url(#skinGradM)" strokeWidth="16" fill="none" strokeLinecap="round" />
            {/* Left sleeve */}
            <path d="M82 118 C68 126, 60 142, 54 160" stroke={topHex} strokeWidth="20" fill="none" strokeLinecap="round" />
            <path d="M82 118 C68 126, 60 142, 54 160" stroke={topShadow} strokeWidth="20" fill="none" strokeLinecap="round" opacity="0.15" />
            {/* Left hand */}
            <path d="M42 254 Q38 268, 42 274 Q48 278, 50 272 L50 262 Q48 256, 44 254 Z" fill={SKIN} />

            {/* ── Right arm ── */}
            <path d="M200 118 C216 126, 228 150, 234 185 C238 210, 240 235, 238 258" stroke="url(#skinGradM)" strokeWidth="16" fill="none" strokeLinecap="round" />
            {/* Right sleeve */}
            <path d="M198 118 C212 126, 220 142, 226 160" stroke={topHex} strokeWidth="20" fill="none" strokeLinecap="round" />
            <path d="M198 118 C212 126, 220 142, 226 160" stroke={topShadow} strokeWidth="20" fill="none" strokeLinecap="round" opacity="0.15" />
            {/* Right hand */}
            <path d="M238 254 Q242 268, 238 274 Q232 278, 230 272 L230 262 Q232 256, 236 254 Z" fill={SKIN} />

            {/* ── Belt ── */}
            <rect x="94" y="242" width="92" height="7" rx="2" fill="rgba(0,0,0,0.15)" />
            <rect x="134" y="241" width="12" height="9" rx="2" fill="rgba(0,0,0,0.22)" />

            {/* ── Bottom / Pants ── */}
            {/* Left leg */}
            <path d="
        M94 248
        L90 310
        L86 380
        C84 400, 82 440, 80 470
        L78 500
        L106 500
        L108 470
        C108 440, 110 400, 112 380
        L118 310
        L128 248
        Z
      " fill={bottomHex} />
            {/* Right leg */}
            <path d="
        M152 248
        L162 310
        L168 380
        C170 400, 170 440, 172 470
        L174 500
        L202 500
        C202 470, 200 440, 198 410
        L196 380
        L190 310
        L186 248
        Z
      " fill={bottomHex} />
            {/* Crotch fill */}
            <path d="M128 248 L126 300 L140 320 L154 300 L152 248 Z" fill={bottomHex} />
            {/* Pants folds */}
            <path d="M94 280 Q96 330, 92 380 Q90 420, 88 460" stroke={bottomShadow} strokeWidth="1.5" fill="none" opacity="0.35" />
            <path d="M186 280 Q184 330, 186 380 Q188 420, 190 460" stroke={bottomShadow} strokeWidth="1.5" fill="none" opacity="0.35" />
            <path d="M112 280 Q114 320, 112 360" stroke={bottomShadow} strokeWidth="1" fill="none" opacity="0.2" />
            <path d="M168 280 Q166 320, 168 360" stroke={bottomShadow} strokeWidth="1" fill="none" opacity="0.2" />

            {/* ── Shoes (flat/oxford) ── */}
            {/* Left shoe */}
            <path d="M74 498 L106 498 L110 504 Q110 516, 104 520 L66 520 Q58 520, 58 514 L62 504 Z" fill={shoesHex} />
            {/* Sole */}
            <path d="M60 518 L106 518 L108 524 L58 524 Z" fill={shoesShadow} rx="2" />
            {/* Right shoe */}
            <path d="M170 498 L202 498 L206 504 Q206 516, 200 520 L162 520 Q154 520, 154 514 L158 504 Z" fill={shoesHex} />
            {/* Sole */}
            <path d="M156 518 L202 518 L204 524 L154 524 Z" fill={shoesShadow} rx="2" />
            {/* Shoe detail */}
            <path d="M68 506 Q84 503, 100 506" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" fill="none" />
            <path d="M164 506 Q180 503, 196 506" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" fill="none" />
            {/* Lace detail */}
            <path d="M82 504 L88 500 L94 504" stroke={shoesShadow} strokeWidth="0.8" fill="none" />
            <path d="M178 504 L184 500 L190 504" stroke={shoesShadow} strokeWidth="0.8" fill="none" />
        </svg>
    )
}

export default function OutfitMannequin({
    topColor,
    bottomColor,
    shoesColor,
    gender = '',
    size = 'large',
    avatarPreset = 'Average'
}: OutfitMannequinProps & { avatarPreset?: string }) {
    const topHex = resolveColor(topColor)
    const bottomHex = resolveColor(bottomColor)
    const shoesHex = resolveColor(shoesColor)
    const isFemale = gender.toLowerCase() === 'female'

    const containerClass = size === 'large'
        ? 'w-full max-w-[260px] mx-auto'
        : 'w-full max-w-[160px] mx-auto'

    // Simple scale transform to simulate body types
    let transformStyle = "scale(1)"
    switch (avatarPreset) {
        case 'Slim': transformStyle = "scaleX(0.92) scaleY(1.02)"; break;
        case 'Athletic': transformStyle = "scaleX(1.05) scaleY(1)"; break;
        case 'Curvy': transformStyle = "scaleX(1.1) scaleY(0.98)"; break;
        case 'Plus': transformStyle = "scaleX(1.15) scaleY(0.95)"; break;
    }

    return (
        <div className={`${containerClass} bg-gradient-to-b from-[#f8f6f3] to-[#ece8e3] rounded-2xl p-5 border border-[#e8e4df] overflow-hidden`}>
            <div style={{ transform: transformStyle, transformOrigin: 'center bottom', transition: 'transform 0.3s ease' }} className="w-full h-full">
                {isFemale ? (
                    <FemaleFigure topHex={topHex} bottomHex={bottomHex} shoesHex={shoesHex} />
                ) : (
                    <MaleFigure topHex={topHex} bottomHex={bottomHex} shoesHex={shoesHex} />
                )}
            </div>
        </div>
    )
}
