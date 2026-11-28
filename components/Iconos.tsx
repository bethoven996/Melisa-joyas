type P = { size?: number; className?: string };
const base = (size = 20) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.25,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const IconoBuscar = ({ size, className }: P) => (
  <svg {...base(size)} className={className}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M20 20l-4.6-4.6" />
  </svg>
);

export const IconoUsuario = ({ size, className }: P) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
  </svg>
);

export const IconoBolsa = ({ size, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M6 8h12l-1 12H7L6 8z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);

export const IconoMenu = ({ size, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const IconoCerrar = ({ size, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const IconoWhatsApp = ({ size, className }: P) => (
  <svg {...base(size)} className={className} strokeWidth={1.6}>
    <path d="M4 20l1.3-4A8 8 0 1 1 8 19l-4 1z" />
    <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2L9 9.5z" />
  </svg>
);

export const IconoJoya = ({ size, className }: P) => (
  <svg {...base(size)} className={className} strokeWidth={1}>
    <path d="M6 3h12l3 5-9 13L3 8l3-5z" />
    <path d="M3 8h18M9 3l3 18M15 3l-3 18" />
  </svg>
);

export const iconosBeneficios = [
  // envío
  <svg key="e" {...base(30)} stroke="#7a5f2b" strokeWidth={1.3}>
    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
    <circle cx="7" cy="17.5" r="1.5" />
    <circle cx="17" cy="17.5" r="1.5" />
  </svg>,
  // pago
  <svg key="p" {...base(30)} stroke="#7a5f2b" strokeWidth={1.3}>
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M3 10h18" />
  </svg>,
  // garantía
  <svg key="g" {...base(30)} stroke="#7a5f2b" strokeWidth={1.3}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>,
  // regalo
  <svg key="r" {...base(30)} stroke="#7a5f2b" strokeWidth={1.3}>
    <path d="M4 9h16v11H4zM2 6h20v3H2zM12 6v14" />
    <path d="M12 6c-2-3-5-3-5-1s5 1 5 1zM12 6c2-3 5-3 5-1s-5 1-5 1z" />
  </svg>,
];
