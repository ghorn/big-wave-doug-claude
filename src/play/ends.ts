// A list that goes on below the edge fades out there, and only then. The mark at its end tells: while it is out of sight there is more to come. In CSS: .goes-on. (Hidden it counts as out of sight too: nobody sees that, and once shown it is told right.)
export function watchEnds(which: string) {
  const look = new IntersectionObserver(list => { for (const e of list) e.target.parentElement?.classList.toggle('goes-on', !e.isIntersecting); });
  for (const box of document.querySelectorAll(which)) { const end = Object.assign(document.createElement('i'), { className: 'end' }); end.setAttribute('aria-hidden', 'true'); box.append(end); look.observe(end); new MutationObserver(() => { if (box.lastElementChild !== end) box.append(end); }).observe(box, { childList: true }); } // whoever fills the box anew has the mark put back
}
