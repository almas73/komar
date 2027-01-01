// Beethoven, Op. 27 No. 2, I, mm. 1–11. Breitkopf & Härtel, Leipzig,
// Beethovens Werke, Serie 16, No. 137 (1862), plate B.137, p. 1.
// Triplets in MIDI pitches, plus bass and melody attacks by triplet offset.
const opening = [56,61,64]
const beats = [
  [opening,opening,opening,opening],
  [opening,opening,opening,opening],
  [57,61,64, 57,61,64, 57,62,66, 57,62,66],
  [56,60,66, 56,61,64, 56,61,63, 54,60,63],
  [opening,opening,opening,opening],
  [56,63,66, 56,63,66, 56,63,66, 56,63,66],
  [56,61,64, 56,61,64, 57,61,66, 57,61,66],
  [56,61,64, 56,61,64, 57,61,66, 57,63,66],
  [56,59,64, 56,59,64, 56,59,64, 56,59,64],
  [55,59,64, 55,59,64, 55,59,64, 55,59,64],
  [55,59,65, 55,59,65, 55,59,65, 55,59,65],
].flat(2)
const bass = new Map([[0,37],[12,35],[24,33],[30,30],[36,32],[42,32],[48,37],[60,36],[72,37],[78,30],[84,35],[90,35],[96,40],[108,40],[120,38]])
const melody = new Map([[57,68],[60,68],[69,68],[72,68],[78,69],[84,68],[90,71],[96,64],[117,67],[120,67],[129,67]])

// One clock drives the piano, the hands and the pauses between attempts.
export function practice(lines) {
  const random=(a,b)=>a+Math.random()*(b-a)
  let cursor=0, next=0, untilSlip=Math.floor(random(26,37))
  let line=-1, recovering=false, progress=0
  const remaining=[]
  let previous=-1
  return (now,interruption=0)=>{
    if(interruption){
      next=now+interruption
      untilSlip=Math.max(12,untilSlip)
      recovering=true
      return
    }
    if(now<next)return
    const index=cursor
    // Let the first melody come through. Later attempts have longer clean runs.
    const slip=--untilSlip<=0 && (index<54 || index>=78)
    const stop=slip && !recovering && Math.random()<.65
    const root=bass.get(index)
    let note=beats[index]
    if(slip) {
      note=(!stop && Math.random()<.5) ? previous : note+(Math.random()<.5?-1:1)
      untilSlip=Math.floor(random(21,36)+progress)
    }
    const event={
      note, bass:root, melody:slip?null:melody.get(index),
      accent:index%3===0, mistake:slip, line:null,
      bassDuration:index%12===0 && !bass.has(index+6)?3.5:1.75
    }
    let delay=random(.288,.328)*(recovering?1.23:1)
    recovering=false
    if(slip){
      if(stop){
        if(!remaining.length){
          for(let i=0;i<lines.length;i++)remaining.push(i)
          for(let i=remaining.length-1;i>0;i--){
            const j=Math.floor(random(0,i+1))
            ;[remaining[i],remaining[j]]=[remaining[j],remaining[i]]
          }
          if(remaining.at(-1)===line)remaining.reverse()
        }
        line=remaining.pop()
        event.line=line
        delay=lines[line].duration+random(.58,.87)
        // Retry just the missed note, without replaying the whole triplet.
      }else delay=random(.56,.86)
      recovering=true
    }else{
      cursor=(index+1)%beats.length
      if(cursor===0){
        delay=1.72
        progress=Math.min(24,progress+8)
        untilSlip=Math.max(untilSlip,24+progress)
      }
    }
    previous=note
    next=now+delay
    return event
  }
}
