(() => {
  // Ikon Lucide (lucide-static 1.96.0, lisensi ISC) — jalur vektor asli,
  // dirender sebaris agar tidak ada permintaan jaringan tambahan.
  const LUCIDE = {
    'house': '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    'wallet': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    'calendar-days': '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',
    'file-text': '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    'moon-star': '<path d="M18 5h4"/><path d="M20 3v4"/><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    'heart-handshake': '<path d="M19.414 14.414C21 12.828 22 11.5 22 9.5a5.5 5.5 0 0 0-9.591-3.676.6.6 0 0 1-.818.001A5.5 5.5 0 0 0 2 9.5c0 2.3 1.5 4 3 5.5l5.535 5.362a2 2 0 0 0 2.879.052 2.12 2.12 0 0 0-.004-3 2.124 2.124 0 1 0 3-3 2.124 2.124 0 0 0 3.004 0 2 2 0 0 0 0-2.828l-1.881-1.882a2.41 2.41 0 0 0-3.409 0l-1.71 1.71a2 2 0 0 1-2.828 0 2 2 0 0 1 0-2.828l2.823-2.762"/>',
    'beef': '<path d="M16.4 13.7A6.5 6.5 0 1 0 6.28 6.6c-1.1 3.13-.78 3.9-3.18 6.08A3 3 0 0 0 5 18c4 0 8.4-1.8 11.4-4.3"/><path d="m18.5 6 1.754 3.5a6.48 6.48 0 0 1-1.854 8.2C15.4 20.2 11 22 7 22a3 3 0 0 1-2.68-1.66L2.4 16.5"/><circle cx="12.5" cy="8.5" r="2.5"/>',
    'package': '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
    'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
    'chart-column': '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    'settings': '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    'search': '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-up-right': '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    'arrow-down-left': '<path d="M17 7 7 17"/><path d="M17 17H7V7"/>',
    'trending-up': '<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
    'trending-down': '<path d="M16 17h6v-6"/><path d="m22 17-8.5-8.5-5 5L2 7"/>',
    'coins': '<path d="M13.744 17.736a6 6 0 1 1-7.48-7.48"/><path d="M15 6h1v4"/><path d="m6.134 14.768.866-.5 2 3.464"/><circle cx="16" cy="8" r="6"/>',
    'hand-coins': '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>',
    'moon': '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    'flag': '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
    'lock-open': '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
    'footprints': '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0"/><path d="M16 17h4"/><path d="M4 13h4"/>',
    'layout-grid': '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    'notebook-pen': '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>',
    'utensils': '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"/>',
    'sparkles': '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
    'settings-2': '<path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    'download': '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    'upload': '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    'printer': '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    'pencil': '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    'eye': '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
    'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'calendar-clock': '<path d="M16 2v3"/><path d="M17 15.5v1.7l1 .625"/><path d="M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935"/><path d="M3 9h9.873"/><path d="M8 2v3"/><circle cx="17" cy="17" r="5"/>',
    'map-pin': '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    'clock': '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    'phone': '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
    'mail': '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
    'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    'log-out': '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
    'list-filter': '<path d="M2 5h20"/><path d="M6 12h12"/><path d="M9 19h6"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    'save': '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
    'banknote': '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    'receipt': '<path d="M12 17V7"/><path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8"/><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"/>',
    'landmark': '<path d="M10 18v-7"/><path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/>',
    'mosque': '<path d="M12.268 2a2 2 0 0 0 3.465 2"/><path d="M14 5v3"/><path d="M16 22v-3a2 2 0 0 0-4 0v3"/><path d="M21 13c-.662-1.497-1.666-2.753-2.9-3.63C16.825 8.47 15.422 8 14 8s-2.826.47-4.1 1.37C8.668 10.248 7.663 11.504 7 13z"/><path d="M3 9h4"/><path d="M7 22V6a5 5 0 0 0-2-4 5 5 0 0 0-2 4v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>',
    'droplets': '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05"/><path d="M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>',
    'wheat': '<path d="M2 22 16 8"/><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"/><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"/><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"/><path d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4"/><path d="M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0"/><path d="M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0"/><path d="M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0"/>',
    'scale': '<path d="M12 3v18"/><path d="m19 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"/><path d="m5 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M7 21h10"/>',
    'calculator': '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
    'file-down': '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>',
    'file-up': '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M12 12v6"/><path d="m15 15-3-3-3 3"/>',
    'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    'camera': '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
    'bell': '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    'circle-user-round': '<path d="M17.925 20.056a6 6 0 0 0-11.851.001"/><circle cx="12" cy="11" r="4"/><circle cx="12" cy="12" r="10"/>',
    'ellipsis': '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    'grid-2x2': '<path d="M12 3v18"/><path d="M3 12h18"/><rect x="3" y="3" width="18" height="18" rx="2"/>',
    'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'inbox': '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11"/>',
    'package-open': '<path d="M12 22v-9"/><path d="M15.17 2.21a1.67 1.67 0 0 1 1.63 0L21 4.57a1.93 1.93 0 0 1 0 3.36L8.82 14.79a1.66 1.66 0 0 1-1.64 0L3 12.43a1.93 1.93 0 0 1 0-3.36z"/><path d="M20 13v3.87a2.06 2.06 0 0 1-1.11 1.83l-6 3.08a1.93 1.93 0 0 1-1.78 0l-6-3.08A2.06 2.06 0 0 1 4 16.87V13"/><path d="M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.64 1.64 0 0 0 1.63 0z"/>',
    'hand-heart': '<path d="M11 14h2a2 2 0 0 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m14.45 13.39 5.05-4.694C20.196 8 21 6.85 21 5.75a2.75 2.75 0 0 0-4.797-1.837.276.276 0 0 1-.406 0A2.75 2.75 0 0 0 11 5.75c0 1.2.802 2.248 1.5 2.946L16 11.95"/><path d="m2 15 6 6"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a1 1 0 0 0-2.75-2.91"/>',
    'piggy-bank': '<path d="M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z"/><path d="M16 10h.01"/><path d="M2 8v1a2 2 0 0 0 2 2h1"/>',
    'arrow-down-to-line': '<path d="M12 17V3"/><path d="m6 11 6 6 6-6"/><path d="M19 21H5"/>',
    'arrow-up-from-line': '<path d="m18 9-6-6-6 6"/><path d="M12 3v14"/><path d="M5 21h14"/>',
  };
  const lucide = (name, cls = '') =>
    `<svg class="lucide ${cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LUCIDE[name] || LUCIDE.house}</svg>`;

  // Pemisah ribuan otomatis untuk kolom Rupiah; nilai mentah dibersihkan
  // kembali oleh penangan formulir masing-masing sebelum dikirim.
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.matches?.('input[data-rupiah]')) return;
    const digits = el.value.replace(/\D/g, '');
    el.value = digits ? Number(digits).toLocaleString('id-ID') : '';
  });
  // Tombol simpan menunjukkan proses agar tidak ditekan dua kali.
  document.addEventListener('submit', (e) => {
    const b = e.target.querySelector?.('button[type=submit]');
    if (!b || b.disabled) return;
    const label = b.textContent;
    b.disabled = true;
    b.textContent = 'Menyimpan...';
    const restore = () => { b.disabled = false; b.textContent = label; };
    const iv = setInterval(() => {
      const dlg = b.closest('dialog');
      const err = e.target.querySelector('.error-text');
      if ((dlg && !dlg.open) || (err && err.textContent.trim())) { clearInterval(iv); restore(); }
    }, 300);
    iv.unref?.();
    setTimeout(() => { clearInterval(iv); restore(); }, 12000);
  }, true);

  let xlsxPromise;
  const ensureXlsx = () =>
    window.XLSX
      ? Promise.resolve(window.XLSX)
      : (xlsxPromise ??= new Promise((resolve, reject) => {
          const script = document.createElement('script');
          const version = document.querySelector('script[src^="export.js"]')?.src.split('?v=')[1];
          script.src = 'vendor/xlsx.full.min.js' + (version ? '?v=' + version : '');
          script.onload = () => resolve(window.XLSX);
          script.onerror = () => reject(Error('Gagal memuat pembaca Excel. Periksa koneksi lalu coba lagi.'));
          document.head.append(script);
        }));
  const $ = (s) => document.querySelector(s),
    esc = (s) =>
      String(s ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
  const moneyFormat = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }),
    dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
    money = (n) => moneyFormat.format(n || 0),
    date = (s) => dateFormat.format(new Date(s));
  // Angka kartu ringkasan tidak pernah patah di tengah: nilai besar diringkas
  // (Rp78,1 jt) dan nilai persisnya ditulis di sublabel kartu.
  const moneyShort = (n) => {
    const v = Number(n) || 0,
      abs = Math.abs(v),
      ringkas = (x, satuan) =>
        'Rp' + (v < 0 ? '-' : '') + x.toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + ' ' + satuan;
    if (abs >= 1e9) return ringkas(abs / 1e9, 'M');
    if (abs >= 1e6) return ringkas(abs / 1e6, 'jt');
    return money(v);
  };
  const debounce = (fn, ms = 160) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  };
  // Tabel layar ditampilkan bertahap agar menu besar tetap mulus di HP;
  // ekspor/cetak tetap memakai seluruh baris.
  const tableLimits = new Map(),
    tableLimit = (key) => tableLimits.get(key) || 100,
    tablePager = (total, shown, key) =>
      total > shown
        ? `<div class="table-pager"><span>Menampilkan ${shown} dari ${total} baris</span><button type="button" class="secondary" data-table-more="${esc(key)}">Tampilkan lebih banyak</button><button type="button" class="link" data-table-all="${esc(key)}" data-table-total="${total}">Tampilkan semua</button></div>`
        : total > 100
          ? `<div class="table-pager"><span>Menampilkan semua ${total} baris</span></div>`
          : '';
  const icons = ['house','wallet','calendar-days','megaphone','package','users'];
  const menus = [
    ['dashboard', 'Beranda'],
    ['keuangan', 'Keuangan'],
    ['kegiatan', 'Kegiatan'],
    ['inventaris', 'Inventaris'],
    ['pengurus', 'Pengurus'],
  ];
  $('#nav').innerHTML = menus
    .map(
      ([id, name], i) =>
        `<button data-page="${id}">${lucide(icons[i])}${name}</button>`,
    )
    .join('');
  const deploymentConfig = /* SIMAS_DEPLOYMENT */null;
  let config = deploymentConfig,
    session = null,
    live = false,
    page = 'dashboard',
    role = null,
    mosque = {},
    db = {};
  const today = new Date().toISOString().slice(0, 10);
  function resetState() {
    session = null;
    live = false;
    role = null;
    mosque = { id: null, name: 'Masjid Sabilillah Margomulyo', city: 'Kerek, Tuban' };
    db = Object.fromEntries(
      [
        'finance_categories',
        'finance_transactions',
        'events',
        'announcements',
        'assets',
        'memberships',
        'finance_audit',
      ].map((t) => [t, []]),
    );
  }
  resetState();
  function toast(s) {
    $('#toast').textContent = s;
    $('#toast').style.display = 'block';
    setTimeout(() => ($('#toast').style.display = 'none'), 4000);
  }
  function permitted(t) {
    return {
      finance_transactions: ['admin', 'bendahara'],
      finance_categories: ['admin', 'bendahara'],
      events: ['admin', 'takmir', 'editor'],
      announcements: ['admin', 'takmir', 'editor'],
      assets: ['admin', 'takmir'],
      memberships: ['admin'],
      mosques: ['admin'],
    }[t]?.includes(role);
  }
  async function api(path, opts = {}) {
    const r = await fetch(config.url + path, {
      ...opts,
      headers: {
        apikey: config.key,
        ...(session ? { Authorization: 'Bearer ' + session.access_token } : {}),
        'Content-Type': 'application/json',
        ...opts.headers,
      },
    });
    const raw = await r.text();
    let data;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      throw Error('Layanan sedang tidak tersedia. Coba kembali nanti.');
    }
    if (r.status === 401 && !path.startsWith('/auth/')) {
      resetState();
      ensureModules();
      openLogin();
      $('#auth-error').textContent = 'Sesi Anda berakhir. Silakan masuk kembali.';
    }
    if (!r.ok) throw Error(data?.msg || data?.message || data?.error_description || 'Permintaan gagal');
    return data;
  }
  async function allRows(table, filter) {
    let all = [];
    for (let start = 0; ; start += 1000) {
      const rows = await api(
        `/rest/v1/${table}?${filter}&order=${table === 'memberships' ? 'user_id' : 'id'}.asc&limit=1000&offset=${start}`,
      );
      all.push(...rows);
      if (rows.length < 1000) return all;
    }
  }
  function skeletonCards() {
    return `<div class="skeleton-wrap" aria-busy="true" aria-label="Memuat data"><div class="skeleton-row">${'<div class="skeleton-card"><span class="sk sk-icon"></span><span class="sk sk-line w60"></span><span class="sk sk-line w80 big"></span><span class="sk sk-line w40"></span></div>'.repeat(4)}</div><div class="skeleton-panel"><span class="sk sk-line w40"></span>${'<span class="sk sk-line"></span>'.repeat(5)}</div></div>`;
  }
  async function loadLive() {
    const mainEl = $('#main');
    if (mainEl && !mainEl.innerHTML.trim()) mainEl.innerHTML = skeletonCards();
    const own = await api(
      '/rest/v1/memberships?user_id=eq.' + encodeURIComponent(session.user.id) + '&select=*',
    );
    if (!own.length)
      throw Error(
        'Akun belum terdaftar sebagai pengurus masjid. Hubungi administrator masjid untuk mengaktifkan akses.',
      );
    let chosen = own.find((x) => x.mosque_id === mosque.id) || own[0];
    role = chosen.role;
    mosque = (await api('/rest/v1/mosques?id=eq.' + chosen.mosque_id + '&select=*'))[0];
    if (!mosque) throw Error('Masjid tidak ditemukan.');
    db = {};
    for (const t of [
      'events',
      'assets',
      'memberships',
      'finance_categories',
      'finance_transactions',
      'finance_audit',
    ]) {
      if (
        (t.startsWith('finance_') && !['admin', 'bendahara', 'takmir'].includes(role)) ||
        (t === 'finance_audit' && role === 'takmir')
      ) {
        db[t] = [];
        continue;
      }
      db[t] = await allRows(t, 'mosque_id=eq.' + mosque.id + '&select=*');
    }
    db.own = own;
    live = true;
  }
  function top(title, sub, action = '') {
    return `<div class="page-top"><div><h1>${title}</h1><p>${sub}</p></div>${action}</div>`;
  }
  function sums() {
    let income = 0,
      expense = 0;
    for (const t of db.finance_transactions) {
      if (t.kind === 'income') income += Number(t.amount);
      else expense += Number(t.amount);
    }
    return { income, expense, balance: income - expense };
  }
  function stat(label, value, sub, icon, cl = '') {
    // Nilai rupiah besar pada kartu statistik diringkas agar tidak patah;
    // nilai persisnya tetap tampil di awal sublabel.
    const persis = /^Rp\s?([\d.]+)$/.exec(String(value).trim()),
      nominal = persis ? Number(persis[1].replaceAll('.', '')) : 0;
    if (nominal >= 1e6) {
      sub = `${money(nominal)} · ${sub}`;
      value = moneyShort(nominal);
    }
    return `<div class="stat"><div class="stat-top">${label}<span class="stat-icon">${lucide({'▣':'wallet','↙':'trending-up','↗':'trending-down','☾':'moon-star','♡':'heart-handshake','◇':'beef'}[icon]||icon||'wallet')}</span></div><h3>${value}</h3><small class="${cl}">${sub}</small></div>`;
  }
  function eventRows(items) {
    return items.length
      ? items
          .map(
            (e) =>
              `<div class="event"><div class="event-day">${new Date(e.starts_at).getDate()}<small>${new Date(e.starts_at).toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()}</small></div><div><h4>${esc(e.title)}</h4><p>${new Date(e.starts_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · ${e.is_published ? 'Dipublikasikan' : 'Draf'}</p></div></div>`,
          )
          .join('')
      : `<div class="empty-state">${lucide('calendar-clock')}<strong>Belum ada kegiatan</strong><p>Jadwal kegiatan akan muncul di sini setelah ditambahkan.</p></div>`;
  }
  function txTable(items, actions = false) {
    return `<div class="table-wrap"><table><thead><tr><th scope="col">TRANSAKSI</th><th scope="col">TANGGAL</th><th scope="col">JENIS</th><th scope="col">NOMINAL</th>${actions ? '<th scope="col"></th>' : ''}</tr></thead><tbody>${items.length ? items.map((t) => `<tr><td><strong>${esc(t.description || 'Transaksi')}</strong><small>${esc(db.finance_categories.find((c) => c.id === t.category_id)?.name || '')}</small></td><td>${date(t.occurred_on)}</td><td><span class="badge ${t.kind === 'expense' ? 'expense' : ''}">${t.kind === 'income' ? 'Pemasukan' : 'Pengeluaran'}</span></td><td class="${t.kind === 'income' ? 'positive' : 'negative'}">${t.kind === 'income' ? '+' : '−'} ${money(t.amount)}</td>${actions ? `<td>${permitted('finance_transactions') ? `<button class="link" data-edit="finance_transactions" data-id="${esc(t.id)}">Edit</button>` : ''}</td>` : ''}</tr>`).join('') : `<tr><td colspan="5" class="empty">Belum ada transaksi.</td></tr>`}</tbody></table></div>`;
  }
  function chart() {
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - 5 + i);
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const rows = db.finance_transactions.filter((t) => t.occurred_on.startsWith(k));
      return {
        name: d.toLocaleDateString('id-ID', { month: 'short' }),
        inc: rows.filter((t) => t.kind === 'income').reduce((a, t) => a + Number(t.amount), 0),
        exp: rows.filter((t) => t.kind === 'expense').reduce((a, t) => a + Number(t.amount), 0),
      };
    });
    const max = Math.max(...months.flatMap((m) => [m.inc, m.exp]), 1);
    return `<div class="chart"><div class="ticks"><span>${money(max)}</span><span>${money(max / 2)}</span><span>Rp0</span></div><div class="bars">${months.map((m) => `<div class="bar-pair" title="${m.name}: masuk ${money(m.inc)}, keluar ${money(m.exp)}"><i style="height:${(m.inc / max) * 100}%"></i><i style="height:${(m.exp / max) * 100}%"></i><span>${m.name}</span></div>`).join('')}</div></div><div class="legend"><span>Pemasukan</span><span>Pengeluaran</span></div>`;
  }
  function dashboard() {
    const s = sums(),
      fin = ['admin', 'takmir', 'bendahara'].includes(role),
      ev = db.events
        .filter((e) => new Date(e.starts_at) >= new Date())
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    return (
      top(
        'Dashboard',
        'Assalamu’alaikum. Selamat datang di ruang kelola masjid.',
        `<div class="date">◷ &nbsp; ${date(new Date())}</div>`,
      ) +
      `<section class="hero"><div><div class="eyebrow">AMANAH DALAM SETIAP LANGKAH</div><h2>Masjid yang terkelola.<br>Jamaah yang berdaya.</h2><p>Satukan ikhtiar, wujudkan pengelolaan masjid yang lebih baik.</p></div><svg class="hero-art" viewBox="0 0 280 190" fill="none" aria-hidden="true"><path d="M30 190V85h15v105M28 85h19l-9-20-10 20M35 65V40M240 190V85h15v105M238 85h19l-9-20-10 20M245 65V40" stroke="#d2c394"/><path d="M72 190v-70h140v70M70 120h145C205 78 164 77 142 40c-22 37-61 38-72 80Z" fill="#b8bc8f" fill-opacity=".12" stroke="#c9c59a"/><path d="M115 190v-35c0-22 27-34 27-34s27 12 27 34v35M88 190v-30m106 30v-30M142 40V25" stroke="#c9c59a"/><path d="M147 10a9 9 0 1 0 8 13 10 10 0 0 1-8-13Z" fill="#c9c59a"/></svg></section><div class="stats">${stat('Saldo kas masjid', fin ? money(s.balance) : 'Terbatas', 'Akumulasi seluruh transaksi', '▣')}${stat('Total pemasukan', fin ? money(s.income) : 'Terbatas', 'Dana amanah yang diterima', '↙', 'positive')}${stat('Total pengeluaran', fin ? money(s.expense) : 'Terbatas', 'Untuk kemakmuran masjid', '↗')}${stat('Kegiatan mendatang', String(ev.length).padStart(2, '0'), 'Agenda yang telah dijadwalkan', '▦')}</div><div class="dashboard-grid"><div><section class="panel"><div class="panel-head"><div><h3>Ringkasan keuangan</h3><p>Arus kas masjid selama 6 bulan terakhir</p></div><button class="secondary" data-page="keuangan">Lihat detail ↗</button></div>${fin ? chart() : '<div class="empty">Akses keuangan khusus admin, takmir, dan bendahara.</div>'}</section><section class="panel"><div class="panel-head"><div><h3>Transaksi terbaru</h3><p>Catatan amanah yang selalu terjaga</p></div><button class="link" data-page="keuangan">Lihat semua →</button></div>${txTable([...db.finance_transactions].sort((a, b) => b.occurred_on.localeCompare(a.occurred_on)).slice(0, 4))}</section></div><div><section class="panel"><div class="panel-head"><div><h3>Agenda masjid</h3><p>Bersama dalam kebaikan</p></div><button class="link" data-page="kegiatan">Semua →</button></div>${eventRows(ev.slice(0, 3))}</section><section class="panel"><div class="panel-head"><h3>Akses cepat</h3></div><div class="quick"><button data-add="finance_transactions"><b>Tambah</b>Catat transaksi</button><button data-add="events"><b>▦</b>Buat kegiatan</button><button data-page="pengaturan"><b>⚙</b>Koneksi</button></div></section></div></div>`
    );
  }
  const mapping = {
    keuangan: 'finance_transactions',
    kegiatan: 'events',
    pengumuman: 'announcements',
    inventaris: 'assets',
    pengurus: 'memberships',
  };
  function actions(t, r) {
    return permitted(t)
      ? `<div class="action-buttons"><button class="secondary" data-edit="${t}" data-id="${esc(r.id || r.user_id)}">Edit</button>${!['finance_transactions', 'memberships'].includes(t) ? `<button class="link" data-delete="${t}" data-id="${esc(r.id)}">Hapus</button>` : ''}</div>`
      : '';
  }
  function listPage() {
    let t = mapping[page],
      name = menus.find((x) => x[0] === page)[1];
    if (page === 'keuangan' && !['admin', 'takmir', 'bendahara'].includes(role))
      return (
        top(name, 'Catatan keuangan masjid') +
        '<div class="panel empty">Peran Anda tidak memiliki akses keuangan.</div>'
      );
    if (page === 'pengurus' && role !== 'admin')
      return (
        top(name, 'Keanggotaan masjid') +
        '<div class="panel empty">Pengelolaan pengurus hanya tersedia untuk admin.</div>'
      );
    return (
      top(
        name,
        {
          keuangan: 'Catat dan pantau setiap amanah dengan transparan.',
          kegiatan: 'Rencanakan kegiatan, eratkan kebersamaan jamaah.',
          pengumuman: 'Sampaikan kabar dan informasi kepada jamaah.',
          inventaris: 'Jaga dan kelola fasilitas masjid dengan tertib.',
          pengurus: 'Kelola keanggotaan dan pembagian peran pengurus.',
        }[page],
        permitted(t)
          ? `<button class="primary" data-add="${t}">Tambah ${page === 'keuangan' ? 'transaksi' : page}</button>`
          : '',
      ) +
      (page === 'keuangan'
        ? `<div class="stats">${stat('Saldo kas', money(sums().balance), 'Seluruh transaksi', '▣')}${stat('Pemasukan', money(sums().income), 'Seluruh transaksi', '↙')}${stat('Pengeluaran', money(sums().expense), 'Seluruh transaksi', '↗')}${stat('Jumlah transaksi', db[t].length, 'Tercatat dalam sistem', '≡')}</div>`
        : '') +
      `<section class="panel"><div class="toolbar"><input id="search" placeholder="Cari ${page}…" aria-label="Cari ${page}">${page === 'keuangan' ? `<select id="filter" aria-label="Jenis transaksi"><option value="">Semua jenis</option><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select><button class="secondary" id="export">Unduh CSV</button>${permitted('finance_categories') ? '<button class="secondary" data-add="finance_categories">＋ Kategori</button>' : ''}` : ''}</div><div id="listing"></div></section>` +
      (page === 'keuangan'
        ? '<div class="note">Gunakan Edit untuk pembetulan atau Hapus untuk menghapus transaksi. Perubahan dan penghapusan database dicatat dalam audit.</div>'
        : '')
    );
  }
  function renderListing() {
    const t = mapping[page],
      q = ($('#search')?.value || '').toLowerCase(),
      kind = $('#filter')?.value;
    const items = db[t].filter(
      (r) =>
        [r.title, r.name, r.description, r.user_id, r.role].join(' ').toLowerCase().includes(q) &&
        (!kind || r.kind === kind),
    );
    const shown = items.slice(0, tableLimit('listing:' + page + ':' + q + ':' + (kind || '')));
    if (page === 'keuangan') {
      $('#listing').innerHTML =
        txTable(shown, true) + tablePager(items.length, shown.length, 'listing:' + page + ':' + q + ':' + (kind || ''));
      return;
    }
    if (page === 'inventaris' || page === 'pengurus') {
      $('#listing').innerHTML =
        `<div class="table-wrap"><table><thead><tr>${(page === 'inventaris' ? ['NAMA BARANG', 'JUMLAH', 'KONDISI', 'LOKASI', ''] : ['ID PENGGUNA', 'PERAN', '']).map((s) => `<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${shown.map((r) => `<tr>${(page === 'inventaris' ? [esc(r.name), r.quantity, `<span class="badge">${esc(r.condition.replace('_', ' '))}</span>`, esc(r.location || '—')] : [esc(r.user_id), `<span class="badge">${esc(r.role)}</span>`]).map((s) => `<td>${s}</td>`).join('')}<td>${actions(t, r)}</td></tr>`).join('') || '<tr><td class="empty" colspan="5">Belum ada data.</td></tr>'}</tbody></table></div>` +
        tablePager(items.length, shown.length, 'listing:' + page + ':' + q + ':' + (kind || ''));
      return;
    }
    $('#listing').innerHTML =
      `<div class="page-cards">${shown.map((r) => `<article class="content-card"><span class="badge ${r.is_published ? '' : 'expense'}">${r.is_published ? 'Dipublikasikan' : 'Draf'}</span><h3>${esc(r.title)}</h3><p>${esc(r.description || r.body)}</p><small>${date(r.starts_at || r.created_at)}</small>${actions(t, r)}</article>`).join('') || '<div class="empty">Belum ada data. Tambahkan catatan pertama Anda.</div>'}</div>` +
      tablePager(items.length, shown.length, 'listing:' + page + ':' + q + ':' + (kind || ''));
  }
  function settings() {
    return (
      top('Pengaturan', 'Kelola identitas masjid dan akun Anda.') +
      `<section class="panel settings-panel"><h3>Akun pengurus</h3><p>${esc(session?.user?.email)} · ${esc(role)}</p><button class="secondary" id="logout">Keluar dari akun</button></section>`
    );
  }
  function render() {
    document
      .querySelectorAll('nav button')
      .forEach((b) => b.classList.toggle('active', b.dataset.page === page));
    $('#breadcrumb').innerHTML =
      'Ruang kerja / <b>' + esc(menus.find((m) => m[0] === page)?.[1] || 'Pengaturan') + '</b>';
    $('#connection').textContent = live ? 'Terhubung' : 'Belum masuk';
    $('#user-label').textContent = live ? session.user.email : 'Pengurus';
    $('#role-label').textContent = live ? role : 'Silakan masuk';
    $('#mosque-name').textContent = mosque.name;
    $('#mosque-city').textContent = mosque.city || 'Ruang kelola masjid';
    $('#main').innerHTML = moduleTabs[page]
      ? renderModulePage()
      : page === 'laporan'
        ? renderReports()
        : page === 'dashboard'
          ? dashboard()
          : page === 'pengaturan'
            ? settings()
            : listPage();
    if ($('#listing')) renderListing();
    $('#search')?.addEventListener('input', debounce(renderListing));
    $('#filter')?.addEventListener('change', renderListing);
    $('#switch-mosque')?.addEventListener('change', async (e) => {
      const old = mosque;
      try {
        mosque = { id: e.target.value };
        await loadLive();
        render();
      } catch (err) {
        mosque = old;
        toast(err.message);
      }
    });
  }
  function input(name, label, value = '', type = 'text', attrs = '') {
    return `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
  }
  function select(name, label, values, value) {
    return `<label>${label}<select name="${name}">${values.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  }
  function showForm(t, id) {
    if (!permitted(t)) {
      toast('Peran Anda tidak dapat menambah atau mengubah data ini.');
      return;
    }
    let r = t === 'mosques' ? mosque : db[t]?.find((r) => (r.id || r.user_id) === id) || {},
      html = '';
    $('#modal-title').textContent =
      (id ? 'Edit ' : 'Tambah ') +
      {
        events: 'kegiatan',
        announcements: 'pengumuman',
        assets: 'inventaris',
        memberships: 'pengurus',
        finance_transactions: 'transaksi',
        finance_categories: 'kategori',
        mosques: 'profil masjid',
      }[t];
    if (t === 'events' || t === 'announcements') {
      html =
        input('title', 'Judul', r.title || '', 'text', 'required minlength="3" maxlength="180"') +
        `<label>${t === 'events' ? 'Deskripsi' : 'Isi pengumuman'}<textarea name="${t === 'events' ? 'description' : 'body'}" rows="4">${esc(r.description || r.body || '')}</textarea></label>`;
      if (t === 'events')
        html +=
          input(
            'starts_at',
            'Mulai',
            r.starts_at ? localDateTime(r.starts_at) : '',
            'datetime-local',
            'required',
          ) +
          input('ends_at', 'Selesai (opsional)', r.ends_at ? localDateTime(r.ends_at) : '', 'datetime-local');
      html += `<label><input name="is_published" type="checkbox" ${r.is_published ? 'checked' : ''}> Publikasikan untuk jamaah</label>`;
    }
    if (t === 'assets')
      html =
        input('name', 'Nama barang', r.name || '', 'text', 'required minlength="2" maxlength="160"') +
        input('quantity', 'Jumlah', r.quantity ?? 1, 'number', 'required min="0" step="1"') +
        select(
          'condition',
          'Kondisi',
          [
            ['baik', 'Baik'],
            ['perlu_perbaikan', 'Perlu perbaikan'],
            ['rusak', 'Rusak'],
          ],
          r.condition,
        ) +
        input('location', 'Lokasi', r.location || '') +
        input('acquired_on', 'Tanggal perolehan', r.acquired_on || '', 'date');
    if (t === 'memberships')
      html =
        (id
          ? `<p>${esc(id)}</p>`
          : input('user_id', 'ID pengguna pengurus', '', 'text', 'required pattern="[0-9a-fA-F-]{36}"')) +
        select(
          'role',
          'Peran',
          ['admin', 'takmir', 'bendahara', 'editor', 'viewer'].map((x) => [x, x]),
          r.role || 'viewer',
        );
    if (t === 'finance_categories')
      html =
        input('name', 'Nama kategori', r.name || '', 'text', 'required minlength="2" maxlength="100"') +
        select(
          'kind',
          'Jenis',
          [
            ['income', 'Pemasukan'],
            ['expense', 'Pengeluaran'],
          ],
          'income',
        );
    if (t === 'finance_transactions') {
      html =
        `<div class="segmented segmented-kind" role="group" aria-label="Jenis transaksi"><button type="button" data-kind-filter="income" class="selected">Pemasukan</button><button type="button" data-kind-filter="expense">Pengeluaran</button><button type="button" data-kind-filter="zakat">Zakat</button></div>` +
        select(
          'category_id',
          'Kategori',
          [
            ...db.finance_categories.map((c) => [
              c.id,
              c.name + ' · ' + (c.kind === 'income' ? 'Pemasukan' : 'Pengeluaran'),
            ]),
            ['__other', 'Lainnya · tulis manual'],
          ],
          r.category_id,
        ) +
        `<div id="custom-category" hidden>${input('custom_name', 'Nama kategori lainnya', '', 'text', 'minlength="2" maxlength="100"')}${select(
          'custom_kind',
          'Jenis transaksi',
          [
            ['income', 'Pemasukan'],
            ['expense', 'Pengeluaran'],
          ],
          'income',
        )}</div>` +
        input(
          'amount',
          'Jumlah (Rp)',
          r.amount ? Number(r.amount).toLocaleString('id-ID') : '',
          'text',
          'required inputmode="numeric" autocomplete="off" placeholder="cth: 500.000" data-rupiah',
        ) +
        input('description', 'Keterangan', r.description || '') +
        input('occurred_on', 'Tanggal', r.occurred_on || today, 'date', 'required');
    }
    if (t === 'mosques')
      html =
        input('name', 'Nama masjid', r.name, 'text', 'required minlength="2" maxlength="150"') +
        input('address', 'Alamat', r.address || '') +
        input('city', 'Kota', r.city || '') +
        input('phone', 'Telepon', r.phone || '');
    $('#form').innerHTML =
      html +
      '<p class="error-text" id="form-error" role="alert"></p><button class="primary" type="submit">Simpan ' +
      'data' +
      '</button>';
    $('#modal').showModal();
    if (t === 'finance_transactions') {
      const f = $('#form'),
        toggle = () => {
          const yes = f.elements.category_id.value === '__other';
          $('#custom-category').hidden = !yes;
          f.elements.custom_name.disabled = !yes;
          f.elements.custom_kind.disabled = !yes;
          f.elements.custom_name.required = yes;
        };
      f.elements.category_id.onchange = toggle;
      toggle();
      f.querySelectorAll('[data-kind-filter]').forEach((btn) => {
        btn.onclick = () => {
          const kind = btn.dataset.kindFilter;
          if (kind === 'zakat') { $('#modal').close(); page = 'zakat'; render(); return; }
          f.querySelectorAll('[data-kind-filter]').forEach((b) => b.classList.toggle('selected', b === btn));
          [...f.elements.category_id.options].forEach((opt) => {
            const cat = db.finance_categories.find((c) => c.id === opt.value);
            opt.hidden = !!cat && cat.kind !== kind;
          });
          const first = [...f.elements.category_id.options].find((o) => !o.hidden);
          if (first) f.elements.category_id.value = first.value;
          toggle();
        };
      });
    }
    $('#form').onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector('button[type=submit]');
      const bLabel = b.textContent === 'Menyimpan...' ? 'Simpan data' : b.textContent;
      b.disabled = true;
      b.textContent = 'Menyimpan...';
      try {
        const data = Object.fromEntries(new FormData(e.target));
        if (t === 'events' || t === 'announcements')
          data.is_published = e.target.elements.is_published.checked;
        if (t === 'events') {
          data.starts_at = new Date(data.starts_at).toISOString();
          data.ends_at = data.ends_at ? new Date(data.ends_at).toISOString() : null;
          if (data.ends_at && data.ends_at < data.starts_at)
            throw Error('Waktu selesai harus setelah waktu mulai.');
        }
        if (t === 'assets') {
          data.quantity = Number(data.quantity);
          data.acquired_on = data.acquired_on || null;
        }
        if (t === 'finance_transactions') {
          data.amount = Number(String(data.amount).replaceAll('.', '').replace(',', '.'));
          if (data.category_id === '__other') {
            const name = data.custom_name.trim(),
              kind = data.custom_kind;
            if (name.length < 2) throw Error('Nama kategori minimal 2 karakter.');
            let cat = db.finance_categories.find(
              (c) => c.name.toLowerCase() === name.toLowerCase() && c.kind === kind,
            );
            if (!cat) {
              await save('finance_categories', null, { name, kind });
              cat = db.finance_categories.find((c) => c.name === name && c.kind === kind);
            }
            if (!cat) throw Error('Kategori belum tersedia. Coba lagi.');
            data.category_id = cat.id;
          }
          delete data.custom_name;
          delete data.custom_kind;
          data.kind = db.finance_categories.find((c) => c.id === data.category_id).kind;
        }
        if (t === 'memberships' && id === session?.user.id && data.role !== 'admin')
          throw Error('Perubahan peran admin sendiri tidak tersedia untuk mencegah kehilangan akses.');
        await save(t, id, data);
        $('#modal').close();
        render();
        toast('Data berhasil disimpan.');
      } catch (err) {
        $('#form-error').textContent = err.message;
      } finally {
        b.disabled = false;
        b.textContent = bLabel;
      }
    };
  }
  function localDateTime(s) {
    const d = new Date(s);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }
  async function save(t, id, data) {
    if (live) {
      const filter =
        t === 'memberships'
          ? `user_id=eq.${id}&mosque_id=eq.${mosque.id}`
          : `id=eq.${id}${t === 'mosques' ? '' : '&mosque_id=eq.' + mosque.id}`;
      const payload = id ? data : { ...data, mosque_id: mosque.id };
      const rows = await api('/rest/v1/' + t + (id ? '?' + filter : ''), {
        method: id ? 'PATCH' : 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(payload),
      });
      if (!rows?.length) throw Error('Tidak ada data berubah. Periksa izin akun.');
      await loadLive();
    } else {
      throw Error('Silakan masuk terlebih dahulu.');
    }
  }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.page) {
      page = b.dataset.page;
      render();
      window.scrollTo(0, 0);
    }
    if (b.dataset.add) showForm(b.dataset.add);
    if (b.dataset.edit) showForm(b.dataset.edit, b.dataset.id);
    if (b.dataset.delete) {
      const t = b.dataset.delete,
        id = b.dataset.id;
      if (!permitted(t)) return;
      if (!confirm('Hapus data ini? Tindakan ini tidak dapat dibatalkan.')) return;
      try {
        if (live) {
          const rows = await api('/rest/v1/' + t + '?id=eq.' + id + '&mosque_id=eq.' + mosque.id, {
            method: 'DELETE',
            headers: { Prefer: 'return=representation' },
          });
          if (!rows?.length) throw Error('Data tidak terhapus. Periksa izin akun.');
          await loadLive();
        } else {
          throw Error('Silakan masuk terlebih dahulu.');
        }
        render();
        toast('✓ Data berhasil dihapus');
      } catch (err) {
        toast(err.message);
      }
    }
  });
  $('#close-modal').onclick = () => $('#modal').close();

  
