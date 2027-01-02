import test from 'node:test'
import assert from 'node:assert/strict'
import { mount } from '../engine.js'

test('a movement press released before the next frame is applied once, a held key keeps moving',()=>{
  let tick
  const frames=[], elapsed=[], elements=new Map()
  const noop=()=>{}
  const $=id=>{
    if (!elements.has(id)) elements.set(id,Object.assign(new EventTarget(),{
      setAttribute:noop,focus:noop,getContext:()=>({setTransform:noop,clearRect:noop,save:noop,restore:noop})
    }))
    return elements.get(id)
  }
  // The game loop sees one update per frame even if several events arrived.
  globalThis.window=$('window')
  globalThis.document=$('document')
  globalThis.requestAnimationFrame=fn=>{tick=fn}
  globalThis.cancelAnimationFrame=noop
  const mounted=mount({id:'test'},({keys})=>({
    draw:noop,update:dt=>{frames.push(keys.has('ArrowRight')); elapsed.push(dt)}
  }),{$,read:()=>0,audio:{stop:noop,release:noop}})
  const send=type=>window.dispatchEvent(Object.assign(new Event(type),{key:'ArrowRight'}))
  const start=performance.now()
  send('keydown')
  send('keyup')
  tick(start+20)
  tick(start+40)
  send('keydown')
  tick(start+60)
  tick(start+80)
  send('keyup')
  tick(start+100)
  assert.deepEqual(frames,[true,false,true,true,false])
  send('keydown')
  send('keyup')
  tick(start+300)
  mounted.destroy()
  assert.deepEqual(frames.slice(5),[true,false,false])
  assert.ok(elapsed.every(dt=>dt<=.04))
  assert.equal(elapsed.slice(5).reduce((a,b)=>a+b),.1)
})
