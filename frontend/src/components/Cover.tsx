import { memo, useId } from 'react'

const palettes = {
  pulse: ['#65fff5','#009bbc','#06112b'],
  tide: ['#99f6ff','#4265ff','#130f37'],
  orbit: ['#ffc796','#fe607e','#290f39'],
  haze: ['#eeccff','#945cff','#11153d']
}

export const Cover = memo(function Cover({ song = 'pulse' }: {song?: string}) {
  const id = useId().replace(/:/g, '')
  const [light, mid, dark] = palettes[song] || palettes.pulse
  const shift = Object.keys(palettes).indexOf(song) * .9
  return <svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 400 400" aria-hidden="true" className="cover">
    <defs>
      <radialGradient id={id+'sky'} cx=".63" cy=".43" r=".67">
        <stop stopColor={mid}/><stop offset=".63" stopColor={dark}/><stop offset="1" stopColor="#050910"/>
      </radialGradient>
      <linearGradient id={id+'sun'} x2=".2" y2="1">
        <stop stopColor="#fff"/><stop offset=".5" stopColor={light}/><stop offset="1" stopColor={mid}/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill={'url(#'+id+'sky)'}/>
    {Array.from({length:95},(_,i)=><circle key={i} cx={i*153%400} cy={i*i*31%225} r={i%3*.4} fill="white" opacity=".6"/>)}
    <circle cx="249" cy="157" r="100" stroke={light} opacity=".4" fill="none" strokeWidth=".6"/>
    <circle cx="249" cy="157" r="80" fill={'url(#'+id+'sun)'}/>
    {[0,1,2].map(layer => <g key={layer}>
      {Array.from({length:36},(_,i)=>{
        const path = Array.from({length:81},(_,x)=>{
          const y = 210 + layer*49 + i*2.65 + 47*Math.sin(x*.081 + layer*2 + shift + i*.035) + 15*Math.sin(x*.172 + layer - i*.06)
          return (x?'L':'M') + (x*5) + ',' + y.toFixed(1)
        }).join('')
        return <path key={i} d={path+(i?'':'V410H0Z')} fill={i?'none':dark} stroke={light} strokeWidth={i?'.85':'2'} strokeOpacity={1-i/42}/>
      })}
    </g>)}
  </svg>
})
