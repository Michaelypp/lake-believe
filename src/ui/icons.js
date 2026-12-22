// Small line icons for lenses, weather and buttons. 24 x 24, drawn with currentColor.
const S = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${extra}</svg>`;
const dot = (x, y, r = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const disc = (c) => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="${c}"/><path d="M6.6 9.2A6.2 6.2 0 0 1 10 6.3" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/></svg>`;

export const GEAR_ICON = {
  wide: S('<path d="M12 19 3 6M12 19l9-13"/><path d="M4.5 6.6a13 13 0 0 1 15 0"/>'),
  tele: S('<path d="M12 20 8.6 4M12 20l3.4-16"/><path d="M8.6 4h6.8"/>', dot(12, 20, 1.4)),
  fish: S('<circle cx="12" cy="12" r="9"/><path d="M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18M3 12h18"/>'),
  redf: disc('#ee4b34'), yellowf: disc('#ffcb2b'), bluef: disc('#2b62ea'), whitef: disc('#f3efe6'),
  mono: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#f3efe6"/><path d="M12 3a9 9 0 0 1 0 18z" fill="#17131f"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  macro: S('<circle cx="12" cy="8.5" r="2.4"/><path d="M12 6.1c-1-4 1-4 0 0M14.4 8.5c4-1 4 1 0 0M9.6 8.5c-4 1-4-1 0 0M12 10.9V21M12 17c-3 0-4.5-1.4-5-3M12 19c3 0 4.5-1.4 5-3"/><path d="M8.7 5.2 10.3 6.800M15.300 5.200 13.700 6.800M8.700 11.800l1.600-1.600M15.300 11.800l-1.600-1.600"/>'),
  golden: S('<path d="M3 17h18M6 21h12"/><path d="M6.500 17a5.500 5.500 0 0 1 11 0"/><path d="M12 5v2.500M4.500 9.500l1.700 1.400M19.500 9.500l-1.700 1.400"/>'),
  first: S('<path d="M9 7.500 12.500 5v14"/><path d="M8.500 19h8"/>'),
  last: S('<path d="M4 5h12v14H4zM4 9h12M4 15h12"/><path d="M20 5v14"/>'),
  long: S('<path d="M3 16c4 0 4-8 9-8s5 8 9 8"/>', dot(3, 16) + dot(21, 16)),
  shaky: S('<path d="M8 5h8v14H8z"/><path d="M4.500 8 3 10l1.500 2L3 14l1.500 2M19.500 8 21 10l-1.500 2 1.500 2-1.500 2"/>'),
  tripod: S('<path d="M8 4h8v5H8zM12 9v3M12 12 6 21M12 12l6 9M12 12v9"/>'),
  yarn: S('<circle cx="11" cy="11" r="7.500"/><path d="M5 7.500c4 0 9 4 9.500 10M8 4.300c4.500.7 9 4.700 10 8.700M4 13c3-.5 6 1.500 7 5"/><path d="M16.500 16.500C18 20 20 20.500 21.500 20"/>'),
  twins: S('<circle cx="8.500" cy="12" r="5"/><circle cx="15.500" cy="12" r="5"/>'),
  loner: S('<circle cx="12" cy="12" r="8.500" stroke-dasharray="2.500 4"/>', dot(12, 12, 2.6)),
  crowd: S('<path d="M3 19c.5-4 7.500-4 8 0M13 19c.5-4 7.500-4 8 0M8 13.500c.5-3.500 7.500-3.500 8 0"/>', dot(7, 12.500, 2) + dot(17, 12.500, 2) + dot(12, 7.500, 2.200)),
  sym: S('<path d="M12 3v18" stroke-dasharray="2 3.500"/><path d="M9 7v10l-6-5zM15 7v10l6-5z"/>'),
  four: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12V3a9 9 0 0 1 9 9z" fill="#ffcb2b"/><path d="M12 12h9a9 9 0 0 1-9 9z" fill="#2b62ea"/><path d="M12 12v9a9 9 0 0 1-9-9z" fill="#f3efe6"/><path d="M12 12H3a9 9 0 0 1 9-9z" fill="#ee4b34"/></svg>',
  album: S('<path d="M5 4h14v16H5zM9 4v16"/><path d="M12 9h4v4h-4z"/>'),
  heart: S('<path d="M12 20C5 15 3.500 11.500 3.500 8.800A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 8.500 1.600C20.500 11.500 19 15 12 20z"/>'),
  note: S('<path d="M4 4h16v11l-5 5H4z"/><path d="M20 15h-5v5M8 9h8M8 13h4"/>'),
  watch: S('<circle cx="12" cy="13.500" r="7"/><path d="M12 10v3.500l2.500 1.500M10 3h4M12 3v3.500"/>'),
  roll: S('<path d="M4 7h9v12H4zM6 7V5h5v2"/><path d="M13 9h7v8h-7M16 9v2M16 15v2M19 9v2M19 15v2"/>'),
  tidy: S('<path d="M4 8h16l-1.500 12h-13zM8 8V5h8v3"/><path d="M9.500 14h5"/>'),
  hoard: S('<path d="M3 20h8v-6H3zM13 20h8v-6h-8zM8 14h8V8H8zM10 8h4V4h-4z"/>'),
  still: S('<path d="M12 3 7 11h10zM3 12.500h18"/><path d="M8 15.500h8M9.500 18.500h5" stroke-dasharray="3 2"/>'),
};

export const WEATHER_ICON = {
  clear: S('<circle cx="12" cy="12" r="4.500"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>'),
  fog: S('<path d="M4 8h13M7 12h13M4 16h11M18 16h2"/>'),
  upside: S('<path d="M12 21V7M7 12l5-5 5 5" transform="rotate(180 12 12.500)"/><path d="M5 3.500h14"/>'),
  blink: S('<path d="M3 10c5 6 13 6 18 0M6 14l-1.500 2.500M12 15v3M18 14l1.500 2.500"/>'),
  solstice: S('<path d="M3 17h18"/><path d="M8 17a4 4 0 0 1 8 0M12 3v6M9 6.500 12 9.500l3-3"/>'),
  rain: S('<path d="M7 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.500 1 3.500 3.500 0 0 1 0 7z"/><path d="M8.500 17.500 7.500 20M12.500 17.500l-1 2.500M16.500 17.500l-1 2.500"/>'),
  wind: S('<path d="M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h7"/>'),
  meteor: S('<path d="M20 4 11 13M21 9l-6 6M15 3 9.500 8.500"/><circle cx="7.500" cy="16.500" r="3.500"/>'),
  eyes: S('<path d="M2.500 12c4-7 15-7 19 0-4 7-15 7-19 0z"/>', dot(12, 12, 3)),
  slip: S('<path d="M3 9.500c4.500-5.500 13.500-5.500 18 0"/><path d="M6.500 12.500c1.500-2 3.500-3 5.500-3s4 1 5.500 3" opacity=".6"/><path d="M12 14c-1.700 2.300-2.500 3.500-2.500 4.600a2.500 2.500 0 0 0 5 0c0-1.100-.800-2.300-2.500-4.600z"/>'),
  eclipse: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500" fill="#ffb14a"/><circle cx="12" cy="12" r="7.200" fill="#17131f"/></svg>',
};

export const UI_ICON = {
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.800l2.800 6 6.600.800-4.900 4.500 1.300 6.500L12 17.400l-5.800 3.200 1.300-6.500L2.600 9.600l6.600-.800z" fill="currentColor"/></svg>',
  book: S('<path d="M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6v14"/>'),
  gear: S('<circle cx="12" cy="12" r="3"/><path d="M12 3.500v2.700M12 17.800v2.700M3.500 12h2.700M17.800 12h2.700M6 6l1.900 1.900M16.100 16.100 18 18M6 18l1.900-1.900M16.100 7.900 18 6"/>'),
  play: S('<path d="M7 4.500v15l12-7.500z"/>'),
  pause: S('<path d="M8.500 5v14M15.500 5v14"/>'),
  close: S('<path d="M5 5l14 14M19 5 5 19"/>'),
  light: S('<path d="M3 17h18"/><path d="M6.500 17a5.500 5.500 0 0 1 11 0M12 5v3M4.800 9.800l1.700 1.400M19.200 9.800l-1.700 1.400"/>'),
  film: S('<path d="M4 5h16v14H4zM8 5v14M16 5v14M4 9.500h4M4 14.500h4M16 9.500h4M16 14.500h4"/>'),
  left: S('<path d="M15 5l-7 7 7 7"/>'), right: S('<path d="M9 5l7 7-7 7"/>'),
  turn: S('<path d="M4 12c0-3 3.500-5 8-5s8 2 8 5-3.500 5-8 5"/><path d="M15 13.500 12 17l3 3.500"/>'),
};
