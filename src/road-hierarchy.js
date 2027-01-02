import {tmLower,tmService} from './tamaka-plan.js'
import {bpLower,bpService} from './bangarpet-plan.js'
import {nh75Service,nh75Lower} from './nh75-plan.js'
// OSM highway classes describe network function, not surveyed carriageway
// widths. Keep original geometry/source widths and adjust only the rendered
// paved ribbon inside the already modelled road + shoulder envelope.
const main=new Set(['motorway','trunk','primary','secondary'])
export const roadClass=s=>main.has(s.type)?'arterial':s.type==='tertiary'||s.type==='unclassified'||s.type?.endsWith('_link')?'collector':s.type==='service'?'service':'local'
export function pavedWidth(s){
 if(nh75Service(s)||nh75Lower(s))return Math.max(s.w,6.4)
 if(tmLower(s)||tmService(s)||bpLower(s)||bpService(s))return s.w
 const w=s.w
 if(s.source!=='estimate'||!Number.isFinite(w))return w
 const kind=roadClass(s)
 if(kind==='arterial')return w+(s.oneway?.36:.76)
 if(kind==='collector')return s.type==='tertiary'?w+.26:s.type==='unclassified'?Math.max(3.6,w-.44):w
 if(kind==='service')return Math.max(2.65,w-.65)
 return Math.max(2.8,w-.72)
}
export const roadClassLabel=s=>({arterial:'Main arterial',collector:'Collector / commercial connector',service:'Service / access lane',local:'Neighbourhood street'})[roadClass(s)]
// Colours are original procedural surface approximations, not measurements
// of individual streets. Warm dust in the narrow lane shoulders contrasts
// with charcoal asphalt on the heavily travelled, divided routes.
const palettes={
 arterial:[0x8d867d,0x797973,0x646663,0x6c6d68,0x646663,0x797973,0x8d867d],
 collector:[0x9b9286,0x898681,0x81827e,0x858680,0x81827e,0x898681,0x9b9286],
 local:[0xb1a18e,0xada498,0x9e9b94,0xa5a198,0x9e9b94,0xada498,0xb1a18e],
 service:[0xb5a18b,0xb2a797,0xa39b8e,0xada497,0xa39b8e,0xb2a797,0xb5a18b]
}
export const roadPalette=s=>(nh75Service(s)||nh75Lower(s))?[0xafa18d,0xa39e92,0x99968c,0x9e9b90,0x99968c,0xa39e92,0xafa18d]:(tmLower(s)||bpLower(s))?[0x827e76,0x656565,0x535657,0x595b59,0x535657,0x656565,0x827e76]:(tmService(s)||bpService(s))?[0xada08a,0x84817a,0x747775,0x797974,0x747775,0x84817a,0xada08a]:palettes[roadClass(s)]
export const roadMapColor=s=>({arterial:'#b6bcba',collector:'#899c9c',local:'#587579',service:'#455e61'})[roadClass(s)]
