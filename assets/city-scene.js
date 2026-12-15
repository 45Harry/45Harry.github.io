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

    const canvas = document.createElement("canvas");
    canvas.id = "city-scene";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.body.firstChild);

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "low-power" });
    } catch (error) {
        canvas.remove();
        return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xf4efe6, 17, 38);
    scene.add(new THREE.HemisphereLight(0xfff6e6, 0x4a4236, 1.65));
    const key = new THREE.DirectionalLight(0xfff0d2, 2.5);
    key.position.set(-5, 8, 9);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffd6ab, 1.15);
    rim.position.set(7, 2, -3);
    scene.add(rim);

    const city = createCity(THREE);
    scene.add(city);

    const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 80);
    camera.position.set(0.35, 1.35, 16);
    camera.lookAt(0, 0.12, 0);

    const scroll = { target: 0, value: 0 };
    let raf = 0;
    let running = false;
    let isReady = false;
    let lastNow = performance.now();

    function readScroll() {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scroll.target = Math.min(1, Math.max(0, window.scrollY / max));
    }

    function pose(p) {
        city.position.y = -0.6 + p * 1.4;
    }

    function renderStill() {
        pose(scroll.value);
        renderer.render(scene, camera);
    }

    function resize() {
        const w = document.documentElement.clientWidth || window.innerWidth || 1280;
        const h = window.innerHeight || 720;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (isReady && reduceMotion) renderStill();
    }

    function frame(now) {
        raf = 0;
        if (!running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;
        scroll.value += (scroll.target - scroll.value) * Math.min(1, dt * 5.2);
        pose(scroll.value);
        renderer.render(scene, camera);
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
    pose(scroll.value);
    renderer.render(scene, camera);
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
    }).catch(function () {
        // leave the page without the decorative city layer
    });
})();
