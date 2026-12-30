import React from 'react';
import { SketchSceneId } from '../types';

interface SketchSceneArtProps {
  scene?: SketchSceneId;
  title?: string;
}

/**
 * Bespoke hand-drawn graphite pencil SVG scenes for starter memory slots 06–12.
 * Each scene renders warm cotton paper tone, delicate cross-hatching, and subtle colored-pencil wash.
 */
export const SketchSceneArt: React.FC<SketchSceneArtProps> = ({ scene = 'sunset-pier', title }) => {
  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#f4efe3] flex items-center justify-center"
      role="img"
      aria-label={title ? `Hand-drawn pencil sketch for ${title}` : 'Hand-drawn pencil sketch'}
    >
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Paper texture background hatching */}
        <defs>
          <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#2a2623" strokeOpacity="0.06" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="#f5f0e5" />
        <rect width="400" height="300" fill="url(#hatch)" />

        {scene === 'sunset-pier' && (
          <g stroke="#2a2623" strokeLinecap="round" strokeLinejoin="round">
            {/* Soft warm sunset wash */}
            <ellipse cx="200" cy="145" rx="145" ry="70" fill="#e8cfb1" fillOpacity="0.55" stroke="none" />
            <circle cx="200" cy="140" r="34" fill="#dfae82" fillOpacity="0.65" strokeWidth="1.6" strokeDasharray="3 2" />
            {/* Clouds */}
            <path d="M40 85 Q65 65 95 78 Q120 62 150 82" strokeWidth="1.4" />
            <path d="M250 75 Q275 58 308 72 Q335 60 360 80" strokeWidth="1.4" />
            {/* Distant lighthouse */}
            <path d="M318 158 L324 112 L338 112 L344 158 Z" fill="#fcfaf4" strokeWidth="1.5" />
            <path d="M322 112 L331 99 L340 112 Z" fill="#b54d4c" fillOpacity="0.55" strokeWidth="1.4" />
            <line x1="322" y1="128" x2="340" y2="128" strokeWidth="1.2" />
            <line x1="320" y1="142" x2="342" y2="142" strokeWidth="1.2" />
            {/* Horizon & water ripples */}
            <line x1="15" y1="158" x2="385" y2="158" strokeWidth="1.5" />
            <path d="M45 178 Q85 172 125 178 M255 175 Q300 168 355 176 M35 208 Q90 200 140 208 M275 212 Q325 204 370 210" strokeOpacity="0.55" strokeWidth="1.2" />
            {/* Shimmer path */}
            <path d="M180 166 L220 166 M174 176 L226 176 M168 188 L232 188 M160 202 L240 202" stroke="#c0832f" strokeOpacity="0.5" strokeWidth="1.8" />
            {/* Wooden pier perspective */}
            <path d="M115 300 L176 164 L224 164 L285 300 Z" fill="#dfd5c3" strokeWidth="1.8" />
            <line x1="170" y1="178" x2="230" y2="178" strokeWidth="1.3" />
            <line x1="163" y1="196" x2="237" y2="196" strokeWidth="1.3" />
            <line x1="154" y1="216" x2="246" y2="216" strokeWidth="1.4" />
            <line x1="143" y1="240" x2="257" y2="240" strokeWidth="1.5" />
            <line x1="130" y1="268" x2="270" y2="268" strokeWidth="1.6" />
            {/* Pier posts & rope */}
            <line x1="154" y1="230" x2="154" y2="190" strokeWidth="2.4" />
            <line x1="246" y1="230" x2="246" y2="190" strokeWidth="2.4" />
            <line x1="128" y1="286" x2="128" y2="225" strokeWidth="3" />
            <line x1="272" y1="286" x2="272" y2="225" strokeWidth="3" />
            <path d="M128 232 Q142 246 154 198" strokeWidth="1.3" strokeOpacity="0.8" />
            <path d="M272 232 Q258 246 246 198" strokeWidth="1.3" strokeOpacity="0.8" />
            {/* Tiny seagulls */}
            <path d="M115 110 Q122 103 128 110 Q134 103 141 110" strokeWidth="1.3" />
            <path d="M250 118 Q255 112 260 118 Q265 112 270 118" strokeWidth="1.2" />
          </g>
        )}

        {scene === 'lantern-rooftop' && (
          <g stroke="#2a2623" strokeLinecap="round" strokeLinejoin="round">
            {/* Twilight wash */}
            <rect x="0" y="0" width="400" height="205" fill="#d8dee3" fillOpacity="0.48" stroke="none" />
            {/* Moon & stars */}
            <path d="M320 46 A20 20 0 1 0 342 74 A15 15 0 1 1 320 46 Z" fill="#f7eed6" strokeWidth="1.4" />
            <path d="M72 44 L74 51 L81 53 L74 55 L72 62 L70 55 L63 53 L70 51 Z" fill="#2a2623" fillOpacity="0.65" stroke="none" />
            <circle cx="145" cy="40" r="1.8" fill="#2a2623" stroke="none" />
            <circle cx="240" cy="52" r="2" fill="#2a2623" stroke="none" />
            <circle cx="282" cy="36" r="1.5" fill="#2a2623" stroke="none" />
            {/* City skyline silhouettes */}
            <path d="M0 210 L0 155 L42 155 L42 175 L82 175 L82 132 L128 132 L128 168 L175 168 L175 142 L225 142 L225 170 L272 170 L272 128 L318 128 L318 160 L365 160 L365 145 L400 145 L400 210 Z" fill="#dcd6cb" strokeWidth="1.4" />
            {/* Tiny lit windows */}
            <rect x="94" y="146" width="8" height="10" fill="#e6c88a" stroke="none" />
            <rect x="108" y="146" width="8" height="10" fill="#e6c88a" stroke="none" />
            <rect x="188" y="154" width="7" height="9" fill="#e6c88a" stroke="none" />
            <rect x="284" y="142" width="9" height="11" fill="#e6c88a" stroke="none" />
            <rect x="300" y="162" width="8" height="10" fill="#e6c88a" stroke="none" />
            {/* Rooftop wall & railing */}
            <rect x="0" y="208" width="400" height="92" fill="#eae3d5" strokeWidth="1.6" />
            <line x1="0" y1="226" x2="400" y2="226" strokeWidth="1.2" strokeOpacity="0.6" />
            {/* String lights sagging */}
            <path d="M18 85 Q125 152 215 92 Q302 150 385 82" strokeWidth="1.5" />
            <line x1="22" y1="208" x2="22" y2="80" strokeWidth="2.6" />
            <line x1="382" y1="208" x2="382" y2="78" strokeWidth="2.6" />
            {[
              [62, 112],
              [105, 126],
              [152, 120],
              [194, 102],
              [248, 112],
              [295, 124],
              [342, 110],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="14" fill="#ecd294" fillOpacity="0.38" stroke="none" />
                <circle cx={cx} cy={cy} r="6.5" fill="#fbf3d5" strokeWidth="1.4" />
              </g>
            ))}
            {/* Potted plants on ledge */}
            <path d="M52 230 L76 230 L72 255 L56 255 Z" fill="#c98d73" fillOpacity="0.55" strokeWidth="1.5" />
            <path d="M64 230 C52 210 42 206 46 196 M64 230 C64 205 62 192 68 186 M64 230 C78 212 86 205 84 196" stroke="#58785a" strokeWidth="1.8" />
          </g>
        )}

        {scene === 'morning-bakery' && (
          <g stroke="#2a2623" strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="195" width="400" height="105" fill="#e6dcc9" stroke="none" />
            <line x1="0" y1="195" x2="400" y2="195" strokeWidth="1.6" />
            {/* Soft golden backdrop */}
            <circle cx="205" cy="135" r="88" fill="#efe2c6" fillOpacity="0.6" stroke="none" />
            {/* Ceramic plate */}
            <ellipse cx="185" cy="216" rx="95" ry="26" fill="#fcfaf4" strokeWidth="1.7" />
            <ellipse cx="185" cy="214" rx="68" ry="15" strokeWidth="1.1" strokeOpacity="0.5" />
            {/* Croissant */}
            <path
              d="M126 202 Q132 162 182 158 Q232 162 238 202 Q220 212 208 204 Q198 182 182 182 Q166 182 156 204 Q142 212 126 202 Z"
              fill="#dfc093"
              strokeWidth="1.8"
            />
            <path d="M150 166 Q160 185 154 204" strokeWidth="1.3" />
            <path d="M170 160 Q176 174 172 184" strokeWidth="1.3" />
            <path d="M196 160 Q190 174 194 184" strokeWidth="1.3" />
            <path d="M214 166 Q204 185 210 204" strokeWidth="1.3" />
            {/* Teacup */}
            <path d="M286 178 L342 178 L334 222 Q314 228 294 222 Z" fill="#fcfaf4" strokeWidth="1.7" />
            <path d="M342 186 Q360 188 356 204 Q352 214 336 212" strokeWidth="1.7" />
            <ellipse cx="314" cy="178" rx="28" ry="7" fill="#c79e72" fillOpacity="0.45" strokeWidth="1.4" />
            {/* Steam curls */}
            <path d="M304 164 Q296 146 308 132 Q318 118 308 104" strokeOpacity="0.55" strokeWidth="1.5" />
            <path d="M322 160 Q332 142 320 128 Q312 114 322 100" strokeOpacity="0.45" strokeWidth="1.4" />
            {/* Butter knife & wildflower */}
            <path d="M48 228 L104 204" strokeWidth="2.2" />
            <path d="M62 246 Q86 226 118 242" strokeWidth="1.3" strokeOpacity="0.6" />
          </g>
        )}

        {scene === 'autumn-bicycle' && (
          <g stroke="#2a2623" strokeLinecap="round" strokeLinejoin="round">
            {/* Ground line */}
            <path d="M18 232 Q120 226 215 233 Q310 228 385 232" strokeWidth="1.6" />
            {/* Warm autumn wash */}
            <circle cx="105" cy="95" r="46" fill="#e5c8a2" fillOpacity="0.48" stroke="none" />
            {/* Falling leaves */}
            <path d="M72 78 Q82 68 92 78 Q82 88 72 78 Z" fill="#c96245" fillOpacity="0.58" strokeWidth="1.2" />
            <path d="M298 62 Q312 50 322 64 Q308 76 298 62 Z" fill="#c0832f" fillOpacity="0.6" strokeWidth="1.2" />
            <path d="M342 128 Q352 118 362 128 Q350 138 342 128 Z" fill="#c96245" fillOpacity="0.5" strokeWidth="1.2" />
            <path d="M52 152 Q62 142 70 154 Q58 164 52 152 Z" fill="#c0832f" fillOpacity="0.55" strokeWidth="1.2" />
            {/* Vintage bicycle wheels */}
            <circle cx="122" cy="192" r="40" strokeWidth="2.1" />
            <circle cx="122" cy="192" r="35" strokeWidth="0.9" strokeOpacity="0.55" />
            <circle cx="272" cy="192" r="40" strokeWidth="2.1" />
            <circle cx="272" cy="192" r="35" strokeWidth="0.9" strokeOpacity="0.55" />
            {/* Spokes */}
            {[0, 45, 90, 135].map((deg) => (
              <g key={deg}>
                <line
                  x1="122"
                  y1="192"
                  x2={122 + Math.cos((deg * Math.PI) / 180) * 35}
                  y2={192 + Math.sin((deg * Math.PI) / 180) * 35}
                  strokeWidth="0.9"
                  strokeOpacity="0.4"
                />
                <line
                  x1="122"
                  y1="192"
                  x2={122 - Math.cos((deg * Math.PI) / 180) * 35}
                  y2={192 - Math.sin((deg * Math.PI) / 180) * 35}
                  strokeWidth="0.9"
                  strokeOpacity="0.4"
                />
                <line
                  x1="272"
                  y1="192"
                  x2={272 + Math.cos((deg * Math.PI) / 180) * 35}
                  y2={192 + Math.sin((deg * Math.PI) / 180) * 35}
                  strokeWidth="0.9"
                  strokeOpacity="0.4"
                />
                <line
                  x1="272"
                  y1="192"
                  x2={272 - Math.cos((deg * Math.PI) / 180) * 35}
                  y2={192 - Math.sin((deg * Math.PI) / 180) * 35}
                  strokeWidth="0.9"
                  strokeOpacity="0.4"
                />
              </g>
            ))}
            {/* Bicycle frame */}
            <path d="M122 192 L182 192 L248 134 L162 136 Z" strokeWidth="2.2" />
            <line x1="162" y1="136" x2="182" y2="192" strokeWidth="2.2" />
            <line x1="272" y1="192" x2="240" y2="112" strokeWidth="2.2" />
            {/* Seat & handlebars */}
            <path d="M144 128 L178 128" strokeWidth="3.5" />
            <path d="M226 112 Q240 100 260 112" strokeWidth="2.4" />
            {/* Woven basket */}
            <path d="M256 116 L292 116 L286 146 L262 146 Z" fill="#e5d5bc" strokeWidth="1.6" />
            <path d="M266 116 C264 98 258 92 262 86 M278 116 C284 96 290 92 288 86" stroke="#58785a" strokeWidth="1.5" />
            <circle cx="262" cy="86" r="5" fill="#d98c88" strokeWidth="1.2" />
            <circle cx="288" cy="86" r="5" fill="#e6c373" strokeWidth="1.2" />
          </g>
        )}

        {scene === 'vinyl-evening' && (
          <g stroke="#2a2623" strokeLinecap="round" strokeLinejoin="round">
            {/* Turntable body */}
            <rect x="64" y="72" width="272" height="176" rx="8" fill="#dfd5c4" strokeWidth="2" />
            <rect x="74" y="82" width="252" height="156" rx="4" fill="#f5f0e5" strokeWidth="1.2" strokeOpacity="0.6" />
            {/* Vinyl record */}
            <circle cx="176" cy="160" r="66" fill="#322e2b" strokeWidth="1.8" />
            <circle cx="176" cy="160" r="54" stroke="#f5f0e5" strokeOpacity="0.22" strokeWidth="1" />
            <circle cx="176" cy="160" r="42" stroke="#f5f0e5" strokeOpacity="0.2" strokeWidth="1" />
            <circle cx="176" cy="160" r="30" stroke="#f5f0e5" strokeOpacity="0.2" strokeWidth="1" />
            <circle cx="176" cy="160" r="22" fill="#c96245" fillOpacity="0.82" strokeWidth="1.3" />
            <circle cx="176" cy="160" r="4.5" fill="#f5f0e5" strokeWidth="1" />
            {/* Tonearm */}
            <circle cx="292" cy="108" r="14" fill="#c8c0b2" strokeWidth="1.6" />
            <path d="M292 108 L266 178 L234 192" strokeWidth="2.6" />
            <rect x="224" y="186" width="16" height="10" transform="rotate(-24 224 186)" fill="#2a2623" stroke="none" />
            {/* Knobs */}
            <circle cx="292" cy="196" r="8" fill="#fcfaf4" strokeWidth="1.5" />
            <circle cx="292" cy="218" r="5" fill="#fcfaf4" strokeWidth="1.4" />
            {/* Floating hand-drawn music notes */}
            <g fill="#43607d" stroke="#43607d" strokeWidth="1.6">
              <path d="M110 48 L110 26 L128 22 L128 42" fill="none" />
              <circle cx="106" cy="48" r="4" />
              <circle cx="124" cy="42" r="4" />
              <path d="M236 52 L236 28 L250 32" fill="none" />
              <circle cx="232" cy="52" r="3.8" />
            </g>
          </g>
        )}

        {scene === 'seaside-shells' && (
          <g stroke="#2a2623" strokeLinecap="round" strokeLinejoin="round">
            {/* Soft coastal wash */}
            <path d="M0 112 Q100 94 200 114 T400 106 L400 300 L0 300 Z" fill="#eee5d2" stroke="none" />
            <path d="M0 112 Q100 94 200 114 T400 106" stroke="#43607d" strokeOpacity="0.45" strokeWidth="2" fill="none" />
            <path d="M0 78 Q90 64 185 80 T400 72" stroke="#43607d" strokeOpacity="0.35" strokeWidth="1.5" fill="none" />
            {/* Scallop shell */}
            <path
              d="M142 222 C110 198 98 156 128 134 C150 118 188 122 204 146 C220 172 202 208 176 222 Z"
              fill="#e9d2c4"
              strokeWidth="1.8"
            />
            <path d="M158 222 L130 140 M158 222 L154 128 M158 222 L180 132 M158 222 L198 154" strokeWidth="1.1" strokeOpacity="0.7" />
            {/* Spiral conch shell */}
            <path
              d="M236 196 C238 164 268 154 288 170 C306 184 300 218 274 224 C252 228 234 212 246 192 C256 176 278 180 278 196 C278 206 266 208 262 200"
              fill="#d7e1e7"
              strokeWidth="1.8"
            />
            {/* Starfish */}
            <path
              d="M96 226 L104 204 L86 192 L108 190 L114 168 L124 188 L146 186 L130 202 L138 222 L118 210 Z"
              fill="#dfbba2"
              strokeWidth="1.6"
            />
            {/* Sand pebbles */}
            <ellipse cx="222" cy="248" rx="9" ry="5" fill="#c8c0b2" strokeWidth="1.2" />
            <ellipse cx="242" cy="256" rx="5" ry="3" fill="#c8c0b2" strokeWidth="1.1" />
            <circle cx="318" cy="236" r="4" fill="#c8c0b2" strokeWidth="1.1" />
          </g>
        )}

        {scene === 'winter-cocoa' && (
          <g stroke="#2a2623" strokeLinecap="round" strokeLinejoin="round">
            {/* Soft winter window arch */}
            <path d="M90 198 L90 92 A110 72 0 0 1 310 92 L310 198" fill="#dfe5e9" fillOpacity="0.48" strokeWidth="1.5" />
            <line x1="200" y1="22" x2="200" y2="198" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="90" y1="112" x2="310" y2="112" strokeWidth="1.2" strokeOpacity="0.5" />
            {/* Snowflakes outside */}
            <path d="M132 76 L142 86 M142 76 L132 86 M137 74 L137 88 M130 81 L144 81" stroke="#43607d" strokeOpacity="0.55" strokeWidth="1.2" />
            <path d="M254 68 L262 76 M262 68 L254 76 M258 66 L258 78" stroke="#43607d" strokeOpacity="0.5" strokeWidth="1.1" />
            <circle cx="164" cy="56" r="2.2" fill="#fcfaf4" stroke="#43607d" strokeWidth="1" />
            <circle cx="234" cy="90" r="2" fill="#fcfaf4" stroke="#43607d" strokeWidth="1" />
            {/* Table edge */}
            <line x1="20" y1="230" x2="380" y2="230" strokeWidth="1.8" />
            {/* Cozy knitted mug */}
            <path d="M150 154 L250 154 L240 232 Q200 242 160 232 Z" fill="#e6c4ba" strokeWidth="2" />
            <path d="M250 166 Q278 168 274 196 Q270 218 242 214" strokeWidth="2.4" />
            {/* Sweater knit pattern */}
            <path d="M158 182 Q178 192 200 182 T242 182 M160 206 Q180 216 200 206 T240 206" strokeWidth="1.2" strokeOpacity="0.6" />
            {/* Cocoa surface & marshmallows */}
            <ellipse cx="200" cy="154" rx="50" ry="12" fill="#6b4e3d" strokeWidth="1.6" />
            <rect x="172" y="146" width="16" height="12" rx="3" fill="#fcfaf4" strokeWidth="1.3" />
            <rect x="196" y="142" width="16" height="12" rx="3" fill="#fcfaf4" strokeWidth="1.3" transform="rotate(8 196 142)" />
            <rect x="214" y="149" width="14" height="11" rx="3" fill="#fcfaf4" strokeWidth="1.3" transform="rotate(-10 214 149)" />
            {/* Cinnamon stick */}
            <path d="M174 150 L152 120" stroke="#8a5a3a" strokeWidth="5" />
            {/* Steam */}
            <path d="M188 128 Q178 106 192 88 Q202 74 192 56" strokeOpacity="0.5" strokeWidth="1.6" />
            <path d="M214 126 Q226 106 212 88 Q204 72 216 56" strokeOpacity="0.45" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    </div>
  );
};

export const EmptySketchPlaceholder: React.FC<{ slotId: number }> = ({ slotId }) => {
  return (
    <div className="relative w-full h-full bg-[#f4efe3] flex flex-col items-center justify-center p-6 text-center border border-dashed border-[#847b70]/50">
      <svg viewBox="0 0 80 80" className="w-16 h-16 text-[#847b70] mb-3" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="10" y="14" width="60" height="48" rx="4" strokeDasharray="4 3" />
        <circle cx="29" cy="31" r="6" />
        <path d="M14 54 L32 37 L47 50 L56 41 L66 54" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p className="font-sketch text-2xl text-[#59524b]">Memory {String(slotId).padStart(2, '0')} awaiting a photo or clip</p>
      <p className="text-xs text-[#847b70] mt-1">A quiet blank page waiting to be filled</p>
    </div>
  );
};
