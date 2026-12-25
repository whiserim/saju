// Only move the highlight on the glass under the pointer, never on the full chart.
export function glassLight() {
  if (!window.matchMedia || !window.requestAnimationFrame) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce)')
  const surfaces = '.actions, .sections, #birthForm, .primary, .outline, .stepper, .arrows button, .stored button, .modalHead button, .seg, .glassSwitch input'
  let lit, frame, pointer

  function clear() {
    if (frame) cancelAnimationFrame(frame)
    frame = pointer = null
    if (!lit) return
    lit.style.removeProperty('--gx')
    lit.style.removeProperty('--gy')
    lit = null
  }
  function paint() {
    frame = null
    if (!lit.isConnected) return clear()
    const box = lit.getBoundingClientRect()
    lit.style.setProperty('--gx', Math.round(pointer.clientX - box.left) + 'px')
    lit.style.setProperty('--gy', Math.round(pointer.clientY - box.top) + 'px')
  }
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduce.matches) return clear()
    const target = event.target.closest(surfaces)
    if (lit !== target) clear()
    if (!target) return
    lit = target
    pointer = event
    if (!frame) frame = requestAnimationFrame(paint)
  }, {passive:true})
  document.addEventListener('pointerleave', clear)
  window.addEventListener('scroll', clear, {passive:true})
  window.addEventListener('blur', clear)
  reduce.addEventListener('change', clear)
}
