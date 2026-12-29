import styles from "./collections.module.css"

function Kite({ x, y, size, color }: { x: number, y: number, size: number, color: string }) {
  return <g transform={"translate(" + x + " " + y + ") scale(" + size + ")"}>
    <g className={styles.kite}>
      <path d="M0 0Q-26 47-78 65T-196 113" stroke="#9a623e" strokeWidth=".8" fill="none" />
      <g transform="rotate(22)">
        <path d="M0-32 30-3 0 28-30-3Z" fill={color}/>
        <path d="M0-32 30-3 0 28Z" fill="#812d40" opacity=".34"/>
        <path d="M-30-3Q0-28 30-3M0-32V28" stroke="#fff3ce" fill="none"/>
        <path d="M0 24 10 39Q0 35-10 39Z" fill={color}/>
      </g>
    </g>
  </g>
}

function Skyline({ lit }: { lit: boolean }) {
  return <>
    <path fill="currentColor" opacity=".22" d="M0 160V96H28V85H50V112H83V89H99V75L115 60 131 75V95H151V108H178V80H194V105H238V82H261V100H276V86H318V108H348V81H385V106H423V96H440V160Z"/>
    {Array.from({length: 9}, (_, i) => (
      <g key={i} transform={"translate(" + (i*52-15) + " " + [119,98,128,109,120,87,108,113,90][i] + ")"}>
        <path d="M0 0H53V80H0Z" fill={["#bd5843","#eab566","#dc7958","#ffd58c"][i%4]}/>
        <path d="M0 0H12V80H0Z" opacity=".18" fill="#632849"/>
        <path d="M-2 0H54M0 30H52" fill="none" stroke="#83384a" strokeWidth="3"/>
        {[17,34].map(x => <path key={x} transform={"translate("+x+" 6)"} fill={lit ? "#ffef99" : "#893d42"} d="M0 18V6Q5-4 10 6V18Z M0 48V36Q5 26 10 36V48Z"/>)}
        {lit && <path d="M0 2Q26 19 52 2" fill="none" stroke="#fffce4" strokeDasharray="1 6" strokeWidth="3" strokeLinecap="round"/>}
      </g>
    ))}
    <path d="M0 156Q120 130 296 154L440 133V160H0Z" fill="#8d4041"/>
  </>
}

export function SeasonArt({ theme }: { theme: string }) {
  const city = ["diwali","uttarayan","navratri"].includes(theme)
  const warm = theme === "summer"
  const christmas = theme === "christmas"
  const rain = theme === "monsoon"
  return <svg viewBox="0 0 440 160" aria-hidden="true" className={styles.scene}>
    <circle cx="319" cy="68" r="60" fill="#fffefa" opacity=".35"/>
    <circle cx="319" cy="68" r="43" fill={rain ? "#fffdf1" : "#ffbd56"}/>
    <g fill="white" opacity=".82" className={styles.clouds}>
      <path d="M10 63Q10 52 31 55C34 25 75 29 81 51Q104 46 109 63Z"/>
      <path d="M340 46Q346 37 362 39Q383 6 401 37Q418 33 427 46Z"/>
    </g>
    {city ? <>
      <Skyline lit={theme !== "uttarayan"} />
      {theme === "uttarayan" ? <>
        <Kite x={244} y={41} size={1} color="#e0482b"/>
        <Kite x={124} y={38} size={.66} color="#2c866e"/>
        <Kite x={383} y={57} size={.56} color="#84385c"/>
      </> : <>
        <path d="M-20 0Q214 98 460 0" stroke="#a06739" fill="none"/>
        {Array.from({length: 11},(_,i) => (
          <g key={i} transform={"translate("+(20+40*i)+" "+(49-(i-5)**2*1.32)+")"}>
            {theme === "diwali" ? <g className={styles.glow}>
              <path d="M0-3V10" stroke="#923b43"/>
              <path d="M-8 12 0 7 8 12 5 23H-5Z" fill="#ba3d41"/>
              <path d="M-3 12H3L2 21H-2Z" fill="#ffdf66"/>
            </g> : <path d="M-14 0 0 22 14 0Z" fill={["#d8404f","#914991","#e08c30","#137f76"][i%4]}/>}
          </g>
        ))}
      </>}
    </> : <>
      <path fill={warm ? "#f0ad73" : "#95c2b4"} d="M0 85 44 47 101 81 155 17 253 108 306 79 354 104 408 57 440 77V160H0Z"/>
      {!warm && <path d="M114 64 155 17 205 64 170 46 162 56 144 43Z" fill="#fffdf6"/>}
      <path fill={warm ? "#dc8552" : "#548e82"} d="M0 79Q130 147 231 92T440 85V160H0Z"/>
      <path d="M0 121Q60 94 211 130T440 111V160H0Z" fill={warm ? "#fae0a3" : "#c5dfce"}/>
      <path d="M0 130Q77 157 180 132T440 136V160H0Z" fill={warm ? "#a64d41" : "#205853"}/>
      {[8,52,90,325,358,397,433].map((x,i) => <path key={x} transform={"translate("+x+" 144) scale("+(i%3===0 ? 1.1 : .74)+")"}
        d="M0-81 15-52 8-52 22-29 13-29 27-4H4V8H-4V-4H-27L-13-29H-22L-8-52H-15Z" fill={warm ? "#823f34" : "#153f3e"}/>)}
      {christmas && <g>
        <path d="M357 27l4 9 10 1-8 6 3 10-9-5-9 5 3-10-8-6 10-1Z" fill="#ffcd59"/>
        <path d="M357 43l-24 35h12l-23 28h14l-25 35h90l-25-35h14l-23-28h12Z" fill="#106353"/>
        <path d="M346 65q10 10 24 0m-33 25q19 17 42 0m-52 27q30 23 58 0" stroke="#ffce6a" strokeWidth="5" strokeDasharray="1 10" strokeLinecap="round" fill="none" className={styles.glow}/>
        <path d="M320 133h21v20h-21zM370 124h26v29h-26z" fill="#c44235"/>
        <path d="M330 133v20m53-29v29" stroke="#ffdc87" strokeWidth="4"/>
      </g>}
      {(christmas || theme === "winter") && <g className={styles.snow}>
        {Array.from({length: 24}, (_,i) => <circle key={i} cx={(i*83)%440} cy={(i*37)%112} r={1+i%3*.5} fill="white"/>)}
      </g>}
      <ellipse cx="216" cy="146" rx="93" ry="6" fill="#122f30" opacity=".32"/>
      <path d="M151 140 194 79 258 84 290 143 225 147Z" fill="#f1843f"/>
      <path d="M151 140 194 79 225 147Z" fill="#ffcb65"/>
      <path d="M164 141 194 79 203 145Z" fill="#693538"/>
      <path d="M126 147 194 79 258 84 311 147M193 81 226 147" fill="none" stroke="#fff3c9" strokeWidth="1.5"/>
      <path d="M105 103q12 14 37 6t36-8" stroke="#3d4537" fill="none"/>
      <path className={styles.glow} d="M105 104q12 14 37 6t36-8" stroke="#ffdf77" strokeDasharray="1 8" strokeLinecap="round" strokeWidth="4" fill="none"/>
      {rain && <path d="M5 42l-10 20m56-1-9 18m98-68-10 20m68 31-10 20m210-25-10 20m-75-31-10 20m-25-36-10 20m-151-23-10 20" stroke="white" strokeWidth="3" className={styles.rain}/>}
    </>}
  </svg>
}
