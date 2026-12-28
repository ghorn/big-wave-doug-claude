// The small pictures of the menus: lines of one width on a square of 24, in the colour of the words beside them.
const D = {
  back: 'M14.5 5.5 8 12l6.5 6.5', options: 'M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9M15 5.3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM9 14.3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z',
  watch: 'M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z', sound: 'M4 9.6v4.8h3.4L12 18.6V5.4L7.4 9.6zM15.4 9a4.2 4.2 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2', mute: 'M4 9.6v4.8h3.4L12 18.6V5.4L7.4 9.6zM15.8 9.6l4.8 4.8M20.6 9.6l-4.8 4.8',
  lab: 'M2.8 17.5c5.2 0 6-10.5 12-10.5 3.6 0 5.4 2.6 5.4 4.8 0 1.6-1.2 2.7-2.7 2.7-1.3 0-2.2-.9-2.2-2M12 17.5h9.2',
  place: 'M12 21s-6.6-5.9-6.6-11a6.6 6.6 0 0 1 13.2 0c0 5.1-6.6 11-6.6 11zM12 7.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z', rider: 'M12 4.2a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zM5 20c.5-3.9 3.3-6 7-6s6.500 2.100 7 6', gear: 'M19.600 4.400C13.500 4.200 5 11.800 4.400 19.600c7.800-.6 15.400-9.100 15.200-15.200zM8.300 15.700l8-8', start: 'M6 21V4M6 4.800c4-2 7 2 12 0v8.400c-5 2-8-2-12 0', sky: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.800v2.200M12 19v2.200M2.800 12H5M19 12h2.200M5.500 5.500 7 7M17 17l1.500 1.500M5.500 18.500 7 17M17 7l1.500-1.500',
  view: 'M5.200 6.800h7.600a2 2 0 0 1 2 2v6.400a2 2 0 0 1-2 2H5.200a2 2 0 0 1-2-2V8.800a2 2 0 0 1 2-2zM14.800 10.800l6-3.200v8.800l-6-3.200',
  again: 'M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.800 3.600v4.200h-4.200', change: 'M4 8h13M13.500 4.500 17 8l-3.500 3.500M20 16H7M10.500 12.500 7 16l3.500 3.500', film: 'M4 5.500h16v13H4zM10.300 9.200v5.600l4.600-2.800z', help: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM9.600 9.600c0-1.500 1.100-2.400 2.500-2.400s2.400.9 2.400 2.200c0 1.800-2.500 2-2.500 3.900M12 16.600v.1', quit: 'M14 4.500H6v15h8M10.500 12h10M17 8.500l3.500 3.500-3.500 3.500'
};
export const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${D[name]}"/></svg>`;
// Puts a picture before the words of every element that asks for one with data-ico.
export function dress(root = document) { for (const e of root.querySelectorAll('[data-ico]:not(.dressed)')) { e.classList.add('dressed'); e.insertAdjacentHTML('afterbegin', icon(e.getAttribute('data-ico'))); } }
