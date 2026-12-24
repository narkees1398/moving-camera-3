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
      portal: new Portal(2410, groundY - 84),
    };
  }

  // Fallback for later levels (reuses Level 1 layout for now)
  return createLevel(1);
}

window.createLevel = createLevel;
