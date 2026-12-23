'use strict';
# java script code
  
(() => {
  /* ==========================================================================
     CONSTANTS & UTILITIES
     ========================================================================== */
  const COLS = 12;
  const ROWS = 7;
  const STORAGE_KEY = 'g1650_loom_theodolite_v1';

  # constaints and utilities

  // 0: Right, 1: Down, 2: Left, 3: Up
  const DIRS = [
    { dx: 1, dy: 0, name: 'Right (→)', short: 'E →' },
    { dx: 0, dy: 1, name: 'Down (↓)', short: 'S ↓' },
    { dx: -1, dy: 0, name: 'Left (←)', short: 'W ←' },
    { dx: 0, dy: -1, name: 'Up (↑)', short: 'N ↑' }
  ];

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const cellKey = (x, y) => `${x},${y}`;

  /* ==========================================================================
     WEB AUDIO SYNTHESIZER (NO EXTERNAL ASSETS)
     ========================================================================== */
  const SoundFX = (() => {
    let ctx = null;
    let enabled = true;

    function ensureCtx() {
      if (!enabled) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.14, gain = 0.12, delay = 0 }) {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      setEnabled(val) {
        enabled = Boolean(val);
      },
      isEnabled() {
        return enabled;
      },
      rotate() {
        playTone({ freq: 340, endFreq: 520, type: 'triangle', duration: 0.09, gain: 0.1 });
        playTone({ freq: 880, endFreq: 660, type: 'sine', duration: 0.06, gain: 0.05, delay: 0.02 });
      },
      shuttle() {
        playTone({ freq: 190, endFreq: 310, type: 'triangle', duration: 0.14, gain: 0.12 });
        playTone({ freq: 620, endFreq: 740, type: 'sine', duration: 0.09, gain: 0.06, delay: 0.06 });
      },
      toggleSwitch() {
        playTone({ freq: 520, endFreq: 780, type: 'sine', duration: 0.11, gain: 0.1 });
      },
      align() {
        playTone({ freq: 587.33, type: 'sine', duration: 0.18, gain: 0.1 });
        playTone({ freq: 880, type: 'sine', duration: 0.22, gain: 0.08, delay: 0.06 });
      },
      exactMatch() {
        playTone({ freq: 523.25, type: 'sine', duration: 0.22, gain: 0.12, delay: 0 });
        playTone({ freq: 659.25, type: 'sine', duration: 0.24, gain: 0.11, delay: 0.07 });
        playTone({ freq: 783.99, type: 'sine', duration: 0.28, gain: 0.11, delay: 0.14 });
        playTone({ freq: 1046.5, type: 'triangle', duration: 0.42, gain: 0.09, delay: 0.21 });
      },
      tangleHit() {
        playTone({ freq: 165, endFreq: 95, type: 'sawtooth', duration: 0.22, gain: 0.09 });
        playTone({ freq: 125, endFreq: 75, type: 'square', duration: 0.18, gain: 0.05, delay: 0.03 });
      },
      step() {
        playTone({ freq: 180, endFreq: 110, type: 'sine', duration: 0.05, gain: 0.04 });
      },
      blocked() {
        playTone({ freq: 140, endFreq: 105, type: 'triangle', duration: 0.1, gain: 0.07 });
      },
      victory() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((f, idx) => {
          playTone({ freq: f, type: 'triangle', duration: 0.32, gain: 0.11, delay: idx * 0.09 });
        });
      },
      gameOver() {
        const notes = [392.0, 349.23, 293.66, 220.0];
        notes.forEach((f, idx) => {
          playTone({ freq: f, type: 'sawtooth', duration: 0.28, gain: 0.06, delay: idx * 0.12 });
        });
      }
    };
  })();

  /* ==========================================================================
     LEVEL DEFINITIONS (10 VERIFIED SOLVABLE LEVELS)
     ========================================================================== */
  function rangeCells(x1, x2, y) {
    const out = [];
    for (let x = x1; x <= x2; x++) out.push({ x, y });
    return out;
  }# range cell
  

  const LEVELS = [
    {
      id: 1,
      title: 'First Alignment',
      desc: 'Learn basic theodolite rotation to bridge your first chasm.',
      objective: 'Rotate Theodolite S1 to face Right (→) and cast a Laser Viaduct across the chasm.',
      startingMoves: 6,
      parMovesRemaining: 6,
      floors: [...rangeCells(0, 4, 4), ...rangeCells(8, 11, 4)],
      chasms: rangeCells(5, 7, 4),
      ladders: [],
      playerStart: { x: 1, y: 4 },
      exit: { x: 10, y: 4 },
      instruments: [
        { id: 'S1', label: 'Source S1', kind: 'source', x: 4, y: 4, initialDir: 3 }
      ],
      targets: [
        { id: 'T1', label: 'Loom Anchor', x: 8, y: 4 }
      ],
      shuttles: [],
      tangles: [],
      switches: [],
      connections: [
        {
          id: 'C1',
          label: 'Entry Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 0 },
          refund: 2,
          bridgeCells: rangeCells(5, 7, 4)
        }
      ]
    },
    {
      id: 2,
      title: 'Light Direction',
      desc: 'Chain two optical instruments together across different elevations.',
      objective: 'Aim upper Source S1 Down (↓) into Relay R1, then aim R1 Right (→) to span the chasm.',
      startingMoves: 8,
      parMovesRemaining: 5,
      floors: [
        { x: 2, y: 2 },
        ...rangeCells(0, 4, 4),
        ...rangeCells(9, 11, 4)
      ],
      chasms: rangeCells(5, 8, 4),
      ladders: [],
      playerStart: { x: 1, y: 4 },
      exit: { x: 10, y: 4 },
      instruments: [
        { id: 'S1', label: 'Upper Source S1', kind: 'source', x: 2, y: 2, initialDir: 3 },
        { id: 'R1', label: 'Relay R1', kind: 'relay', x: 2, y: 4, initialDir: 2 }
      ],
      targets: [
        { id: 'T1', label: 'East Receiver', x: 9, y: 4 }
      ],
      shuttles: [],
      tangles: [],
      switches: [],
      connections: [
        {
          id: 'C1',
          label: 'Upper-to-Lower Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 1, R1: 0 },
          refund: 2,
          bridgeCells: rangeCells(5, 8, 4)
        }
      ]
    },
    {
      id: 3,
      title: 'The Shuttle Track',
      desc: 'Synchronize a moving shuttle-weft mechanism with an optical relay.',
      objective: 'Slide Shuttle SH1 to Stop 2 (above R1) to energize Relay R1, then align S1 and R1 Right (→).',
      startingMoves: 8,
      parMovesRemaining: 5,
      floors: [...rangeCells(0, 4, 4), ...rangeCells(9, 11, 4)],
      chasms: rangeCells(5, 8, 4),
      ladders: [],
      playerStart: { x: 1, y: 4 },
      exit: { x: 10, y: 4 },
      instruments: [
        { id: 'S1', label: 'Source S1', kind: 'source', x: 2, y: 4, initialDir: 2 },
        {
          id: 'R1',
          label: 'Shuttle Relay R1',
          kind: 'relay',
          x: 4,
          y: 4,
          initialDir: 1,
          shuttleLink: { shuttleId: 'SH1', stopIndex: 1 }
        }
      ],
      targets: [
        { id: 'T1', label: 'East Receiver', x: 9, y: 4 }
      ],
      shuttles: [
        {
          id: 'SH1',
          label: 'Weft Shuttle SH1',
          stops: [{ x: 2, y: 1 }, { x: 4, y: 1 }, { x: 6, y: 1 }],
          initialStop: 0
        }
      ],
      tangles: [],
      switches: [],
      connections: [
        {
          id: 'C1',
          label: 'Shuttle-Fed Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 0, R1: 0 },
          requiredShuttles: { SH1: 1 },
          refund: 2,
          bridgeCells: rangeCells(5, 8, 4)
        }
      ]
    },
    {
      id: 4,
      title: 'Tangled Threads',
      desc: 'Route around static warp knots and clear movable tangles with switches.',
      objective: 'Avoid the upper tangle, toggle Switch SW1 to clear the chasm knot, and route light through R1.',
      startingMoves: 8,
      parMovesRemaining: 5,
      floors: [{ x: 2, y: 2 }, ...rangeCells(0, 4, 4), ...rangeCells(9, 11, 4)],
      chasms: rangeCells(5, 8, 4),
      ladders: [],
      playerStart: { x: 1, y: 4 },
      exit: { x: 10, y: 4 },
      instruments: [
        { id: 'S1', label: 'Source S1', kind: 'source', x: 2, y: 2, initialDir: 0 },
        { id: 'R1', label: 'Relay R1', kind: 'relay', x: 2, y: 4, initialDir: 2 }
      ],
      targets: [
        { id: 'T1', label: 'East Receiver', x: 9, y: 4 }
      ],
      shuttles: [],
      tangles: [
        { id: 'TG1', x: 4, y: 2, movable: false },
        { id: 'TG2', x: 6, y: 4, movable: true, switchId: 'SW1' }
      ],
      switches: [
        { id: 'SW1', label: 'Warp Switch SW1', x: 3, y: 4, initialOpen: false }
      ],
      connections: [
        {
          id: 'C1',
          label: 'Cleared Chasm Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 1, R1: 0 },
          refund: 2,
          bridgeCells: rangeCells(5, 8, 4)
        }
      ]
    },
    {
      id: 5,
      title: 'The First Chasm',
      desc: 'Construct twin laser viaducts across a split chasm with a center loom island.',
      objective: 'Align both West (S1→R1→T1) and East (S2→R2→T2) optical circuits to cross both chasms.',
      startingMoves: 10,
      parMovesRemaining: 7,
      floors: [
        { x: 2, y: 2 },
        { x: 6, y: 2 },
        ...rangeCells(0, 2, 4),
        ...rangeCells(5, 6, 4),
        ...rangeCells(10, 11, 4)
      ],
      chasms: [...rangeCells(3, 4, 4), ...rangeCells(7, 9, 4)],
      ladders: [],
      playerStart: { x: 1, y: 4 },
      exit: { x: 11, y: 4 },
      instruments: [
        { id: 'S1', label: 'West Source S1', kind: 'source', x: 2, y: 2, initialDir: 0 },
        { id: 'R1', label: 'West Relay R1', kind: 'relay', x: 2, y: 4, initialDir: 2 },
        { id: 'S2', label: 'East Source S2', kind: 'source', x: 6, y: 2, initialDir: 3 },
        { id: 'R2', label: 'East Relay R2', kind: 'relay', x: 6, y: 4, initialDir: 1 }
      ],
      targets: [
        { id: 'T1', label: 'Island Anchor', x: 5, y: 4 },
        { id: 'T2', label: 'Exit Anchor', x: 10, y: 4 }
      ],
      shuttles: [],
      tangles: [
        { id: 'TG1', x: 4, y: 2, movable: false },
        { id: 'TG2', x: 8, y: 2, movable: false }
      ],
      switches: [],
      connections: [
        {
          id: 'C1',
          label: 'West Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 1, R1: 0 },
          refund: 2,
          bridgeCells: rangeCells(3, 4, 4)
        },
        {
          id: 'C2',
          label: 'East Viaduct',
          sourceId: 'S2',
          targetId: 'T2',
          requiredDirs: { S2: 1, R2: 0 },
          refund: 2,
          bridgeCells: rangeCells(7, 9, 4)
        }
      ]
    },
    {
      id: 6,
      title: 'Multiple Instruments',
      desc: 'Coordinate a four-instrument optical staircase through tangled rafters.',
      objective: 'Guide light from S1 through R1 → R2 → R3 into T1 without touching the warp tangles.',
      startingMoves: 9,
      parMovesRemaining: 6,
      floors: [
        { x: 1, y: 1 },
        { x: 1, y: 3 },
        { x: 4, y: 3 },
        ...rangeCells(0, 4, 4),
        ...rangeCells(9, 11, 4)
      ],
      chasms: rangeCells(5, 8, 4),
      ladders: [],
      playerStart: { x: 1, y: 4 },
      exit: { x: 10, y: 4 },
      instruments: [
        { id: 'S1', label: 'Rafter Source S1', kind: 'source', x: 1, y: 1, initialDir: 0 },
        { id: 'R1', label: 'Relay R1', kind: 'relay', x: 1, y: 3, initialDir: 3 },
        { id: 'R2', label: 'Relay R2', kind: 'relay', x: 4, y: 3, initialDir: 0 },
        { id: 'R3', label: 'Chasm Relay R3', kind: 'relay', x: 4, y: 4, initialDir: 2 }
      ],
      targets: [
        { id: 'T1', label: 'East Anchor', x: 9, y: 4 }
      ],
      shuttles: [],
      tangles: [
        { id: 'TG1', x: 3, y: 1, movable: false },
        { id: 'TG2', x: 6, y: 3, movable: false }
      ],
      switches: [],
      connections: [
        {
          id: 'C1',
          label: 'Staircase Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 1, R1: 0, R2: 1, R3: 0 },
          refund: 3,
          bridgeCells: rangeCells(5, 8, 4)
        }
      ]
    },
    {
      id: 7,
      title: 'Limited Moves',
      desc: 'Strict budget! Choose clockwise vs counter-clockwise turns wisely and claim refunds.',
      objective: 'Use Rotate Left/Right carefully to bridge both the lower and upper chasms, then climb the ladder.',
      startingMoves: 5,
      parMovesRemaining: 3,
      floors: [
        { x: 2, y: 2 },
        { x: 6, y: 0 },
        ...rangeCells(0, 2, 4),
        ...rangeCells(10, 11, 2)
      ],
      chasms: [...rangeCells(3, 5, 4), ...rangeCells(7, 9, 2)],
      ladders: [{ x: 6, y: 2 }, { x: 6, y: 3 }, { x: 6, y: 4 }],
      playerStart: { x: 0, y: 4 },
      exit: { x: 11, y: 2 },
      instruments: [
        { id: 'S1', label: 'Source S1', kind: 'source', x: 2, y: 2, initialDir: 0 },
        { id: 'R1', label: 'Lower Relay R1', kind: 'relay', x: 2, y: 4, initialDir: 1 },
        { id: 'S2', label: 'High Source S2', kind: 'source', x: 6, y: 0, initialDir: 2 },
        { id: 'R2', label: 'Upper Relay R2', kind: 'relay', x: 6, y: 2, initialDir: 1 }
      ],
      targets: [
        { id: 'T1', label: 'Ladder Anchor', x: 6, y: 4 },
        { id: 'T2', label: 'High Portal Anchor', x: 10, y: 2 }
      ],
      shuttles: [],
      tangles: [
        { id: 'TG1', x: 8, y: 2, movable: true, switchId: 'SW1' }
      ],
      switches: [
        { id: 'SW1', label: 'Upper Knot Switch', x: 1, y: 4, initialOpen: false }
      ],
      connections: [
        {
          id: 'C1',
          label: 'Lower Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 1, R1: 0 },
          refund: 2,
          bridgeCells: rangeCells(3, 5, 4)
        },
        {
          id: 'C2',
          label: 'Upper Viaduct',
          sourceId: 'S2',
          targetId: 'T2',
          requiredDirs: { S2: 1, R2: 0 },
          refund: 2,
          bridgeCells: rangeCells(7, 9, 2)
        }
      ]
    },
    {
      id: 8,
      title: 'Weft Synchronization',
      desc: 'Synchronize two shuttle tracks with an unbroken multi-relay beam.',
      objective: 'Align Shuttle SH1 to R1, Shuttle SH2 to R3, toggle Switch SW1, and chain S1→R1→R2→R3→T1.',
      startingMoves: 11,
      parMovesRemaining: 5,
      floors: [
        { x: 1, y: 2 },
        { x: 3, y: 2 },
        ...rangeCells(0, 3, 4),
        { x: 7, y: 4 },
        ...rangeCells(10, 11, 4)
        
      ],
      chasms: [...rangeCells(4, 6, 4), ...rangeCells(8, 9, 4)],
      ladders: [],
      playerStart: { x: 1, y: 4 },
      exit: { x: 11, y: 4 },
      instruments: [
        { id: 'S1', label: 'Source S1', kind: 'source', x: 1, y: 2, initialDir: 3 },
        {
          id: 'R1',
          label: 'Shuttle Relay R1',
          kind: 'relay',
          x: 3,
          y: 2,
          initialDir: 0,
          shuttleLink: { shuttleId: 'SH1', stopIndex: 2 }
        },
        { id: 'R2', label: 'Corner Relay R2', kind: 'relay', x: 3, y: 4, initialDir: 3 },
        {
          id: 'R3',
          label: 'Island Relay R3',
          kind: 'relay',
          x: 7,
          y: 4,
          initialDir: 1,
          shuttleLink: { shuttleId: 'SH2', stopIndex: 1 }
        }
      ],
      targets: [
        { id: 'T1', label: 'East Receiver', x: 10, y: 4 }
      ],
      shuttles: [
        {
          id: 'SH1',
          label: 'Upper Shuttle SH1',
          stops: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }],
          initialStop: 0
        },
        {
          id: 'SH2',
          label: 'Lower Shuttle SH2',
          stops: [{ x: 5, y: 5 }, { x: 7, y: 5 }, { x: 9, y: 5 }],
          initialStop: 0
        }
      ],
      tangles: [
        { id: 'TG1', x: 5, y: 4, movable: true, switchId: 'SW1' }
      ],
      switches: [
        { id: 'SW1', label: 'Chasm Switch SW1', x: 2, y: 4, initialOpen: false }
      ],
      connections: [
        {
          id: 'C1',
          label: 'Grand Weft Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 0, R1: 1, R2: 0, R3: 0 },
          requiredShuttles: { SH1: 2, SH2: 1 },
          refund: 3,
          bridgeCells: [...rangeCells(4, 6, 4), ...rangeCells(8, 9, 4)]
        }
      ]
    },
    {
      id: 9,
      title: 'Complex Loom',
      desc: 'Combine shuttle power, dual switches, and two-tier ladder traversal.',
      objective: 'Activate both Lower and Upper Viaducts, climb the center ladder, and reach the high portal.',
      startingMoves: 10,
      parMovesRemaining: 6,
      floors: [
        { x: 2, y: 1 },
        { x: 6, y: 0 },
        ...rangeCells(0, 2, 4),
        { x: 6, y: 4 },
        { x: 6, y: 2 },
        ...rangeCells(10, 11, 2)
      ],
      chasms: [...rangeCells(3, 5, 4), ...rangeCells(8, 9, 2)],
      ladders: [{ x: 7, y: 2 }, { x: 7, y: 3 }, { x: 7, y: 4 }],
      playerStart: { x: 0, y: 4 },
      exit: { x: 11, y: 2 },
      instruments: [
        { id: 'S1', label: 'Lower Source S1', kind: 'source', x: 2, y: 1, initialDir: 0 },
        { id: 'R1', label: 'Lower Relay R1', kind: 'relay', x: 2, y: 4, initialDir: 3 },
        { id: 'S2', label: 'High Source S2', kind: 'source', x: 6, y: 0, initialDir: 2 },
        {
          id: 'R2',
          label: 'Shuttle Relay R2',
          kind: 'relay',
          x: 6,
          y: 2,
          initialDir: 1,
          shuttleLink: { shuttleId: 'SH1', stopIndex: 1 }
        }
      ],
      targets: [
        { id: 'T1', label: 'Mid Anchor', x: 6, y: 4 },
        { id: 'T2', label: 'Upper Anchor', x: 10, y: 2 }
      ],
      shuttles: [
        {
          id: 'SH1',
          label: 'Rafter Shuttle SH1',
          stops: [{ x: 4, y: 1 }, { x: 6, y: 1 }, { x: 8, y: 1 }],
          initialStop: 0
        }
      ],
      tangles: [
        { id: 'TG1', x: 8, y: 0, movable: false },
        { id: 'TG2', x: 4, y: 4, movable: true, switchId: 'SW1' },
        { id: 'TG3', x: 9, y: 2, movable: true, switchId: 'SW2' }
      ],
      switches: [
        { id: 'SW1', label: 'West Switch SW1', x: 1, y: 4, initialOpen: false },
        { id: 'SW2', label: 'Island Switch SW2', x: 7, y: 4, initialOpen: false }
      ],
      connections: [
        {
          id: 'C1',
          label: 'Lower Loom Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 1, R1: 0 },
          refund: 2,
          bridgeCells: rangeCells(3, 5, 4)
        },
        {
          id: 'C2',
          label: 'Upper Loom Viaduct',
          sourceId: 'S2',
          targetId: 'T2',
          requiredDirs: { S2: 1, R2: 0 },
          requiredShuttles: { SH1: 1 },
          refund: 2,
          bridgeCells: rangeCells(8, 9, 2)
        }
      ]
    },
    {
      id: 10,
      title: 'Master Weaver',
      desc: 'Three viaducts, twin shuttles, dual switches, and a razor-thin move budget.',
      objective: 'Weave all three laser viaducts using exact-match refunds to reach the Master Tapestry Portal.',
      startingMoves: 13,
      parMovesRemaining: 6,
      floors: [
        { x: 2, y: 0 },
        { x: 6, y: 5 },
        { x: 11, y: 0 },
        ...rangeCells(0, 2, 4),
        ...rangeCells(5, 6, 4),
        { x: 9, y: 4 },
        ...rangeCells(0, 3, 2),
        ...rangeCells(6, 9, 2),
        { x: 11, y: 2 }
      ],
      chasms: [
        ...rangeCells(3, 4, 4),
        ...rangeCells(7, 8, 4),
        ...rangeCells(4, 5, 2)
      ],
      ladders: [{ x: 10, y: 2 }, { x: 10, y: 3 }, { x: 10, y: 4 }],
      playerStart: { x: 0, y: 4 },
      exit: { x: 1, y: 2 },
      instruments: [
        { id: 'S1', label: 'West Source S1', kind: 'source', x: 2, y: 0, initialDir: 0 },
        {
          id: 'R1',
          label: 'West Relay R1',
          kind: 'relay',
          x: 2,
          y: 4,
          initialDir: 2,
          shuttleLink: { shuttleId: 'SH1', stopIndex: 1 }
        },
        { id: 'S2', label: 'Pit Source S2', kind: 'source', x: 6, y: 5, initialDir: 0 },
        { id: 'R2', label: 'Mid Relay R2', kind: 'relay', x: 6, y: 4, initialDir: 1 },
        { id: 'S3', label: 'East Source S3', kind: 'source', x: 11, y: 0, initialDir: 0 },
        { id: 'R3', label: 'Corner Relay R3', kind: 'relay', x: 11, y: 2, initialDir: 1 },
        {
          id: 'R4',
          label: 'High Relay R4',
          kind: 'relay',
          x: 6,
          y: 2,
          initialDir: 3,
          shuttleLink: { shuttleId: 'SH2', stopIndex: 2 }
        }
      ],
      targets: [
        { id: 'T1', label: 'West-Mid Anchor', x: 5, y: 4 },
        { id: 'T2', label: 'East Anchor', x: 9, y: 4 },
        { id: 'T3', label: 'Portal Anchor', x: 3, y: 2 }
      ],
      shuttles: [
        {
          id: 'SH1',
          label: 'Lower Shuttle SH1',
          stops: [{ x: 1, y: 5 }, { x: 2, y: 5 }, { x: 3, y: 5 }],
          initialStop: 0
        },
        {
          id: 'SH2',
          label: 'Upper Shuttle SH2',
          stops: [{ x: 8, y: 1 }, { x: 7, y: 1 }, { x: 6, y: 1 }],
          initialStop: 0
        }
      ],
      tangles: [
        { id: 'TG1', x: 3, y: 0, movable: false },
        { id: 'TG2', x: 9, y: 0, movable: false },
        { id: 'TG3', x: 8, y: 4, movable: true, switchId: 'SW1' },
        { id: 'TG4', x: 4, y: 2, movable: true, switchId: 'SW2' }
      ],
      switches: [
        { id: 'SW1', label: 'Lower Switch SW1', x: 5, y: 4, initialOpen: false },
        { id: 'SW2', label: 'Upper Switch SW2', x: 9, y: 2, initialOpen: false }
      ],
      connections: [
        {
          id: 'C1',
          label: 'First Viaduct',
          sourceId: 'S1',
          targetId: 'T1',
          requiredDirs: { S1: 1, R1: 0 },
          requiredShuttles: { SH1: 1 },
          refund: 2,
          bridgeCells: rangeCells(3, 4, 4)
        },
        {
          id: 'C2',
          label: 'Second Viaduct',
          sourceId: 'S2',
          targetId: 'T2',
          requiredDirs: { S2: 3, R2: 0 },
          refund: 2,
          bridgeCells: rangeCells(7, 8, 4)
        },
        {
          id: 'C3',
          label: 'High Sanctuary Viaduct',
          sourceId: 'S3',
          targetId: 'T3',
          requiredDirs: { S3: 1, R3: 2, R4: 2 },
          requiredShuttles: { SH2: 2 },
          refund: 3,
          bridgeCells: rangeCells(4, 5, 2)
        }
      ]
    }
  ];

  /* ==========================================================================
     PROGRESS & SETTINGS STORAGE
     ========================================================================== */
  function defaultSave() {
    return {
      highestUnlocked: 1,
      completed: {},
      bestScores: {},
      stars: {},
      sound: true,
      dpadMode: 'auto'
    };
  }

  let saveData = loadSave();

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return {
        ...defaultSave(),
        ...parsed,
        completed: parsed.completed || {},
        bestScores: parsed.bestScores || {},
        stars: parsed.stars || {}
      };
    } catch {
      return defaultSave();
    }
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  /* ==========================================================================
     DOM REFERENCES
     ========================================================================== */
  const dom = {
    bgCanvas: document.getElementById('bg-canvas'),
    gameCanvas: document.getElementById('game-canvas'),
    boardStage: document.getElementById('board-stage'),

    screens: {
      menu: document.getElementById('menu-screen'),
      levels: document.getElementById('levels-screen'),
      game: document.getElementById('game-screen')
    },

    menuCleared: document.getElementById('menu-cleared-count'),
    menuStars: document.getElementById('menu-stars-count'),
    menuSoundBtn: document.getElementById('btn-menu-sound'),
    menuSoundIcon: document.getElementById('menu-sound-icon'),
    menuSoundLabel: document.getElementById('menu-sound-label'),
    levelsGrid: document.getElementById('levels-grid'),

    hudTitle: document.getElementById('hud-level-title'),
    hudScore: document.getElementById('hud-score'),
    hudMoves: document.getElementById('hud-moves'),
    hudMovesPill: document.getElementById('hud-moves-pill'),
    hudSoundBtn: document.getElementById('btn-hud-sound'),
    hudObjective: document.getElementById('hud-objective'),
    hudConnections: document.getElementById('hud-connections'),
    hudShuttle: document.getElementById('hud-shuttle'),
    hudSelected: document.getElementById('hud-selected'),
    hudAccuracy: document.getElementById('hud-accuracy'),
    hudMistakes: document.getElementById('hud-mistakes'),
    hudStarsPreview: document.getElementById('hud-stars-preview'),
    hudHintsLeft: document.getElementById('hud-hints-left'),

    mechanismButtons: document.getElementById('mechanism-buttons'),
    btnRotLeft: document.getElementById('btn-rot-left'),
    btnRotRight: document.getElementById('btn-rot-right'),
    btnHint: document.getElementById('btn-hint'),
    btnReset: document.getElementById('btn-reset'),

    toastContainer: document.getElementById('toast-container'),
    hintBanner: document.getElementById('hint-banner'),
    hintText: document.getElementById('hint-text'),
    btnCloseHint: document.getElementById('btn-close-hint'),

    modals: {
      howto: document.getElementById('modal-howto'),
      settings: document.getElementById('modal-settings'),
      pause: document.getElementById('modal-pause'),
      victory: document.getElementById('modal-victory'),
      gameover: document.getElementById('modal-gameover')
    },

    settingsSoundBtn: document.getElementById('btn-settings-sound'),
    selectDpadMode: document.getElementById('select-dpad-mode'),
    confirmResetBox: document.getElementById('confirm-reset-box'),

    vicStars: document.getElementById('victory-stars'),
    vicScore: document.getElementById('vic-score'),
    vicMoves: document.getElementById('vic-moves'),
    vicAccuracy: document.getElementById('vic-accuracy'),
    vicMistakes: document.getElementById('vic-mistakes'),
    btnNextLevel: document.getElementById('btn-next-level'),

    goConnections: document.getElementById('go-connections'),
    goScore: document.getElementById('go-score'),
    goMistakes: document.getElementById('go-mistakes'),
    goSummary: document.getElementById('gameover-summary')
  };

  /* ==========================================================================
     RUNTIME GAME STATE
     ========================================================================== */
  let currentScreen = 'menu';
  let paused = false;
  let rafId = null;
  let lastFrameTime = performance.now();

  let game = null;
  const particles = [];
  const bgDust = [];
  const bgThreads = [];

  // Canvas geometry cache
  let boardGeom = {
    width: 720,
    height: 420,
    cell: 56,
    offsetX: 24,
    offsetY: 14,
    dpr: 1
  };

  /* ==========================================================================
     SCREEN & MODAL MANAGEMENT
     ========================================================================== */
  function showScreen(name) {
    currentScreen = name;
    Object.entries(dom.screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
    if (name === 'menu') {
      updateMenuStats();
    } else if (name === 'levels') {
      renderLevelSelect();
    } else if (name === 'game') {
      resizeGameCanvas();
    }
  }

  function openModal(key) {
    if (dom.modals[key]) {
      dom.modals[key].classList.remove('hidden');
    }
  }

  function closeModal(key) {
    if (dom.modals[key]) {
      dom.modals[key].classList.add('hidden');
    }
  }

  function closeAllModals() {
    Object.keys(dom.modals).forEach(closeModal);
  }

  function updateSoundUI() {
    const on = saveData.sound;
    SoundFX.setEnabled(on);
    dom.menuSoundIcon.textContent = on ? '🔊' : '🔇';
    dom.menuSoundLabel.textContent = on ? 'Sound: ON' : 'Sound: OFF';
    dom.menuSoundBtn.setAttribute('aria-pressed', String(on));
    dom.hudSoundBtn.textContent = on ? '🔊' : '🔇';
    dom.settingsSoundBtn.textContent = on ? 'ON' : 'OFF';
    dom.settingsSoundBtn.classList.toggle('active', on);
    dom.settingsSoundBtn.setAttribute('aria-pressed', String(on));
  }

  function updateDpadVisibility() {
    const mode = saveData.dpadMode || 'auto';
    dom.selectDpadMode.value = mode;
    const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const isNarrow = window.innerWidth <= 900;
    const show = mode === 'always' || (mode === 'auto' && (isCoarse || isNarrow));
    document.body.classList.toggle('dpad-visible', show);
    document.body.classList.toggle('dpad-hidden', !show);
  }

  function updateMenuStats() {
    const cleared = Object.keys(saveData.completed).length;
    const totalStars = Object.values(saveData.stars).reduce((acc, s) => acc + (s || 0), 0);
    dom.menuCleared.textContent = `${cleared} / ${LEVELS.length}`;
    dom.menuStars.textContent = `${totalStars} / ${LEVELS.length * 3}`;
  }

  function renderLevelSelect() {
    dom.levelsGrid.innerHTML = '';
    LEVELS.forEach((lvl) => {
      const unlocked = lvl.id <= saveData.highestUnlocked;
      const starCount = saveData.stars[lvl.id] || 0;
      const best = saveData.bestScores[lvl.id] || 0;
      const card = document.createElement('button');
      card.className = `level-card${unlocked ? '' : ' locked'}`;
      card.disabled = !unlocked;
      card.setAttribute('role', 'listitem');
      const starStr = '★'.repeat(starCount) + '☆'.repeat(3 - starCount);
      card.innerHTML = `
        <div class="level-card-top">
          <span>LEVEL ${String(lvl.id).padStart(2, '0')}</span>
          <span class="level-card-stars">${unlocked ? starStr : '🔒'}</span>
        </div>
        <div class="level-card-title">${lvl.title}</div>
        <div class="level-card-desc">${lvl.desc}</div>
        <div class="level-card-foot">
          <span>Moves: ${lvl.startingMoves}</span>
          <span>${best > 0 ? `Best: ${best}` : unlocked ? 'Ready' : 'Locked'}</span>
        </div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => startLevel(lvl.id));
      }
      dom.levelsGrid.appendChild(card);
    });
  }

  /* ==========================================================================
     LEVEL INITIALIZATION & STATE
     ========================================================================== */
  function startLevel(levelId) {
    const template = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    closeAllModals();
    paused = false;
    particles.length = 0;
    dom.toastContainer.innerHTML = '';
    dom.hintBanner.classList.add('hidden');

    const floorSet = new Set(template.floors.map((c) => cellKey(c.x, c.y)));
    const chasmSet = new Set(template.chasms.map((c) => cellKey(c.x, c.y)));
    const ladderSet = new Set(template.ladders.map((c) => cellKey(c.x, c.y)));

    const instruments = template.instruments.map((inst) => ({
      ...inst,
      dir: inst.initialDir,
      visualAngle: inst.initialDir * (Math.PI / 2),
      powered: !inst.shuttleLink
    }));

    const shuttles = template.shuttles.map((sh) => {
      const stop = sh.stops[sh.initialStop];
      return {
        ...sh,
        stopIndex: sh.initialStop,
        visualX: stop.x,
        visualY: stop.y
      };
    });

    const switches = template.switches.map((sw) => ({
      ...sw,
      open: Boolean(sw.initialOpen)
    }));

    const tangles = template.tangles.map((tg) => ({
      ...tg,
      active: true
    }));

    const connections = template.connections.map((cn) => ({
      ...cn,
      active: false,
      refundClaimed: false
    }));

    game = {
      level: template,
      floorSet,
      chasmSet,
      ladderSet,
      instruments,
      targets: template.targets.map((t) => ({ ...t, lit: false })),
      shuttles,
      switches,
      tangles,
      connections,
      viaductSet: new Set(),
      beams: [],
      blockedHits: [],
      moves: template.startingMoves,
      actionsTaken: 0,
      mistakes: 0,
      score: 0,
      hintsLeft: 2,
      hintTargetCell: null,
      selectedId: instruments[0] ? instruments[0].id : null,
      ended: false,
      victoryAnimTimer: 0,
      player: {
        x: template.playerStart.x,
        y: template.playerStart.y,
        visualX: template.playerStart.x,
        visualY: template.playerStart.y,
        facing: 1,
        walkPhase: 0,
        climbing: false,
        moving: false
      }
    };

    showScreen('game');
    renderMechanismButtons();
    evaluateOptics(false);
    updateHUD();
  }

  function renderMechanismButtons() {
    dom.mechanismButtons.innerHTML = '';
    if (!game) return;
    game.shuttles.forEach((sh) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-control btn-gold';
      btn.dataset.shuttleId = sh.id;
      btn.title = `Advance ${sh.label}`;
      btn.innerHTML = `<span class="ctrl-icon">⇄</span><span class="ctrl-text">${sh.id}</span>`;
      btn.addEventListener('click', () => activateShuttle(sh.id));
      dom.mechanismButtons.appendChild(btn);
    });
    game.switches.forEach((sw) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-control btn-teal';
      btn.dataset.switchId = sw.id;
      btn.title = `Toggle ${sw.label}`;
      btn.innerHTML = `<span class="ctrl-icon">◈</span><span class="ctrl-text">${sw.id}</span>`;
      btn.addEventListener('click', () => activateSwitch(sw.id));
      dom.mechanismButtons.appendChild(btn);
    });
  }

  /* ==========================================================================
     OPTICAL RAYTRACER & EXACT-MATCH VALIDATION
     ========================================================================== */
  function isNodePowered(inst) {
    if (!inst.shuttleLink) return true;
    const sh = game.shuttles.find((s) => s.id === inst.shuttleLink.shuttleId);
    return sh ? sh.stopIndex === inst.shuttleLink.stopIndex : false;
  }

  function isTangleActive(tg) {
    if (!tg.movable) return true;
    const sw = game.switches.find((s) => s.id === tg.switchId);
    return sw ? !sw.open : true;
  }

  function evaluateOptics(triggerFeedback) {
    // Update tangle & shuttle power states
    game.tangles.forEach((tg) => {
      tg.active = isTangleActive(tg);
    });
    game.instruments.forEach((inst) => {
      inst.powered = isNodePowered(inst);
    });
    game.targets.forEach((t) => {
      t.lit = false;
    });

    const prevActiveMap = new Map(game.connections.map((c) => [c.id, c.active]));
    game.connections.forEach((c) => {
      c.active = false;
    });
    game.beams = [];
    game.blockedHits = [];
    game.viaductSet.clear();

    const sources = game.instruments.filter((i) => i.kind === 'source');

    for (const src of sources) {
      if (!src.powered) continue;

      const visitedIds = new Set([src.id]);
      const nodeDirs = { [src.id]: src.dir };
      const segments = [];
      let currNode = src;
      let outcome = 'inactive'; // 'inactive' | 'blocked' | 'target'
      let hitTarget = null;

      while (currNode) {
        const d = DIRS[currNode.dir];
        let cx = currNode.x;
        let cy = currNode.y;
        const pts = [{ x: cx, y: cy }];
        let nextNode = null;

        for (let step = 0; step < Math.max(COLS, ROWS) + 2; step++) {
          cx += d.dx;
          cy += d.dy;

          if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) {
            // Stop at edge of last cell
            pts.push({ x: cx - d.dx * 0.52, y: cy - d.dy * 0.52 });
            outcome = 'inactive';
            break;
          }

          pts.push({ x: cx, y: cy });

          // Check active tangle collision
          const tg = game.tangles.find((t) => t.active && t.x === cx && t.y === cy);
          if (tg) {
            outcome = 'blocked';
            game.blockedHits.push({ x: cx, y: cy });
            break;
          }

          // Check target collision
          const tgt = game.targets.find((t) => t.x === cx && t.y === cy);
          if (tgt) {
            outcome = 'target';
            hitTarget = tgt;
            tgt.lit = true;
            break;
          }

          // Check instrument collision
          const hitInst = game.instruments.find((i) => i.x === cx && i.y === cy);
          if (hitInst) {
            if (hitInst.kind === 'relay' && hitInst.powered && !visitedIds.has(hitInst.id)) {
              visitedIds.add(hitInst.id);
              nodeDirs[hitInst.id] = hitInst.dir;
              nextNode = hitInst;
            } else {
              outcome = hitInst.powered ? 'blocked' : 'inactive';
              if (hitInst.powered && visitedIds.has(hitInst.id)) {
                game.blockedHits.push({ x: cx, y: cy });
              }
            }
            break;
          }
        }

        segments.push({ pts, status: outcome === 'blocked' ? 'blocked' : 'inactive' });
        currNode = nextNode;
      }

      // Check if this source->target trace fulfills an Exact Match connection
      let matchedConn = null;
      if (outcome === 'target' && hitTarget) {
        matchedConn = game.connections.find((conn) => {
          if (conn.sourceId !== src.id || conn.targetId !== hitTarget.id) return false;
          // Verify all required node dirs
          for (const [nid, reqDir] of Object.entries(conn.requiredDirs)) {
            if (nodeDirs[nid] !== reqDir) return false;
          }
          // Verify required shuttles
          if (conn.requiredShuttles) {
            for (const [shId, reqStop] of Object.entries(conn.requiredShuttles)) {
              const sh = game.shuttles.find((s) => s.id === shId);
              if (!sh || sh.stopIndex !== reqStop) return false;
            }
          }
          return true;
        });

        segments.forEach((seg) => {
          seg.status = matchedConn ? 'aligned' : 'incorrect';
        });

        if (matchedConn) {
          matchedConn.active = true;
          matchedConn.bridgeCells.forEach((c) => {
            game.viaductSet.add(cellKey(c.x, c.y));
          });
        }
      }

      game.beams.push({
        sourceId: src.id,
        segments,
        matchedConnId: matchedConn ? matchedConn.id : null
      });
    }

    if (!triggerFeedback) return;

    // Feedback for newly completed connections & exact-match refunds
    let anyNewMatch = false;
    game.connections.forEach((conn) => {
      const wasActive = prevActiveMap.get(conn.id);
      if (conn.active && !wasActive) {
        anyNewMatch = true;
        if (!conn.refundClaimed) {
          conn.refundClaimed = true;
          game.moves += conn.refund;
          game.score += 250;
          SoundFX.exactMatch();
          showToast(`EXACT MATCH! +${conn.refund} Moves`, 'match');
          conn.bridgeCells.forEach((c) => spawnParticles(c.x, c.y, 'bridge', 10));
        } else {
          SoundFX.align();
          showToast(`${conn.label} Re-aligned`, 'match');
        }
      }
    });

    if (!anyNewMatch && game.blockedHits.length > 0) {
      game.mistakes += 1;
      SoundFX.tangleHit();
      game.blockedHits.forEach((h) => spawnParticles(h.x, h.y, 'tangle', 10));
      showToast('Beam hit Tangled Warp Thread!', 'warn');
    }

    if (allConnectionsSolved() && !anyNewMatch) {
      // Nothing extra needed
    } else if (allConnectionsSolved() && anyNewMatch) {
      showToast('Viaducts Active! Cross to the Exit Portal!', 'match');
    }
  }

  function allConnectionsSolved() {
    return game && game.connections.every((c) => c.active);
  }

  /* ==========================================================================
     PLAYER ACTIONS (ROTATE, SHUTTLE, SWITCH, MOVE)
     ========================================================================== */
  function isPlayerStandingOnViaductOf(instId) {
    const px = game.player.x;
    const py = game.player.y;
    if (!game.chasmSet.has(cellKey(px, py))) return false;
    // Check if player's current cell belongs to an active connection involving instId
    return game.connections.some(
      (c) =>
        c.active &&
        Object.prototype.hasOwnProperty.call(c.requiredDirs, instId) &&
        c.bridgeCells.some((bc) => bc.x === px && bc.y === py)
    );
  }

  function rotateSelected(delta) {
    if (!game || game.ended || paused) return;
    const inst = game.instruments.find((i) => i.id === game.selectedId);
    if (!inst) {
      showToast('Select a theodolite first.', 'warn');
      return;
    }
    if (isPlayerStandingOnViaductOf(inst.id)) {
      SoundFX.blocked();
      showToast('Step off the laser viaduct before rotating!', 'warn');
      return;
    }
    if (game.moves <= 0) {
      checkOutOfMoves();
      return;
    }

    game.moves -= 1;
    game.actionsTaken += 1;
    inst.dir = (inst.dir + delta + 4) % 4;
    game.hintTargetCell = null;
    SoundFX.rotate();

    evaluateOptics(true);
    updateHUD();
    checkOutOfMoves();
  }

  function activateShuttle(shuttleId = null) {
    if (!game || game.ended || paused) return;
    if (game.shuttles.length === 0) return;

    const sh = shuttleId
      ? game.shuttles.find((s) => s.id === shuttleId)
      : game.shuttles[0];
    if (!sh) return;

    // Prevent disabling a viaduct the player is currently standing on
    const px = game.player.x;
    const py = game.player.y;
    if (
      game.chasmSet.has(cellKey(px, py)) &&
      game.connections.some(
        (c) =>
          c.active &&
          c.requiredShuttles &&
          Object.prototype.hasOwnProperty.call(c.requiredShuttles, sh.id) &&
          c.bridgeCells.some((bc) => bc.x === px && bc.y === py)
      )
    ) {
      SoundFX.blocked();
      showToast('Step off the laser viaduct before moving shuttle!', 'warn');
      return;
    }

    if (game.moves <= 0) {
      checkOutOfMoves();
      return;
    }

    game.moves -= 1;
    game.actionsTaken += 1;
    sh.stopIndex = (sh.stopIndex + 1) % sh.stops.length;
    game.hintTargetCell = null;
    SoundFX.shuttle();

    evaluateOptics(true);
    updateHUD();
    checkOutOfMoves();
  }

  function activateSwitch(switchId = null) {
    if (!game || game.ended || paused) return;
    if (game.switches.length === 0) return;

    const sw = switchId
      ? game.switches.find((s) => s.id === switchId)
      : game.switches[0];
    if (!sw) return;

    // Prevent closing a switch if player stands on a viaduct it protects
    const px = game.player.x;
    const py = game.player.y;
    if (game.chasmSet.has(cellKey(px, py)) && sw.open) {
      SoundFX.blocked();
      showToast('Step off the laser viaduct before toggling switch!', 'warn');
      return;
    }

    if (game.moves <= 0) {
      checkOutOfMoves();
      return;
    }

    game.moves -= 1;
    game.actionsTaken += 1;
    sw.open = !sw.open;
    game.hintTargetCell = null;
    SoundFX.toggleSwitch();

    evaluateOptics(true);
    updateHUD();
    checkOutOfMoves();
  }

  function isCellWalkable(x, y) {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return false;
    const k = cellKey(x, y);
    if (game.floorSet.has(k) || game.ladderSet.has(k)) return true;
    if (game.chasmSet.has(k) && game.viaductSet.has(k)) return true;
    return false;
  }

  function movePlayer(dx, dy) {
    if (!game || game.ended || paused) return;
    const nx = game.player.x + dx;
    const ny = game.player.y + dy;

    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return;

    if (dx !== 0) {
      game.player.facing = dx > 0 ? 1 : -1;
    }

    const currKey = cellKey(game.player.x, game.player.y);
    const nextKey = cellKey(nx, ny);

    // Vertical movement requires a ladder connection
    if (dy !== 0) {
      if (!game.ladderSet.has(currKey) && !game.ladderSet.has(nextKey)) {
        SoundFX.blocked();
        return;
      }
      if (!game.ladderSet.has(nextKey) && !isCellWalkable(nx, ny)) {
        SoundFX.blocked();
        return;
      }
      if (!game.ladderSet.has(currKey) || !game.ladderSet.has(nextKey)) {
        // Allow stepping onto/off a ladder vertically if both are walkable and at least one is ladder
        if (!isCellWalkable(nx, ny)) {
          SoundFX.blocked();
          return;
        }
      }
    } else {
      // Horizontal movement
      if (game.chasmSet.has(nextKey) && !game.viaductSet.has(nextKey)) {
        SoundFX.blocked();
        showToast('Chasm! Align laser viaduct to cross.', 'warn');
        return;
      }
      if (!isCellWalkable(nx, ny)) {
        SoundFX.blocked();
        return;
      }
    }

    game.player.x = nx;
    game.player.y = ny;
    game.player.climbing = dy !== 0 && game.ladderSet.has(nextKey);
    game.player.moving = true;
    SoundFX.step();

    // Check Exit Portal
    if (nx === game.level.exit.x && ny === game.level.exit.y) {
      handleVictory();
    }
  }

  function checkOutOfMoves() {
    if (!game || game.ended) return;
    if (game.moves <= 0 && !allConnectionsSolved()) {
      game.ended = true;
      SoundFX.gameOver();
      const solved = game.connections.filter((c) => c.active).length;
      dom.goConnections.textContent = `${solved} / ${game.connections.length}`;
      dom.goScore.textContent = game.score;
      dom.goMistakes.textContent = game.mistakes;
      dom.goSummary.textContent = `Out of moves on Level ${game.level.id} (${game.level.title}). Plan rotations carefully to earn Exact Match refunds!`;
      openModal('gameover');
    }
  }

  /* ==========================================================================
     SCORING, STARS, VICTORY & HINTS
     ========================================================================== */
  function computeAccuracy() {
    if (!game || game.actionsTaken === 0) return 100;
    const clean = Math.max(0, game.actionsTaken - game.mistakes);
    return Math.round((clean / game.actionsTaken) * 100);
  }

  function computeStars() {
    if (!game) return 1;
    if (game.mistakes === 0 && game.moves >= game.level.parMovesRemaining) return 3;
    if (game.mistakes <= 2 && game.moves >= Math.max(1, game.level.parMovesRemaining - 2)) return 2;
    return 1;
  }

  function handleVictory() {
    game.ended = true;
    game.victoryAnimTimer = 2.0;
    SoundFX.victory();
    spawnParticles(game.level.exit.x, game.level.exit.y, 'victory', 28);

    const accuracy = computeAccuracy();
    const stars = computeStars();
    const moveBonus = game.moves * 80;
    const accuracyBonus = accuracy * 3;
    const perfectBonus = game.mistakes === 0 ? 300 : 0;
    const finalScore = game.score + 500 + moveBonus + accuracyBonus + perfectBonus;
    game.score = finalScore;

    // Save progress
    const lvlId = game.level.id;
    saveData.completed[lvlId] = true;
    saveData.bestScores[lvlId] = Math.max(saveData.bestScores[lvlId] || 0, finalScore);
    saveData.stars[lvlId] = Math.max(saveData.stars[lvlId] || 0, stars);
    if (lvlId >= saveData.highestUnlocked && lvlId < LEVELS.length) {
      saveData.highestUnlocked = lvlId + 1;
    }
    persistSave();
    updateHUD();

    dom.vicStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    dom.vicScore.textContent = finalScore;
    dom.vicMoves.textContent = game.moves;
    dom.vicAccuracy.textContent = `${accuracy}%`;
    dom.vicMistakes.textContent = game.mistakes;

    const hasNext = lvlId < LEVELS.length;
    dom.btnNextLevel.classList.toggle('hidden', !hasNext);

    setTimeout(() => {
      if (currentScreen === 'game' && game && game.ended) {
        openModal('victory');
      }
    }, 520);
  }

  function useHint() {
    if (!game || game.ended || paused) return;
    if (game.hintsLeft <= 0) {
      showToast('No free hints left for this level!', 'warn');
      return;
    }

    let clue = '';
    let targetCell = null;

    // Find first unsolved connection and identify the first unaligned piece
    const nextConn = game.connections.find((c) => !c.active);
    if (!nextConn) {
      clue = `All laser viaducts are active! Move your weaver to the Exit Portal at (${game.level.exit.x + 1}, ${game.level.exit.y + 1}).`;
      targetCell = { x: game.level.exit.x, y: game.level.exit.y };
    } else {
      // Check switches blocking tangles on this connection
      const blockedTangle = game.tangles.find((t) => t.active && t.movable);
      if (blockedTangle) {
        const sw = game.switches.find((s) => s.id === blockedTangle.switchId);
        if (sw && !sw.open) {
          clue = `Toggle ${sw.label} to retract the movable tangle blocking the optical path.`;
          targetCell = { x: sw.x, y: sw.y };
        }
      }

      // Check shuttles
      if (!clue && nextConn.requiredShuttles) {
        for (const [shId, reqStop] of Object.entries(nextConn.requiredShuttles)) {
          const sh = game.shuttles.find((s) => s.id === shId);
          if (sh && sh.stopIndex !== reqStop) {
            const stopPos = sh.stops[sh.stopIndex];
            clue = `Advance ${sh.label} to Stop ${reqStop + 1} to energize its linked optical relay.`;
            targetCell = { x: stopPos.x, y: stopPos.y };
            break;
          }
        }
      }

      // Check instruments
      if (!clue) {
        for (const [nid, reqDir] of Object.entries(nextConn.requiredDirs)) {
          const inst = game.instruments.find((i) => i.id === nid);
          if (inst && inst.dir !== reqDir) {
            game.selectedId = inst.id;
            clue = `Rotate ${inst.label} to face ${DIRS[reqDir].name} for "${nextConn.label}".`;
            targetCell = { x: inst.x, y: inst.y };
            break;
          }
        }
      }
    }

    if (clue) {
      game.hintsLeft -= 1;
      game.hintTargetCell = targetCell;
      dom.hintText.textContent = clue;
      dom.hintBanner.classList.remove('hidden');
      updateHUD();
    }
  }

  /* ==========================================================================
     HUD UPDATES & TOASTS
     ========================================================================== */
  function updateHUD() {
    if (!game) return;
    dom.hudTitle.textContent = `Level ${game.level.id} – ${game.level.title}`;
    dom.hudScore.textContent = game.score;
    dom.hudMoves.textContent = game.moves;
    dom.hudMovesPill.classList.toggle('low-moves', game.moves <= 2 && !allConnectionsSolved());
    dom.hudObjective.textContent = game.level.objective;

    const solved = game.connections.filter((c) => c.active).length;
    dom.hudConnections.textContent = `${solved} / ${game.connections.length}`;

    if (game.shuttles.length > 0) {
      dom.hudShuttle.textContent = game.shuttles
        .map((s) => `${s.id}:${s.stopIndex + 1}/${s.stops.length}`)
        .join(' ');
    } else {
      dom.hudShuttle.textContent = 'None';
    }

    const sel = game.instruments.find((i) => i.id === game.selectedId);
    dom.hudSelected.textContent = sel ? `${sel.id} ${DIRS[sel.dir].short}` : 'None';

    dom.hudAccuracy.textContent = `${computeAccuracy()}%`;
    dom.hudMistakes.textContent = game.mistakes;
    const projStars = computeStars();
    dom.hudStarsPreview.textContent = '★'.repeat(projStars) + '☆'.repeat(3 - projStars);
    dom.hudHintsLeft.textContent = game.hintsLeft;

    dom.btnHint.disabled = game.hintsLeft <= 0;
  }

  function showToast(text, kind = 'info') {
    const el = document.createElement('div');
    el.className = `toast-msg${kind === 'match' ? ' toast-match' : kind === 'warn' ? ' toast-warn' : ''}`;
    el.textContent = text;
    dom.toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 2200);
  }

  /* ==========================================================================
     PARTICLES & BACKGROUND LOFT ATMOSPHERE
     ========================================================================== */
  function spawnParticles(gx, gy, kind, count) {
    const colors =
      kind === 'bridge'
        ? ['#3be8ff', '#f3c15a', '#b8ffef']
        : kind === 'tangle'
        ? ['#ff5666', '#ff9b42', '#ffd27a']
        : ['#f3c15a', '#2de2b8', '#3be8ff', '#ffffff'];

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.5 + Math.random() * 2.2;
      particles.push({
        gx: gx + (Math.random() - 0.5) * 0.4,
        gy: gy + (Math.random() - 0.5) * 0.4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'victory' ? 1.2 : 0.4),
        life: 0.6 + Math.random() * 0.6,
        maxLife: 1.2,
        size: 2 + Math.random() * 3.5,
        color: colors[i % colors.length]
      });
    }
  }

  function initBackgroundAtmosphere() {
    bgDust.length = 0;
    bgThreads.length = 0;
    for (let i = 0; i < 48; i++) {
      bgDust.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.3,
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.008 - Math.random() * 0.015,
        alpha: 0.2 + Math.random() * 0.5
      });
    }
    for (let i = 0; i < 9; i++) {
      bgThreads.push({
        x: 0.08 + i * 0.105,
        phase: Math.random() * Math.PI * 2,
        hue: i % 3 === 0 ? '#3be8ff' : i % 3 === 1 ? '#f3c15a' : '#a56eff'
      });
    }
  }

  function renderBackground(dt, nowSec) {
    const canvas = dom.bgCanvas;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#130c1c');
    grad.addColorStop(0.55, '#1c1228');
    grad.addColorStop(1, '#09060e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle wooden rafters & vertical warp threads
    ctx.save();
    bgThreads.forEach((th) => {
      const x = th.x * w + Math.sin(nowSec * 0.6 + th.phase) * 12;
      ctx.strokeStyle = th.hue;
      ctx.globalAlpha = 0.09;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x - 18, h * 0.35, x + 18, h * 0.7, x, h);
      ctx.stroke();
    });

    // Drifting diagonal optical shafts on menu
    if (currentScreen !== 'game') {
      ctx.globalAlpha = 0.14;
      for (let i = 0; i < 3; i++) {
        const yBeam = ((nowSec * 18 + i * 190) % (h + 160)) - 80;
        const beamGrad = ctx.createLinearGradient(0, yBeam, w, yBeam + 40);
        beamGrad.addColorStop(0, 'transparent');
        beamGrad.addColorStop(0.5, i === 1 ? '#f3c15a' : '#3be8ff');
        beamGrad.addColorStop(1, 'transparent');
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, yBeam);
        ctx.lineTo(w, yBeam + 40);
        ctx.stroke();
      }
    }

    // Floating dust motes
    bgDust.forEach((p) => {
      p.x = (p.x + p.vx * dt + 1) % 1;
      p.y = (p.y + p.vy * dt + 1) % 1;
      ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(nowSec * 2 + p.x * 10));
      ctx.fillStyle = '#ffe5b4';
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  /* ==========================================================================
     GAME BOARD CANVAS SIZING & RENDERING
     ========================================================================== */
  function resizeGameCanvas() {
    if (!dom.boardStage || currentScreen !== 'game') return;
    const rect = dom.boardStage.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    dom.gameCanvas.width = Math.floor(w * dpr);
    dom.gameCanvas.height = Math.floor(h * dpr);
    dom.gameCanvas.style.width = `${w}px`;
    dom.gameCanvas.style.height = `${h}px`;

    const padX = 16;
    const padY = 12;
    const cell = Math.floor(Math.min((w - padX * 2) / COLS, (h - padY * 2) / ROWS));
    const boardW = cell * COLS;
    const boardH = cell * ROWS;

    boardGeom = {
      width: w,
      height: h,
      cell,
      offsetX: Math.floor((w - boardW) / 2),
      offsetY: Math.floor((h - boardH) / 2),
      dpr
    };
  }

  function cellCenter(gx, gy) {
    return {
      x: boardGeom.offsetX + (gx + 0.5) * boardGeom.cell,
      y: boardGeom.offsetY + (gy + 0.5) * boardGeom.cell
    };
  }

  function renderGame(dt, nowSec) {
    if (!game) return;
    const ctx = dom.gameCanvas.getContext('2d');
    const { width, height, cell, offsetX, offsetY, dpr } = boardGeom;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    // 1. Tapestry Loft Background inside Board
    const boardW = cell * COLS;
    const boardH = cell * ROWS;
    const loftGrad = ctx.createLinearGradient(offsetX, offsetY, offsetX, offsetY + boardH);
    loftGrad.addColorStop(0, '#22162f');
    loftGrad.addColorStop(0.65, '#191024');
    loftGrad.addColorStop(1, '#0b0711');
    ctx.fillStyle = loftGrad;
    ctx.fillRect(offsetX, offsetY, boardW, boardH);

    // Decorative hanging tapestries & wooden rafters
    ctx.save();
    for (let x = 0; x < COLS; x++) {
      const cx = offsetX + x * cell;
      if (x % 3 === 1) {
        ctx.fillStyle = 'rgba(72, 34, 62, 0.24)';
        ctx.fillRect(cx + cell * 0.15, offsetY, cell * 0.7, boardH * 0.72);
        ctx.strokeStyle = 'rgba(243, 193, 90, 0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx + cell * 0.22, offsetY + 4, cell * 0.56, boardH * 0.65);
      }
      // Faint grid guides
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, offsetY);
      ctx.lineTo(cx, offsetY + boardH);
      ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      const cy = offsetY + y * cell;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.beginPath();
      ctx.moveTo(offsetX, cy);
      ctx.lineTo(offsetX + boardW, cy);
      ctx.stroke();
    }
    // Top timber beam
    ctx.fillStyle = '#311d18';
    ctx.fillRect(offsetX, offsetY, boardW, Math.max(6, cell * 0.12));
    ctx.restore();

    // 2. Chasms (Deep vertical abyss wells)
    game.chasms.forEach((c) => {
      const cx = offsetX + c.x * cell;
      const cy = offsetY + c.y * cell;
      const abyssGrad = ctx.createLinearGradient(cx, cy, cx, offsetY + boardH);
      abyssGrad.addColorStop(0, 'rgba(6, 4, 12, 0.92)');
      abyssGrad.addColorStop(1, 'rgba(18, 9, 34, 0.98)');
      ctx.fillStyle = abyssGrad;
      ctx.fillRect(cx + 1, cy + cell * 0.45, cell - 2, offsetY + boardH - (cy + cell * 0.45));

      // Hanging severed warp threads inside chasm
      ctx.strokeStyle = 'rgba(165, 110, 255, 0.22)';
      ctx.lineWidth = 1.2;
      const sway = Math.sin(nowSec * 1.8 + c.x) * 3;
      ctx.beginPath();
      ctx.moveTo(cx + cell * 0.3, cy + cell * 0.85);
      ctx.quadraticCurveTo(cx + cell * 0.3 + sway, cy + cell * 1.4, cx + cell * 0.32, cy + cell * 1.9);
      ctx.moveTo(cx + cell * 0.72, cy + cell * 0.85);
      ctx.quadraticCurveTo(cx + cell * 0.72 - sway, cy + cell * 1.35, cx + cell * 0.7, cy + cell * 1.8);
      ctx.stroke();
    });

    // 3. Wooden Platforms & Catwalk Floors
    game.level.floors.forEach((f) => {
      const cx = offsetX + f.x * cell;
      const cy = offsetY + f.y * cell;
      const plankY = cy + cell * 0.76;
      const plankH = cell * 0.22;

      // Support shadow & wood plank
      ctx.fillStyle = '#472a20';
      ctx.fillRect(cx, plankY, cell, plankH);
      ctx.fillStyle = '#6b412e';
      ctx.fillRect(cx, plankY, cell, plankH * 0.45);
      ctx.strokeStyle = '#d39a4e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, plankY);
      ctx.lineTo(cx + cell, plankY);
      ctx.stroke();

      // Woven runner accent
      ctx.fillStyle = 'rgba(45, 226, 184, 0.24)';
      ctx.fillRect(cx + 2, plankY + 2, cell - 4, 3);
    });

    // 4. Ladders
    game.level.ladders.forEach((l) => {
      const cx = offsetX + l.x * cell;
      const cy = offsetY + l.y * cell;
      const lx1 = cx + cell * 0.3;
      const lx2 = cx + cell * 0.7;
      ctx.strokeStyle = '#c88c48';
      ctx.lineWidth = Math.max(2.5, cell * 0.06);
      ctx.beginPath();
      ctx.moveTo(lx1, cy);
      ctx.lineTo(lx1, cy + cell);
      ctx.moveTo(lx2, cy);
      ctx.lineTo(lx2, cy + cell);
      ctx.stroke();
      for (let r = 0.2; r <= 0.85; r += 0.3) {
        ctx.beginPath();
        ctx.moveTo(lx1, cy + cell * r);
        ctx.lineTo(lx2, cy + cell * r);
        ctx.stroke();
      }
    });

    // 5. Shuttle Tracks & Weft Tether Cords
    game.shuttles.forEach((sh) => {
      // Smoothly animate shuttle position
      const targetStop = sh.stops[sh.stopIndex];
      sh.visualX = lerp(sh.visualX, targetStop.x, Math.min(1, dt * 12));
      sh.visualY = lerp(sh.visualY, targetStop.y, Math.min(1, dt * 12));

      const first = cellCenter(sh.stops[0].x, sh.stops[0].y);
      const last = cellCenter(sh.stops[sh.stops.length - 1].x, sh.stops[sh.stops.length - 1].y);

      // Track rail
      ctx.strokeStyle = '#8b5d33';
      ctx.lineWidth = Math.max(4, cell * 0.1);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();

      // Stop notches
      sh.stops.forEach((st, idx) => {
        const sc = cellCenter(st.x, st.y);
        ctx.fillStyle = idx === sh.stopIndex ? '#f3c15a' : '#4a3425';
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, cell * 0.11, 0, Math.PI * 2);
        ctx.fill();
      });

      // Tether cord to linked instrument(s)
      game.instruments
        .filter((i) => i.shuttleLink && i.shuttleLink.shuttleId === sh.id)
        .forEach((inst) => {
          const reqStop = cellCenter(
            sh.stops[inst.shuttleLink.stopIndex].x,
            sh.stops[inst.shuttleLink.stopIndex].y
          );
          const ic = cellCenter(inst.x, inst.y);
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = inst.powered ? 'rgba(45, 226, 184, 0.7)' : 'rgba(243, 193, 90, 0.28)';
          ctx.lineWidth = inst.powered ? 2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(reqStop.x, reqStop.y);
          ctx.lineTo(ic.x, ic.y);
          ctx.stroke();
          ctx.restore();
        });

      // Shuttle body (boat-shaped weaver's shuttle)
      const sx = offsetX + (sh.visualX + 0.5) * cell;
      const sy = offsetY + (sh.visualY + 0.5) * cell;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.shadowColor = '#f3c15a';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#e7a948';
      ctx.beginPath();
      ctx.moveTo(-cell * 0.34, 0);
      ctx.quadraticCurveTo(0, -cell * 0.22, cell * 0.34, 0);
      ctx.quadraticCurveTo(0, cell * 0.22, -cell * 0.34, 0);
      ctx.fill();
      ctx.fillStyle = '#2de2b8';
      ctx.beginPath();
      ctx.arc(0, 0, cell * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 6. Optical Switches
    game.switches.forEach((sw) => {
      const sc = cellCenter(sw.x, sw.y);
      const baseY = offsetY + (sw.y + 0.74) * cell;
      ctx.save();
      ctx.fillStyle = '#3b2830';
      ctx.fillRect(sc.x - cell * 0.2, baseY - cell * 0.14, cell * 0.4, cell * 0.14);
      ctx.strokeStyle = sw.open ? '#2de2b8' : '#f3c15a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sc.x, baseY - cell * 0.12);
      ctx.lineTo(sc.x + (sw.open ? cell * 0.18 : -cell * 0.18), baseY - cell * 0.36);
      ctx.stroke();
      ctx.fillStyle = sw.open ? '#2de2b8' : '#ff6c7a';
      ctx.beginPath();
      ctx.arc(sc.x + (sw.open ? cell * 0.18 : -cell * 0.18), baseY - cell * 0.36, cell * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 7. Laser Beams (Inactive, Blocked, Incorrect, Aligned)
    game.beams.forEach((beam) => {
      beam.segments.forEach((seg) => {
        if (seg.pts.length < 2) return;
        ctx.save();
        ctx.beginPath();
        seg.pts.forEach((p, idx) => {
          const px = offsetX + (p.x + 0.5) * cell;
          const py = offsetY + (p.y + 0.5) * cell;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });

        if (seg.status === 'aligned') {
          ctx.strokeStyle = 'rgba(59, 232, 255, 0.35)';
          ctx.lineWidth = Math.max(8, cell * 0.18);
          ctx.stroke();
          ctx.strokeStyle = '#8ef5ff';
          ctx.lineWidth = Math.max(3, cell * 0.07);
          ctx.stroke();
        } else if (seg.status === 'blocked') {
          ctx.strokeStyle = 'rgba(255, 86, 102, 0.45)';
          ctx.lineWidth = Math.max(6, cell * 0.13);
          ctx.stroke();
          ctx.strokeStyle = '#ff7b54';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -nowSec * 36;
          ctx.stroke();
        } else if (seg.status === 'incorrect') {
          ctx.strokeStyle = 'rgba(243, 193, 90, 0.4)';
          ctx.lineWidth = 4;
          ctx.setLineDash([6, 6]);
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(130, 195, 220, 0.28)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 7]);
          ctx.lineDashOffset = -nowSec * 18;
          ctx.stroke();
        }
        ctx.restore();
      });
    });

    // 8. Solid Activated Laser Viaduct Bridges over Chasms
    game.viaductSet.forEach((k) => {
      const [vx, vy] = k.split(',').map(Number);
      const cx = offsetX + vx * cell;
      const cy = offsetY + vy * cell;
      const deckY = cy + cell * 0.72;

      ctx.save();
      // Radiant bridge glow
      const bGrad = ctx.createLinearGradient(cx, deckY - 6, cx, deckY + 12);
      bGrad.addColorStop(0, 'rgba(59, 232, 255, 0.92)');
      bGrad.addColorStop(0.5, 'rgba(243, 193, 90, 0.88)');
      bGrad.addColorStop(1, 'rgba(45, 226, 184, 0.35)');
      ctx.shadowColor = '#3be8ff';
      ctx.shadowBlur = 14;
      ctx.fillStyle = bGrad;
      ctx.fillRect(cx, deckY, cell, Math.max(8, cell * 0.16));

      // Woven light-thread lattice under viaduct
      ctx.strokeStyle = 'rgba(142, 245, 255, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, deckY + 4);
      ctx.lineTo(cx + cell * 0.5, deckY + cell * 0.24);
      ctx.lineTo(cx + cell, deckY + 4);
      ctx.stroke();
      ctx.restore();
    });

    // 9. Tangled Warp Threads
    game.tangles.forEach((tg) => {
      const tc = cellCenter(tg.x, tg.y);
      ctx.save();
      if (!tg.active) {
        // Retracted faint ghost outline
        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = '#2de2b8';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(tc.x, tc.y, cell * 0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const pulse = 1 + 0.08 * Math.sin(nowSec * 5 + tg.x);
      ctx.translate(tc.x, tc.y);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = tg.movable ? '#ff964f' : '#ff4c65';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.ellipse(0, 0, cell * 0.32, cell * 0.13, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = tg.movable ? '#ffd27d' : '#ff8a96';
      ctx.beginPath();
      ctx.arc(0, 0, cell * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 10. Target Nodes
    game.targets.forEach((tgt) => {
      const tc = cellCenter(tgt.x, tgt.y);
      ctx.save();
      ctx.translate(tc.x, tc.y);
      ctx.shadowColor = tgt.lit ? '#2de2b8' : '#3be8ff';
      ctx.shadowBlur = tgt.lit ? 18 : 6;
      ctx.fillStyle = tgt.lit ? '#2de2b8' : '#293548';
      ctx.strokeStyle = '#f3c15a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -cell * 0.28);
      ctx.lineTo(cell * 0.26, 0);
      ctx.lineTo(0, cell * 0.28);
      ctx.lineTo(-cell * 0.26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // 11. Exit Tapestry Portal
    {
      const ec = cellCenter(game.level.exit.x, game.level.exit.y);
      const portalOpen = allConnectionsSolved();
      ctx.save();
      ctx.translate(ec.x, ec.y + cell * 0.08);
      ctx.fillStyle = portalOpen ? 'rgba(45, 226, 184, 0.26)' : 'rgba(100, 80, 120, 0.2)';
      ctx.strokeStyle = portalOpen ? '#2de2b8' : '#856b9c';
      ctx.lineWidth = 3;
      ctx.shadowColor = portalOpen ? '#2de2b8' : 'transparent';
      ctx.shadowBlur = portalOpen ? 16 : 0;
      ctx.beginPath();
      ctx.arc(0, 0, cell * 0.28, Math.PI, 0);
      ctx.lineTo(cell * 0.28, cell * 0.34);
      ctx.lineTo(-cell * 0.28, cell * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 12. Theodolite Instruments (Sources & Relays)
    game.instruments.forEach((inst) => {
      // Shortest-path smooth angle interpolation
      const targetAngle = inst.dir * (Math.PI / 2);
      let diff = targetAngle - inst.visualAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      inst.visualAngle += diff * Math.min(1, dt * 16);

      const ic = cellCenter(inst.x, inst.y);
      const isSelected = inst.id === game.selectedId;

      ctx.save();
      ctx.translate(ic.x, ic.y);

      // Selection ring
      if (isSelected) {
        ctx.strokeStyle = '#f3c15a';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, cell * 0.39, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Brass gimbal base
      ctx.fillStyle = inst.kind === 'source' ? '#6d4423' : '#3a2b46';
      ctx.strokeStyle = inst.powered ? '#e8b85b' : '#6c6278';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, cell * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating scope barrel
      ctx.save();
      ctx.rotate(inst.visualAngle);
      ctx.fillStyle = inst.powered ? '#d8a648' : '#655c72';
      ctx.fillRect(0, -cell * 0.1, cell * 0.36, cell * 0.2);
      // Glowing aperture lens
      ctx.fillStyle = !inst.powered
        ? '#453e52'
        : inst.kind === 'source'
        ? '#3be8ff'
        : '#9ff9ff';
      ctx.beginPath();
      ctx.arc(cell * 0.34, 0, cell * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Center core jewel & ID label
      ctx.fillStyle = !inst.powered
        ? '#4c435a'
        : inst.kind === 'source'
        ? '#3be8ff'
        : '#2de2b8';
      ctx.beginPath();
      ctx.arc(0, 0, cell * 0.11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff3d6';
      ctx.font = `bold ${Math.max(9, Math.floor(cell * 0.19))}px Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(inst.id, 0, -cell * 0.33);
      ctx.restore();
    });

    // 13. Hint Highlight Pulse
    if (game.hintTargetCell) {
      const hc = cellCenter(game.hintTargetCell.x, game.hintTargetCell.y);
      const pulseR = cell * (0.42 + 0.07 * Math.sin(nowSec * 6));
      ctx.save();
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ffd86b';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(hc.x, hc.y, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 14. Player Character (Master Weaver)
    {
      const p = game.player;
      const dist = Math.hypot(p.x - p.visualX, p.y - p.visualY);
      p.visualX = lerp(p.visualX, p.x, Math.min(1, dt * 14));
      p.visualY = lerp(p.visualY, p.y, Math.min(1, dt * 14));
      if (dist > 0.04) {
        p.walkPhase += dt * 16;
      } else {
        p.moving = false;
      }

      const px = offsetX + (p.visualX + 0.5) * cell;
      const py = offsetY + (p.visualY + 0.56) * cell;
      const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(nowSec * 2.8) * 1.4;
      const victoryLift = game.victoryAnimTimer > 0 ? Math.abs(Math.sin(nowSec * 9)) * 7 : 0;

      ctx.save();
      ctx.translate(px, py - bob - victoryLift);
      ctx.scale(p.facing, 1);

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, cell * 0.24 + bob + victoryLift, cell * 0.18, cell * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();

      // Weaver Cloak
      ctx.fillStyle = '#257a8f';
      ctx.strokeStyle = '#f3c15a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -cell * 0.22);
      ctx.lineTo(cell * 0.17, cell * 0.2);
      ctx.lineTo(-cell * 0.17, cell * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Head & Hood
      ctx.fillStyle = '#f8dec0';
      ctx.beginPath();
      ctx.arc(0, -cell * 0.24, cell * 0.11, 0, Math.PI * 2);
      ctx.fill();

      // Lantern staff
      ctx.strokeStyle = '#d89b42';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cell * 0.14, cell * 0.18);
      ctx.lineTo(cell * 0.18, -cell * 0.16);
      ctx.stroke();
      ctx.fillStyle = '#ffd56b';
      ctx.shadowColor = '#ffd56b';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(cell * 0.18, -cell * 0.18, cell * 0.055, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // 15. Foreground Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.gx += pt.vx * dt;
      pt.gy += pt.vy * dt;
      const sx = offsetX + (pt.gx + 0.5) * cell;
      const sy = offsetY + (pt.gy + 0.5) * cell;
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(sx, sy, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (game.victoryAnimTimer > 0) {
      game.victoryAnimTimer = Math.max(0, game.victoryAnimTimer - dt);
    }

    ctx.restore();
  }

  /* ==========================================================================
     POINTER / TOUCH & KEYBOARD INPUT
     ========================================================================== */
  function handleCanvasPointer(ev) {
    if (!game || game.ended || paused || currentScreen !== 'game') return;
    const rect = dom.gameCanvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;

    const gx = Math.floor((x - boardGeom.offsetX) / boardGeom.cell);
    const gy = Math.floor((y - boardGeom.offsetY) / boardGeom.cell);
    if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return;

    // 1. Check Theodolite Instrument tap
    const inst = game.instruments.find((i) => i.x === gx && i.y === gy);
    if (inst) {
      game.selectedId = inst.id;
      rotateSelected(1); // Tap/click rotates 90° CW
      updateHUD();
      return;
    }

    // 2. Check Shuttle tap (current stop OR track cell)
    const shuttle = game.shuttles.find(
      (sh) =>
        (sh.stops[sh.stopIndex].x === gx && sh.stops[sh.stopIndex].y === gy) ||
        sh.stops.some((st) => st.x === gx && st.y === gy)
    );
    if (shuttle) {
      activateShuttle(shuttle.id);
      return;
    }

    // 3. Check Optical Switch tap
    const sw = game.switches.find((s) => s.x === gx && s.y === gy);
    if (sw) {
      activateSwitch(sw.id);
      return;
    }

    // 4. Tap adjacent cell to step player (bonus touch convenience!)
    const dx = gx - game.player.x;
    const dy = gy - game.player.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      movePlayer(dx, dy);
    }
  }

  function handleKeyDown(ev) {
    if (currentScreen !== 'game') return;
    if (ev.key === 'Escape') {
      if (paused) {
        resumeGame();
      } else if (!game?.ended) {
        pauseGame();
      }
      return;
    }
    if (paused || !game || game.ended) return;

    switch (ev.key) {
      case 'ArrowLeft':
      case 'a':
      case 'A':
        ev.preventDefault();
        movePlayer(-1, 0);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        ev.preventDefault();
        movePlayer(1, 0);
        break;
      case 'ArrowUp':
      case 'w':
      case 'W':
        ev.preventDefault();
        movePlayer(0, -1);
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        ev.preventDefault();
        movePlayer(0, 1);
        break;
      case 'q':
      case 'Q':
        rotateSelected(-1);
        break;
      case 'e':
      case 'E':
        rotateSelected(1);
        break;
      case ' ':
        ev.preventDefault();
        activateShuttle();
        break;
      case 'f':
      case 'F':
        activateSwitch();
        break;
      case 'h':
      case 'H':
        useHint();
        break;
      case 'r':
      case 'R':
        startLevel(game.level.id);
        break;
      case 'Tab':
        ev.preventDefault();
        if (game.instruments.length > 0) {
          const idx = game.instruments.findIndex((i) => i.id === game.selectedId);
          game.selectedId = game.instruments[(idx + 1) % game.instruments.length].id;
          updateHUD();
        }
        break;
    }
  }

  /* ==========================================================================
     PAUSE & LIFECYCLE
     ========================================================================== */
  function pauseGame() {
    if (currentScreen !== 'game' || !game || game.ended || paused) return;
    paused = true;
    openModal('pause');
  }

  function resumeGame() {
    paused = false;
    closeModal('pause');
  }

  function mainLoop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    const nowSec = now / 1000;

    renderBackground(dt, nowSec);
    if (currentScreen === 'game' && !paused) {
      renderGame(dt, nowSec);
    } else if (currentScreen === 'game' && paused) {
      renderGame(0, nowSec);
    }

    rafId = requestAnimationFrame(mainLoop);
  }

  /* ==========================================================================
     EVENT WIRING & INITIALIZATION
     ========================================================================== */
  function bindEvents() {
    // Menu
    document.getElementById('btn-play').addEventListener('click', () => {
      startLevel(saveData.highestUnlocked || 1);
    });
    document.getElementById('btn-levels').addEventListener('click', () => showScreen('levels'));
    document.getElementById('btn-levels-back').addEventListener('click', () => showScreen('menu'));
    document.getElementById('btn-how-to-play').addEventListener('click', () => openModal('howto'));
    document.getElementById('btn-settings').addEventListener('click', () => {
      dom.confirmResetBox.classList.add('hidden');
      openModal('settings');
    });

    const toggleSound = () => {
      saveData.sound = !saveData.sound;
      persistSave();
      updateSoundUI();
    };
    dom.menuSoundBtn.addEventListener('click', toggleSound);
    dom.hudSoundBtn.addEventListener('click', toggleSound);
    dom.settingsSoundBtn.addEventListener('click', toggleSound);

    dom.selectDpadMode.addEventListener('change', () => {
      saveData.dpadMode = dom.selectDpadMode.value;
      persistSave();
      updateDpadVisibility();
      resizeGameCanvas();
    });

    // Reset progress confirmation
    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      dom.confirmResetBox.classList.remove('hidden');
    });
    document.getElementById('btn-confirm-reset-no').addEventListener('click', () => {
      dom.confirmResetBox.classList.add('hidden');
    });
    document.getElementById('btn-confirm-reset-yes').addEventListener('click', () => {
      saveData = defaultSave();
      persistSave();
      updateSoundUI();
      updateDpadVisibility();
      updateMenuStats();
      dom.confirmResetBox.classList.add('hidden');
      closeModal('settings');
      showToast('Progress Reset');
    });

    // Generic modal close buttons
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });

    // Gameplay HUD controls
    document.getElementById('btn-pause').addEventListener('click', pauseGame);
    dom.btnRotLeft.addEventListener('click', () => rotateSelected(-1));
    dom.btnRotRight.addEventListener('click', () => rotateSelected(1));
    dom.btnHint.addEventListener('click', useHint);
    dom.btnReset.addEventListener('click', () => {
      if (game) startLevel(game.level.id);
    });
    dom.btnCloseHint.addEventListener('click', () => {
      dom.hintBanner.classList.add('hidden');
      if (game) game.hintTargetCell = null;
    });

    // D-Pad buttons
    document.querySelectorAll('.dpad-btn').forEach((btn) => {
      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        const dir = btn.getAttribute('data-dir');
        if (dir === 'left') movePlayer(-1, 0);
        else if (dir === 'right') movePlayer(1, 0);
        else if (dir === 'up') movePlayer(0, -1);
        else if (dir === 'down') movePlayer(0, 1);
      });
    });

    // Pause modal
    document.getElementById('btn-resume').addEventListener('click', resumeGame);
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      if (game) startLevel(game.level.id);
    });
    document.getElementById('btn-pause-howto').addEventListener('click', () => openModal('howto'));
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      paused = false;
      closeAllModals();
      showScreen('menu');
    });

    // Victory modal
    dom.btnNextLevel.addEventListener('click', () => {
      if (game && game.level.id < LEVELS.length) {
        startLevel(game.level.id + 1);
      }
    });
    document.getElementById('btn-victory-replay').addEventListener('click', () => {
      if (game) startLevel(game.level.id);
    });
    document.getElementById('btn-victory-menu').addEventListener('click', () => {
      closeAllModals();
      showScreen('menu');
    });

    // Game Over modal
    document.getElementById('btn-retry-level').addEventListener('click', () => {
      if (game) startLevel(game.level.id);
    });
    document.getElementById('btn-gameover-menu').addEventListener('click', () => {
      closeAllModals();
      showScreen('menu');
    });

    // Canvas pointer interaction
    dom.gameCanvas.addEventListener('pointerdown', handleCanvasPointer);

    // Keyboard & Window events
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', () => {
      updateDpadVisibility();
      resizeGameCanvas();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && currentScreen === 'game' && game && !game.ended) {
        pauseGame();
      }
    });
  }

  function init() {
    initBackgroundAtmosphere();
    updateSoundUI();
    updateDpadVisibility();
    updateMenuStats();
    bindEvents();
    showScreen('menu');

    if (rafId !== null) cancelAnimationFrame(rafId);
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(mainLoop);
  }

  init();
})();
