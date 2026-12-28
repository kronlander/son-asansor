import * as THREE from 'three';
import { TextureLibrary } from '../engine/Textures';

export class ModelLibrary {
  static createDinerBooth(woodMat: THREE.Material, leatherMat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.9), woodMat);
    tableTop.position.y = 0.75;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    g.add(tableTop);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.7, roughness: 0.3 }));
    leg.position.y = 0.375;
    g.add(leg);

    for (const zSide of [-0.75, 0.75]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.5), leatherMat);
      seat.position.set(0, 0.44, zSide);
      seat.castShadow = true;
      g.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.12), leatherMat);
      back.position.set(0, 0.78, zSide + (zSide > 0 ? 0.2 : -0.2));
      back.castShadow = true;
      g.add(back);

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.38, 0.46), woodMat);
      base.position.set(0, 0.19, zSide);
      g.add(base);
    }
    return g;
  }

  static createGrillStation(): THREE.Group {
    const g = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.8), steel);
    body.position.y = 0.45;
    body.castShadow = true;
    g.add(body);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.05, 0.65), dark);
    plate.position.set(0, 0.92, 0);
    g.add(plate);

    // Frying pan
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.06, 12), dark);
    pan.position.set(-0.25, 0.97, 0.05);
    g.add(pan);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.04), dark);
    handle.position.set(-0.5, 0.98, 0.05);
    g.add(handle);

    // Control knobs
    for (let i = -1; i <= 1; i++) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      knob.rotation.x = Math.PI / 2;
      knob.position.set(i * 0.25, 0.72, 0.42);
      g.add(knob);
    }
    return g;
  }

  static createCoffeeMachine(): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 });
    const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x2a1408 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.4), bodyMat);
    base.position.y = 0.275;
    g.add(base);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 10), glassMat);
    pot.position.set(0, 0.18, 0.18);
    g.add(pot);

    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 10), coffeeMat);
    liquid.position.set(0, 0.14, 0.18);
    g.add(liquid);

    const light = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 }));
    light.position.set(0.15, 0.45, 0.21);
    light.name = 'statusLight';
    g.add(light);
    return g;
  }

  static createDirtyDishes(): THREE.Group {
    const g = new THREE.Group();
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.5 });
    const grimeMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 });

    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.03, 12), plateMat);
    p1.position.y = 0.02;
    g.add(p1);
    const stain = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 8), grimeMat);
    stain.position.y = 0.022;
    g.add(stain);

    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 8), plateMat);
    mug.position.set(0.18, 0.055, 0.05);
    g.add(mug);
    return g;
  }

  static createCustomerNPC(shirtColor: number, skinColor = 0xd6b49c): THREE.Group {
    const g = new THREE.Group();
    const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.85 });
    const skin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.82, 0.2), pants);
    leftLeg.position.set(-0.11, 0.41, 0);
    leftLeg.name = 'leftLeg';
    leftLeg.castShadow = true;
    g.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.82, 0.2), pants);
    rightLeg.position.set(0.11, 0.41, 0);
    rightLeg.name = 'rightLeg';
    rightLeg.castShadow = true;
    g.add(rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.28), shirt);
    torso.position.y = 1.13;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), skin);
    head.position.y = 1.6;
    head.castShadow = true;
    g.add(head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.28), hairMat);
    hair.position.y = 1.74;
    g.add(hair);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (const ex of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.02), eyeMat);
      eye.position.set(ex, 1.62, 0.13);
      g.add(eye);
    }

    // Arms
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.16), shirt);
    leftArm.position.set(-0.31, 1.12, 0);
    leftArm.name = 'leftArm';
    g.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.16), shirt);
    rightArm.position.set(0.31, 1.12, 0);
    rightArm.name = 'rightArm';
    g.add(rightArm);
    return g;
  }

  static createStalkerEntity(): THREE.Group {
    const g = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.9 });
    const paleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 });
    const voidMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 });

    // Tall unnerving silhouette (2.35m) with tattered trench-coat flare & clawed arms
    for (const [name, lx] of [['leftLeg', -0.13], ['rightLeg', 0.13]] as const) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.08, 8), coatMat);
      leg.position.set(lx, 0.54, 0);
      leg.name = name;
      g.add(leg);
    }

    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.72, 10, 1, true), coatMat);
    coatSkirt.position.y = 0.88;
    g.add(coatSkirt);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.85, 8), coatMat);
    torso.position.y = 1.48;
    torso.castShadow = true;
    g.add(torso);

    // Hunched shoulder collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 6, 12), boneMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.88;
    g.add(collar);

    // Sculpted elongated skull-like head with hollow mouth & glowing eyes
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), paleMat);
    head.position.set(0, 2.08, 0.03);
    head.scale.set(0.85, 1.32, 0.9);
    head.rotation.z = 0.08;
    head.name = 'head';
    g.add(head);

    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.08), voidMat);
    mouth.position.set(0, 1.98, 0.14);
    g.add(mouth);

    for (const ex of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
      eye.position.set(ex, 2.1, 0.15);
      g.add(eye);
    }

    // Long clawed arms
    for (const [name, side] of [['leftArm', -1], ['rightArm', 1]] as const) {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.32, 1.78, 0.04);
      armGroup.name = name;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.04, 0.95, 7), coatMat);
      arm.position.y = -0.45;
      armGroup.add(arm);
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.16, 4), paleMat);
        claw.position.set(c * 0.025, -0.98, 0.02);
        claw.rotation.x = Math.PI;
        armGroup.add(claw);
      }
      g.add(armGroup);
    }

    return g;
  }

  static createDrownedWatcher(): THREE.Group {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x3b5957, roughness: 0.25, metalness: 0.2 });
    const voidMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.65, 8), skinMat);
    body.position.y = 0.85;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), skinMat);
    head.position.y = 1.85;
    head.scale.set(0.9, 1.25, 0.9);
    g.add(head);

    // Hollow mouth + glowing pinprick eyes
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.08), voidMat);
    mouth.position.set(0, 1.76, 0.18);
    g.add(mouth);

    for (const ex of [-0.07, 0.07]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), glowMat);
      eye.position.set(ex, 1.9, 0.18);
      g.add(eye);
    }

    // Long tendrils/arms
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 1.15, 6), skinMat);
      arm.position.set(side * 0.32, 1.1, 0.22);
      arm.rotation.x = -0.5;
      arm.rotation.z = side * 0.15;
      g.add(arm);
    }
    return g;
  }

  static createVintageCamera(): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.5, metalness: 0.3 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.9, roughness: 0.1 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.14), bodyMat);
    g.add(body);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.14), silverMat);
    topPlate.position.y = 0.09;
    g.add(topPlate);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 12), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.01, -0.09);
    g.add(lens);

    const flash = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.02), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xfef08a, emissiveIntensity: 0.4 }));
    flash.position.set(0.06, 0.09, -0.07);
    flash.name = 'flashBulb';
    g.add(flash);
    return g;
  }

  static createFlashlight(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 10), metal);
    handle.rotation.x = Math.PI / 2;
    g.add(handle);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.032, 0.07, 10), metal);
    head.rotation.x = Math.PI / 2;
    head.position.z = -0.14;
    g.add(head);

    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.042, 10), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    bulb.rotation.y = Math.PI;
    bulb.position.z = -0.176;
    g.add(bulb);
    return g;
  }

  static createFuseBox(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ map: TextureLibrary.rustedMetal(), roughness: 0.7 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.16), metal);
    g.add(box);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.12), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    lever.position.set(0.1, 0, 0.1);
    lever.name = 'lever';
    g.add(lever);

    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 }));
    led.position.set(-0.12, 0.2, 0.09);
    led.name = 'led';
    g.add(led);
    return g;
  }

  static createValveWheel(): THREE.Group {
    const g = new THREE.Group();
    const redMetal = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.5, roughness: 0.5 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 16), redMetal);
    g.add(ring);

    const spoke1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), redMetal);
    g.add(spoke1);
    const spoke2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), redMetal);
    spoke2.rotation.z = Math.PI / 2;
    g.add(spoke2);
    return g;
  }

  static createVHSTape(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.14), mat);
    g.add(body);
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.07), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
    label.position.z = 0.01;
    g.add(label);
    return g;
  }

  static createCRTTV(): THREE.Group {
    const g = new THREE.Group();
    const casing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.58, 0.55), new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.7 }));
    casing.position.y = 0.29;
    g.add(casing);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.42), new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x38bdf8, emissiveIntensity: 0.45 }));
    screen.position.set(0, 0.31, 0.28);
    screen.name = 'screen';
    g.add(screen);
    return g;
  }

  static createLocker(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 0.75), metal);
    body.position.y = 1.05;
    body.castShadow = true;
    g.add(body);
    return g;
  }

  static createStreetLamp(glowColor = 0xfde68a): THREE.Group {
    const g = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.6, 8), poleMat);
    pole.position.y = 2.3;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), poleMat);
    arm.position.set(0.4, 4.55, 0);
    g.add(arm);

    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.1, 0.2),
      new THREE.MeshBasicMaterial({ color: glowColor })
    );
    bulb.position.set(0.75, 4.48, 0);
    g.add(bulb);
    return g;
  }

  static createCar(bodyColor: number): THREE.Group {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.45, roughness: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.72, 1.85), paint);
    chassis.position.y = 0.55;
    chassis.castShadow = true;
    g.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.6, 1.6), glass);
    cabin.position.set(-0.2, 1.18, 0);
    g.add(cabin);

    const wheelOffsets: [number, number][] = [
      [-1.25, -0.92],
      [1.25, -0.92],
      [-1.25, 0.92],
      [1.25, 0.92],
    ];
    for (const [wx, wz] of wheelOffsets) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), wheelMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }

    // Headlights & Taillights
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    for (const lz of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.26), headMat);
      hl.position.set(2.01, 0.58, lz);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.26), tailMat);
      tl.position.set(-2.01, 0.58, lz);
      g.add(tl);
    }
    return g;
  }

  static createVendingMachine(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 2.0, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
    );
    body.position.y = 1.0;
    g.add(body);

    const display = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 1.15),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd })
    );
    display.position.set(0, 1.2, 0.38);
    g.add(display);
    return g;
  }

  static createBarStool(): THREE.Group {
    const g = new THREE.Group();
    const chrome = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });
    const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.04, 12), chrome);
    base.position.y = 0.02;
    g.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 8), chrome);
    pole.position.y = 0.36;
    g.add(pole);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 14), red);
    seat.position.y = 0.72;
    g.add(seat);
    return g;
  }

  static createPrepTable(): THREE.Group {
    const g = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.35 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.8), steel);
    top.position.y = 0.98;
    g.add(top);
    for (const [lx, lz] of [[-0.62, -0.32], [0.62, -0.32], [-0.62, 0.32], [0.62, 0.32]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.96, 6), steel);
      leg.position.set(lx, 0.48, lz);
      g.add(leg);
    }
    return g;
  }

  static createStreetTree(): THREE.Group {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 2.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
    );
    trunk.position.y = 1.1;
    g.add(trunk);
    const leaves = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
    );
    leaves.position.y = 2.65;
    g.add(leaves);
    return g;
  }

  static createTrashCan(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.85, 10), mat);
    body.position.y = 0.425;
    g.add(body);
    return g;
  }

  static createDivingBoard(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 1.2), metal);
    stand.position.y = 0.55;
    g.add(stand);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 2.8), boardMat);
    board.position.set(0, 1.14, 0.8);
    g.add(board);
    return g;
  }

  static createPoolLadder(): THREE.Group {
    const g = new THREE.Group();
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    for (const rx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.0, 8), chrome);
      rail.position.set(rx, 1.0, 0);
      g.add(rail);
    }
    for (let sy = 0.35; sy <= 1.55; sy += 0.4) {
      const step = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), chrome);
      step.rotation.z = Math.PI / 2;
      step.position.set(0, sy, 0);
      g.add(step);
    }
    return g;
  }

  static createPendantLamp(color = 0xfef08a): THREE.Group {
    const g = new THREE.Group();
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6),
      new THREE.MeshStandardMaterial({ color: 0x111827 })
    );
    cord.position.y = -0.55;
    g.add(cord);

    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.22, 12, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, side: THREE.DoubleSide, roughness: 0.4 })
    );
    shade.position.y = -1.1;
    g.add(shade);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    bulb.position.y = -1.15;
    g.add(bulb);
    return g;
  }

  static createMenuBoard(): THREE.Group {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.1, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    g.add(frame);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.92),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    board.position.z = 0.045;
    g.add(board);

    const colors = [0x2dd4bf, 0xf59e0b, 0xf43f5e, 0xe2e8f0];
    for (let i = 0; i < 4; i++) {
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 0.08),
        new THREE.MeshBasicMaterial({ color: colors[i] })
      );
      line.position.set(0, 0.28 - i * 0.19, 0.05);
      g.add(line);
    }
    return g;
  }

  static createCashRegister(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.38), metal);
    drawer.position.y = 0.06;
    g.add(drawer);

    // Angled keypad body using ExtrudeGeometry
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.32, 0);
    shape.lineTo(0.24, 0.22);
    shape.lineTo(0, 0.22);
    shape.closePath();
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015 }),
      metal
    );
    body.rotation.y = Math.PI / 2;
    body.position.set(-0.17, 0.12, 0.16);
    g.add(body);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
    );
    screen.position.set(0, 0.38, -0.05);
    g.add(screen);
    return g;
  }

  static createSecurityCamera(): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a });

    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), dark);
    mount.rotation.x = Math.PI / 2;
    g.add(mount);

    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.28), bodyMat);
    cam.position.set(0, -0.06, 0.16);
    cam.rotation.x = 0.35;
    g.add(cam);

    const recLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    recLed.position.set(0.04, -0.04, 0.3);
    g.add(recLed);
    return g;
  }

  static createBoilerPipes(): THREE.Group {
    const g = new THREE.Group();
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 });
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.1, 0, 0),
      new THREE.Vector3(-1.1, 2.75, 0),
      new THREE.Vector3(1.1, 2.75, 0),
      new THREE.Vector3(1.1, 0, 0),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.075, 8, false), pipeMat);
    g.add(tube);
    return g;
  }

  static createFuelPump(): THREE.Group {
    const g = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.3 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 0.65), steel);
    base.position.y = 0.075;
    g.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.55, 0.5), red);
    body.position.y = 0.92;
    body.castShadow = true;
    g.add(body);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd })
    );
    screen.position.set(0, 1.32, 0.26);
    g.add(screen);

    // Curved fuel hose
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.38, 1.25, 0),
      new THREE.Vector3(0.58, 0.9, 0.1),
      new THREE.Vector3(0.45, 0.45, 0.15),
      new THREE.Vector3(0.38, 0.95, 0.18),
    ]);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 16, 0.025, 6, false), dark);
    g.add(hose);
    return g;
  }

  static createBusStop(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.28, roughness: 0.1 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

    // Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.4), metal);
    roof.position.y = 2.35;
    g.add(roof);

    // Back glass & pillars
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.2, 0.06), glass);
    back.position.set(0, 1.2, -0.6);
    g.add(back);

    for (const px of [-1.45, 1.45]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.35, 8), metal);
      p.position.set(px, 1.175, -0.6);
      g.add(p);
    }

    // Bench
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.45), wood);
    seat.position.set(0, 0.5, -0.25);
    g.add(seat);

    // Illuminated route sign
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.75, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    sign.position.set(1.55, 1.8, 0.4);
    g.add(sign);
    return g;
  }

  static createParkBench(): THREE.Group {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.5), wood);
    seat.position.y = 0.46;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.08), wood);
    back.position.set(0, 0.74, -0.22);
    back.rotation.x = -0.15;
    g.add(back);
    for (const lx of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.48), iron);
      leg.position.set(lx, 0.23, 0);
      g.add(leg);
    }
    return g;
  }

  static createFireHydrant(): THREE.Group {
    const g = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.68, 10), red);
    body.position.y = 0.34;
    g.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), red);
    cap.position.y = 0.68;
    g.add(cap);
    return g;
  }

  static createPayphone(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.35 });
    const booth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.25, 0.9), metal);
    booth.position.y = 1.125;
    // Hollow front look via dark interior + glass door
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.8), glass);
    frontGlass.position.set(0, 1.15, 0.46);
    g.add(booth, frontGlass);

    const phoneBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.42, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.35 })
    );
    phoneBox.position.set(0, 1.45, 0.48);
    g.add(phoneBox);
    return g;
  }

  static createRainSystem(count = 700, spread = 56): THREE.Points {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = Math.random() * 14 + 0.5;
      positions[i * 3 + 2] = Math.random() * 28 - 2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.08,
      transparent: true,
      opacity: 0.42,
    });
    return new THREE.Points(geo, mat);
  }

  static createGiantColossus(): THREE.Group {
    const g = new THREE.Group();
    const voidMat = new THREE.MeshStandardMaterial({ color: 0x09040e, roughness: 0.4, metalness: 0.3 });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, emissive: 0x3b0764, emissiveIntensity: 0.5, roughness: 0.5 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

    // Towering 5.4m Colossus torso & pillars of legs
    for (const lx of [-0.7, 0.7]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.4, 8), voidMat);
      leg.position.set(lx, 1.2, 0);
      g.add(leg);
    }

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.65, 2.3, 10), voidMat);
    torso.position.y = 3.2;
    g.add(torso);

    // Floating rib-rings around chest
    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.15 - i * 0.14, 0.09, 8, 16), boneMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = 2.6 + i * 0.5;
      g.add(rib);
    }

    // Crowned horned head
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), voidMat);
    head.position.y = 4.9;
    g.add(head);

    for (const hx of [-0.45, 0.45]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.1, 6), boneMat);
      horn.position.set(hx, 5.55, 0);
      horn.rotation.z = hx > 0 ? -0.35 : 0.35;
      g.add(horn);
    }

    // 3 Glowing Crimson Eyes
    for (const [ex, ey] of [[-0.22, 4.92], [0.22, 4.92], [0, 5.18]]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
      eye.position.set(ex, ey, 0.52);
      g.add(eye);
    }

    // Giant sweeping arms
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 3.2, 8), voidMat);
      arm.position.set(side * 1.45, 3.0, 0.35);
      arm.rotation.x = -0.45;
      arm.rotation.z = side * 0.18;
      g.add(arm);
    }
    return g;
  }

  static createStorageShelf(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    for (const py of [0.2, 1.0, 1.8]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.7), metal);
      shelf.position.y = py;
      g.add(shelf);
    }
    for (const [px, pz] of [[-0.95, -0.3], [0.95, -0.3], [-0.95, 0.3], [0.95, 0.3]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.06), metal);
      post.position.set(px, 1.05, pz);
      g.add(post);
    }
    for (const [bx, by] of [[-0.45, 0.43], [0.4, 0.43], [-0.2, 1.23], [0.5, 1.23]]) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.45), boxMat);
      crate.position.set(bx, by, 0);
      g.add(crate);
    }
    return g;
  }

  static createSolarisRelic(): THREE.Group {
    const g = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a66b, metalness: 0.85, roughness: 0.2 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), dark);
    grip.position.set(0, -0.07, 0.05);
    grip.rotation.x = 0.25;
    g.add(grip);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.34, 10), brass);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.08;
    g.add(barrel);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), brass);
    ring.position.z = -0.22;
    g.add(ring);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), coreMat);
    core.position.set(0, 0.02, -0.25);
    core.name = 'solarisCore';
    g.add(core);
    return g;
  }

  static createHospitalBed(): THREE.Group {
    const g = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    const sheet = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 2.1), steel);
    frame.position.y = 0.52;
    g.add(frame);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 1.95), sheet);
    mattress.position.y = 0.68;
    g.add(mattress);
    for (const [lx, lz] of [[-0.48, -0.95], [0.48, -0.95], [-0.48, 0.95], [0.48, 0.95]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), steel);
      leg.position.set(lx, 0.25, lz);
      g.add(leg);
    }
    // IV Drip Stand
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.85, 6), steel);
    pole.position.set(0.68, 0.925, -0.75);
    g.add(pole);
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.2, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 })
    );
    bag.position.set(0.68, 1.65, -0.75);
    g.add(bag);
    return g;
  }

  static createControlConsole(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.9), metal);
    base.position.y = 0.475;
    g.add(base);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 1.05), metal);
    desk.position.y = 0.98;
    g.add(desk);
    for (const mx of [-0.65, 0, 0.65]) {
      const crt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.42), metal);
      crt.position.set(mx, 1.25, -0.15);
      g.add(crt);
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.32),
        new THREE.MeshBasicMaterial({ color: mx === 0 ? 0xef4444 : 0x38bdf8 })
      );
      scr.position.set(mx, 1.25, 0.07);
      g.add(scr);
    }
    return g;
  }
}
