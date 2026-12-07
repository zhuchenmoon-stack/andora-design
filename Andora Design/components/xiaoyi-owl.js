// Load once, keep the element mounted and set its state to idle, thinking or working.
(() => {
  if (customElements.get('xiaoyi-owl')) return;
  const template = document.createElement('template');
  template.innerHTML = `<style>
    :host { display:inline-block; width:var(--ai-dot-size,32px); height:var(--ai-dot-size,32px); flex-shrink:0; vertical-align:middle }
    svg { display:block; width:100%; height:100% }
    .owl-head { transform-origin:206px 209px }
    .owl-face { transform-origin:206px 218px }
    .owl-crown-marks { transform-origin:206px 68px }
    .owl-gaze { transform-origin:206px 146px }
    .owl-blink { transform-origin:206px 146px }
    .owl-screen-light { opacity:0 }
    [data-bowed] .owl-head { transform:translateY(7px) scale(1,.97) }
    [data-bowed] .owl-face { transform:translateY(1px) scale(.985,.73) }
    [data-bowed] .owl-crown-marks { transform:translateY(21px) scale(1,.93) }
    [data-bowed] .owl-gaze { transform:translateY(13px) scaleY(.94) }
    [data-lit] .owl-screen-light { opacity:1 }
    @media (prefers-reduced-motion:no-preference) {
      :host(:not([paused])) :is(.owl-head,.owl-face,.owl-crown-marks) { transition:transform 850ms cubic-bezier(.4,0,.2,1) }
      :host(:not([paused])) .owl-gaze { transition:transform 480ms ease-in-out }
      :host(:not([paused])) .owl-screen-light { transition:opacity 680ms ease-in-out }
      :host(:not([paused])) [data-returning] .owl-screen-light { transition:opacity 460ms ease-in-out }
      :host(:not([paused])) [data-returning] :is(.owl-head,.owl-face,.owl-crown-marks) {
        transition:transform 620ms cubic-bezier(.32,0,.2,1) 180ms
      }
      :host(:not([paused])) [data-returning] .owl-gaze { transition:transform 480ms ease-in-out 130ms }
      :host(:not([paused])) .owl-blink { animation:owl-blink 6s ease-in-out 4.6s infinite }
      [data-suspended] .owl-blink { animation-play-state:paused !important }
      :host([entrance]:not([paused])) { --owl-entrance-duration:1080ms }
      :host([entrance]:not([paused])) svg {
        animation:owl-entrance-ledge var(--owl-entrance-duration) steps(1,end);
      }
      :host([entrance]:not([paused])) svg > g {
        animation:owl-entrance-rise var(--owl-entrance-duration);
      }
      :host([entrance]:not([paused])) .owl-blink {
        animation:owl-blink 6s ease-in-out 4.6s infinite, owl-entrance-blink 200ms ease-in-out 1090ms;
      }
    }
    @keyframes owl-entrance-ledge {
      from { clip-path:inset(0 0 22%) }
      to { clip-path:inset(0) }
    }
    @keyframes owl-entrance-rise {
      0% { translate:0 224px; animation-timing-function:cubic-bezier(.18,.6,.32,1) }
      25%, 38% { translate:0 184px; animation-timing-function:cubic-bezier(.4,0,.23,1) }
      83% { translate:0 -5px; animation-timing-function:ease-in-out }
      100% { translate:none }
    }
    @keyframes owl-entrance-blink {
      0%, 100% { transform:scaleY(1) }
      35%, 44% { transform:scaleY(.12) }
    }
    @keyframes owl-blink {
      0%, 3.2%, 100% { transform:scaleY(1) }
      1%, 1.4% { transform:scaleY(.12) }
    }
  </style>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" part="artwork" aria-hidden="true">
  <defs>
    <path id="owl-dot-head" d="
      M 39.5 120
      C 43.3 109.8 49.6 96.6 55.4 85.8
      C 58.4 80.2 56.6 72.2 55.6 64.5
      C 54.1 54.3 52.5 43.4 56.3 35.7
      C 58.3 31.6 62.5 29.8 69.5 29.7
      C 88.9 29.3 101.8 32.6 114.8 35.1
      C 120.6 36.4 124.1 35.8 131.5 33.7
      C 155 26.7 179.7 23.5 203 23.6
      C 232 23.3 255.9 27.6 279.2 34.6
      C 285.5 36.9 289 37.2 297.3 35.9
      C 314.1 33.5 329.5 29.7 343.8 30.6
      C 352.1 30.9 357.1 34.2 358.5 42
      C 360.6 53.2 358.8 66.6 357.5 77.1
      C 356.7 83.2 357.8 87.1 360.6 92.3
      C 365.1 101 370 111.9 373.6 120
      C 380.1 136.7 377.2 157 372.8 175.1
      C 367.2 199.4 352.8 217 332 226.9
      C 313.8 235.7 290.3 238.7 270.6 235.5
      C 250.4 232.4 237.4 223.3 224.4 215.2
      C 219.4 212 218.1 212.3 215.5 216.9
      C 212.4 222.4 206.7 222.7 202.3 217
      C 198.9 212.6 197.5 211.4 192.3 215.1
      C 174.4 227.9 150.6 235 125 234.4
      C 104.3 234.1 86.5 229.4 71.8 220
      C 52.7 207.9 41.1 189.8 36.5 169
      C 32.6 151.2 33.3 136.5 39.5 120 Z"/>
    <path id="owl-left-socket" d="M193 150C188 122 164 87 134 78C108 69 85 80 69 101C50 125 47 156 58 181C69 207 94 221 124 221C154 222 180 207 191 187C197 175 197 162 193 150Z"/>
    <path id="owl-right-socket" d="M219 149C226 119 251 85 280 77C308 68 334 81 348 102C367 130 368 161 354 187C340 214 311 224 282 222C253 221 230 208 220 187C215 175 215 161 219 149Z"/>
    <path id="owl-beak" d="M208 170.5C217 170.5 223.8 174.1 223.8 181C223.8 196.4 218.5 213.8 213.5 223.8C211.9 227 210 228.5 208 228.5C206 228.5 204.1 227 202.5 223.8C197.5 213.8 192.2 196.4 192.2 181C192.2 174.1 199 170.5 208 170.5Z"/>
    <clipPath id="owl-head-clip"><use href="#owl-dot-head"/></clipPath>
    <clipPath id="owl-left-well"><use href="#owl-left-socket"/></clipPath>
    <clipPath id="owl-right-well"><use href="#owl-right-socket"/></clipPath>

    <linearGradient id="owl-base" x1=".16" y1=".91" x2=".82" y2=".12">
      <stop stop-color="#3558F6"/><stop offset=".36" stop-color="#117DFA"/>
      <stop offset=".66" stop-color="#04AFED"/><stop offset="1" stop-color="#22E7CB"/>
    </linearGradient>
    <radialGradient id="owl-crown" cx="0" cy="0" r="1" gradientTransform="translate(.52 .16) scale(.7 .9)">
      <stop stop-color="#A3FFF1" stop-opacity=".63"/><stop offset=".37" stop-color="#6FFBE8" stop-opacity=".36"/>
      <stop offset=".8" stop-color="#94F8FF" stop-opacity=".05"/><stop offset="1" stop-color="#ABFFFF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="owl-rim" x1=".3" y1=".01" x2=".67" y2="1">
      <stop stop-color="#DCFFF9"/><stop offset=".44" stop-color="#81F9ED" stop-opacity=".25"/>
      <stop offset="1" stop-color="#183CA5" stop-opacity=".6"/>
    </linearGradient>
    <filter id="owl-soft" x="-40%" y="-50%" width="180%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="owl-broad" x="-40%" y="-50%" width="180%" height="200%"><feGaussianBlur stdDeviation="11"/></filter>
    <filter id="owl-edge-soft" x="-40%" y="-50%" width="180%" height="200%"><feGaussianBlur stdDeviation="2.3"/></filter>
    <linearGradient id="owl-socket-floor" x1=".23" y1=".03" x2=".68" y2=".96">
      <stop stop-color="#1D8BBE"/><stop offset=".17" stop-color="#4DBFDC"/>
      <stop offset=".45" stop-color="#89E4E9"/><stop offset=".76" stop-color="#C4FBEA"/>
      <stop offset="1" stop-color="#64D7E8"/>
    </linearGradient>
    <linearGradient id="owl-beak-enamel" x1=".25" y1=".12" x2=".72" y2=".89">
      <stop stop-color="#FFB353"/><stop offset=".25" stop-color="#FFA238"/>
      <stop offset=".64" stop-color="#F48823"/><stop offset="1" stop-color="#CE6018"/>
    </linearGradient>
    <linearGradient id="owl-brow-light" x1="0" y1=".2" x2=".94" y2=".7">
      <stop stop-color="#E3FFF8" stop-opacity=".05"/>
      <stop offset=".42" stop-color="#E3FFF8" stop-opacity=".8"/>
      <stop offset="1" stop-color="#C1FAF5" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="owl-bill-gloss" cx=".40" cy=".17" r=".78">
      <stop stop-color="#FFDE9B" stop-opacity=".62"/>
      <stop offset=".46" stop-color="#FFC16B" stop-opacity=".13"/>
      <stop offset="1" stop-color="#FFC16B" stop-opacity="0"/>
    </radialGradient>
    <g id="owl-pupil">
      <ellipse rx="23.4" ry="26.4" fill="#073B65"/>
      <circle cx="-6.4" cy="-8.4" r="4.7" fill="#F1FFFD"/>
    </g>
    <!-- Light from the unseen display spreads toward the cheeks and fades into air. -->
    <linearGradient id="owl-air-column" gradientUnits="userSpaceOnUse"
                    x1="200" y1="237" x2="200" y2="393">
      <stop stop-color="#FFE3A0" stop-opacity="0"/>
      <stop offset=".34" stop-color="#FFDF97" stop-opacity=".16"/>
      <stop offset=".64" stop-color="#FFD17A" stop-opacity=".38"/>
      <stop offset=".86" stop-color="#FFDA88" stop-opacity=".46"/>
      <stop offset="1" stop-color="#FFDB87" stop-opacity=".04"/>
    </linearGradient>
    <radialGradient id="owl-source-bloom">
      <stop stop-color="#FFF2C2" stop-opacity=".82"/>
      <stop offset=".34" stop-color="#FFE59B" stop-opacity=".52"/>
      <stop offset=".69" stop-color="#FFD17A" stop-opacity=".20"/>
      <stop offset="1" stop-color="#FFC26E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="owl-lit-rim" gradientUnits="userSpaceOnUse"
                    x1="207" y1="166" x2="207" y2="239">
      <stop stop-color="#FFDB88" stop-opacity="0"/>
      <stop offset=".55" stop-color="#FFD87F" stop-opacity=".11"/>
      <stop offset=".89" stop-color="#FFE8A1" stop-opacity=".65"/>
      <stop offset="1" stop-color="#FFF2C1" stop-opacity=".90"/>
    </linearGradient>
    <filter id="owl-air-soften" filterUnits="userSpaceOnUse" x="0" y="212" width="400" height="188">
      <feGaussianBlur stdDeviation="13 9"/>
    </filter>
    <!-- Diffuse light rises from below, catching the inward-facing side of each cheek. -->
    <radialGradient id="owl-shell-bounce" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
                    gradientTransform="translate(207 250) scale(197 114)">
      <stop stop-color="#FFE6A1" stop-opacity=".86"/>
      <stop offset=".44" stop-color="#FFD481" stop-opacity=".58"/>
      <stop offset=".79" stop-color="#FFD078" stop-opacity=".18"/>
      <stop offset="1" stop-color="#FFD078" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="owl-left-bounce" cx="0" cy="0" r="1"
                    gradientTransform="translate(.66 .93) scale(.88 .88)">
      <stop stop-color="#FFF3B9" stop-opacity=".98"/>
      <stop offset=".38" stop-color="#FFE38E" stop-opacity=".90"/>
      <stop offset=".68" stop-color="#FFD47B" stop-opacity=".51"/>
      <stop offset="1" stop-color="#FFD47B" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="owl-right-bounce" href="#owl-left-bounce"
                    gradientTransform="translate(.34 .93) scale(.88 .88)"/>
    <linearGradient id="owl-tip-bounce" x1=".5" y1=".24" x2=".5" y2="1">
      <stop stop-color="#FFD678" stop-opacity="0"/>
      <stop offset=".62" stop-color="#FFD278" stop-opacity=".22"/>
      <stop offset="1" stop-color="#FFF0A5" stop-opacity=".86"/>
    </linearGradient>
    <linearGradient id="owl-eye-bounce" x1="0" y1=".52" x2="0" y2="1">
      <stop stop-color="#FFD586" stop-opacity="0"/>
      <stop offset=".66" stop-color="#F4CF85" stop-opacity=".11"/>
      <stop offset="1" stop-color="#FFE7A0" stop-opacity=".48"/>
    </linearGradient>
  </defs>
  <g class="owl-screen-light" aria-hidden="true">
    <path d="M18 239C44 281 92 344 124 382Q199 389 276 382C308 344 356 281 382 239Z"
          fill="url(#owl-air-column)" filter="url(#owl-air-soften)"/>
    <ellipse cx="200" cy="336" rx="155" ry="64" fill="url(#owl-source-bloom)" opacity=".29"/>
    <ellipse cx="200" cy="367" rx="114" ry="27" fill="url(#owl-source-bloom)"/>
    <ellipse cx="200" cy="369" rx="69" ry="12" fill="url(#owl-source-bloom)" opacity=".52"/>
  </g>
  <g transform="translate(-6 68)">
    <g class="owl-head">
      <g clip-path="url(#owl-head-clip)">
        <use href="#owl-dot-head" fill="url(#owl-base)"/>
        <use href="#owl-dot-head" fill="url(#owl-crown)"/>
        <!-- Rolled silhouette: cool occlusion below and a soft glaze across the crown. -->
        <use href="#owl-dot-head" transform="translate(-2 -5)" fill="none" stroke="#1D43AB" stroke-width="19" opacity=".66" filter="url(#owl-broad)"/>
        <use href="#owl-dot-head" transform="translate(2 5)" fill="none" stroke="url(#owl-rim)" stroke-width="9" filter="url(#owl-soft)"/>
        <path d="M64 59C91 42 115 54 142 46S199 29 234 35" stroke="#D6FFFA" stroke-width="8" opacity=".4" fill="none" filter="url(#owl-soft)"/>
        <path d="M128 44C149 37 169 29 197 29C220 28 240 31 253 36C222 31 203 32 183 34C165 35 144 41 128 44Z" fill="#D8FFF1" opacity=".65" filter="url(#owl-edge-soft)"/>
        <g class="owl-screen-light">
          <use href="#owl-dot-head" fill="url(#owl-shell-bounce)"/>
          <use href="#owl-dot-head" fill="none" stroke="url(#owl-lit-rim)" stroke-width="7"
               filter="url(#owl-edge-soft)"/>
        </g>
        <g class="owl-face">
          <g fill="none" stroke="#C4F9EE" stroke-width="12" opacity=".55" filter="url(#owl-soft)" transform="translate(-2 -4)">
            <use href="#owl-left-socket"/><use href="#owl-right-socket"/>
          </g>
          <g fill="url(#owl-socket-floor)" filter="url(#owl-edge-soft)">
            <use href="#owl-left-socket"/><use href="#owl-right-socket"/>
          </g>
          <g fill="url(#owl-brow-light)" filter="url(#owl-edge-soft)">
            <path d="M62 102C78 68 107 60 133 69C158 77 176 101 186 121C170 98 151 81 132 75C104 66 79 78 62 102Z"/>
            <path d="M226 118C237 90 263 66 286 64C309 62 326 72 338 88C322 74 304 68 287 70C263 73 243 91 226 118Z"/>
          </g>
          <g clip-path="url(#owl-left-well)">
            <use href="#owl-left-socket" transform="translate(2.5 9)" fill="none" stroke="#205EA6" stroke-width="15" opacity=".46" filter="url(#owl-soft)"/>
          </g>
          <g clip-path="url(#owl-right-well)">
            <use href="#owl-right-socket" transform="translate(2.5 9)" fill="none" stroke="#166A99" stroke-width="15" opacity=".46" filter="url(#owl-soft)"/>
          </g>
          <g class="owl-screen-light">
            <use href="#owl-left-socket" fill="url(#owl-left-bounce)"/>
            <use href="#owl-right-socket" fill="url(#owl-right-bounce)"/>
          </g>
          <path d="M184 121C194 135 200 147 203 165" stroke="#BBF8EF" stroke-width="6" opacity=".5" fill="none" filter="url(#owl-soft)"/>
        </g>
        <g class="owl-crown-marks" fill="#087DAB" opacity=".52">
          <ellipse cx="187" cy="62" rx="5.1" ry="3" transform="rotate(24 187 62)"/>
          <ellipse cx="226" cy="62" rx="5.1" ry="3" transform="rotate(-24 226 62)"/>
          <ellipse cx="206.5" cy="73" rx="4" ry="3.3"/>
        </g>
      </g>
      <g class="owl-face">
        <use href="#owl-beak" fill="url(#owl-beak-enamel)"/>
        <use href="#owl-beak" fill="url(#owl-bill-gloss)"/>
        <use class="owl-screen-light" href="#owl-beak" fill="url(#owl-tip-bounce)"/>
        <g class="owl-gaze">
          <g class="owl-track">
            <g class="owl-blink">
              <use href="#owl-pupil" transform="translate(136 146)"/>
              <use href="#owl-pupil" transform="translate(280 146)"/>
              <g class="owl-screen-light" fill="url(#owl-eye-bounce)">
                <ellipse cx="136" cy="146" rx="23.4" ry="26.4"/>
                <ellipse cx="280" cy="146" rx="23.4" ry="26.4"/>
                <path d="M128.5 159Q136 161 143.5 159 M272.5 159Q280 161 287.5 159"
                      fill="none" stroke="#FFE5A1" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  </g>
</svg>`;
  const earFrames = [
    {offset:0, d:'path("M39.5 120C43.3 109.8 49.6 96.6 55.4 85.8C58.4 80.2 56.6 72.2 55.6 64.5C54.1 54.3 52.5 43.4 56.3 35.7C58.3 31.6 62.5 29.8 69.5 29.7C88.9 29.3 101.8 32.6 114.8 35.1C120.6 36.4 124.1 35.8 131.5 33.7C155 26.7 179.7 23.5 203 23.6C232 23.3 255.9 27.6 279.2 34.6C285.5 36.9 289 37.2 297.3 35.9C314.1 33.5 329.5 29.7 343.8 30.6C352.1 30.9 357.1 34.2 358.5 42C360.6 53.2 358.8 66.6 357.5 77.1C356.7 83.2 357.8 87.1 360.6 92.3C365.1 101 370 111.9 373.6 120C380.1 136.7 377.2 157 372.8 175.1C367.2 199.4 352.8 217 332 226.9C313.8 235.7 290.3 238.7 270.6 235.5C250.4 232.4 237.4 223.3 224.4 215.2C219.4 212 218.1 212.3 215.5 216.9C212.4 222.4 206.7 222.7 202.3 217C198.9 212.6 197.5 211.4 192.3 215.1C174.4 227.9 150.6 235 125 234.4C104.3 234.1 86.5 229.4 71.8 220C52.7 207.9 41.1 189.8 36.5 169C32.6 151.2 33.3 136.5 39.5 120Z")'},
    {offset:0.30769, d:'path("M39.5 120C43.3 109.8 49.6 96.6 55.4 85.8C58.4 80.2 56.87 72.93 56.68 67.39C56.62 61.06 56.4 53.87 60.68 47.45C62.7 43.4 66.83 41.41 73.48 40.37C91 34.93 102.59 34.72 114.84 35.2C120.6 36.4 124.1 35.8 131.5 33.7C155 26.7 179.7 23.5 203 23.6C232 23.3 255.9 27.6 279.2 34.6C285.5 36.9 289 37.2 297.3 35.9C314.1 33.5 329.5 29.7 343.8 30.6C352.1 30.9 357.1 34.2 358.5 42C360.6 53.2 358.8 66.6 357.5 77.1C356.7 83.2 357.8 87.1 360.6 92.3C365.1 101 370 111.9 373.6 120C380.1 136.7 377.2 157 372.8 175.1C367.2 199.4 352.8 217 332 226.9C313.8 235.7 290.3 238.7 270.6 235.5C250.4 232.4 237.4 223.3 224.4 215.2C219.4 212 218.1 212.3 215.5 216.9C212.4 222.4 206.7 222.7 202.3 217C198.9 212.6 197.5 211.4 192.3 215.1C174.4 227.9 150.6 235 125 234.4C104.3 234.1 86.5 229.4 71.8 220C52.7 207.9 41.1 189.8 36.5 169C32.6 151.2 33.3 136.5 39.5 120Z")', easing:"ease-in-out"},
    {offset:0.67308, d:'path("M39.5 120C43.3 109.8 49.6 96.6 55.4 85.8C58.4 80.2 56.51 71.98 55.25 63.62C53.27 52.24 51.21 40.21 54.86 32.12C56.85 28 61.07 26.26 68.19 26.45C88.21 27.58 101.54 31.95 114.79 35.07C120.6 36.4 124.1 35.8 131.5 33.7C155 26.7 179.7 23.5 203 23.6C232 23.3 255.9 27.6 279.2 34.6C285.5 36.9 289 37.2 297.3 35.9C314.1 33.5 329.5 29.7 343.8 30.6C352.1 30.9 357.1 34.2 358.5 42C360.6 53.2 358.8 66.6 357.5 77.1C356.7 83.2 357.8 87.1 360.6 92.3C365.1 101 370 111.9 373.6 120C380.1 136.7 377.2 157 372.8 175.1C367.2 199.4 352.8 217 332 226.9C313.8 235.7 290.3 238.7 270.6 235.5C250.4 232.4 237.4 223.3 224.4 215.2C219.4 212 218.1 212.3 215.5 216.9C212.4 222.4 206.7 222.7 202.3 217C198.9 212.6 197.5 211.4 192.3 215.1C174.4 227.9 150.6 235 125 234.4C104.3 234.1 86.5 229.4 71.8 220C52.7 207.9 41.1 189.8 36.5 169C32.6 151.2 33.3 136.5 39.5 120Z")', easing:"ease-in-out"},
    {offset:1, d:'path("M39.5 120C43.3 109.8 49.6 96.6 55.4 85.8C58.4 80.2 56.6 72.2 55.6 64.5C54.1 54.3 52.5 43.4 56.3 35.7C58.3 31.6 62.5 29.8 69.5 29.7C88.9 29.3 101.8 32.6 114.8 35.1C120.6 36.4 124.1 35.8 131.5 33.7C155 26.7 179.7 23.5 203 23.6C232 23.3 255.9 27.6 279.2 34.6C285.5 36.9 289 37.2 297.3 35.9C314.1 33.5 329.5 29.7 343.8 30.6C352.1 30.9 357.1 34.2 358.5 42C360.6 53.2 358.8 66.6 357.5 77.1C356.7 83.2 357.8 87.1 360.6 92.3C365.1 101 370 111.9 373.6 120C380.1 136.7 377.2 157 372.8 175.1C367.2 199.4 352.8 217 332 226.9C313.8 235.7 290.3 238.7 270.6 235.5C250.4 232.4 237.4 223.3 224.4 215.2C219.4 212 218.1 212.3 215.5 216.9C212.4 222.4 206.7 222.7 202.3 217C198.9 212.6 197.5 211.4 192.3 215.1C174.4 227.9 150.6 235 125 234.4C104.3 234.1 86.5 229.4 71.8 220C52.7 207.9 41.1 189.8 36.5 169C32.6 151.2 33.3 136.5 39.5 120Z")'}
  ];
  const scanFrames = [
    [0, 0, 0], [.06, 0, 0], [.20, -17, -2], [.29, -17, -2],
    [.44, 4, 0], [.49, 4, 0], [.62, 18, 2], [.72, 18, 2],
    [.85, -7, 3], [.90, -7, 3], [1, 0, 0]
  ].map(([offset, x, y]) => ({
    offset, transform: `translate(${x}px, ${y}px)`, easing: 'cubic-bezier(.39,0,.28,1)'
  }));
  const poses = {idle:'idle', thinking:'thinking', working:'working',
                 default:'idle', typing:'thinking', searching:'working'};
  const labels = {idle:'小易 · 待机', thinking:'小易 · 低头思考', working:'小易 · 努力工作'};

  // Flush the new CSS target before asking for the transition. Reduced motion has no wait.
  function settled(element, property) {
    getComputedStyle(element).getPropertyValue(property);
    return Promise.allSettled(element.getAnimations()
      .filter(animation => animation.transitionProperty === property)
      .map(animation => animation.finished));
  }

  class XiaoyiOwl extends HTMLElement {
    static observedAttributes = ['state', 'paused'];

    constructor() {
      super();
      const root = this.attachShadow({mode:'open'});
      root.append(template.content.cloneNode(true));
      this.art = root.querySelector('svg');
      this.head = root.querySelector('.owl-head');
      this.light = root.querySelector('.owl-screen-light');
      this.track = root.querySelector('.owl-track');
      this.outline = root.getElementById('owl-dot-head');
      this.revision = 0;
      this.visible = true;
      this.refreshActivity = this.refreshActivity.bind(this);
      this.applyState = this.applyState.bind(this);
    }

    get state() {
      const value = this.getAttribute('state');
      return Object.hasOwn(poses, value) ? value : 'default';
    }
    set state(value) {
      if (!Object.hasOwn(poses, value)) throw new TypeError('Unknown owl state: ' + value);
      this.setAttribute('state', value);
    }

    // A host that closes or unmounts the owl can wait for the visible return first.
    async returnToIdle() {
      this.state = 'idle';
      const movements = this.art.getAnimations({subtree:true})
        .filter(animation => animation.transitionProperty || animation === this.recenter);
      await Promise.allSettled(movements.map(animation => animation.finished));
    }

    connectedCallback() {
      this.setAttribute('role','img');
      this.preference = matchMedia('(prefers-reduced-motion: reduce)');
      this.preference.addEventListener('change', this.applyState);
      document.addEventListener('visibilitychange', this.refreshActivity);
      this.visible = true;
      this.observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.refreshActivity();
      });
      this.observer.observe(this);
      this.applyState();
    }

    disconnectedCallback() {
      ++this.revision;
      clearInterval(this.earTimer);
      this.earTimer = null;
      this.ear?.cancel();
      this.scan?.cancel();
      this.scan = null;
      this.recenter?.cancel();
      this.observer.disconnect();
      this.preference.removeEventListener('change', this.applyState);
      document.removeEventListener('visibilitychange', this.refreshActivity);
    }

    attributeChangedCallback(name, previous, next) {
      if (previous !== next && this.isConnected && this.preference) this.applyState();
    }

    get still() { return this.hasAttribute('paused') || this.preference.matches; }

    refreshActivity() {
      const suspended = !this.visible || document.hidden || this.still;
      this.art.toggleAttribute('data-suspended', suspended);
      if (this.scan && this.scan.playState !== (suspended ? 'paused' : 'running')) {
        if (suspended) this.scan.pause();
        else this.scan.play();
      }
      const twitch = !suspended && poses[this.state] === 'idle';
      if (twitch && !this.earTimer) {
        this.earTimer = setInterval(() => {
          this.ear = this.outline.animate(earFrames, {duration:260});
        }, 10000);
      } else if (!twitch) {
        clearInterval(this.earTimer);
        this.earTimer = null;
        if (suspended) this.ear?.cancel();
      }
    }

    stopScan() {
      if (this.still) this.recenter?.cancel();
      if (!this.scan) return;
      const from = getComputedStyle(this.track).transform;
      this.scan.cancel();
      this.scan = null;
      if (!this.still) {
        this.recenter = this.track.animate(
          [{transform:from}, {transform:'translate(0, 0)'}],
          {duration:260, easing:'cubic-bezier(.3,0,.25,1)'}
        );
      }
    }

    async applyState() {
      const revision = ++this.revision;
      const pose = poses[this.state];
      this.setAttribute('aria-label', labels[pose]);
      const returning = pose === 'idle' &&
        (this.art.hasAttribute('data-lit') || this.art.hasAttribute('data-returning'));
      this.art.toggleAttribute('data-returning', returning);
      this.art.toggleAttribute('data-bowed', pose !== 'idle');
      if (pose !== 'working' || this.still) this.stopScan();
      if (pose !== 'working') this.art.removeAttribute('data-lit');
      this.refreshActivity();
      if (pose !== 'working') return;

      // A working request can arrive halfway through a bow or directly from idle.
      await settled(this.head, 'transform');
      if (revision !== this.revision) return;
      this.art.setAttribute('data-lit', '');
      await settled(this.light, 'opacity');
      if (revision !== this.revision || this.still || this.scan) return;
      if (this.recenter?.playState === 'running') {
        await this.recenter.finished.catch(() => {});
        if (revision !== this.revision) return;
      }
      this.scan = this.track.animate(scanFrames, {duration:6000, iterations:Infinity});
      this.refreshActivity();
    }
  }
  customElements.define('xiaoyi-owl', XiaoyiOwl);
})();
