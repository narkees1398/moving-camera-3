function createLevel(levelNumber) {
  const groundY = 620;

  if (levelNumber === 1) {
    return {
      name: "Level 1 – First Shift",
      worldWidth: 2600,
      worldHeight: 720,
      groundY,
      spawn: { x: 120, y: groundY - 56 },
      platforms: [
        // Safe introductory platforms
        new Platform(260, 520, 200, 24),
        new Platform(540, 460, 180, 20, {
          type: "one-way",
          triggerId: "l1-zone-1",
          shiftX: 70,
          shiftY: -30,
        }),
        new Platform(820, 400, 200, 24, {
          triggerId: "l1-zone-1",
          shiftX: 110,
          shiftY: 0,
        }),

        // Mid-section safe ground/stepping stones
        new Platform(1160, 480, 200, 20, { type: "one-way" }),
        new Platform(1460, 400, 220, 24, {
          triggerId: "l1-zone-2",
          shiftX: 0,
          shiftY: -70,
        }),
        new Platform(1780, 340, 200, 20, {
          type: "one-way",
          triggerId: "l1-zone-2",
          shiftX: -60,
          shiftY: 50,
        }),

        // Final approach to exit portal
        new Platform(2080, 460, 200, 24),
      ],
      triggerZones: [
        new TriggerZone(480, 320, 240, 300, {
          id: "l1-zone-1",
          label: "Camera Shift →",
          shiftX: 180,
          shiftY: 0,
        }),
        new TriggerZone(1420, 260, 280, 360, {
          id: "l1-zone-2",
          label: "Look Ahead →",
          shiftX: 220,
          shiftY: 0,
        }),
      ],
      checkpoints: [
        new Checkpoint(1090, groundY - 68),
      ],
      hazards: [
        new Hazard(620, groundY - 24, 120, 24, { type: "spikes" }),
        new Hazard(1560, groundY - 24, 140, 24, { type: "spikes" }),
        new Hazard(1920, groundY - 24, 100, 24, { type: "spikes" }),
      ],
      collectibles: [
        new Collectible(340, 480, { type: "coin" }),
        new Collectible(610, 410, { type: "coin" }),
        new Collectible(900, 350, { type: "gem" }),
        new Collectible(1240, 430, { type: "coin" }),
        new Collectible(1850, 290, { type: "gem" }),
        new Collectible(2160, 410, { type: "coin" }),
      ],
      portal: new Portal(2410, groundY - 84),
    };
  }

  if (levelNumber === 2) {
    return {
      name: "Level 2 – Shifting Geometry",
      worldWidth: 3200,
      worldHeight: 720,
      groundY,
      timeLimit: 60, // seconds
      spawn: { x: 100, y: groundY - 56 },
      platforms: [
        // Opening climb
        new Platform(220, 530, 160, 24),
        new Platform(450, 460, 150, 20, {
          type: "one-way",
          triggerId: "l2-zone-1",
          shiftX: 60,
          shiftY: -50,
        }),
        new Platform(680, 390, 160, 24, {
          triggerId: "l2-zone-1",
          shiftX: 110,
          shiftY: 30,
        }),
        new Platform(920, 470, 160, 20, { type: "one-way", fallOnStep: true }),

        // Mid-section shifting bridge + moving platform
        new Platform(1120, groundY - 12, 140, 12),
        new Platform(1340, 440, 150, 24, {
          triggerId: "l2-zone-2",
          sequence: [
            { x: 0, y: -90, duration: 1.2 },
            { x: 80, y: -40, duration: 1.2 },
            { x: -40, y: 0, duration: 1.0 },
          ],
        }),
        new Platform(1570, 360, 160, 20, {
          type: "one-way",
          moveX: 110,
          moveY: 0,
          moveSpeed: 1.8,
        }),
        new Platform(1810, 430, 160, 24, {
          triggerId: "l2-zone-2",
          shiftX: 90,
          shiftY: -40,
        }),

        // Final inverted-perspective gauntlet
        new Platform(2100, 510, 160, 24),
        new Platform(2340, 420, 160, 20, {
          type: "one-way",
          triggerId: "l2-zone-3",
          shiftX: -80,
          shiftY: -40,
        }),
        new Platform(2580, 360, 170, 24, {
          triggerId: "l2-zone-3",
          shiftX: -110,
          shiftY: 40,
        }),
        new Platform(2820, 460, 160, 24),
      ],
      triggerZones: [
        new TriggerZone(400, 280, 280, 340, {
          id: "l2-zone-1",
          label: "Shift Right (+200)",
          shiftX: 200,
          shiftY: 0,
        }),
        new TriggerZone(1300, 240, 340, 380, {
          id: "l2-zone-2",
          label: "Chained Pan ⇄",
          chainIds: ["l2-zone-3"],
          transitions: [
            { shiftX: 280, shiftY: -40, zoom: 1.06, duration: 0.7, smoothing: 7 },
            { shiftX: 160, shiftY: 20, zoom: 1.03, duration: 0.8, smoothing: 6 },
            { shiftX: 220, shiftY: 0, zoom: 1.0, duration: 0.6, smoothing: 6.5 },
          ],
        }),
        new TriggerZone(2280, 240, 300, 380, {
          id: "l2-zone-3",
          label: "Pull Back (-180)",
          shiftX: -180,
          shiftY: 0,
        }),
      ],
      checkpoints: [
        new Checkpoint(1170, groundY - 68),
        new Checkpoint(2160, 510 - 68),
      ],
      hazards: [
        new Hazard(500, groundY - 24, 160, 24, { type: "spikes" }),
        new Hazard(780, groundY - 24, 160, 24, { type: "spikes" }),
        new Hazard(1400, groundY - 24, 220, 24, { type: "lava" }),
        // Moving blade patrolling the mid-section gap
        new Hazard(1480, 390, 34, 34, {
          type: "blade",
          moveX: 220,
          moveY: 0,
          moveSpeed: 2.2,
        }),
        // Timed laser gate before the final gauntlet
        new Hazard(2040, 280, 18, groundY - 280, {
          type: "laser",
          activeDuration: 1.4,
          inactiveDuration: 1.6,
        }),
        new Hazard(1760, groundY - 24, 180, 24, { type: "spikes" }),
        new Hazard(2360, groundY - 24, 240, 24, { type: "lava" }),
        new Hazard(2700, groundY - 24, 160, 24, { type: "spikes" }),
      ],
      collectibles: [
        new Collectible(290, 490, { type: "coin" }),
        new Collectible(740, 340, { type: "gem" }),
        new Collectible(980, 420, { type: "coin" }),
        new Collectible(1630, 310, { type: "gem" }),
        new Collectible(1870, 380, { type: "life" }),
        new Collectible(2640, 310, { type: "gem" }),
        new Collectible(2880, 410, { type: "coin" }),
      ],
      portal: new Portal(3010, groundY - 84),
    };
  }

  // Fallback for later levels (reuses Level 1 layout for now)
  return createLevel(1);
}

window.createLevel = createLevel;
