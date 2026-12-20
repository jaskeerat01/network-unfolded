/**
 * Shared palette for the Network Unfolded "Warm Paper Blueprint" theme.
 * Mirrors CSS custom properties in src/index.css for WebGL materials and data modules.
 */
export const THEME = {
  rail: '#efe6d8',
  panel: '#fbf8f3',   // crisp ivory paper card
  line: '#d6cab8',    // calm hairline border
  line2: '#1f1d19',   // crisp ink outline

  ink3: '#6c655a',    // muted metadata (~5.0:1 on paper)

  // Rich readable accents (for text, links, active wires)
  protocol: {
    tor: '#c25e1e',     // deep copper-terracotta
    i2p: '#2563a8',     // deep optical cobalt
    freenet: '#1e7a4a', // deep mineral jade
    direct: '#5c564c',  // warm graphite ink
  },

  // Soft pastel fills (for 3D blocks, active tabs, pills with dark ink text)
  pastel: {
    tor: '#f5cda6',
    i2p: '#bad3f0',
    freenet: '#bfe3cb',
    direct: '#e6dfd3',
    db: '#d9cef0',
    dbTop: '#ede6fa',
    stone: '#ebe4d8',
    server: '#c8daf0',
    isp: '#e6d8be',
    service: '#edd0cb',
    intro: '#f5e1b8',
    rend: '#e4d4f2',
    offline: '#f0c4c4',
    offlineSide: '#d99e9e',
  },

  semantic: {
    liveTint: '#cae6e8',
    ok: '#227545',
    warn: '#9a650e',
    bad: '#ae3434',
  },

  scene: {
    stage: '#f4ede2',
    fog: '#f4ede2',
    gridCell: '#dfd4c2',
    gridSection: '#cbbeaa',
    edgeIdle: '#857d70',
    edgeInk: '#2f2b25',
    outline: '#1f1d19',
    keyLight: '#fffaf0',
    rimLight: '#dce8f5',
    hemiSky: '#fffdf8',
    hemiGround: '#d8cbb8',
    shadowColor: '#2a241b',
    packetRequest: '#d96b27',
    packetResponse: '#278553',
    packetExtend: '#6d4db8',
    packetLookup: '#b37a14',
    packetBlock: '#1e7a4a',
    plinthTop: '#f8f3ea',
    metalDark: '#4a453e',
    screenBg: '#fdfaf4',
    screenLine: '#d6cdc0',
    ledGreen: '#3b9b66',
    ledAmber: '#d99226',
    ledBlue: '#3c7ec4',
  },
} as const;

// Keep the physical hardware fills and ink decals consistent on both stages.
const DARK_THEME = {
  ...THEME,
  rail: '#20242b',
  panel: '#292e36',
  line: '#404752',
  line2: '#a4acb8',
  ink3: '#adb5c1',
  protocol: { tor: '#ffad72', i2p: '#89bfff', freenet: '#7bd9a4', direct: '#d6cfc4' },
  pastel: { ...THEME.pastel, tor: '#583823', i2p: '#233f60', freenet: '#1c4936' },
  semantic: { ...THEME.semantic, ok: '#82dca2', warn: '#f2c073', bad: '#ff928e' },
  scene: {
    ...THEME.scene,
    stage: '#171b22',
    fog: '#171b22',
    gridCell: '#2b323d',
    gridSection: '#424b59',
    edgeIdle: '#8d9bab',
    edgeInk: '#d2dae5',
    packetRequest: '#ff9957',
    packetResponse: '#67d995',
    packetExtend: '#bca2ff',
    packetLookup: '#efc06a',
    packetBlock: '#73d6b0',
  },
} as const;

export const currentTheme = (state: { darkMode: boolean }) => state.darkMode ? DARK_THEME : THEME;
