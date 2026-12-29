// Iconos de la app, copiados del tablero «Iconos» del diseño de Julián: trazo blanco de 1,5 en un cuadro de 24, con la
// pieza principal en rojo.

type Shape = readonly ['rect' | 'path' | 'circle', Readonly<Record<string, string | number>>];

export const ICON_SHAPES = {
  week: [
    ['rect', { x: 3.25, y: 4.75, width: 17.5, height: 16, rx: 2 }],
    ['rect', { x: 3.25, y: 4.75, width: 17.5, height: 4.75, rx: 2, fill: '#b32424', stroke: 'none' }],
    ['path', { d: 'M3.250 9.500h17.500M7.750 2.500v4M16.250 2.500v4' }],
    ['rect', { x: 6, y: 12, width: 2.6, height: 2.6, rx: 0.5, fill: 'currentColor', fillOpacity: 0.5, stroke: 'none' }],
    ['rect', { x: 10.7, y: 12, width: 2.6, height: 2.6, rx: 0.5, fill: '#b32424', stroke: 'none' }],
    [
      'rect',
      { x: 15.4, y: 12, width: 2.6, height: 2.6, rx: 0.5, fill: 'currentColor', fillOpacity: 0.5, stroke: 'none' },
    ],
    ['rect', { x: 6, y: 16, width: 2.6, height: 2.6, rx: 0.5, fill: 'currentColor', fillOpacity: 0.5, stroke: 'none' }],
    [
      'rect',
      { x: 10.7, y: 16, width: 2.6, height: 2.6, rx: 0.5, fill: 'currentColor', fillOpacity: 0.5, stroke: 'none' },
    ],
  ],
  routines: [
    ['rect', { x: 4.25, y: 4.5, width: 15.5, height: 16.75, rx: 2 }],
    ['rect', { x: 8.25, y: 2.5, width: 7.5, height: 4, rx: 1, fill: '#0a0a0a' }],
    ['rect', { x: 8.25, y: 2.5, width: 7.5, height: 4, rx: 1, fill: '#b32424', stroke: 'none' }],
    ['rect', { x: 7.25, y: 9.7, width: 2.4, height: 2.4, rx: 0.5, fill: '#b32424', stroke: 'none' }],
    [
      'rect',
      { x: 7.25, y: 13.2, width: 2.4, height: 2.4, rx: 0.5, fill: 'currentColor', stroke: 'none', fillOpacity: 0.5 },
    ],
    [
      'rect',
      { x: 7.25, y: 16.7, width: 2.4, height: 2.4, rx: 0.5, fill: 'currentColor', stroke: 'none', fillOpacity: 0.5 },
    ],
    ['path', { d: 'M11.750 10.900h5M11.750 14.400h5M11.750 17.900h3' }],
  ],
  today: [
    ['circle', { cx: 12, cy: 12, r: 9.25 }],
    [
      'circle',
      {
        cx: 12,
        cy: 12,
        r: 6.6,
        strokeWidth: 1.7,
        strokeOpacity: 0.5,
        strokeDasharray: '7.8 6.020',
        transform: 'rotate(-124 12 12)',
      },
    ],
    ['circle', { cx: 12, cy: 12, r: 3.7, fill: '#b32424', stroke: 'none' }],
    ['circle', { cx: 12, cy: 12, r: 1.2, fill: '#0a0a0a', stroke: 'none' }],
  ],
  progress: [
    ['rect', { x: 3.75, y: 15.5, width: 4, height: 5, rx: 0.6 }],
    [
      'rect',
      { x: 3.75, y: 15.5, width: 4, height: 5, rx: 0.6, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['rect', { x: 10, y: 12.5, width: 4, height: 8, rx: 0.6 }],
    ['rect', { x: 10, y: 12.5, width: 4, height: 8, rx: 0.6, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['rect', { x: 16.25, y: 9.5, width: 4, height: 11, rx: 0.6, fill: '#b32424', stroke: '#b32424' }],
    ['path', { d: 'M3.500 11.500L9 6.500l3.500 2.500L19.500 3.500M15.750 3.250h4v4' }],
  ],
  exercises: [
    ['rect', { x: 5.75, y: 5, width: 3.5, height: 14, rx: 0.9, fill: '#b32424', stroke: '#b32424' }],
    ['rect', { x: 14.75, y: 5, width: 3.5, height: 14, rx: 0.9, fill: '#b32424', stroke: '#b32424' }],
    ['rect', { x: 2.75, y: 8, width: 3, height: 8, rx: 0.8 }],
    ['rect', { x: 18.25, y: 8, width: 3, height: 8, rx: 0.8 }],
    ['path', { d: 'M9.250 10.500h5.500M9.250 13.500h5.500M1 12h1.750M21.250 12H23' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M10.900 10.500v3M13.100 10.500v3' }],
  ],
  settings: [
    ['path', { d: 'M3 6h9.500M17 6h4M3 12h3M10.500 12H21M3 18h7.500M15 18h6' }],
    ['rect', { x: 12.5, y: 3.75, width: 4.5, height: 4.5, rx: 1 }],
    ['rect', { x: 12.5, y: 3.75, width: 4.5, height: 4.5, rx: 1, fill: '#b32424' }],
    ['rect', { x: 6, y: 9.75, width: 4.5, height: 4.5, rx: 1 }],
    ['rect', { x: 6, y: 9.75, width: 4.5, height: 4.5, rx: 1, fill: '#b32424' }],
    ['rect', { x: 10.5, y: 15.75, width: 4.5, height: 4.5, rx: 1 }],
    ['rect', { x: 10.5, y: 15.75, width: 4.5, height: 4.5, rx: 1, fill: '#b32424' }],
  ],
  star: [
    [
      'path',
      {
        fill: '#b32424',
        stroke: '#b32424',
        d: 'M12 3l2.700 6 6.300.700-4.700 4.300 1.300 6.300L12 17l-5.600 3.300 1.300-6.300L3 9.700 9.300 9z',
      },
    ],
    [
      'path',
      {
        fill: '#000000',
        fillOpacity: 0.28,
        stroke: 'none',
        d: 'M12 3l2.700 6L12 12.400zM21 9.700l-4.700 4.300L12 12.400zM17.600 20.300L12 17v-4.600zM6.400 20.300l1.300-6.300L12 12.400zM3 9.700L9.300 9 12 12.400z',
      },
    ],
  ],
  goal: [
    ['path', { d: 'M5 21.500V2.500M2.750 21.500h4.500' }],
    ['path', { fill: '#b32424', stroke: '#b32424', d: 'M5 4h14.500l-3.500 4.500 3.500 4.500H5z' }],
    ['path', { fill: '#000000', fillOpacity: 0.28, stroke: 'none', d: 'M5 8.500h11l3.500 4.500H5z' }],
  ],
  play: [
    ['circle', { cx: 12, cy: 12, r: 9.25 }],
    ['path', { fill: '#b32424', stroke: '#b32424', d: 'M9.750 7.750v8.500l7-4.250z' }],
  ],
  resetView: [
    ['path', { d: 'M4.200 7.500A9 9 0 1 1 3 12' }],
    ['path', { d: 'M3.750 3.250v4.500h4.500' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 7.500l4 2.250L12 12 8 9.750z' }],
    ['path', { d: 'M12 7.500l4 2.250v4.500L12 16.500l-4-2.250v-4.500z' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M8 9.750L12 12l4-2.250M12 12v4.500' }],
    ['path', { fill: '#6e1212', stroke: 'none', d: 'M12 12.600l3.500-1.900v3.200L12 15.900z' }],
  ],
  shrink: [
    [
      'path',
      {
        strokeWidth: 1.2,
        strokeOpacity: 0.62,
        d: 'M3.250 8V3.250H8M16 3.250h4.750V8M20.750 16v4.750H16M8 20.750H3.250V16',
      },
    ],
    ['rect', { x: 8.5, y: 8.5, width: 7, height: 7, rx: 1 }],
    ['rect', { x: 8.5, y: 8.5, width: 7, height: 7, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['path', { d: 'M5.250 5.250l3 3M18.750 5.250l-3 3M18.750 18.750l-3-3M5.250 18.750l3-3' }],
  ],
  hide: [
    ['path', { d: 'M2.500 12L7 7.250 12 5.500l5 1.750L21.500 12 17 16.750 12 18.500l-5-1.750z' }],
    ['circle', { cx: 12, cy: 12, r: 3.4 }],
    ['circle', { cx: 12, cy: 12, r: 3.4, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['path', { stroke: '#b32424', strokeWidth: 2.2, d: 'M4.500 20L19.500 4' }],
  ],
  shiftWeek: [
    [
      'rect',
      { x: 3, y: 5, width: 4.75, height: 14, rx: 1, strokeWidth: 1.2, strokeOpacity: 0.62, strokeDasharray: '2 1.600' },
    ],
    ['rect', { x: 9.75, y: 5, width: 4.75, height: 14, rx: 1 }],
    [
      'rect',
      { x: 9.75, y: 5, width: 4.75, height: 14, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M9.750 9h4.750' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.8, d: 'M16.500 12h5M18.750 9l3 3-3 3' }],
  ],
  addToToday: [
    ['path', { d: 'M7 5.500h13.500M7 10.500h13.500M7 15.500h4' }],
    ['rect', { x: 3, y: 4.6, width: 1.8, height: 1.8, rx: 0.3, fill: 'currentColor', stroke: 'none' }],
    ['rect', { x: 3, y: 9.6, width: 1.8, height: 1.8, rx: 0.3, fill: 'currentColor', stroke: 'none' }],
    ['rect', { x: 3, y: 14.6, width: 1.8, height: 1.8, rx: 0.3, fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: 17, cy: 17, r: 4.5 }],
    ['circle', { cx: 17, cy: 17, r: 4.5, fill: '#b32424', stroke: 'none' }],
    ['path', { d: 'M17 14.700v4.600M14.700 17h4.600' }],
  ],
  skip: [
    ['rect', { x: 9, y: 13.5, width: 6, height: 6, rx: 1 }],
    ['rect', { x: 9, y: 13.5, width: 6, height: 6, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['path', { d: 'M3.500 14.500L7.500 7.500h7.500l4.500 5.500' }],
    ['path', { d: 'M20.250 8.250V13.500H15.750' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M2.500 21h4M17.500 21h4' }],
  ],
  deload: [
    ['path', { d: 'M2 7h20' }],
    ['rect', { x: 4.5, y: 3, width: 3, height: 8, rx: 0.8 }],
    ['rect', { x: 4.5, y: 3, width: 3, height: 8, rx: 0.8, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['rect', { x: 16.5, y: 3, width: 3, height: 8, rx: 0.8 }],
    ['rect', { x: 16.5, y: 3, width: 3, height: 8, rx: 0.8, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['path', { d: 'M12 10.500v10M8.250 17L12 20.750 15.750 17' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M4.500 20.750h2.500M17 20.750h2.500' }],
  ],
  rotate: [
    ['rect', { x: 3, y: 3, width: 7.5, height: 7.5, rx: 1 }],
    ['rect', { x: 3, y: 3, width: 7.5, height: 7.5, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['rect', { x: 13.5, y: 13.5, width: 7.5, height: 7.5, rx: 1 }],
    [
      'rect',
      { x: 13.5, y: 13.5, width: 7.5, height: 7.5, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    [
      'path',
      {
        stroke: '#b32424',
        strokeWidth: 1.7,
        d: 'M13.500 6.750h4.750v3.750M15.750 8.250l2.500 2.500 2.500-2.500M10.500 17.250H5.750V13.500M3.250 15.750l2.500-2.500 2.500 2.500',
      },
    ],
  ],
  savedDay: [
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M5.500 3h13v5h-13z' }],
    ['path', { d: 'M5.500 3h13v18L12 16.500 5.500 21z' }],
    ['path', { d: 'M5.500 8h13' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M9 12h6' }],
  ],
  rest: [
    ['circle', { cx: 12, cy: 13.5, r: 7.75 }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 13.500V7.250a6.250 6.250 0 0 1 6.250 6.250z' }],
    ['path', { d: 'M9.750 2.500h4.500M12 2.500v3.250M18 6.500l1.500 1.500M12 9v4.500h3.750' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M12 18.750v1M6.750 13.500h-1M17.250 13.500h1' }],
  ],
  // Este no viene del tablero: se dibujó aquí con el mismo estilo, mientras el diseño trae el suyo.
  voice: [
    ['path', { d: 'M3.500 9.250h3.750L12.250 5v14L7.250 14.750H3.500Z', fill: '#b32424', stroke: 'none' }],
    ['path', { d: 'M3.500 9.250h3.750L12.250 5v14L7.250 14.750H3.500Z' }],
    ['path', { d: 'M15.500 9.250a4 4 0 0 1 0 5.500' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M18.250 6.750a7.500 7.500 0 0 1 0 10.500' }],
  ],
  vibration: [
    ['rect', { x: 7.5, y: 3, width: 9, height: 18, rx: 1.5 }],
    [
      'rect',
      { x: 7.5, y: 5.5, width: 9, height: 11.5, rx: 0, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M7.500 5.500h9M7.500 17h9' }],
    ['path', { d: 'M11 19h2M4.500 8v8M19.500 8v8' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M2 10v4M22 10v4' }],
  ],
  bell: [
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 4.500l4.500 2.250 1.250 7 2 3.500H12z' }],
    [
      'path',
      {
        d: 'M12 4.500l4.500 2.250 1.250 7 2 3.500H4.250l2-3.500 1.250-7zM12 2.250V4.500M9.500 17.250L12 20.500l2.500-3.250',
      },
    ],
  ],
  discomfort: [
    ['rect', { x: 1.75, y: 7.75, width: 20.5, height: 8.5, rx: 2.5, transform: 'rotate(-45 12 12)' }],
    [
      'rect',
      {
        x: 8,
        y: 7.75,
        width: 8,
        height: 8.5,
        rx: 0,
        fill: 'currentColor',
        fillOpacity: 0.18,
        stroke: 'none',
        transform: 'rotate(-45 12 12)',
      },
    ],
    ['path', { d: 'M8 7.750v8.500M16 7.750v8.500', transform: 'rotate(-45 12 12)' }],
    ['circle', { cx: 10.5, cy: 10.5, r: 0.85, fill: 'currentColor', stroke: 'none', transform: 'rotate(-45 12 12)' }],
    ['circle', { cx: 13.5, cy: 10.5, r: 0.85, fill: 'currentColor', stroke: 'none', transform: 'rotate(-45 12 12)' }],
    ['circle', { cx: 10.5, cy: 13.5, r: 0.85, fill: 'currentColor', stroke: 'none', transform: 'rotate(-45 12 12)' }],
    ['circle', { cx: 13.5, cy: 13.5, r: 0.85, fill: 'currentColor', stroke: 'none', transform: 'rotate(-45 12 12)' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M5 10.500v3M19 10.500v3', transform: 'rotate(-45 12 12)' }],
  ],
  indication: [
    ['rect', { x: 4.25, y: 4.5, width: 15.5, height: 16.75, rx: 2 }],
    ['rect', { x: 8.25, y: 2.5, width: 7.5, height: 4, rx: 1, fill: '#0a0a0a' }],
    [
      'rect',
      { x: 8.25, y: 2.5, width: 7.5, height: 4, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    [
      'path',
      {
        fill: '#b32424',
        stroke: 'none',
        d: 'M10.400 9.250h3.200v2.900h2.900v3.200h-2.900v2.900h-3.200v-2.900H7.500v-3.200h2.900z',
      },
    ],
  ],
  urgent: [
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 3l9.500 17.250H12z' }],
    ['path', { d: 'M12 3l9.500 17.250h-19zM12 9.500v5.250M12 16.500v1.700' }],
  ],
  profile: [
    ['path', { d: 'M12 2.750l3.750 2v4.500L12 12.250 8.250 9.250v-4.500z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 2.750l3.750 2v4.500L12 12.250z' }],
    ['path', { d: 'M3.750 21l1.500-5L9 14h6l3.750 2 1.500 5z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 14h3l3.750 2 1.500 5H12z' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M9 14l3 3 3-3' }],
  ],
  bodyWeight: [
    ['rect', { x: 3, y: 3.5, width: 18, height: 17, rx: 2 }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M7 11.500l1.500-4.250h7L17 11.500z' }],
    ['path', { d: 'M7 11.500l1.500-4.250h7L17 11.500zM12 11.500l1.500-2.500' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M7 16.500h3M14 16.500h3' }],
  ],
  muscle: [
    ['path', { fill: '#b32424', stroke: 'none', d: 'M9.250 12l2.750-2.750h3.500l2.500 2.500-3.500 4z' }],
    [
      'path',
      { d: 'M6 3h4.500v3.750L9.250 8v4L12 9.250h3.500l2.500 2.500 3.250.750v6.500l-5 1.500H8.500L4.250 17V8.250L6 6z' },
    ],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M9.250 12l5.250 3.750 3.500-4M6 6h4.500' }],
  ],
  fit: [
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 7L9 4H5.500L2.500 7v4L12 20.500z' }],
    ['path', { fill: '#6e1212', stroke: 'none', d: 'M12 7l3-3h3.500L21.500 7v4L12 20.500z' }],
    ['path', { d: 'M12 7L9 4H5.500L2.500 7v4L12 20.500 21.500 11V7l-3-3H15z' }],
    ['path', { d: 'M6 11.500h3l1.500-2.500 2.500 5 1.500-2.500H18' }],
  ],
  plates: [
    ['path', { d: 'M1 12h2.500M8.750 12h6.500M20.500 12H23' }],
    ['rect', { x: 6.25, y: 4, width: 2.5, height: 16, rx: 0.7 }],
    [
      'rect',
      { x: 6.25, y: 4, width: 2.5, height: 16, rx: 0.7, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['rect', { x: 3.5, y: 7, width: 2.75, height: 10, rx: 0.7 }],
    ['rect', { x: 15.25, y: 4, width: 2.5, height: 16, rx: 0.7 }],
    [
      'rect',
      { x: 15.25, y: 4, width: 2.5, height: 16, rx: 0.7, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['rect', { x: 17.75, y: 7, width: 2.75, height: 10, rx: 0.7 }],
  ],
  cube: [
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 2.500l8.250 4.750L12 12 3.750 7.250z' }],
    ['path', { fill: '#6e1212', stroke: 'none', d: 'M20.250 7.250v9.500L12 21.500V12z' }],
    ['path', { d: 'M12 2.500l8.250 4.750v9.500L12 21.500l-8.250-4.750v-9.500z' }],
    ['path', { fill: 'none', stroke: 'none', d: 'M12 2.500l8.250 4.750L12 12 3.750 7.250z' }],
    ['path', { d: 'M3.750 7.250L12 12l8.250-4.750M12 12v9.500' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M16 9.700v9.500M20.250 12L12 16.750' }],
  ],
  suggested: [
    ['circle', { cx: 9.75, cy: 13.5, r: 7 }],
    ['circle', { cx: 9.75, cy: 13.5, r: 2.2, fill: '#b32424' }],
    ['circle', { cx: 9.75, cy: 13.5, r: 4.6, strokeWidth: 1.2, strokeOpacity: 0.62, strokeDasharray: '4 3.200' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.8, d: 'M19.500 13V3.500M16.250 6.500l3.250-3.250 3.250 3.250' }],
  ],
  todayChanges: [
    ['rect', { x: 3, y: 5, width: 13, height: 16, rx: 1.5 }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M6 10h4M6 13.500h7M6 17h5' }],
    ['circle', { cx: 17, cy: 7, r: 5, fill: '#141414' }],
    ['circle', { cx: 17, cy: 7, r: 5, fill: '#b32424', stroke: 'none' }],
    ['path', { d: 'M15.500 5.900c0-1 .7-1.500 1.500-1.500s1.500.5 1.500 1.300c0 1-1.500 1.100-1.500 2.200M17 9v1' }],
  ],
  language: [
    ['circle', { cx: 12, cy: 12, r: 9.25 }],
    [
      'path',
      {
        fill: '#6e1212',
        stroke: 'none',
        d: 'M12 2.750c3 2.500 4.250 5.750 4.250 9.250S15 18.750 12 21.250C9 18.750 7.750 15.500 7.750 12S9 5.250 12 2.750z',
      },
    ],
    [
      'path',
      {
        d: 'M12 2.750c3 2.500 4.250 5.750 4.250 9.250S15 18.750 12 21.250C9 18.750 7.750 15.500 7.750 12S9 5.250 12 2.750zM2.750 12h18.500',
      },
    ],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M4.250 7.250h15.500M4.250 16.750h15.500' }],
  ],
  export: [
    ['path', { d: 'M3.250 14v6.750h17.500V14' }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M3.250 16.500h17.500v4.250H3.250z' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.8, d: 'M12 15V3.500M7.500 8L12 3.500 16.500 8' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M16.500 18.600h1.750' }],
  ],
  import: [
    ['path', { d: 'M3.250 14v6.750h17.500V14' }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M3.250 16.500h17.500v4.250H3.250z' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.8, d: 'M12 3.500V15M7.500 10.500L12 15l4.500-4.500' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M16.500 18.600h1.750' }],
  ],
  card: [
    ['path', { d: 'M4.750 3h10l4.500 4.500V21H4.750z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M14.750 3v4.500h4.500z' }],
    ['path', { d: 'M14.750 3v4.500h4.500' }],
    ['path', { d: 'M8.500 12.250h7M8.500 10v4.500M15.500 10v4.500' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M8 17.750h8' }],
  ],
  photo: [
    [
      'path',
      {
        d: 'M3 8a1.250 1.250 0 0 1 1.250-1.250H7.500L9.250 4h5.500l1.750 2.750h3.250A1.250 1.250 0 0 1 21 8v10.750A1.250 1.250 0 0 1 19.750 20H4.250A1.250 1.250 0 0 1 3 18.750z',
      },
    ],
    ['circle', { cx: 12, cy: 13, r: 4.25 }],
    ['circle', { cx: 12, cy: 13, r: 4.25, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['circle', { cx: 12, cy: 13, r: 2.1, fill: '#b32424', stroke: 'none' }],
    ['path', { d: 'M17.500 9.750h1.250' }],
  ],
  edit: [
    [
      'path',
      { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M14 6.250L17.750 10 8.250 19.500l-3.750-3.750z' },
    ],
    ['path', { d: 'M16.250 4L20 7.750 8.250 19.500 3.500 20.500l1-4.750z' }],
    ['path', { d: 'M14 6.250L17.750 10' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M4.500 15.750l3.750 3.750M15.900 8.100L6.400 17.600' }],
    ['path', { stroke: '#b32424', strokeWidth: 2, d: 'M12.500 20.750h8.500' }],
  ],
  copy: [
    [
      'path',
      {
        d: 'M15.750 8.250V5.250a1.500 1.500 0 0 0-1.500-1.500h-9a1.500 1.500 0 0 0-1.500 1.500v9a1.500 1.500 0 0 0 1.500 1.500h3',
      },
    ],
    ['rect', { x: 8.25, y: 8.25, width: 12, height: 12, rx: 1.5 }],
    [
      'rect',
      { x: 8.25, y: 8.25, width: 12, height: 12, rx: 1.5, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M11.250 12h6M11.250 14.500h6M11.250 17h3.500' }],
  ],
  search: [
    ['circle', { cx: 10.25, cy: 10.25, r: 6.75 }],
    ['circle', { cx: 10.25, cy: 10.25, r: 6.75, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M6.500 10.250a3.750 3.750 0 0 1 3.750-3.750' }],
    ['path', { strokeWidth: 2.4, d: 'M15.800 15.800l5 5' }],
  ],
  add: [['path', { d: 'M12 4.500v15M4.500 12h15' }]],
  remove: [['path', { d: 'M4.500 12h15' }]],
  check: [['path', { d: 'M4.500 12.500l5 5L19.500 7' }]],
  back: [['path', { d: 'M20.500 12H4.500M11 5l-7 7 7 7' }]],
  forward: [['path', { d: 'M9 5l7 7-7 7' }]],
  done: [
    ['path', { fill: '#b32424', stroke: 'none', d: 'M6.750 3H12v10.500H9.500L6.750 9z' }],
    ['path', { fill: '#6e1212', stroke: 'none', d: 'M12 3h5.250v6L14.500 13.500H12z' }],
    ['path', { fill: 'none', stroke: 'none', d: 'M12 3h5.250v6L14.500 13.500H12z' }],
    ['path', { d: 'M6.750 3h10.500v6L14.500 13.500h-5L6.750 9z' }],
    [
      'path',
      {
        d: 'M6.750 4.750H3v3.500l4.500 2.750M17.250 4.750H21v3.500l-4.500 2.750M12 13.500v3.750M9 17.250h6M7 21h10v-1.500l-2-2.250H9L7 19.500z',
      },
    ],
    [
      'path',
      {
        fill: 'currentColor',
        stroke: 'none',
        d: 'M12 4.600l1.100 2.200 2.400.350-1.750 1.700.400 2.400L12 10.100l-2.150 1.150.400-2.400L8.500 7.150l2.400-.350z',
      },
    ],
  ],
  gym: [
    ['path', { strokeWidth: 1.7, d: 'M.750 4h22.500' }],
    ['rect', { x: 2.4, y: 0.5, width: 2.4, height: 7, rx: 0.5, fill: '#b32424', stroke: 'none' }],
    ['rect', { x: 4.8, y: 1.6, width: 1.6, height: 4.8, rx: 0.5, fill: '#6e1212', stroke: 'none' }],
    ['rect', { x: 19.2, y: 0.5, width: 2.4, height: 7, rx: 0.5, fill: '#b32424', stroke: 'none' }],
    ['rect', { x: 17.6, y: 1.6, width: 1.6, height: 4.8, rx: 0.5, fill: '#6e1212', stroke: 'none' }],
    ['path', { fill: 'currentColor', stroke: 'none', d: 'M12 5.700l1.800 1v2L12 10.100 10.200 8.700v-2z' }],
    ['path', { strokeWidth: 2.1, d: 'M7.700 4L8.300 9.300 10 11.400M16.300 4L15.700 9.300 14 11.400' }],
    [
      'path',
      {
        fill: 'currentColor',
        stroke: 'none',
        d: 'M8.300 10.300l1.900.300L12 12l1.800-1.400 1.900-.300-1.400 5.200H9.700z',
      },
    ],
    ['path', { strokeWidth: 2.3, d: 'M10.800 15L8.500 18.200v4.300M13.200 15L15.500 18.200v4.300' }],
  ],
  down: [['path', { d: 'M6 9.500l6 6 6-6' }]],
  link: [
    [
      'rect',
      { x: 8.5, y: 3.25, width: 12, height: 6.5, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    [
      'rect',
      { x: 8.5, y: 14.25, width: 12, height: 6.5, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['rect', { x: 8.5, y: 3.25, width: 12, height: 6.5, rx: 1 }],
    ['rect', { x: 8.5, y: 14.25, width: 12, height: 6.5, rx: 1 }],
    ['path', { stroke: '#b32424', strokeWidth: 2, d: 'M8.500 6.500H3.750v11H8.500' }],
  ],
  unlink: [
    ['rect', { x: 6, y: 3.25, width: 12, height: 6.5, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    [
      'rect',
      { x: 6, y: 14.25, width: 12, height: 6.5, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['rect', { x: 6, y: 3.25, width: 12, height: 6.5, rx: 1 }],
    ['rect', { x: 6, y: 14.25, width: 12, height: 6.5, rx: 1 }],
    ['path', { stroke: '#b32424', strokeWidth: 2, strokeDasharray: '3 2.400', d: 'M2 12h20' }],
  ],
  trash: [
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 6.750h6l-1 14h-5z' }],
    ['path', { d: 'M3.750 6.750h16.500M9 6.750V3.250h6v3.500M6 6.750l1 14h10l1-14' }],
    ['path', { stroke: '#b32424', d: 'M10 10.250v7M14 10.250v7' }],
  ],
  ordered: [
    ['path', { d: 'M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.8, d: 'M18.750 2.750V7h-4.250M5.250 21.250V17H9.500' }],
    ['circle', { cx: 12, cy: 12, r: 2.25, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['circle', { cx: 12, cy: 12, r: 2.25 }],
  ],
  more: [
    ['rect', { x: 3, y: 10.25, width: 3.5, height: 3.5, rx: 0.6, fill: 'currentColor', stroke: 'none' }],
    ['rect', { x: 10.25, y: 10.25, width: 3.5, height: 3.5, rx: 0.6, fill: 'currentColor', stroke: 'none' }],
    ['rect', { x: 17.5, y: 10.25, width: 3.5, height: 3.5, rx: 0.6, fill: 'currentColor', stroke: 'none' }],
  ],
  running: [
    ['path', { stroke: '#7d1717', strokeWidth: 1.5, d: 'M1 7.500h4.500M.500 11.500h3.500M1.500 15.500h2.500' }],
    ['path', { fill: 'currentColor', stroke: 'none', d: 'M16.200 1.200l2 1.100v2.300l-2 1.500-2-1.500V2.300z' }],
    ['path', { strokeWidth: 2, d: 'M13.300 8.100L9 7.900 6.900 11.500' }],
    ['path', { strokeWidth: 2, d: 'M13.600 8.200L16.300 11.400 20 9.800' }],
    ['path', { fill: 'currentColor', stroke: 'none', d: 'M12.200 6.400l3.500.900-1.700 6.700-4.300-.600z' }],
    ['path', { strokeWidth: 2.4, d: 'M11 12.700L9.600 17 4.700 18' }],
    ['path', { strokeWidth: 2.4, d: 'M12.400 12.900L16.300 15.200 14.900 20.300' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M5.400 16.400l.500 3.200-2.100 1.700-1.600-4z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M13.500 19.500l2.600.500 2.900 1.300v1.500h-6.300z' }],
  ],
  walking: [
    ['path', { fill: 'currentColor', stroke: 'none', d: 'M12.4 1.7l2 1.1v2.3l-2 1.5-2-1.5v-2.3z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M8.7 2.9l1.7-.5L10.9 .4h3.1l.7 2 1.9.6v1H8.7z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M4.9 7.6l1.5-1.3h3.2v7.2H6.2l-1.3-1.2z' }],
    ['path', { fill: '#6e1212', stroke: 'none', d: 'M4.9 10.2h4.7v3.3H6.2l-1.3-1.2z' }],
    ['path', { fill: 'currentColor', stroke: 'none', d: 'M10.5 7l3.9.1-.2 7-4.2-.1z' }],
    ['path', { strokeWidth: 2, d: 'M13.4 8.6L15.2 11.7 18.3 11.3' }],
    ['path', { strokeWidth: 2.4, d: 'M11.3 13.4L10.4 17 7.7 20.2' }],
    ['path', { strokeWidth: 2.4, d: 'M12.9 13.4L15 16.9 15.7 20.8' }],
    [
      'path',
      {
        fill: 'currentColor',
        stroke: 'none',
        d: 'M8.7 21.1l-2.2 1.7-2-3.3 1.7-1.2zM14.4 20.3l2.5-.3 2.6 1.3v1.5h-5.1z',
      },
    ],
    ['path', { stroke: '#b32424', strokeWidth: 1.4, d: 'M18.2 8.6L21.2 22.6' }],
  ],
  /** El tipo de una salida del plan. */
  easy: [
    ['path', { d: 'M2.75 9L6.5 7 11 9 15.5 7 21.25 9' }],
    ['path', { stroke: '#b32424', strokeWidth: 2, d: 'M2.75 15L6.5 13 11 15 15.5 13 21.25 15' }],
  ],
  long: [
    ['path', { d: 'M4.5 17h11' }],
    ['circle', { cx: 4.5, cy: 17, r: 2 }],
    ['path', { d: 'M18 20V5' }],
    ['path', { stroke: '#b32424', strokeWidth: 2, strokeDasharray: '.1 3.400', d: 'M8.5 12.5h6' }],
    ['path', { fill: '#b32424', stroke: '#b32424', d: 'M18 5l-6.5 2.3L18 9.6z' }],
  ],
  fast: [
    ['path', { d: 'M2.5 9h4M3.5 15h3' }],
    ['path', { fill: '#b32424', stroke: '#b32424', d: 'M14.5 3L8.5 13H12.5L10.5 21 18 10.5H13.5z' }],
  ],
  /** Una llama: las calorías. */
  calories: [
    [
      'path',
      {
        d: 'M12.5 2.75L13.2 6.2 17 9.8 18.25 13.75 16.7 18 12 20.25 7.3 18 5.75 13.75 6.9 10.2 8.6 8 9 10.2 10.4 11 10.6 7z',
      },
    ],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12.1 12.25L14.5 15.2V17.5L12 19.25 9.5 17.5V15.2z' }],
  ],
  /** Un sol: el mapa claro. */
  light: [
    [
      'path',
      {
        d: 'M12 7.5L15.2 8.8 16.5 12 15.2 15.2 12 16.5 8.8 15.2 7.5 12 8.8 8.8zM12 2.5v2.25M12 19.25v2.25M2.5 12h2.25M19.25 12h2.25M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6',
      },
    ],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 7.5L15.2 8.8 16.5 12 15.2 15.2 12 16.5z' }],
  ],
  /** Volver a donde vas en el mapa. */
  center: [
    ['circle', { cx: 12, cy: 12, r: 6.75 }],
    ['path', { d: 'M12 2.25v5M12 16.75v5M2.25 12h5M16.75 12h5' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 9.5L14.5 12 12 14.5 9.5 12z' }],
  ],
  allSports: [
    // La marca de la app: aquí está todo junto.
    [
      'path',
      {
        fill: 'currentColor',
        stroke: 'none',
        d: 'M12 0.2L1.35 8.82L4.55 17.98L6.6 10.65L12 5.95L17.4 10.65L19.45 17.98L22.65 8.82Z',
      },
    ],
    [
      'path',
      {
        fill: '#b32424',
        stroke: 'none',
        d: 'M12 7.45L7.68 11.2L7.93 21.2L9.78 14.5L12 12.72L14.22 14.5L16.07 21.2L16.32 11.2Z',
      },
    ],
    ['path', { fill: 'currentColor', stroke: 'none', d: 'M12 14.22L10.38 16.52L12 23.9L13.62 16.52Z' }],
  ],
  share: [
    ['path', { d: 'M8.3 10.8l7-3.9M8.3 13.2l7 3.9' }],
    ['circle', { cx: 6, cy: 12, r: 2.75 }],
    ['circle', { cx: 17.75, cy: 5.5, r: 2.9, fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: 17.75, cy: 18.5, r: 2.9, fill: 'currentColor', stroke: 'none' }],
  ],
  cycling: [
    ['circle', { cx: 5.25, cy: 17.75, r: 4, stroke: '#b32424', strokeWidth: 1.9 }],
    ['circle', { cx: 18.75, cy: 17.75, r: 4, stroke: '#b32424', strokeWidth: 1.9 }],
    ['circle', { cx: 5.25, cy: 17.75, r: 0.9, fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: 18.75, cy: 17.75, r: 0.9, fill: 'currentColor', stroke: 'none' }],
    [
      'path',
      {
        strokeWidth: 1.2,
        d: 'M5.250 17.750L8.800 12.300 15.900 12.300 11.300 17.750H5.250M8.300 11L11.300 17.750M15.400 10.600L18.750 17.750M14.300 10.500h3.200',
      },
    ],
    [
      'path',
      { fill: 'currentColor', stroke: 'none', d: 'M16.700 1.500l2.100 1.100v2.100l-1.900 1.400-2.100-1.300V2.600z' },
    ],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M14 3.400l1-1.800L17 .700l2.500 1.400.300 1.300z' }],
    ['path', { strokeWidth: 3, d: 'M8.600 9.900L13.300 6.500' }],
    ['path', { strokeWidth: 1.8, d: 'M13 6.700L14.600 10 16.900 10.300' }],
    ['path', { strokeWidth: 2.1, d: 'M8.500 10.200L13 12.700 11.700 17.300' }],
    ['path', { strokeWidth: 1.6, d: 'M10.700 17.700h2.900' }],
  ],
  route: [
    ['path', { strokeWidth: 1.9, d: 'M14 14.750H8.200L4.700 18l3.500 3.250H18.500' }],
    ['circle', { cx: 19.4, cy: 21.25, r: 1.7, fill: 'currentColor', stroke: 'none' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M14 .750L18.750 3.200V8L14 14 9.250 8V3.200z' }],
    ['path', { fill: '#6e1212', stroke: 'none', d: 'M14 .750L18.750 3.200V8L14 14z' }],
    ['path', { fill: 'currentColor', stroke: 'none', d: 'M14 3.600l2.200 1.200v2.400L14 8.500l-2.200-1.300V4.800z' }],
  ],
  flip: [
    ['path', { d: 'M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300' }],
    ['path', { d: 'M18.750 2.750V7h-4.250M5.250 21.250V17H9.500', strokeWidth: 1.8 }],
    ['circle', { cx: 12, cy: 12, r: 2.25, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['circle', { cx: 12, cy: 12, r: 2.25 }],
  ],
  gallery: [
    ['rect', { x: 3, y: 4.25, width: 18, height: 15.5, rx: 2 }],
    [
      'path',
      {
        fill: 'currentColor',
        fillOpacity: 0.18,
        stroke: 'none',
        d: 'M3.500 17.500L9 10.500l4.500 5.500 2.500-3 4.500 5v1.500h-17z',
      },
    ],
    ['path', { d: 'M3.500 17.500L9 10.500l4.500 5.500 2.500-3 4.500 5' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M16.500 6.500l1.750 1v2l-1.750 1-1.750-1v-2z' }],
  ],
  /** Un calendario con dos flechas: cambiar el día que toca. */
  changeDay: [
    [
      'path',
      {
        d: 'M20.750 11V6.750a2 2 0 0 0-2-2H5.250a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2H9M3.250 9.500h17.500M7.750 2.500v4M16.250 2.500v4',
      },
    ],
    [
      'path',
      {
        stroke: '#b32424',
        d: 'M11.500 15h9.250M18 12.250L20.750 15 18 17.750M21 20h-9.250M14.500 17.250L11.750 20l2.750 2.750',
      },
    ],
  ],
  swapDay: [
    ['rect', { x: 2.75, y: 4.25, width: 8, height: 8, rx: 1.5 }],
    [
      'rect',
      { x: 2.75, y: 4.25, width: 8, height: 8, rx: 1.5, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' },
    ],
    ['rect', { x: 13.25, y: 11.75, width: 8, height: 8, rx: 1.5 }],
    [
      'path',
      {
        stroke: '#b32424',
        d: 'M14 5.500h4.250v3.750M16.250 7.500l2 2 2-2M10 18.500H5.750v-3.750M7.750 16.500l-2-2-2 2',
      },
    ],
  ],
  pace: [
    ['path', { d: 'M5.200 19A9.250 9.250 0 1 1 18.800 19z' }],
    [
      'path',
      { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 3.500A9.250 9.250 0 0 1 18.800 19H12z' },
    ],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M12 5.750v1.750M5.500 12.750h1.750M18.500 12.750h-1.750' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.9, d: 'M12 14.500l3.750-4.750' }],
    ['circle', { cx: 12, cy: 14.5, r: 1.6, fill: '#b32424', stroke: 'none' }],
  ],
  climb: [
    [
      'path',
      {
        fill: 'currentColor',
        fillOpacity: 0.18,
        stroke: 'none',
        d: 'M9.500 5.500L13 12.250 9.500 20zM16 11l5.500 9H14z',
      },
    ],
    ['path', { d: 'M2.500 20L9.500 5.500l4 7.750L16 10l5.500 10z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M9.500 5.500l2.400 4.650-1.400 1-1-1-1.300 1-1.100-.8z' }],
  ],
  history: [
    ['path', { d: 'M4.300 8.200A8.750 8.750 0 1 1 3.250 12' }],
    ['path', { d: 'M3.750 3.750v4.500h4.500' }],
    [
      'path',
      { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 12V5.750A6.250 6.250 0 0 1 18.250 12z' },
    ],
    ['path', { stroke: '#b32424', strokeWidth: 1.9, d: 'M12 7.250V12l3.500 2.250' }],
  ],
  ai: [
    [
      'path',
      {
        fill: 'currentColor',
        fillOpacity: 0.18,
        stroke: 'none',
        d: 'M11 4l2.100 5.900L11 12zM19 12l-5.900 2.100L11 12zM11 20l-2.100-5.900L11 12zM3 12l5.900-2.100L11 12z',
      },
    ],
    ['path', { d: 'M11 4l2.100 5.900L19 12l-5.900 2.100L11 20l-2.100-5.900L3 12l5.900-2.100z' }],
    [
      'path',
      { fill: '#b32424', stroke: 'none', d: 'M19.250 2l1 2.750L23 5.750l-2.750 1-1 2.750-1-2.750-2.750-1 2.750-1z' },
    ],
  ],
  paste: [
    ['path', { d: 'M8 5H5v16h14V5h-3' }],
    ['rect', { x: 8, y: 2.75, width: 8, height: 4.5, rx: 1 }],
    ['rect', { x: 8, y: 2.75, width: 8, height: 4.5, rx: 1, fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.9, d: 'M12 10v7.250M8.750 14.250L12 17.250l3.250-3' }],
  ],
} satisfies Record<string, readonly Shape[]>;
