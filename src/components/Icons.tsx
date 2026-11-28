type P = { size?: number };
const base = (size = 22) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' as const, 'stroke-linejoin': 'round' as const,
  'aria-hidden': true,
});

export const IconSpeaker = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" /><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" /></svg>
);
export const IconHome = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 11 12 4.5 20 11" /><path d="M6 9.8V19.5h12V9.8" /></svg>
);
export const IconCards = ({ size }: P) => (
  <svg {...base(size)}><rect x="5" y="6" width="12" height="15" rx="2.5" /><path d="M8.5 3.5h8a2.5 2.5 0 0 1 2.5 2.5v11" /></svg>
);
export const IconList = ({ size }: P) => (
  <svg {...base(size)}><path d="M9 7h11M9 12h11M9 17h11" /><circle cx="4.5" cy="7" r=".8" /><circle cx="4.5" cy="12" r=".8" /><circle cx="4.5" cy="17" r=".8" /></svg>
);
export const IconLetter = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 19.5V9a4 4 0 0 1 8 0v10.5" /><circle cx="17.5" cy="16" r="3" /><path d="M5 13h8" /></svg>
);
export const IconGear = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></svg>
);
export const IconSparkle = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 4l1.8 4.7L18.5 10.5l-4.7 1.8L12 17l-1.8-4.7L5.5 10.5l4.7-1.8z" /><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" /></svg>
);
export const IconBack = ({ size }: P) => (
  <svg {...base(size)}><path d="M15 5l-7 7 7 7" /></svg>
);
