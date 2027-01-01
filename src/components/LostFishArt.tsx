/* SVG Lost Zone 10-16 dari file kiriman Andrian
   7_Rare_Fish_Ultra-Detailed_SVG_Showcase_33_5wh6.html
   (viewBox asli 0 0 300 300), diskalakan 0,4 ke bingkai
   ikon 120x120 di FishShape. Path, gradasi, dan warna
   persis file; hanya atribut SVG diubah ke JSX dan ID
   gradasi/filter diberi awalan `p` unik per render supaya
   tidak bentrok saat beberapa ikan tampil di layar yang
   sama. */

/* Zone 10 • Obsidian Lake: Obsidian Leviathan */
export function ObsidianLeviathanArt({ p }: { p: string }) {
  return (
    <g transform="scale(0.4)">
      <defs>
        <linearGradient id={`${p}obs_bodyGrad`} x1="18%" y1="12%" x2="82%" y2="88%">
          <stop offset="0%" stopColor="#3f3133"/>
          <stop offset="38%" stopColor="#271e20"/>
          <stop offset="78%" stopColor="#1a1214"/>
          <stop offset="100%" stopColor="#110b0c"/>
        </linearGradient>
        <linearGradient id={`${p}obs_bellyGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7c2d12"/>
          <stop offset="50%" stopColor="#451a03"/>
          <stop offset="100%" stopColor="#1c1113"/>
        </linearGradient>
        <linearGradient id={`${p}obs_finGrad`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7c2d12"/>
          <stop offset="36%" stopColor="#c2410c"/>
          <stop offset="72%" stopColor="#f97316"/>
          <stop offset="100%" stopColor="#fde047"/>
        </linearGradient>
        <radialGradient id={`${p}obs_eyeGrad`} cx="42%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#fef9c3"/>
          <stop offset="40%" stopColor="#facc15"/>
          <stop offset="78%" stopColor="#ea580c"/>
          <stop offset="100%" stopColor="#7c2d12"/>
        </radialGradient>
        <linearGradient id={`${p}obs_throatGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f97316"/>
          <stop offset="55%" stopColor="#9a3412"/>
          <stop offset="100%" stopColor="#450a0a"/>
        </linearGradient>
        <filter id={`${p}obs_glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="3.2" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Back dorsal fin webbing (molten orange-red) */}
      <path d="M98 106 C104 72 114 54 120 44 C128 62 138 74 148 80 C158 56 170 36 178 26 C182 50 186 70 192 84 C206 66 218 56 226 50 C224 72 220 94 212 112 Z"
            fill={`url(#${p}obs_finGrad)`} stroke="#1a1012" strokeWidth="5" strokeLinejoin="round"/>
      {/* Dorsal fin spine ridges */}
      <path d="M104 102 C108 76 116 58 120 46 C122 68 124 88 126 102 Z" fill="#2b2123" stroke="#1a1012" strokeWidth="3.2" strokeLinejoin="round"/>
      <path d="M150 96 C158 68 170 44 178 28 C178 58 176 80 174 98 Z" fill="#2b2123" stroke="#1a1012" strokeWidth="3.2" strokeLinejoin="round"/>
      <path d="M192 104 C204 82 216 64 224 52 C216 78 210 96 204 108 Z" fill="#2b2123" stroke="#1a1012" strokeWidth="3.2" strokeLinejoin="round"/>

      {/* Lower far pelvic & anal fiery fins */}
      <path d="M88 178 C78 198 72 212 76 222 C92 214 104 202 112 182 Z" fill={`url(#${p}obs_finGrad)`} stroke="#1a1012" strokeWidth="4.2" strokeLinejoin="round"/>
      <path d="M210 172 C226 190 238 202 246 208 C242 190 236 172 226 160 Z" fill={`url(#${p}obs_finGrad)`} stroke="#1a1012" strokeWidth="4.2" strokeLinejoin="round"/>

      {/* Sweeping fiery forked tail fin */}
      <path d="M190 222 C164 236 144 246 130 248 C142 232 146 222 146 210 C158 222 170 226 184 220 Z"
            fill={`url(#${p}obs_finGrad)`} stroke="#1a1012" strokeWidth="4.5" strokeLinejoin="round"/>
      <path d="M196 226 C186 248 178 266 170 280 C196 266 220 248 232 222 L208 212 Z"
            fill={`url(#${p}obs_finGrad)`} stroke="#1a1012" strokeWidth="4.5" strokeLinejoin="round"/>
      <path d="M180 264 C194 248 206 234 214 220" fill="none" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" opacity="0.85"/>

      {/* Main dynamically curved C-shape volcanic armored body */}
      <path d="M30 156 C24 122 52 92 104 82 C172 68 236 102 246 154 C256 202 224 236 186 238 C176 222 200 200 192 178 C182 150 144 148 118 168 C94 188 46 190 30 156 Z"
            fill={`url(#${p}obs_bodyGrad)`} stroke="#1a1012" strokeWidth="6" strokeLinejoin="round"/>

      {/* Molten underbelly warmth */}
      <path d="M54 176 C84 184 114 172 134 156 C158 138 188 144 198 168 C190 158 166 152 142 164 C118 178 86 190 54 176 Z"
            fill={`url(#${p}obs_bellyGrad)`} opacity="0.85"/>

      {/* Roaring open jaw with fiery throat */}
      <path d="M32 154 C48 168 68 178 96 170 C106 164 102 152 88 150 C68 148 48 148 32 154 Z"
            fill={`url(#${p}obs_throatGrad)`} stroke="#1a1012" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M38 156 C56 168 74 170 94 162" fill="none" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" filter={`url(#${p}obs_glow)`}/>
      {/* Sharp volcanic fangs */}
      <path d="M44 152 L49 162 L55 151 Z" fill="#fef3c7" stroke="#1a1012" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M62 150 L66 160 L72 149 Z" fill="#fef3c7" stroke="#1a1012" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M52 171 L56 163 L62 172 Z" fill="#fef3c7" stroke="#1a1012" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M74 170 L78 162 L84 169 Z" fill="#fef3c7" stroke="#1a1012" strokeWidth="2" strokeLinejoin="round"/>

      {/* Glowing magma crack veins separating polygonal volcanic armor plates */}
      <g fill="none" stroke="#ff5e14" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${p}obs_glow)`}>
        <path d="M84 108 L108 102 L124 124 L104 148 L78 138 Z"/>
        <path d="M124 124 L152 112 L170 130 L148 152 L124 146"/>
        <path d="M152 112 L176 92 L204 106 L192 132 L170 130"/>
        <path d="M192 132 L222 126 L236 154 L212 174 L188 160"/>
        <path d="M212 174 L228 202 L202 224"/>
        <path d="M62 122 L80 112 M108 102 L116 82 M176 92 L184 78 M204 106 L224 100"/>
        <path d="M44 134 L58 140 M78 138 L70 152"/>
      </g>
      {/* Hot bright yellow magma core cracks */}
      <g fill="none" stroke="#fef08a" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M84 108 L108 102 L124 124 L104 148"/>
        <path d="M124 124 L152 112 L170 130 L148 152"/>
        <path d="M152 112 L176 92 L204 106 L192 132"/>
        <path d="M192 132 L222 126 L236 154 L212 174"/>
        <path d="M212 174 L228 202 L202 224"/>
        <path d="M62 122 L80 112 M108 102 L116 82"/>
      </g>

      {/* Armored pectoral fin foreground with fiery webbing */}
      <path d="M110 158 C128 160 144 166 154 176 C146 186 134 190 118 186 C112 176 110 166 110 158 Z"
            fill={`url(#${p}obs_finGrad)`} stroke="#1a1012" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M116 168 L142 176 M116 176 L136 184" stroke="#1a1012" strokeWidth="2.4" strokeLinecap="round"/>

      {/* Specular rocky brow ridges & horns */}
      <path d="M58 110 L52 84 L74 100 L88 76 L98 100" fill="#2e2426" stroke="#1a1012" strokeWidth="4.2" strokeLinejoin="round"/>
      <path d="M58 104 L58 92 M88 94 L88 84" stroke="#574548" strokeWidth="2.2" strokeLinecap="round" opacity="0.7"/>

      {/* Fierce glowing amber eye with bright yellow core */}
      <path d="M62 128 C72 118 86 120 96 132 C86 144 70 144 62 136 Z" fill="#1a1012"/>
      <ellipse cx="78" cy="132" rx="10.5" ry="8.5" fill={`url(#${p}obs_eyeGrad)`} filter={`url(#${p}obs_glow)`}/>
      <ellipse cx="80" cy="132" rx="2.4" ry="5.8" fill="#450a0a"/>
      <circle cx="75" cy="129" r="2.2" fill="#ffffff"/>

      {/* Nostril & cheek plate highlight */}
      <path d="M40 132 C44 128 48 130 48 134" fill="none" stroke="#1a1012" strokeWidth="3" strokeLinecap="round"/>

      {/* Floating volcanic ember sparks */}
      <circle cx="42" cy="84" r="3.4" fill="#fb923c" filter={`url(#${p}obs_glow)`}/>
      <circle cx="242" cy="94" r="4" fill="#fde047" filter={`url(#${p}obs_glow)`}/>
      <circle cx="258" cy="196" r="2.8" fill="#f97316"/>
      <circle cx="118" cy="242" r="2.4" fill="#fde047" opacity="0.85"/>

    </g>
  );
}

/* Zone 11 • Cloud Sea: Aether Manta */
export function AetherMantaArt({ p }: { p: string }) {
  return (
    <g transform="scale(0.4)">
      <defs>
        <linearGradient id={`${p}aet_bodyGrad`} x1="12%" y1="88%" x2="88%" y2="12%">
          <stop offset="0%" stopColor="#f0f9ff"/>
          <stop offset="44%" stopColor="#bae6fd"/>
          <stop offset="82%" stopColor="#7dd3fc"/>
          <stop offset="100%" stopColor="#38bdf8"/>
        </linearGradient>
        <linearGradient id={`${p}aet_cloudGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff"/>
          <stop offset="65%" stopColor="#e0f2fe"/>
          <stop offset="100%" stopColor="#bae6fd"/>
        </linearGradient>
        <filter id={`${p}aet_glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.6" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Floating miniature sky clouds */}
      <path d="M158 250 C150 250 148 242 154 238 C152 228 164 222 172 228 C178 220 192 224 190 234 C198 236 196 250 186 250 Z"
            fill={`url(#${p}aet_cloudGrad)`} stroke="#60a5fa" strokeWidth="2.6" strokeLinejoin="round" opacity="0.92"/>
      <path d="M46 144 C40 144 38 138 42 134 C42 126 52 122 58 128 C64 122 74 126 72 134 C78 136 76 144 68 144 Z"
            fill={`url(#${p}aet_cloudGrad)`} stroke="#7dd3fc" strokeWidth="2.4" strokeLinejoin="round" opacity="0.88"/>
      <path d="M196 86 C192 86 190 80 194 78 C194 72 202 68 206 72 C210 68 218 72 216 78 C220 80 218 86 212 86 Z"
            fill={`url(#${p}aet_cloudGrad)`} stroke="#7dd3fc" strokeWidth="2.2" strokeLinejoin="round" opacity="0.8"/>

      {/* Graceful long tail wrapped in translucent curling cloud ribbon */}
      <path d="M174 122 C202 92 232 58 252 38 C230 48 200 74 178 104"
            fill="#bae6fd" stroke="#1e3a5f" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M188 92 C208 98 226 82 216 68 C232 64 240 80 226 98 C212 112 192 108 184 98 Z"
            fill={`url(#${p}aet_cloudGrad)`} stroke="#38bdf8" strokeWidth="3" strokeLinejoin="round" opacity="0.92"/>
      <path d="M214 64 C228 56 242 44 246 36" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.85"/>

      {/* Wide sweeping manta ray wing-like pectoral fins */}
      <path d="M52 186 C60 144 84 94 108 66 C118 102 146 120 178 122 C216 126 250 144 266 168 C230 184 188 202 154 228 C132 246 98 254 70 246 C52 240 46 214 52 186 Z"
            fill={`url(#${p}aet_bodyGrad)`} stroke="#1e3a5f" strokeWidth="5.2" strokeLinejoin="round"/>

      {/* Subtle sky-blue wing depth shadow */}
      <path d="M168 126 C204 130 236 144 254 166 C222 178 192 192 162 214 C178 186 184 156 168 126 Z"
            fill="#7dd3fc" opacity="0.35"/>

      {/* Smooth curled cephalic horn lobes on head */}
      <path d="M58 196 C46 208 42 224 54 230 C64 234 68 218 74 208"
            fill="#f0f9ff" stroke="#1e3a5f" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M92 232 C84 248 88 260 100 260 C110 260 112 244 112 232"
            fill="#e0f2fe" stroke="#1e3a5f" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/>

      {/* Left wing swirling cream-white cloud curls */}
      <path d="M88 118 C100 108 116 116 112 130 C128 126 142 140 130 154 C118 164 98 158 88 148"
            fill={`url(#${p}aet_cloudGrad)`} stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/>
      {/* Right wing swirling cream-white cloud curls */}
      <path d="M188 164 C202 150 222 154 228 168 C242 162 254 172 246 184 C234 198 208 198 192 186"
            fill={`url(#${p}aet_cloudGrad)`} stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/>
      {/* Center dorsal swirl motif */}
      <path d="M132 156 C144 140 166 140 176 154 C182 166 170 178 158 172"
            fill="none" stroke="#ffffff" strokeWidth="6.5" strokeLinecap="round"/>
      <path d="M132 156 C144 140 166 140 176 154 C182 166 170 178 158 172"
            fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round"/>

      {/* Specular top rim highlight */}
      <path d="M68 176 C78 142 96 104 112 80" fill="none" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity="0.65"/>

      {/* Expressive glossy dark navy eyes with shine dots */}
      <circle cx="86" cy="190" r="9.5" fill="#0f2942"/>
      <circle cx="83" cy="186.5" r="3.4" fill="#ffffff"/>
      <circle cx="89" cy="194" r="1.6" fill="#bae6fd"/>

      <circle cx="132" cy="218" r="9.5" fill="#0f2942"/>
      <circle cx="129" cy="214.5" r="3.4" fill="#ffffff"/>
      <circle cx="135" cy="222" r="1.6" fill="#bae6fd"/>

      {/* Cute sky-blue cheek blush */}
      <ellipse cx="76" cy="202" rx="6.5" ry="3.2" fill="#93c5fd" opacity="0.65"/>
      <ellipse cx="144" cy="224" rx="6.5" ry="3.2" fill="#93c5fd" opacity="0.65"/>

      {/* 4-point cyan sparkles */}
      <g fill="#bae6fd" filter={`url(#${p}aet_glow)`}>
        <path d="M156 58 L159 69 L170 72 L159 75 L156 86 L153 75 L142 72 L153 69 Z"/>
        <path d="M254 114 L256 122 L264 124 L256 126 L254 134 L252 126 L244 124 L252 122 Z"/>
        <path d="M218 220 L220 227 L227 229 L220 231 L218 238 L216 231 L209 229 L216 227 Z"/>
        <path d="M60 88 L62 94 L68 96 L62 98 L60 104 L58 98 L52 96 L58 94 Z"/>
      </g>

    </g>
  );
}

/* Zone 12 • Eternal Fog Isles: Mistborn Kraken */
export function MistbornKrakenArt({ p }: { p: string }) {
  return (
    <g transform="scale(0.4)">
      <defs>
        <radialGradient id={`${p}mis_headGrad`} cx="40%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#f1f5f9"/>
          <stop offset="48%" stopColor="#cbd5e1"/>
          <stop offset="82%" stopColor="#94a3b8"/>
          <stop offset="100%" stopColor="#475569"/>
        </radialGradient>
        <linearGradient id={`${p}mis_tentGrad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1"/>
          <stop offset="55%" stopColor="#94a3b8"/>
          <stop offset="100%" stopColor="#475569"/>
        </linearGradient>
        <radialGradient id={`${p}mis_eyeGrad`} cx="50%" cy="44%" r="56%">
          <stop offset="0%" stopColor="#f0f9ff"/>
          <stop offset="52%" stopColor="#a5f3fc"/>
          <stop offset="100%" stopColor="#0284c7"/>
        </radialGradient>
        <linearGradient id={`${p}mis_mistRibbon`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.1"/>
          <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.78"/>
          <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.1"/>
        </linearGradient>
        <filter id={`${p}mis_glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="3.4" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Soft ghostly mist aura behind mantle */}
      <ellipse cx="150" cy="118" rx="82" ry="74" fill="#cbd5e1" opacity="0.18" filter={`url(#${p}mis_glow)`}/>

      {/* Back mist ribbon weaving behind tentacles */}
      <path d="M26 164 C68 134 114 178 150 164 C186 150 232 184 274 150"
            fill="none" stroke={`url(#${p}mis_mistRibbon)`} strokeWidth="14" strokeLinecap="round" filter={`url(#${p}mis_glow)`}/>

      {/* Pair 4: Upper Outer Curling Tentacles (back layer) */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M98 164 C56 154 36 122 58 100 C72 86 88 94 82 110" stroke="#1f2933" strokeWidth="21"/>
        <path d="M98 164 C56 154 36 122 58 100 C72 86 88 94 82 110" stroke={`url(#${p}mis_tentGrad)`} strokeWidth="12"/>

        <path d="M202 164 C244 154 264 122 242 100 C228 86 212 94 218 110" stroke="#1f2933" strokeWidth="21"/>
        <path d="M202 164 C244 154 264 122 242 100 C228 86 212 94 218 110" stroke={`url(#${p}mis_tentGrad)`} strokeWidth="12"/>
      </g>

      {/* Pair 3: Mid-Outer Tentacles */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M106 172 C58 192 38 232 68 250 C90 262 108 242 94 226" stroke="#1f2933" strokeWidth="22"/>
        <path d="M106 172 C58 192 38 232 68 250 C90 262 108 242 94 226" stroke={`url(#${p}mis_tentGrad)`} strokeWidth="12.5"/>

        <path d="M194 172 C242 192 262 232 232 250 C210 262 192 242 206 226" stroke="#1f2933" strokeWidth="22"/>
        <path d="M194 172 C242 192 262 232 232 250 C210 262 192 242 206 226" stroke={`url(#${p}mis_tentGrad)`} strokeWidth="12.5"/>
      </g>

      {/* Pair 2: Inner-Lower Tentacles */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M126 178 C100 214 86 258 118 268 C138 274 146 252 132 240" stroke="#1f2933" strokeWidth="20"/>
        <path d="M126 178 C100 214 86 258 118 268 C138 274 146 252 132 240" stroke={`url(#${p}mis_tentGrad)`} strokeWidth="11.5"/>

        <path d="M174 178 C200 214 214 258 182 268 C162 274 154 252 168 240" stroke="#1f2933" strokeWidth="20"/>
        <path d="M174 178 C200 214 214 258 182 268 C162 274 154 252 168 240" stroke={`url(#${p}mis_tentGrad)`} strokeWidth="11.5"/>
      </g>

      {/* Distinct pale rounded suction cups along undersides */}
      <g fill="#f1f5f9" opacity="0.9">
        <circle cx="66" cy="214" r="3.4"/><circle cx="66" cy="228" r="3"/><circle cx="78" cy="242" r="2.8"/>
        <circle cx="234" cy="214" r="3.4"/><circle cx="234" cy="228" r="3"/><circle cx="222" cy="242" r="2.8"/>
        <circle cx="106" cy="232" r="3"/><circle cx="110" cy="248" r="2.8"/><circle cx="122" cy="258" r="2.4"/>
        <circle cx="194" cy="232" r="3"/><circle cx="190" cy="248" r="2.8"/><circle cx="178" cy="258" r="2.4"/>
        <circle cx="60" cy="134" r="2.6"/><circle cx="240" cy="134" r="2.6"/>
      </g>

      {/* Bulbous smooth rounded mantle head */}
      <path d="M96 122 C90 64 114 36 150 36 C186 36 210 64 204 122 C202 146 196 168 178 178 C160 188 140 188 122 178 C104 168 98 146 96 122 Z"
            fill={`url(#${p}mis_headGrad)`} stroke="#1f2933" strokeWidth="5.6" strokeLinejoin="round"/>

      {/* Soft top-left specular shine highlights */}
      <ellipse cx="128" cy="70" rx="22" ry="12" transform="rotate(-24 128 70)" fill="#ffffff" opacity="0.58"/>
      <circle cx="114" cy="90" r="5" fill="#ffffff" opacity="0.52"/>

      {/* Wispy pale horn-like fog markings above the brow */}
      <g fill="none" stroke="#e0f2fe" strokeWidth="4.5" strokeLinecap="round" opacity="0.82" filter={`url(#${p}mis_glow)`}>
        <path d="M116 116 C106 94 122 82 118 66"/>
        <path d="M184 116 C194 94 178 82 182 66"/>
      </g>

      {/* Intense glowing icy-cyan almond eyes */}
      <path d="M108 130 C122 118 138 122 144 138 C132 152 114 150 108 142 Z" fill="#1f2933"/>
      <ellipse cx="125" cy="136" rx="12" ry="8.5" transform="rotate(14 125 136)" fill={`url(#${p}mis_eyeGrad)`} filter={`url(#${p}mis_glow)`}/>
      <circle cx="122" cy="133" r="2.6" fill="#ffffff"/>

      <path d="M192 130 C178 118 162 122 156 138 C168 152 186 150 192 142 Z" fill="#1f2933"/>
      <ellipse cx="175" cy="136" rx="12" ry="8.5" transform="rotate(-14 175 136)" fill={`url(#${p}mis_eyeGrad)`} filter={`url(#${p}mis_glow)`}/>
      <circle cx="172" cy="133" r="2.6" fill="#ffffff"/>

      {/* Foreground semi-transparent swirling pale-blue mist ribbon */}
      <path d="M32 192 C66 164 106 202 150 186 C194 170 232 212 270 180"
            fill="none" stroke="#e0f2fe" strokeWidth="8" strokeLinecap="round" opacity="0.65" filter={`url(#${p}mis_glow)`}/>
      <path d="M222 154 C244 132 266 136 272 114" fill="none" stroke="#e0f2fe" strokeWidth="5" strokeLinecap="round" opacity="0.58"/>

    </g>
  );
}

/* Zone 13 • Sun Trench: Solaris Megalodon */
export function SolarisMegalodonArt({ p }: { p: string }) {
  return (
    <g transform="scale(0.4)">
      <defs>
        <linearGradient id={`${p}sol_bodyGrad`} x1="20%" y1="15%" x2="55%" y2="92%">
          <stop offset="0%" stopColor="#fde047"/>
          <stop offset="56%" stopColor="#facc15"/>
          <stop offset="100%" stopColor="#fef9c3"/>
        </linearGradient>
        <linearGradient id={`${p}sol_finGrad`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c2410c"/>
          <stop offset="44%" stopColor="#f97316"/>
          <stop offset="82%" stopColor="#fde047"/>
          <stop offset="100%" stopColor="#fef9c3"/>
        </linearGradient>
        <radialGradient id={`${p}sol_eyeGrad`} cx="44%" cy="44%" r="56%">
          <stop offset="0%" stopColor="#fef9c3"/>
          <stop offset="52%" stopColor="#f59e0b"/>
          <stop offset="100%" stopColor="#9a3412"/>
        </radialGradient>
        <filter id={`${p}sol_glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="3" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Blazing flaming dorsal fin */}
      <path d="M126 112 C138 82 158 56 178 46 C170 68 176 86 184 100 C190 88 196 82 196 70 C206 86 204 108 190 118 Z"
            fill={`url(#${p}sol_finGrad)`} stroke="#451a03" strokeWidth="4.5" strokeLinejoin="round" filter={`url(#${p}sol_glow)`}/>
      <path d="M138 106 C148 84 162 68 172 60 C166 80 172 96 178 106 Z" fill="#fef08a" opacity="0.68"/>

      {/* Blazing crescent tail fin */}
      <path d="M222 138 C242 114 256 96 266 86 C256 112 262 132 276 142 C260 148 256 164 268 192 C248 180 232 172 220 166 Z"
            fill={`url(#${p}sol_finGrad)`} stroke="#451a03" strokeWidth="4.5" strokeLinejoin="round" filter={`url(#${p}sol_glow)`}/>
      <path d="M230 144 L252 112 L248 148 L256 174 Z" fill="#fef08a" opacity="0.52"/>

      {/* Pelvic rear fiery fin */}
      <path d="M92 186 C82 204 76 218 74 228 C90 218 104 222 114 214 L120 186 Z"
            fill={`url(#${p}sol_finGrad)`} stroke="#451a03" strokeWidth="4.2" strokeLinejoin="round"/>

      {/* Streamlined golden-yellow apex shark body */}
      <path d="M24 156 C32 128 80 104 146 104 C194 104 224 122 234 144 C238 156 236 166 228 172 C204 184 162 194 116 194 C66 194 34 178 24 156 Z"
            fill={`url(#${p}sol_bodyGrad)`} stroke="#451a03" strokeWidth="5.6" strokeLinejoin="round"/>

      {/* Warm cream underbelly shading */}
      <path d="M36 166 C60 184 114 190 170 184 C198 180 216 172 222 166 C184 176 116 178 36 166 Z"
            fill="#fef9c3" opacity="0.9"/>

      {/* Stylized sun-ray mandala emblem markings across flank */}
      <g fill="none" stroke="#fef08a" strokeWidth="3.2" opacity="0.88">
        <circle cx="172" cy="126" r="15"/>
        <path d="M172 104 V109 M172 143 V148 M150 126 H155 M189 126 H194 M157 111 L161 115 M183 137 L187 141 M187 111 L183 115 M161 137 L157 141"/>
        <circle cx="96" cy="122" r="11" opacity="0.62"/>
        <path d="M96 106 V109 M80 122 H83 M109 122 H112" opacity="0.62"/>
      </g>

      {/* Curved gill slits */}
      <g fill="none" stroke="#78350f" strokeWidth="3.8" strokeLinecap="round">
        <path d="M116 144 C124 156 124 166 116 176"/>
        <path d="M126 144 C134 156 134 166 126 176"/>
        <path d="M136 146 C143 156 143 165 136 174"/>
      </g>

      {/* Blazing foreground pectoral fin */}
      <path d="M142 172 C158 192 174 214 184 230 C186 212 194 206 208 208 C192 190 178 176 168 164 Z"
            fill={`url(#${p}sol_finGrad)`} stroke="#451a03" strokeWidth="4.5" strokeLinejoin="round" filter={`url(#${p}sol_glow)`}/>
      <path d="M154 176 L182 214" stroke="#fef08a" strokeWidth="2.8" strokeLinecap="round" opacity="0.82"/>

      {/* Smirking jaw with neat row of sharp white triangular teeth */}
      <path d="M40 166 C62 168 84 162 100 154 C90 174 66 180 40 166 Z" fill="#451a03" stroke="#451a03" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M48 166 L53 174 L58 166 L64 175 L69 165 L76 173 L81 163 L87 169 L92 160"
            fill="#ffffff" stroke="#451a03" strokeWidth="1.4" strokeLinejoin="round"/>

      {/* Fierce glowing solar-orange eye with angled brow */}
      <ellipse cx="78" cy="142" rx="10" ry="7.5" fill="#451a03"/>
      <circle cx="78" cy="142" r="6.8" fill={`url(#${p}sol_eyeGrad)`} filter={`url(#${p}sol_glow)`}/>
      <circle cx="76" cy="140" r="2.2" fill="#ffffff"/>
      <path d="M64 134 C76 140 84 138 92 132" fill="none" stroke="#451a03" strokeWidth="4" strokeLinecap="round"/>

      {/* Nostril & snout highlight */}
      <circle cx="48" cy="148" r="2.6" fill="#78350f"/>
      <path d="M36 140 C56 122 92 112 132 110" fill="none" stroke="#fef9c3" strokeWidth="3.5" strokeLinecap="round" opacity="0.65"/>

    </g>
  );
}

/* Zone 14 • Mirror Ocean: Prism Leviathan */
export function PrismLeviathanArt({ p }: { p: string }) {
  return (
    <g transform="scale(0.4)">
      <defs>
        <linearGradient id={`${p}pri_holoGrad`} x1="12%" y1="14%" x2="88%" y2="86%">
          <stop offset="0%" stopColor="#fbcfe8"/>
          <stop offset="26%" stopColor="#bae6fd"/>
          <stop offset="52%" stopColor="#a7f3d0"/>
          <stop offset="76%" stopColor="#fef08a"/>
          <stop offset="100%" stopColor="#ddd6fe"/>
        </linearGradient>
        <linearGradient id={`${p}pri_bellyGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fefce8"/>
          <stop offset="55%" stopColor="#fdf2f8"/>
          <stop offset="100%" stopColor="#ecfeff"/>
        </linearGradient>
        <linearGradient id={`${p}pri_finGrad`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c4b5fd"/>
          <stop offset="48%" stopColor="#f9a8d4"/>
          <stop offset="100%" stopColor="#a5f3fc"/>
        </linearGradient>
        <linearGradient id={`${p}pri_hornGrad`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ddd6fe"/>
          <stop offset="50%" stopColor="#fbcfe8"/>
          <stop offset="100%" stopColor="#a5f3fc"/>
        </linearGradient>
        <radialGradient id={`${p}pri_eyeGrad`} cx="42%" cy="38%" r="58%">
          <stop offset="0%" stopColor="#f0f9ff"/>
          <stop offset="44%" stopColor="#a855f7"/>
          <stop offset="100%" stopColor="#3b0764"/>
        </radialGradient>
        <filter id={`${p}pri_glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.8" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Soft ambient prismatic aura */}
      <ellipse cx="152" cy="158" rx="102" ry="86" fill={`url(#${p}pri_holoGrad)`} opacity="0.12" filter={`url(#${p}pri_glow)`}/>

      {/* Back heart-shaped forked tail fluke (tightly anchored behind tail tip) */}
      <path d="M222 108 C210 78 214 52 232 48 C236 66 240 78 250 62 C264 82 254 110 232 126 Z"
            fill={`url(#${p}pri_finGrad)`} stroke="#4c3f78" strokeWidth="4.6" strokeLinejoin="round"/>
      <path d="M228 106 L232 64 M234 112 L248 76" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.82"/>

      {/* Back far pectoral flipper (anchored behind chest) */}
      <path d="M84 174 C64 190 48 206 44 218 C64 216 82 208 98 194 Z"
            fill={`url(#${p}pri_finGrad)`} stroke="#4c3f78" strokeWidth="4.4" strokeLinejoin="round" opacity="0.92"/>

      {/* Translucent crystalline dorsal spine crest along upper neck & back */}
      <path d="M114 66 L124 34 L134 64 L144 48 L148 78 L156 102 L170 118 L178 148 L194 142 L202 162 L218 122 L226 112"
            fill={`url(#${p}pri_finGrad)`} stroke="#4c3f78" strokeWidth="4" strokeLinejoin="round"/>

      {/* SEAMLESS ONE-PIECE S-CURVED BODY SILHOUETTE (Head -> Neck -> Torso -> Coil -> Tapered Tail) */}
      <path d="M62 110
               C56 80 82 60 110 64
               C126 66 136 78 136 96
               C136 118 124 134 122 156
               C120 176 130 192 148 188
               C166 184 172 162 184 146
               C198 128 214 116 226 104
               C236 112 240 128 232 144
               C224 162 212 180 198 198
               C176 226 138 236 106 218
               C78 202 68 172 78 142
               C82 130 70 124 62 110 Z"
            fill={`url(#${p}pri_holoGrad)`} stroke="#4c3f78" strokeWidth="5.6" strokeLinejoin="round"/>

      {/* Seamless pearlescent belly plate flowing inside the continuous neck & torso curve */}
      <path d="M78 142
               C72 168 80 198 108 214
               C136 228 168 220 188 196
               C198 184 208 170 214 156
               C196 176 174 200 146 206
               C116 212 92 192 88 162
               C86 150 84 144 78 142 Z"
            fill={`url(#${p}pri_bellyGrad)`} stroke="#4c3f78" strokeWidth="2.6" strokeLinejoin="round" opacity="0.92"/>

      {/* Segmented belly scale rib lines anchored inside the belly plate */}
      <g fill="none" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" opacity="0.72">
        <path d="M84 160 C92 162 100 160 104 156"/>
        <path d="M86 178 C96 180 106 178 112 172"/>
        <path d="M98 196 C108 198 120 194 126 186"/>
        <path d="M120 212 C132 212 142 206 148 198"/>
        <path d="M148 216 C158 214 168 206 172 196"/>
      </g>

      {/* Specular glossy highlight ribbon along outer S-curve */}
      <path d="M124 88 C126 112 114 134 114 156 C114 176 126 196 146 194 C166 192 180 168 194 148"
            fill="none" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" opacity="0.58"/>

      {/* Smooth horned head crest anchored tightly to skull */}
      <path d="M84 68 C78 48 76 32 84 26 C92 38 96 52 96 66 Z"
            fill={`url(#${p}pri_hornGrad)`} stroke="#4c3f78" strokeWidth="3.8" strokeLinejoin="round"/>
      <path d="M108 66 C112 48 120 36 130 32 C126 48 122 60 118 72 Z"
            fill={`url(#${p}pri_hornGrad)`} stroke="#4c3f78" strokeWidth="3.8" strokeLinejoin="round"/>
      {/* Subtle pastel horn stripes */}
      <path d="M82 54 L94 52 M82 42 L91 40" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.8"/>

      {/* Translucent fanned crystalline cheek/ear fin anchored flush to head side */}
      <path d="M118 90 L158 72 L146 92 L158 104 L122 112 Z"
            fill={`url(#${p}pri_finGrad)`} stroke="#4c3f78" strokeWidth="3.8" strokeLinejoin="round"/>
      <path d="M124 96 L150 84 M124 102 L148 98" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.75"/>

      {/* Foreground front flipper anchored cleanly onto the lower chest */}
      <path d="M122 198 C134 218 148 238 164 248 C154 228 146 210 138 192 Z"
            fill={`url(#${p}pri_finGrad)`} stroke="#4c3f78" strokeWidth="4.2" strokeLinejoin="round"/>
      <path d="M132 204 L154 236" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.75"/>

      {/* Expressive glossy violet-blue dragon eye */}
      <ellipse cx="92" cy="100" rx="11.5" ry="13" fill={`url(#${p}pri_eyeGrad)`} stroke="#4c3f78" strokeWidth="2.8"/>
      <circle cx="89" cy="94.5" r="4.2" fill="#ffffff"/>
      <circle cx="95.5" cy="106" r="2.2" fill="#a5f3fc"/>

      {/* Cute rosy pastel cheek blush & gentle smile */}
      <ellipse cx="78" cy="112" rx="6" ry="3.2" fill="#f9a8d4" opacity="0.58"/>
      <path d="M68 118 C78 124 88 122 94 118" fill="none" stroke="#4c3f78" strokeWidth="3.2" strokeLinecap="round"/>

      {/* Subtle floating pastel starlight sparkles */}
      <g filter={`url(#${p}pri_glow)`}>
        <path d="M178 72 L181 82 L191 85 L181 88 L178 98 L175 88 L165 85 L175 82 Z" fill="#fef08a"/>
        <path d="M50 62 L52 70 L60 72 L52 74 L50 82 L48 74 L40 72 L48 70 Z" fill="#fbcfe8"/>
        <path d="M254 152 L256 159 L263 161 L256 163 L254 170 L252 163 L245 161 L252 159 Z" fill="#a5f3fc"/>
        <circle cx="196" cy="226" r="2.6" fill="#ddd6fe"/>
      </g>

    </g>
  );
}

/* Zone 15 • Sky End Gate: Astral Seraph */
export function AstralSeraphArt({ p }: { p: string }) {
  return (
    <g transform="scale(0.4)">
      <defs>
        <radialGradient id={`${p}ast_bodyGrad`} cx="65%" cy="38%" r="74%">
          <stop offset="0%" stopColor="#6d28d9"/>
          <stop offset="50%" stopColor="#3730a3"/>
          <stop offset="100%" stopColor="#1e1b4b"/>
        </radialGradient>
        <linearGradient id={`${p}ast_goldGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a"/>
          <stop offset="52%" stopColor="#fbbf24"/>
          <stop offset="100%" stopColor="#d97706"/>
        </linearGradient>
        <radialGradient id={`${p}ast_eyeGrad`} cx="42%" cy="38%" r="58%">
          <stop offset="0%" stopColor="#e9d5ff"/>
          <stop offset="44%" stopColor="#581c87"/>
          <stop offset="100%" stopColor="#1e1b4b"/>
        </radialGradient>
        <filter id={`${p}ast_glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="3" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Back golden feathered angel wing */}
      <path d="M162 114 C168 78 186 56 202 48 C198 72 204 88 208 100 C198 114 186 126 170 130 Z"
            fill={`url(#${p}ast_goldGrad)`} stroke="#1e1b4b" strokeWidth="4.2" strokeLinejoin="round" opacity="0.92"/>

      {/* Flowing translucent golden caudal tail fin */}
      <path d="M92 166 C62 144 44 138 30 144 C46 162 46 184 30 208 C56 204 76 196 100 180 Z"
            fill={`url(#${p}ast_goldGrad)`} stroke="#1e1b4b" strokeWidth="4.5" strokeLinejoin="round"/>
      <path d="M86 170 L50 160 M86 176 L48 190" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round"/>

      {/* Flowing lower ventral golden fins */}
      <path d="M126 202 C114 220 110 236 120 244 C136 236 144 220 148 204 Z" fill={`url(#${p}ast_goldGrad)`} stroke="#1e1b4b" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M172 204 C166 228 166 248 178 256 C194 244 200 222 196 204 Z" fill={`url(#${p}ast_goldGrad)`} stroke="#1e1b4b" strokeWidth="4" strokeLinejoin="round"/>

      {/* Deep cosmic indigo-to-violet body */}
      <path d="M86 168 C94 126 132 104 188 108 C230 112 254 138 254 168 C254 196 228 218 188 214 C142 210 102 198 86 168 Z"
            fill={`url(#${p}ast_bodyGrad)`} stroke="#1e1b4b" strokeWidth="5.6" strokeLinejoin="round"/>

      {/* Scalloped golden crescent scale highlights & constellation arcs */}
      <g fill="none" stroke="#fde047" strokeWidth="2.2" opacity="0.52">
        <path d="M148 138 A15 15 0 0 1 148 168"/>
        <path d="M170 132 A18 18 0 0 1 170 174"/>
        <path d="M192 140 A15 15 0 0 1 192 172"/>
      </g>
      {/* Glowing golden stardust speckles */}
      <g fill="#fef08a" filter={`url(#${p}ast_glow)`}>
        <path d="M122 160 L124.5 167 L131.5 169.5 L124.5 172 L122 179 L119.5 172 L112.5 169.5 L119.5 167 Z"/>
        <path d="M178 148 L180 153 L185 155 L180 157 L178 162 L176 157 L171 155 L176 153 Z"/>
        <circle cx="144" cy="184" r="2.4"/>
        <circle cx="200" cy="190" r="2.6"/>
        <circle cx="226" cy="144" r="2.2"/>
      </g>

      {/* Glowing spiked golden star-halo crown hovering above forehead */}
      <g filter={`url(#${p}ast_glow)`}>
        <ellipse cx="218" cy="112" rx="34" ry="12" transform="rotate(18 218 112)" fill="none" stroke="#fde047" strokeWidth="4.5"/>
        <path d="M218 86 L221 98 L233 101 L221 104 L218 116 L215 104 L203 101 L215 98 Z" fill="#fef08a" stroke="#b45309" strokeWidth="1.8"/>
      </g>

      {/* Large foreground layered feathered golden angel wing */}
      <path d="M162 148 C134 132 96 84 64 52 C70 84 86 108 102 122 C80 116 68 108 62 100 C74 128 102 150 126 160 C114 162 104 162 98 160 C120 178 148 178 168 168 Z"
            fill={`url(#${p}ast_goldGrad)`} stroke="#1e1b4b" strokeWidth="4.5" strokeLinejoin="round"/>
      <path d="M148 140 L92 84 M138 150 L84 114 M132 160 L102 144" stroke="#b45309" strokeWidth="2.4" strokeLinecap="round"/>

      {/* Small side golden pectoral fin */}
      <path d="M174 168 C158 168 144 178 134 190 C154 194 172 188 184 178 Z" fill={`url(#${p}ast_goldGrad)`} stroke="#1e1b4b" strokeWidth="3.6" strokeLinejoin="round"/>

      {/* Large expressive cosmic eye with golden rim */}
      <circle cx="220" cy="162" r="16" fill="#1e1b4b" stroke="#fde047" strokeWidth="2.8"/>
      <circle cx="220" cy="162" r="12" fill={`url(#${p}ast_eyeGrad)`}/>
      <circle cx="215.5" cy="157" r="4.6" fill="#ffffff"/>
      <circle cx="224.5" cy="168" r="2.2" fill="#fde047"/>

      {/* Cute gentle lips */}
      <path d="M238 184 C246 180 250 178 252 174" fill="none" stroke="#1e1b4b" strokeWidth="3.6" strokeLinecap="round"/>

    </g>
  );
}

/* Zone 16 • Universe Core Ocean: Singularity Whale */
export function SingularityWhaleArt({ p }: { p: string }) {
  return (
    <g transform="scale(0.4)">
      <defs>
        <linearGradient id={`${p}sin_bodyGrad`} x1="15%" y1="18%" x2="85%" y2="85%">
          <stop offset="0%" stopColor="#4c2f85"/>
          <stop offset="46%" stopColor="#26174a"/>
          <stop offset="100%" stopColor="#130a24"/>
        </linearGradient>
        <linearGradient id={`${p}sin_ringGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a855f7"/>
          <stop offset="50%" stopColor="#f3e8ff"/>
          <stop offset="100%" stopColor="#7c3aed"/>
        </linearGradient>
        <filter id={`${p}sin_glow`} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="5" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Back arc of tilted double accretion / singularity portal ring */}
      <g transform="rotate(14 154 162)" filter={`url(#${p}sin_glow)`}>
        <ellipse cx="154" cy="162" rx="34" ry="88" fill="none" stroke="#9333ea" strokeWidth="15" opacity="0.58"/>
        <ellipse cx="154" cy="162" rx="34" ry="88" fill="none" stroke={`url(#${p}sin_ringGrad)`} strokeWidth="7.5"/>
        <ellipse cx="154" cy="162" rx="34" ry="88" fill="none" stroke="#ffffff" strokeWidth="3.2"/>
      </g>

      {/* Far pectoral fin */}
      <path d="M76 184 C64 206 60 230 70 236 C82 236 92 212 98 190 Z" fill="#180f30" stroke="#130a24" strokeWidth="5" strokeLinejoin="round"/>

      {/* Sweeping humpback whale body */}
      <path d="M30 144 C36 116 86 112 138 124 C178 134 202 138 224 120 C240 104 246 82 248 68 C232 64 224 52 218 44 C230 56 248 62 264 52 C270 72 266 96 250 114 C232 138 220 162 202 180 C168 208 106 204 64 186 C40 176 28 162 30 144 Z"
            fill={`url(#${p}sin_bodyGrad)`} stroke="#130a24" strokeWidth="6" strokeLinejoin="round"/>

      {/* Ventral throat pleats */}
      <g fill="none" stroke="#5b3ea3" strokeWidth="2.6" strokeLinecap="round" opacity="0.72">
        <path d="M40 156 C78 182 108 184 130 184"/>
        <path d="M52 168 C84 190 112 192 132 192"/>
      </g>

      {/* Soft top rim highlight */}
      <path d="M46 130 C76 120 112 122 146 130" fill="none" stroke="#a78bfa" strokeWidth="3.6" strokeLinecap="round" opacity="0.45"/>

      {/* Starry nebula speckles across whale back */}
      <g fill="#e9d5ff" filter={`url(#${p}sin_glow)`}>
        <circle cx="76" cy="132" r="2.6"/>
        <circle cx="102" cy="126" r="2"/>
        <circle cx="126" cy="144" r="3"/>
        <circle cx="154" cy="146" r="2.2"/>
        <circle cx="184" cy="142" r="2.8"/>
        <circle cx="206" cy="134" r="2"/>
      </g>

      {/* Front arc of glowing singularity portal ring (overlaps whale midsection!) */}
      <g transform="rotate(14 154 162)" filter={`url(#${p}sin_glow)`}>
        <path d="M154 74 A34 88 0 0 1 154 250" fill="none" stroke="#a855f7" strokeWidth="16" strokeLinecap="round" opacity="0.62"/>
        <path d="M154 74 A34 88 0 0 1 154 250" fill="none" stroke="#e9d5ff" strokeWidth="7.8" strokeLinecap="round"/>
        <path d="M154 74 A34 88 0 0 1 154 250" fill="none" stroke="#ffffff" strokeWidth="3.6" strokeLinecap="round"/>
      </g>

      {/* Near pectoral flipper */}
      <path d="M132 178 C150 198 172 220 184 220 C190 216 180 196 162 174 Z" fill={`url(#${p}sin_bodyGrad)`} stroke="#130a24" strokeWidth="5.2" strokeLinejoin="round"/>
      <circle cx="162" cy="196" r="2" fill="#d8b4fe"/>

      {/* Luminous white-violet eye */}
      <circle cx="108" cy="152" r="11.5" fill="#7c3aed" opacity="0.58" filter={`url(#${p}sin_glow)`}/>
      <circle cx="108" cy="152" r="7.5" fill="#e9d5ff" stroke="#1e1b4b" strokeWidth="2.4"/>
      <circle cx="106.5" cy="150.5" r="3.2" fill="#ffffff"/>

      {/* Subtle mouth curve */}
      <path d="M34 148 C64 158 84 166 98 174" fill="none" stroke="#130a24" strokeWidth="4" strokeLinecap="round"/>

    </g>
  );
}
