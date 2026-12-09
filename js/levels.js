/**
 * js/levels.js
 * Level definitions for G0732 - Geyser Carillon.
 * Contains three complete levels:
 *   1 (Easy): The Silent Basin
 *   2 (Medium): The Steam Chambers
 *   3 (Hard): The Final Eruption
 */
(function (global) {
  'use strict';

  const LEVELS = [
    {
      id: 1,
      difficulty: 'EASY',
      badgeClass: 'badge-easy',
      name: 'The Silent Basin',
      description: 'Calm geothermal basin. Learn movement, jumping, and the 3-bell vent-steam carillon.',
      worldWidth: 1600,
      worldHeight: 720,
      spawn: { x: 80, y: 580 },
      eruptionTime: 120,
      eruptionStartsOnCarillon: true, // Calm initially until player awakens the carillon
      bellCount: 3,
      defaultFriction: 'normal',
      theme: {
        bgTop: '#070b12',
        bgBottom: '#101c26',
        accent: '#5eead4',
        platformFill: '#242e3b',
        platformTop: '#475569'
      },
      hints: [
        { x: 150, y: 500, text: 'Move: [A / D] or Arrows • Jump: [W / Space]' },
        { x: 560, y: 440, text: 'Watch the slow steam vent! Leap over via the stone bridge.' },
        { x: 960, y: 455, text: 'Press [E] at the Carillon to hear the chime, then press [1][2][3] in order.' }
      ],
      platforms: [
        // West basin floor
        { x: 0, y: 640, w: 480, h: 80 },
        // Stepping ledge
        { x: 320, y: 565, w: 140, h: 20 },
        // Center floor
        { x: 480, y: 640, w: 340, h: 80 },
        // Upper safe bridge over slow steam vent
        { x: 545, y: 495, w: 180, h: 20 },
        // Carillon plaza
        { x: 820, y: 640, w: 430, h: 80 },
        // Wall above acoustic gate
        { x: 1250, y: 0, w: 28, h: 420 },
        // Exit chamber floor
        { x: 1250, y: 640, w: 350, h: 80 }
      ],
      movingPlatforms: [],
      movingObstacles: [],
      lavaPools: [],
      frictionZones: [],
      switches: [],
      steamVents: [
        {
          id: 'sv1_1',
          x: 540,
          y: 640,
          w: 44,
          jetHeight: 115,
          cycleDuration: 4.4,
          activeDuration: 1.3,
          warnDuration: 0.9,
          phaseOffset: 0,
          moveMinX: 520,
          moveMaxX: 730,
          moveSpeed: 48
        }
      ],
      carillons: [
        {
          id: 'car1_1',
          x: 980,
          y: 640,
          bellCount: 3,
          sequence: [1, 3, 2],
          linkedGateId: 'g1_1',
          interactRadius: 230,
          showHintBanner: true
        }
      ],
      gates: [
        {
          id: 'g1_1',
          x: 1250,
          y: 420,
          w: 28,
          h: 220,
          label: 'GATE I'
        }
      ],
      exit: { x: 1465, y: 545, w: 56, h: 95 }
    },

    {
      id: 2,
      difficulty: 'MEDIUM',
      badgeClass: 'badge-medium',
      name: 'The Steam Chambers',
      description: 'Pulsing steam bursts, moving platforms, friction-switching rooms, and 4-bell carillons.',
      worldWidth: 2300,
      worldHeight: 720,
      spawn: { x: 75, y: 580 },
      eruptionTime: 115,
      eruptionStartsOnCarillon: false,
      bellCount: 4,
      defaultFriction: 'normal',
      theme: {
        bgTop: '#0a0910',
        bgBottom: '#1c1524',
        accent: '#f59e0b',
        platformFill: '#292535',
        platformTop: '#645c7a'
      },
      hints: [
        { x: 460, y: 455, text: '4-Bell Carillon: Press [E] to preview sequence, strike [1–4].' },
        { x: 840, y: 495, text: 'Press [E] at Friction Switches to toggle HIGH vs ZERO (slick) friction!' }
      ],
      platforms: [
        // Chamber 1
        { x: 0, y: 640, w: 720, h: 80 },
        { x: 195, y: 560, w: 125, h: 20 },
        // Wall above Gate 1
        { x: 720, y: 0, w: 28, h: 410 },

        // Chamber 2 (Friction Chamber)
        { x: 748, y: 640, w: 282, h: 80 },
        // Pit between 1030 and 1185
        { x: 1185, y: 640, w: 355, h: 80 },
        { x: 1220, y: 555, w: 105, h: 20 },
        { x: 1365, y: 490, w: 120, h: 20 },

        // Chamber 3 (Upper Vent & Carillon B)
        { x: 1540, y: 640, w: 530, h: 80 },
        // Wall above Gate 2
        { x: 2070, y: 0, w: 28, h: 410 },
        // Exit room
        { x: 2070, y: 640, w: 230, h: 80 }
      ],
      movingPlatforms: [
        {
          x: 1045,
          y: 590,
          w: 95,
          h: 18,
          minX: 1035,
          maxX: 1140,
          minY: 590,
          maxY: 590,
          speed: 75
        },
        {
          x: 1620,
          y: 555,
          w: 100,
          h: 18,
          minX: 1620,
          maxX: 1620,
          minY: 485,
          maxY: 595,
          speed: 70
        }
      ],
      movingObstacles: [],
      lavaPools: [
        { x: 1030, y: 675, w: 155, h: 45 }
      ],
      frictionZones: [
        {
          id: 'fz2_1',
          x: 748,
          y: 0,
          w: 792,
          h: 720,
          state: 'high' // toggles between 'high' and 'zero'
        }
      ],
      switches: [
        { id: 'sw2_1', x: 825, y: 640, zoneId: 'fz2_1', label: 'CHAMBER FRICTION' },
        { id: 'sw2_2', x: 1475, y: 640, zoneId: 'fz2_1', label: 'CHAMBER FRICTION' }
      ],
      steamVents: [
        {
          id: 'sv2_1',
          x: 245,
          y: 640,
          w: 44,
          jetHeight: 130,
          cycleDuration: 3.1,
          activeDuration: 1.15,
          warnDuration: 0.75,
          phaseOffset: 0.4,
          moveMinX: 245,
          moveMaxX: 245,
          moveSpeed: 0
        },
        {
          id: 'sv2_2',
          x: 910,
          y: 640,
          w: 44,
          jetHeight: 125,
          cycleDuration: 2.8,
          activeDuration: 1.0,
          warnDuration: 0.7,
          phaseOffset: 1.1,
          moveMinX: 880,
          moveMaxX: 985,
          moveSpeed: 65
        },
        {
          id: 'sv2_3',
          x: 1648,
          y: 640,
          w: 48,
          jetHeight: 140,
          cycleDuration: 2.7,
          activeDuration: 1.1,
          warnDuration: 0.7,
          phaseOffset: 0.2,
          moveMinX: 1648,
          moveMaxX: 1648,
          moveSpeed: 0
        }
      ],
      carillons: [
        {
          id: 'car2_1',
          x: 470,
          y: 640,
          bellCount: 4,
          sequence: [2, 4, 1, 3],
          linkedGateId: 'g2_1',
          interactRadius: 230,
          showHintBanner: false
        },
        {
          id: 'car2_2',
          x: 1865,
          y: 640,
          bellCount: 4,
          sequence: [4, 2, 3, 1],
          linkedGateId: 'g2_2',
          interactRadius: 230,
          showHintBanner: false
        }
      ],
      gates: [
        { id: 'g2_1', x: 720, y: 410, w: 28, h: 230, label: 'GATE I' },
        { id: 'g2_2', x: 2070, y: 410, w: 28, h: 230, label: 'GATE II' }
      ],
      exit: { x: 2180, y: 545, w: 56, h: 95 }
    },

    {
      id: 3,
      difficulty: 'HARD',
      badgeClass: 'badge-hard',
      name: 'The Final Eruption',
      description: 'Molten geothermal pools, fast vents, moving obstacles, friction shifts, and 5-bell sequences.',
      worldWidth: 2750,
      worldHeight: 720,
      spawn: { x: 70, y: 580 },
      eruptionTime: 105,
      eruptionStartsOnCarillon: false,
      bellCount: 5,
      defaultFriction: 'normal',
      theme: {
        bgTop: '#120709',
        bgBottom: '#260d10',
        accent: '#ef4444',
        platformFill: '#332024',
        platformTop: '#7f3f46'
      },
      hints: [
        { x: 210, y: 490, text: 'FINAL ERUPTION: 5-Bell Carillons active! Avoid molten pools & rapid vents.' },
        { x: 990, y: 485, text: 'Slick Zero-Friction core ahead — toggle switches if you need grip!' }
      ],
      platforms: [
        // Room 1
        { x: 0, y: 640, w: 235, h: 80 },
        { x: 275, y: 585, w: 85, h: 18 },
        { x: 540, y: 640, w: 350, h: 80 },
        { x: 890, y: 0, w: 28, h: 410 },

        // Room 2 (Friction Core)
        { x: 918, y: 640, w: 175, h: 80 },
        { x: 1270, y: 540, w: 110, h: 22 },
        { x: 1500, y: 640, w: 310, h: 80 },
        { x: 1810, y: 0, w: 28, h: 410 },

        // Room 3 (Final Gauntlet)
        { x: 1838, y: 640, w: 225, h: 80 },
        { x: 2105, y: 575, w: 110, h: 18 },
        { x: 2260, y: 640, w: 280, h: 80 },
        { x: 2540, y: 0, w: 28, h: 410 },
        { x: 2540, y: 640, w: 210, h: 80 }
      ],
      movingPlatforms: [
        {
          x: 395,
          y: 550,
          w: 95,
          h: 18,
          minX: 395,
          maxX: 395,
          minY: 505,
          maxY: 590,
          speed: 78
        },
        {
          x: 1125,
          y: 590,
          w: 95,
          h: 18,
          minX: 1105,
          maxX: 1225,
          minY: 590,
          maxY: 590,
          speed: 95
        }
      ],
      movingObstacles: [
        // Crushing geothermal piston obstacle between center island and floor 2b
        {
          id: 'obs3_1',
          x: 1425,
          y: 440,
          w: 36,
          h: 72,
          minY: 385,
          maxY: 525,
          speed: 105
        }
      ],
      lavaPools: [
        { x: 235, y: 672, w: 305, h: 48 },
        { x: 1093, y: 672, w: 407, h: 48 },
        { x: 2063, y: 672, w: 197, h: 48 }
      ],
      frictionZones: [
        {
          id: 'fz3_1',
          x: 918,
          y: 0,
          w: 892,
          h: 720,
          state: 'zero' // starts slick!
        }
      ],
      switches: [
        { id: 'sw3_1', x: 965, y: 640, zoneId: 'fz3_1', label: 'CORE FRICTION' },
        { id: 'sw3_2', x: 1535, y: 640, zoneId: 'fz3_1', label: 'CORE FRICTION' }
      ],
      steamVents: [
        {
          id: 'sv3_1',
          x: 585,
          y: 640,
          w: 44,
          jetHeight: 135,
          cycleDuration: 2.1,
          activeDuration: 0.9,
          warnDuration: 0.55,
          phaseOffset: 0,
          moveMinX: 585,
          moveMaxX: 585,
          moveSpeed: 0
        },
        {
          id: 'sv3_2',
          x: 1303,
          y: 540,
          w: 42,
          jetHeight: 115,
          cycleDuration: 2.2,
          activeDuration: 0.85,
          warnDuration: 0.6,
          phaseOffset: 0.9,
          moveMinX: 1303,
          moveMaxX: 1303,
          moveSpeed: 0
        },
        {
          id: 'sv3_3',
          x: 1915,
          y: 640,
          w: 42,
          jetHeight: 140,
          cycleDuration: 1.9,
          activeDuration: 0.8,
          warnDuration: 0.5,
          phaseOffset: 0,
          moveMinX: 1915,
          moveMaxX: 1915,
          moveSpeed: 0
        },
        {
          id: 'sv3_4',
          x: 1995,
          y: 640,
          w: 42,
          jetHeight: 140,
          cycleDuration: 1.9,
          activeDuration: 0.8,
          warnDuration: 0.5,
          phaseOffset: 0.95,
          moveMinX: 1995,
          moveMaxX: 1995,
          moveSpeed: 0
        }
      ],
      carillons: [
        {
          id: 'car3_1',
          x: 740,
          y: 640,
          bellCount: 5,
          sequence: [3, 1, 5, 2, 4],
          linkedGateId: 'g3_1',
          interactRadius: 230,
          showHintBanner: false
        },
        {
          id: 'car3_2',
          x: 1665,
          y: 640,
          bellCount: 5,
          sequence: [5, 3, 2, 4, 1],
          linkedGateId: 'g3_2',
          interactRadius: 230,
          showHintBanner: false
        },
        {
          id: 'car3_3',
          x: 2390,
          y: 640,
          bellCount: 5,
          sequence: [1, 4, 2, 5, 3],
          linkedGateId: 'g3_3',
          interactRadius: 230,
          showHintBanner: false
        }
      ],
      gates: [
        { id: 'g3_1', x: 890, y: 410, w: 28, h: 230, label: 'GATE I' },
        { id: 'g3_2', x: 1810, y: 410, w: 28, h: 230, label: 'GATE II' },
        { id: 'g3_3', x: 2540, y: 410, w: 28, h: 230, label: 'FINAL GATE' }
      ],
      exit: { x: 2645, y: 545, w: 56, h: 95 }
    }
  ];

  global.GEYSER_LEVELS = LEVELS;
})(window);
