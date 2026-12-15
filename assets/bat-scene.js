const THREE_VERSION = "0.170.0";
const THREE_SOURCES = [
    "https://cdn.jsdelivr.net/npm/three@" + THREE_VERSION + "/build/three.module.js",
    "https://unpkg.com/three@" + THREE_VERSION + "/build/three.module.js"
];
let threePromise = null;

function loadThree() {
    if (!threePromise) {
        threePromise = (async function () {
            for (const src of THREE_SOURCES) {
                try {
                    return await import(src);
                } catch (error) {
                    // try the next mirror
                }
            }
            throw new Error("three.js unavailable");
        })();
    }
    return threePromise;
}

function mulberry32(seed) {
    let s = seed >>> 0;
    return function () {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function createBatmanMaterials(THREE) {
    return {
        suit: new THREE.MeshStandardMaterial({ color: 0x3d414a, roughness: 0.68, metalness: 0.1 }),
        suitDark: new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.6, metalness: 0.18 }),
        armor: new THREE.MeshStandardMaterial({ color: 0x343841, roughness: 0.48, metalness: 0.28 }),
        cape: new THREE.MeshStandardMaterial({ color: 0x121418, roughness: 0.9, metalness: 0.02, side: THREE.DoubleSide }),
        cowl: new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.62, metalness: 0.1 }),
        glove: new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.64, metalness: 0.08 }),
        skin: new THREE.MeshStandardMaterial({ color: 0xb6856a, roughness: 0.72, metalness: 0.0 }),
        lip: new THREE.MeshStandardMaterial({ color: 0x6f4a39, roughness: 0.7, metalness: 0.0 }),
        belt: new THREE.MeshStandardMaterial({ color: 0xa8853b, roughness: 0.42, metalness: 0.62 }),
        pouch: new THREE.MeshStandardMaterial({ color: 0x806836, roughness: 0.52, metalness: 0.38 }),
        emblem: new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.46, metalness: 0.22 }),
        eye: new THREE.MeshStandardMaterial({ color: 0xeef1ef, roughness: 0.24, metalness: 0.06, emissive: 0xa9b3ba, emissiveIntensity: 0.45 })
    };
}

function createCowlEarGeometry(THREE) {
    const shape = new THREE.Shape();
    shape.moveTo(-0.062, 0);
    shape.lineTo(0.062, 0);
    shape.quadraticCurveTo(0.056, 0.14, 0.03, 0.335);
    shape.quadraticCurveTo(-0.006, 0.18, -0.062, 0);
    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.01,
        bevelSegments: 2,
        curveSegments: 12
    });
    geometry.translate(0, 0, -0.03);
    return geometry;
}

function createBatSymbolGeometry(THREE) {
    const s = new THREE.Shape();
    s.moveTo(0, 0.085);
    s.lineTo(0.045, 0.045);
    s.quadraticCurveTo(0.1, 0.082, 0.255, 0.075);
    s.quadraticCurveTo(0.213, 0.018, 0.245, -0.028);
    s.quadraticCurveTo(0.185, -0.016, 0.158, -0.078);
    s.quadraticCurveTo(0.113, -0.04, 0.084, -0.092);
    s.quadraticCurveTo(0.045, -0.046, 0, -0.088);
    s.quadraticCurveTo(-0.045, -0.046, -0.084, -0.092);
    s.quadraticCurveTo(-0.113, -0.04, -0.158, -0.078);
    s.quadraticCurveTo(-0.185, -0.016, -0.245, -0.028);
    s.quadraticCurveTo(-0.213, 0.018, -0.255, 0.075);
    s.quadraticCurveTo(-0.1, 0.082, -0.045, 0.045);
    s.closePath();
    const geometry = new THREE.ExtrudeGeometry(s, {
        depth: 0.024,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2,
        curveSegments: 10
    });
    geometry.translate(0, 0, -0.012);
    return geometry;
}

function createSculptedTorsoGeometry(THREE) {
    const radKeys = [
        [-0.38, 0.04], [-0.36, 0.13], [-0.32, 0.195], [-0.26, 0.235], [-0.18, 0.248],
        [-0.1, 0.244], [0.0, 0.235], [0.08, 0.24], [0.16, 0.255], [0.24, 0.278],
        [0.32, 0.308], [0.4, 0.334], [0.47, 0.352], [0.54, 0.365], [0.61, 0.35],
        [0.67, 0.318], [0.72, 0.242], [0.755, 0.15], [0.77, 0.06]
    ];
    function radiusAt(y) {
        if (y <= radKeys[0][0]) return radKeys[0][1];
        const last = radKeys[radKeys.length - 1];
        if (y >= last[0]) return last[1];
        let i = 0;
        while (i < radKeys.length - 2 && y > radKeys[i + 1][0]) i++;
        const a = radKeys[i];
        const b = radKeys[i + 1];
        const t = (y - a[0]) / (b[0] - a[0]);
        const s = t * t * (3 - 2 * t);
        return a[1] + (b[1] - a[1]) * s;
    }
    function gauss(dx, dy, sx, sy) {
        return Math.exp(-(dx * dx) / (2 * sx * sx) - (dy * dy) / (2 * sy * sy));
    }
    const nPhi = 56;
    const nY = 52;
    const positions = [];
    for (let j = 0; j <= nY; j++) {
        const y = -0.38 + (0.77 + 0.38) * (j / nY);
        const r = radiusAt(y);
        for (let i = 0; i <= nPhi; i++) {
            const phi = -Math.PI + (i / nPhi) * Math.PI * 2;
            const x = r * Math.sin(phi);
            const cos = Math.cos(phi);
            let z = r * cos * 0.65;
            if (cos > 0) {
                const front = Math.pow(cos, 1.3);
                let bump = 0;
                for (const side of [-1, 1]) {
                    bump += 0.038 * gauss(x - side * 0.165, y - 0.43, 0.135, 0.12);
                    bump += 0.016 * gauss(x - side * 0.082, y - 0.275, 0.062, 0.048);
                    bump += 0.016 * gauss(x - side * 0.082, y - 0.16, 0.062, 0.048);
                    bump += 0.014 * gauss(x - side * 0.082, y - 0.05, 0.062, 0.046);
                    bump += 0.012 * gauss(x - side * 0.218, y - 0.1, 0.055, 0.1);
                }
                bump -= 0.01 * gauss(x, y - 0.4, 0.025, 0.15);
                bump -= 0.008 * gauss(x, y - 0.16, 0.02, 0.2);
                bump += 0.01 * gauss(x, y - 0.62, 0.22, 0.055);
                z += bump * front;
            } else {
                const back = Math.pow(-cos, 1.5);
                const ax = Math.abs(x);
                z -= (0.026 * gauss(ax, y - 0.4, 0.15, 0.17) + 0.016 * gauss(ax, y - 0.16, 0.08, 0.15)) * back;
            }
            positions.push(x, y, z);
        }
    }
    const indices = [];
    for (let i = 0; i < nPhi; i++) {
        for (let j = 0; j < nY; j++) {
            const a = i * (nY + 1) + j;
            const b = (i + 1) * (nY + 1) + j;
            const c = i * (nY + 1) + j + 1;
            const d = (i + 1) * (nY + 1) + j + 1;
            indices.push(a, b, c, b, d, c);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
}

function createSmoothLimbGeometry(THREE, keys, depthScale, radialSeg, ySamples) {
    function radiusAt(y) {
        if (y >= keys[0][0]) return keys[0][1];
        const last = keys[keys.length - 1];
        if (y <= last[0]) return last[1];
        let i = 0;
        while (i < keys.length - 2 && y < keys[i + 1][0]) i++;
        const a = keys[i];
        const b = keys[i + 1];
        const t = (y - a[0]) / (b[0] - a[0]);
        const s = t * t * (3 - 2 * t);
        return a[1] + (b[1] - a[1]) * s;
    }
    const topY = keys[0][0];
    const bottomY = keys[keys.length - 1][0];
    const positions = [];
    for (let j = 0; j <= ySamples; j++) {
        const y = topY + (bottomY - topY) * (j / ySamples);
        const r = Math.max(0.004, radiusAt(y));
        for (let i = 0; i <= radialSeg; i++) {
            const phi = -Math.PI + (i / radialSeg) * Math.PI * 2;
            positions.push(r * Math.sin(phi), y, r * Math.cos(phi) * depthScale);
        }
    }
    const indices = [];
    for (let i = 0; i < radialSeg; i++) {
        for (let j = 0; j < ySamples; j++) {
            const a = j * (radialSeg + 1) + i;
            const b = j * (radialSeg + 1) + i + 1;
            const c = (j + 1) * (radialSeg + 1) + i;
            const d = (j + 1) * (radialSeg + 1) + i + 1;
            indices.push(a, c, b, b, c, d);
        }
    }
    const topCenter = positions.length / 3;
    positions.push(0, topY, 0);
    for (let i = 0; i < radialSeg; i++) {
        indices.push(topCenter, i, i + 1);
    }
    const bottomRow = ySamples * (radialSeg + 1);
    const bottomCenter = positions.length / 3;
    positions.push(0, bottomY, 0);
    for (let i = 0; i < radialSeg; i++) {
        indices.push(bottomCenter, bottomRow + i + 1, bottomRow + i);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
}

function createArm(THREE, mats, side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.338, 0.615, 0);

    const upperGeo = createSmoothLimbGeometry(THREE, [
        [0.045, 0.042], [0.02, 0.082], [-0.03, 0.112], [-0.1, 0.128],
        [-0.18, 0.12], [-0.27, 0.105], [-0.36, 0.092], [-0.43, 0.081], [-0.49, 0.072]
    ], 1.02, 22, 24);
    const upper = new THREE.Mesh(upperGeo, mats.suit);
    shoulder.add(upper);

    const shoulderPlate = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.suitDark);
    shoulderPlate.position.set(side * 0.03, 0.01, 0);
    shoulderPlate.scale.set(1.08, 0.62, 1.06);
    shoulderPlate.rotation.z = -side * 0.32;
    shoulder.add(shoulderPlate);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.49, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), mats.suitDark);
    elbowJoint.scale.set(1, 0.95, 1.06);
    elbow.add(elbowJoint);

    const gauntletGeo = createSmoothLimbGeometry(THREE, [
        [0.025, 0.072], [0.0, 0.09], [-0.06, 0.101], [-0.15, 0.104],
        [-0.23, 0.095], [-0.3, 0.084], [-0.36, 0.072]
    ], 0.97, 22, 18);
    const gauntlet = new THREE.Mesh(gauntletGeo, mats.glove);
    elbow.add(gauntlet);

    const bracerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.185, 0.03), mats.armor);
    bracerPlate.position.set(0, -0.165, 0.078);
    bracerPlate.rotation.x = -0.05;
    elbow.add(bracerPlate);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.013, 8, 20), mats.armor);
    cuff.position.y = -0.335;
    cuff.rotation.x = Math.PI / 2;
    elbow.add(cuff);

    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0.035);
    finShape.lineTo(0.15, -0.03);
    finShape.lineTo(0.042, -0.155);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
    finGeo.translate(0, 0, -0.008);
    [-0.06, -0.145, -0.23].forEach(function (fy) {
        const fin = new THREE.Mesh(finGeo, mats.glove);
        fin.position.set(side * 0.066, fy, 0.002);
        fin.scale.x = side;
        elbow.add(fin);
    });

    const hand = new THREE.Group();
    hand.position.set(0, -0.385, 0.012);
    elbow.add(hand);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), mats.glove);
    palm.position.y = -0.035;
    palm.scale.set(0.96, 1.12, 0.88);
    hand.add(palm);

    for (let k = 0; k < 4; k++) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.03, 4, 8), mats.glove);
        finger.position.set((k - 1.5) * 0.032, -0.108, 0.038);
        finger.rotation.x = 0.55;
        hand.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.052, 4, 8), mats.glove);
    thumb.position.set(side * 0.074, -0.055, 0.05);
    thumb.rotation.z = side * 0.75;
    thumb.rotation.x = -0.3;
    hand.add(thumb);

    shoulder.rotation.z = side * 0.13;
    shoulder.rotation.x = -0.05;
    elbow.rotation.z = -side * 0.05;
    elbow.rotation.x = side > 0 ? -0.4 : -0.28;

    shoulder.userData.elbow = elbow;
    return shoulder;
}

function createLeg(THREE, mats, side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.152, -0.25, 0);

    const thighGeo = createSmoothLimbGeometry(THREE, [
        [0.03, 0.055], [0.0, 0.105], [-0.06, 0.133], [-0.16, 0.14],
        [-0.27, 0.131], [-0.37, 0.118], [-0.46, 0.104], [-0.52, 0.09], [-0.555, 0.078]
    ], 1.03, 24, 26);
    const thigh = new THREE.Mesh(thighGeo, mats.suit);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.55, 0);
    hip.add(knee);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.083, 16, 12), mats.suitDark);
    kneeJoint.scale.set(1, 0.96, 1.08);
    knee.add(kneeJoint);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), mats.armor);
    kneeCap.position.set(0, 0.002, 0.068);
    kneeCap.scale.set(0.95, 0.88, 0.56);
    knee.add(kneeCap);

    const shinGeo = createSmoothLimbGeometry(THREE, [
        [0.025, 0.068], [0.0, 0.088], [-0.04, 0.103], [-0.12, 0.111],
        [-0.2, 0.107], [-0.29, 0.095], [-0.37, 0.084], [-0.45, 0.074], [-0.5, 0.064]
    ], 1.03, 22, 22);
    const shin = new THREE.Mesh(shinGeo, mats.suit);
    knee.add(shin);

    const bootShaftGeo = createSmoothLimbGeometry(THREE, [
        [-0.195, 0.104], [-0.22, 0.108], [-0.3, 0.101], [-0.4, 0.092], [-0.48, 0.085], [-0.545, 0.078]
    ], 1.02, 22, 14);
    const bootShaft = new THREE.Mesh(bootShaftGeo, mats.glove);
    knee.add(bootShaft);

    const bootCuff = new THREE.Mesh(new THREE.TorusGeometry(0.103, 0.015, 8, 22), mats.armor);
    bootCuff.position.y = -0.2;
    bootCuff.rotation.x = Math.PI / 2;
    knee.add(bootCuff);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.098, 18, 12), mats.glove);
    foot.position.set(0, -0.545, 0.08);
    foot.scale.set(0.88, 0.58, 2.1);
    knee.add(foot);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 10), mats.glove);
    toeCap.position.set(0, -0.552, 0.245);
    toeCap.scale.set(0.97, 0.55, 1.04);
    knee.add(toeCap);

    if (side > 0) {
        hip.rotation.x = -0.26;
        hip.rotation.z = 0.085;
        hip.rotation.y = 0.05;
        knee.rotation.x = 0.54;
    } else {
        hip.rotation.x = 0.09;
        hip.rotation.z = -0.095;
        hip.rotation.y = -0.04;
        knee.rotation.x = 0.14;
    }
    return hip;
}

function createBatman(THREE) {
    const mats = createBatmanMaterials(THREE);
    const batman = new THREE.Group();

    const torso = new THREE.Mesh(createSculptedTorsoGeometry(THREE), mats.suit);
    batman.add(torso);

    const trunkProfile = [
        [0.02, -0.43], [0.15, -0.4], [0.205, -0.35], [0.238, -0.27],
        [0.252, -0.17], [0.256, -0.07], [0.252, -0.02]
    ].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    const trunks = new THREE.Mesh(new THREE.LatheGeometry(trunkProfile, 30), mats.suitDark);
    trunks.scale.z = 0.7;
    batman.add(trunks);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.103, 0.122, 0.26, 20, 1), mats.suitDark);
    neck.position.set(0, 0.81, 0);
    batman.add(neck);

    const collar = new THREE.Mesh(new THREE.SphereGeometry(0.265, 22, 14), mats.cowl);
    collar.position.set(0, 0.715, -0.02);
    collar.scale.set(1.1, 0.22, 0.72);
    batman.add(collar);

    const emblem = new THREE.Mesh(createBatSymbolGeometry(THREE), mats.emblem);
    emblem.position.set(0, 0.415, 0.262);
    emblem.scale.setScalar(0.94);
    batman.add(emblem);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.254, 0.09, 28, 1), mats.belt);
    belt.position.set(0, -0.022, 0);
    belt.scale.z = 0.69;
    batman.add(belt);

    [-1.3, -0.88, -0.44, 0.44, 0.88, 1.3].forEach(function (angle) {
        const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.095, 0.055), mats.pouch);
        pouch.position.set(Math.sin(angle) * 0.25, -0.025, Math.cos(angle) * 0.25 * 0.69 + 0.024);
        pouch.rotation.y = angle;
        batman.add(pouch);
    });

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.03), mats.suitDark);
    buckle.position.set(0, -0.022, 0.194);
    batman.add(buckle);

    const head = new THREE.Group();
    head.position.set(0, 1.06, 0.025);
    head.scale.setScalar(1.12);
    batman.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.175, 30, 24), mats.cowl);
    cranium.position.set(0, 0.012, -0.008);
    cranium.scale.set(0.98, 1.06, 0.99);
    head.add(cranium);

    const earGeo = createCowlEarGeometry(THREE);
    for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), mats.eye);
        eye.position.set(side * 0.061, 0.012, 0.16);
        eye.scale.set(1.1, 0.29, 0.25);
        eye.rotation.z = side * 0.21;
        head.add(eye);

        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.034, 0.064), mats.cowl);
        brow.position.set(side * 0.068, 0.056, 0.146);
        brow.rotation.z = side * 0.28;
        brow.rotation.y = -side * 0.12;
        head.add(brow);

        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mats.cowl);
        cheek.position.set(side * 0.145, -0.05, 0.048);
        cheek.scale.set(0.52, 2.35, 1.62);
        cheek.rotation.y = -side * 0.24;
        head.add(cheek);

        const ear = new THREE.Mesh(earGeo, mats.cowl);
        ear.position.set(side * 0.096, 0.148, -0.012);
        ear.scale.x = side;
        ear.rotation.z = -side * 0.1;
        head.add(ear);
    }

    const noseBridge = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 14), mats.cowl);
    noseBridge.position.set(0, -0.02, 0.145);
    noseBridge.scale.set(0.84, 1.5, 0.88);
    head.add(noseBridge);

    for (const side of [-1, 1]) {
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), mats.cowl);
        nostril.position.set(side * 0.033, -0.073, 0.156);
        nostril.scale.set(0.95, 0.75, 0.8);
        head.add(nostril);
    }

    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.124, 26, 20), mats.skin);
    jaw.position.set(0, -0.135, 0.08);
    jaw.scale.set(1.05, 0.82, 0.92);
    head.add(jaw);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.072, 20, 16), mats.skin);
    chin.position.set(0, -0.21, 0.108);
    chin.scale.set(1.18, 0.72, 0.88);
    head.add(chin);

    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.011, 0.015), mats.lip);
    mouth.position.set(0, -0.116, 0.192);
    mouth.rotation.x = 0.06;
    head.add(mouth);

    const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), mats.skin);
    lowerLip.position.set(0, -0.132, 0.186);
    lowerLip.scale.set(1.2, 0.32, 0.55);
    head.add(lowerLip);

    const cape = createCape(THREE, mats.cape);
    batman.add(cape.mesh);

    const arms = [];
    const legs = [];
    for (const side of [-1, 1]) {
        const arm = createArm(THREE, mats, side);
        batman.add(arm);
        arms.push(arm);
        const leg = createLeg(THREE, mats, side);
        batman.add(leg);
        legs.push(leg);
    }

    batman.userData.cape = cape;
    batman.userData.arms = arms;
    batman.userData.legs = legs;
    batman.userData.head = head;
    return batman;
}

function createCape(THREE, material) {
    const nu = 52;
    const nv = 22;
    const count = (nu + 1) * (nv + 1);
    const base = new Float32Array(count * 3);
    const lead = [];
    let q = 0;
    for (let i = 0; i <= nu; i++) {
        const u = (i / nu) * 2 - 1;
        const phase = ((u + 1) * 0.5) * 4;
        const frac = phase - Math.floor(phase);
        const arc = Math.sqrt(Math.max(0, 1 - Math.pow(2 * frac - 1, 2)));
        const hem = -1.16 - 0.12 * (1 - Math.pow(Math.abs(u), 1.6)) - 0.25 * arc;
        for (let j = 0; j <= nv; j++) {
            const v = j / nv;
            const halfWidth = 0.34 + 1.12 * Math.pow(v, 0.88);
            const x = u * halfWidth;
            const y = 0.69 + (hem - 0.69) * v;
            const z = -0.11
                - 0.72 * Math.pow(v, 1.14)
                + 0.095 * Math.sin(u * 8.5 + v * 2.2) * Math.sin(Math.PI * Math.min(1, v))
                + 0.035 * Math.sin(u * 17 - v * 3) * v;
            base[q++] = x;
            base[q++] = y;
            base[q++] = z;
        }
    }
    const indices = [];
    for (let i = 0; i < nu; i++) {
        for (let j = 0; j < nv; j++) {
            const a = i * (nv + 1) + j;
            const b = (i + 1) * (nv + 1) + j;
            const c = (i + 1) * (nv + 1) + j + 1;
            const d = i * (nv + 1) + j + 1;
            indices.push(a, b, d, b, c, d);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(base.length), 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return { mesh: mesh, base: base, geometry: geometry, nu: nu, nv: nv };
}

function updateCape(cape, t, speed) {
    const pos = cape.geometry.attributes.position.array;
    const base = cape.base;
    const nu = cape.nu;
    const nv = cape.nv;
    let q = 0;
    for (let i = 0; i <= nu; i++) {
        const u = (i / nu) * 2 - 1;
        for (let j = 0; j <= nv; j++) {
            const v = j / nv;
            const bx = base[q];
            const by = base[q + 1];
            const bz = base[q + 2];
            const envelope = Math.pow(v, 1.2) * (0.5 + 0.5 * Math.abs(u));
            const flutter = 0.11 * Math.sin(t * 2.2 - v * 3.1 + u * 2.6) + 0.045 * Math.sin(t * 3.4 + u * 5.8 - v * 2.2);
            pos[q] = bx + 0.035 * Math.sin(t * 1.7 + v * 2.6 + u * 2.0) * v * Math.abs(u);
            pos[q + 1] = by + 0.04 * Math.sin(t * 2.0 + u * 3.2 + v * 1.4) * v;
            pos[q + 2] = bz + flutter * envelope + Math.min(0.2, Math.abs(speed)) * 0.16 * envelope;
            q += 3;
        }
    }
    cape.geometry.attributes.position.needsUpdate = true;
    cape.geometry.computeVertexNormals();
}

function makeWindowTexture(THREE, width, height, rand) {
    const cols = Math.max(2, Math.round(width * 2.2));
    const rows = Math.max(3, Math.round(height * 1.7));
    const cw = 10;
    const ch = 12;
    const canvas = document.createElement("canvas");
    canvas.width = cols * cw;
    canvas.height = rows * ch;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#26211b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const roll = rand();
            if (roll > 0.7) {
                ctx.fillStyle = "rgba(246,226,178," + (0.32 + rand() * 0.55).toFixed(2) + ")";
            } else if (roll > 0.45) {
                ctx.fillStyle = "rgba(140,120,88,.3)";
            } else {
                ctx.fillStyle = "rgba(16,13,10,.55)";
            }
            ctx.fillRect(c * cw + 2, r * ch + 2.5, cw - 4, ch - 5);
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 2;
    return texture;
}

function createCity(THREE) {
    const city = new THREE.Group();
    const rand = mulberry32(20261215);
    const ink = new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: 0.94, metalness: 0.02 });
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const rows = [
        { z: -12.5, span: 26, minW: 1.4, maxW: 3.0, minH: 2.8, maxH: 5.0, boost: 2.0, base: -6.8 },
        { z: -8.2, span: 22.5, minW: 1.2, maxW: 2.6, minH: 2.5, maxH: 4.6, boost: 2.0, base: -6.5 },
        { z: -4.6, span: 19, minW: 1.1, maxW: 2.4, minH: 2.5, maxH: 4.3, boost: 1.8, base: -6.2 },
        { z: -1.4, span: 16, minW: 1.2, maxW: 2.4, minH: 2.0, maxH: 3.6, boost: 1.9, base: -5.9 }
    ];

    rows.forEach(function (row) {
        let x = -row.span;
        while (x < row.span) {
            const w = row.minW + rand() * (row.maxW - row.minW);
            const d = 1.4 + rand() * 1.8;
            const z = row.z + (rand() - 0.5) * 1.6;
            const cx = x + w / 2;
            const edge = Math.min(1, Math.abs(cx) / row.span);
            const h = row.minH + rand() * (row.maxH - row.minH) + Math.pow(edge, 2.2) * row.boost;
            const baseY = row.base;
            const topY = baseY + h;
            const texture = makeWindowTexture(THREE, w, h, rand);
            const sideMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texture, roughness: 0.9, metalness: 0.02 });
            const mesh = new THREE.Mesh(unit, [sideMat, sideMat, ink, ink, sideMat, sideMat]);
            mesh.scale.set(w, h, d);
            mesh.position.set(cx, baseY + h / 2, z);
            city.add(mesh);

            const slab = new THREE.Mesh(unit, ink);
            slab.scale.set(w + 0.14, 0.14, d + 0.14);
            slab.position.set(cx, topY + 0.05, z);
            city.add(slab);

            const roll = rand();
            if (roll < 0.28 && w > 1.2) {
                const w2 = w * (0.55 + rand() * 0.14);
                const h2 = 0.45 + rand() * 0.65;
                const tier = new THREE.Mesh(unit, ink);
                tier.scale.set(w2, h2, d * 0.68);
                tier.position.set(cx, topY + h2 / 2, z);
                city.add(tier);
                const w3 = w2 * 0.55;
                const h3 = 0.3 + rand() * 0.5;
                const tier2 = new THREE.Mesh(unit, ink);
                tier2.scale.set(w3, h3, d * 0.45);
                tier2.position.set(cx, topY + h2 + h3 / 2, z);
                city.add(tier2);
                if (rand() < 0.7) {
                    const spireH = 0.6 + rand() * 0.8;
                    const spire = new THREE.Mesh(new THREE.ConeGeometry(w3 * 0.45, spireH, 4), ink);
                    spire.position.set(cx, topY + h2 + h3 + spireH / 2, z);
                    spire.rotation.y = Math.PI / 4;
                    city.add(spire);
                }
            } else if (roll < 0.42) {
                const roofH = 0.5 + rand() * 0.5;
                const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.62, roofH, 4), ink);
                roof.position.set(cx, topY + roofH / 2, z);
                roof.rotation.y = Math.PI / 4;
                city.add(roof);
                const mastH = 0.7 + rand() * 1.1;
                const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, mastH, 5), ink);
                mast.position.set(cx, topY + roofH + mastH / 2, z);
                city.add(mast);
            } else if (roll < 0.56) {
                const tx = cx + (rand() - 0.5) * w * 0.35;
                const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.46, 10), ink);
                tank.position.set(tx, topY + 0.42, z);
                city.add(tank);
                const cap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.22, 10), ink);
                cap.position.set(tx, topY + 0.76, z);
                city.add(cap);
                for (const lx of [-0.13, 0.13]) {
                    const leg = new THREE.Mesh(unit, ink);
                    leg.scale.set(0.045, 0.3, 0.045);
                    leg.position.set(tx + lx, topY + 0.14, z);
                    city.add(leg);
                }
            } else if (roll < 0.72) {
                const box = new THREE.Mesh(unit, ink);
                box.scale.set(w * 0.36, 0.28, d * 0.4);
                box.position.set(cx - w * 0.12, topY + 0.24, z);
                city.add(box);
            }

            if (rand() < 0.35) {
                const mastH = 0.5 + rand() * 1.2;
                const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, mastH, 5), ink);
                mast.position.set(cx + w * 0.28, topY + 0.14 + mastH / 2, z);
                city.add(mast);
            }
            x += w + 0.18 + rand() * 0.5;
        }
    });
    return city;
}

function mountCityScene(THREE, reduceMotion) {
    if (document.getElementById("city-scene")) return;

    const cityCanvas = document.createElement("canvas");
    cityCanvas.id = "city-scene";
    cityCanvas.setAttribute("aria-hidden", "true");
    const batCanvas = document.createElement("canvas");
    batCanvas.id = "bat-scene";
    batCanvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(batCanvas, document.body.firstChild);
    document.body.insertBefore(cityCanvas, batCanvas);

    function makeRenderer(canvas) {
        try {
            return new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "low-power" });
        } catch (error) {
            return null;
        }
    }
    const cityRenderer = makeRenderer(cityCanvas);
    const batRenderer = makeRenderer(batCanvas);
    if (!cityRenderer || !batRenderer) {
        cityCanvas.remove();
        batCanvas.remove();
        return;
    }

    [cityRenderer, batRenderer].forEach(function (renderer) {
        renderer.setClearColor(0x000000, 0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
    });

    function addLights(scene) {
        scene.add(new THREE.HemisphereLight(0xfff6e6, 0x4a4236, 1.65));
        const key = new THREE.DirectionalLight(0xfff0d2, 2.5);
        key.position.set(-5, 8, 9);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xffd6ab, 1.15);
        rim.position.set(7, 2, -3);
        scene.add(rim);
    }

    const cityScene = new THREE.Scene();
    cityScene.fog = new THREE.Fog(0xf4efe6, 17, 38);
    addLights(cityScene);
    const city = createCity(THREE);
    cityScene.add(city);

    const batScene = new THREE.Scene();
    batScene.fog = new THREE.Fog(0xf4efe6, 21, 44);
    addLights(batScene);
    const fill = new THREE.DirectionalLight(0xdfe6ff, 0.9);
    fill.position.set(2, 3, 10);
    batScene.add(fill);
    const batman = createBatman(THREE);
    batScene.add(batman);

    const cityCamera = new THREE.PerspectiveCamera(32, 2, 0.1, 80);
    cityCamera.position.set(0.35, 1.35, 16);
    cityCamera.lookAt(0, 0.12, 0);
    const batCamera = new THREE.PerspectiveCamera(32, 2, 0.1, 80);
    batCamera.position.set(0.35, 1.35, 16);
    batCamera.lookAt(0, 0.12, 0);

    const scroll = { target: 0, value: 0, velocity: 0 };
    let raf = 0;
    let running = false;
    let isReady = false;
    const startedAt = performance.now();
    let lastNow = startedAt;

    function readScroll() {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scroll.target = Math.min(1, Math.max(0, window.scrollY / max));
    }

    function pose(t, p, velocity) {
        updateCape(batman.userData.cape, t, velocity);
        const fit = batman.scale.x || 1;
        const weave = p * Math.PI * 2.4 + 0.35;
        const drift = Math.sin(t * 0.23) * 0.16;
        const v = Math.max(-1.2, Math.min(1.2, velocity));
        batman.position.x = (0.55 + 0.95 * Math.sin(weave) + drift) * fit;
        batman.position.y = 0.92 - p * 2.35 + 0.08 * Math.sin(t * 0.6 + 0.5);
        batman.position.z = 1.55 + 0.25 * Math.sin(t * 0.17 + 1.2);
        batman.rotation.y = -0.18 + 0.3 * Math.sin(weave * 0.9 + 0.4);
        batman.rotation.z = -0.22 * Math.cos(weave) - 0.12 * v;
        batman.rotation.x = 0.04 + 0.03 * Math.sin(t * 0.6 + 0.5) + 0.1 * p;
        const armSway = 0.05 * Math.sin(t * 0.9 + 0.8);
        if (batman.userData.arms) {
            batman.userData.arms[0].rotation.x = -0.06 + armSway;
            batman.userData.arms[1].rotation.x = -0.06 - armSway;
        }
        city.position.y = -0.6 + p * 1.4;
    }

    function renderStill() {
        pose(0.9, scroll.value, 0);
        cityRenderer.render(cityScene, cityCamera);
        batRenderer.render(batScene, batCamera);
    }

    function resize() {
        const w = document.documentElement.clientWidth || window.innerWidth || 1280;
        const h = window.innerHeight || 720;
        cityRenderer.setSize(w, h, false);
        batRenderer.setSize(w, h, false);
        cityCamera.aspect = w / h;
        cityCamera.updateProjectionMatrix();
        batCamera.aspect = w / h;
        batCamera.updateProjectionMatrix();
        const fit = Math.min(1, Math.max(0.4, batCamera.aspect / 1.7)) * 0.96;
        batman.scale.setScalar(fit);
        if (isReady && reduceMotion) renderStill();
    }

    function frame(now) {
        raf = 0;
        if (!running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;
        const prev = scroll.value;
        scroll.value += (scroll.target - scroll.value) * Math.min(1, dt * 5.2);
        const instantVelocity = (scroll.value - prev) / dt;
        scroll.velocity += (instantVelocity - scroll.velocity) * Math.min(1, dt * 7);
        pose((now - startedAt) / 1000, scroll.value, scroll.velocity);
        cityRenderer.render(cityScene, cityCamera);
        batRenderer.render(batScene, batCamera);
        raf = requestAnimationFrame(frame);
    }

    function start() {
        if (reduceMotion || running) return;
        running = true;
        lastNow = performance.now();
        raf = requestAnimationFrame(frame);
    }

    readScroll();
    resize();
    isReady = true;
    scroll.value = scroll.target;
    if (reduceMotion) {
        renderStill();
    } else {
        pose(0.8, scroll.value, 0);
        cityRenderer.render(cityScene, cityCamera);
        batRenderer.render(batScene, batCamera);
    }
    document.body.classList.add("city-scene-on");
    if (!reduceMotion) start();

    window.addEventListener("scroll", function () {
        readScroll();
        if (reduceMotion) {
            scroll.value = scroll.target;
            renderStill();
        }
    }, { passive: true });
    window.addEventListener("resize", function () {
        readScroll();
        resize();
    });
    window.addEventListener("portfolio:content-loaded", readScroll);
    window.addEventListener("load", readScroll);
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            running = false;
            if (raf) cancelAnimationFrame(raf);
            raf = 0;
        } else {
            start();
        }
    });
}

(function boot() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("cms") === "1" || window.__CMS_PREVIEW__) return;
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    loadThree().then(function (THREE) {
        mountCityScene(THREE, reduceMotion);
    }).catch(function (error) {
        console.error("scene init failed", error);
        // keep the SVG backdrop fallback
    });
})();
