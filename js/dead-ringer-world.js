/* Dead Ringer: Hadal // Trench — Abyssal Hunters.
 * Procedural Three.js r128 art. No network assets or gameplay state are required.
 * Ground-origin actors face local -Z. Collider w/d values are full dimensions.
 * Static batches own their geometry; articulated models own their materials.
 */
(function (root) {
  'use strict';

  const T = root.THREE;
  if (!T) throw new Error('DeadRingerWorld requires Three.js before this script.');
  const PI = Math.PI;
  const TAU = PI * 2;
  const textures = new Map();

  function random(seed) {
    let n = seed >>> 0;
    return function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }
  function material(color, extra) {
    const result = new T.MeshStandardMaterial(Object.assign({ color, roughness: .75, metalness: .25 }, extra));
    // r128 predates automatic colour management: palette values are authored in
    // sRGB, while lighting calculations and ACES operate in linear colour space.
    result.color.convertSRGBToLinear();
    result.emissive.convertSRGBToLinear();
    return result;
  }
  function mesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
    const object = new T.Mesh(geometry, mat);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function box(parent, w, h, d, mat, x = 0, y = 0, z = 0) {
    return mesh(parent, new T.BoxGeometry(w, h, d), mat, x, y, z);
  }
  function sphere(parent, radius, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const object = mesh(parent, new T.SphereGeometry(radius, 12, 8), mat, x, y, z);
    object.scale.set(sx, sy, sz);
    return object;
  }
  function cylinder(parent, top, bottom, height, mat, x = 0, y = 0, z = 0, segments = 10) {
    return mesh(parent, new T.CylinderGeometry(top, bottom, height, segments), mat, x, y, z);
  }
  function rod(parent, a, b, radius, mat, endRadius = radius, segments = 7) {
    const va = new T.Vector3(...a);
    const vb = new T.Vector3(...b);
    const d = vb.clone().sub(va);
    const object = cylinder(parent, endRadius, radius, d.length(), mat, 0, 0, 0, segments);
    object.position.copy(va).add(vb).multiplyScalar(.5);
    object.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return object;
  }
  function tube(parent, points, radius, mat, segments = 18) {
    return mesh(parent, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), segments, radius, 6, false), mat);
  }
  function ring(parent, radius, thickness, mat, x = 0, y = 0, z = 0) {
    return mesh(parent, new T.TorusGeometry(radius, thickness, 5, 24), mat, x, y, z);
  }
  function plate(parent, w, h, d, mat, x = 0, y = 0, z = 0, chamfer = .07) {
    const c = Math.min(chamfer, w * .2, h * .2);
    const s = new T.Shape();
    s.moveTo(-w / 2 + c, -h / 2);
    s.lineTo(w / 2 - c, -h / 2); s.lineTo(w / 2, -h / 2 + c);
    s.lineTo(w / 2, h / 2 - c); s.lineTo(w / 2 - c, h / 2);
    s.lineTo(-w / 2 + c, h / 2); s.lineTo(-w / 2, h / 2 - c);
    s.lineTo(-w / 2, -h / 2 + c); s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 });
    geo.translate(0, 0, -d / 2);
    return mesh(parent, geo, mat, x, y, z);
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const object = new T.Group(); object.position.set(x, y, z); if (parent) parent.add(object); return object;
  }

  // Combine immutable geometry by material. Animated pivots are kept separate.
  // This turns hundreds of station details into a few dozen rendering calls.
  function bake(parent) {
    parent.updateWorldMatrix(true, true);
    const inverse = parent.matrixWorld.clone().invert();
    const batches = new Map();
    const originals = [];
    parent.traverse(object => {
      if (!object.isMesh || Array.isArray(object.material)) return;
      const key = object.material.uuid + '/' + Number(object.castShadow) + '/' + Number(object.receiveShadow);
      if (!batches.has(key)) batches.set(key, { material: object.material, cast: object.castShadow, receive: object.receiveShadow, pieces: [], length: 0 });
      const batch = batches.get(key);
      const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      batch.pieces.push(geometry);
      batch.length += geometry.attributes.position.count;
      originals.push(object);
    });
    const disposed = new Set();
    for (const object of originals) {
      object.parent.remove(object);
      if (!disposed.has(object.geometry)) { disposed.add(object.geometry); object.geometry.dispose(); }
    }
    for (const batch of batches.values()) {
      const positions = new Float32Array(batch.length * 3);
      const normals = new Float32Array(batch.length * 3);
      const uvs = new Float32Array(batch.length * 2);
      let offset = 0;
      for (const piece of batch.pieces) {
        const count = piece.attributes.position.count;
        positions.set(piece.attributes.position.array, offset * 3);
        normals.set(piece.attributes.normal.array, offset * 3);
        if (piece.attributes.uv) uvs.set(piece.attributes.uv.array, offset * 2);
        offset += count;
        piece.dispose();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(positions, 3));
      geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
      geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
      geo.computeBoundingSphere();
      const object = new T.Mesh(geo, batch.material);
      object.castShadow = batch.cast; object.receiveShadow = batch.receive;
      parent.add(object);
    }
    return parent;
  }

  function canvasTexture(key, draw, size = 512) {
    if (textures.has(key)) return textures.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    draw(ctx, size, random(key.split('').reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 31), 17)));
    const texture = new T.CanvasTexture(canvas);
    texture.encoding = T.sRGBEncoding;
    texture.anisotropy = 4;
    textures.set(key, texture);
    return texture;
  }
  function wornTexture(name, color, kind) {
    return canvasTexture(name, (ctx, s, rand) => {
      ctx.fillStyle = color; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2200; i++) {
        const a = .015 + rand() * .10;
        ctx.fillStyle = rand() > .45 ? `rgba(5,18,21,${a})` : `rgba(215,216,188,${a})`;
        const w = 1 + rand() * 14; ctx.fillRect(rand() * s, rand() * s, w, 1 + rand() * 5);
      }
      if (kind === 'floor') {
        for (let i = 0; i < 42; i++) {
          let x = rand() * s, y = rand() * s;
          ctx.strokeStyle = 'rgba(2,10,13,.5)'; ctx.lineWidth = 1 + rand() * 2; ctx.beginPath(); ctx.moveTo(x, y);
          for (let k = 0; k < 6; k++) { x += (rand() - .5) * 40; y += rand() * 32; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      } else {
        for (let i = 0; i < 85; i++) {
          const x = rand() * s, y = rand() * s, h = 5 + rand() * 75;
          const grad = ctx.createLinearGradient(x, y, x, y + h);
          grad.addColorStop(0, 'rgba(97,45,23,.45)'); grad.addColorStop(1, 'rgba(79,39,24,0)');
          ctx.fillStyle = grad; ctx.fillRect(x, y, 1 + rand() * 9, h);
        }
        ctx.strokeStyle = 'rgba(20,29,28,.4)'; ctx.lineWidth = 2;
        for (let i = 0; i < 75; i++) {
          const x = rand() * s, y = rand() * s;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3 + rand() * 18, y + rand() * 5); ctx.stroke();
        }
      }
    });
  }
  function label(parent, text, w, h, x, y, z, color = '#d8d7bf', background = null) {
    const map = canvasTexture('label:' + text + ':' + color + ':' + background, (ctx, s, rand) => {
      if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, s, s); }
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lines = text.split('\n');
      ctx.font = '900 ' + (lines.length === 1 && text.length <= 4 ? 290 : 136) + 'px monospace';
      lines.forEach((line, i) => ctx.fillText(line, s / 2, s / 2 + (i - (lines.length - 1) / 2) * 140, s * .9));
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 350; i++) ctx.fillRect(rand() * s, rand() * s, 1 + rand() * 9, 1 + rand() * 2);
    });
    const mat = material(0xffffff, { map, transparent: true, roughness: .9, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    const object = mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z);
    object.castShadow = false;
    return object;
  }
  function hazardMaterial() {
    return material(0xffffff, { roughness: .88, map: canvasTexture('worn-hazard', (ctx, s, rand) => {
      ctx.fillStyle = '#b8904c'; ctx.fillRect(0, 0, s, s); ctx.fillStyle = '#293235';
      for (let i = -s; i < 2 * s; i += 128) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 64, 0); ctx.lineTo(i + 64 - s, s); ctx.lineTo(i - s, s); ctx.closePath(); ctx.fill(); }
      for (let i = 0; i < 1700; i++) { ctx.fillStyle = `rgba(130,138,125,${rand() * .35})`; ctx.fillRect(rand() * s, rand() * s, rand() * 15, rand() * 4); }
    }) });
  }
  function glowSprite(parent, color, scale, x, y, z) {
    const map = canvasTexture('glow', (ctx, s) => {
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.2, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    }, 64);
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, opacity: .4, depthWrite: false, blending: T.AdditiveBlending }));
    sprite.scale.setScalar(scale); sprite.position.set(x, y, z); parent.add(sprite); return sprite;
  }

  function rock(parent, x, z, w, h, d, mat, seed) {
    const rand = random(seed);
    const geo = new T.CylinderGeometry(.48, .68, 1, 7, 2);
    const position = geo.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      const jitter = .85 + rand() * .3;
      position.setXYZ(i, position.getX(i) * jitter, y + (y > .3 ? rand() * .13 : 0), position.getZ(i) * jitter);
    }
    geo.computeVertexNormals();
    const object = mesh(parent, geo, mat, x, h / 2 - .1, z);
    object.scale.set(w, h, d); object.rotation.y = rand() * TAU; return object;
  }

  function build(scene) {
    const world = group(scene); world.name = 'HADAL / R-7 research station';
    const structure = group(world); structure.name = 'Batched station masonry and machinery';
    const details = group(world); details.name = 'Animated atmosphere and objective hardware';
    const colliders = [];
    const lamps = [];
    const rust = material(0x835039, { map: wornTexture('copper-station', '#a56c48'), roughness: .87, metalness: .55 });
    const steel = material(0x68777a, { roughness: .7, metalness: .62 });
    const dark = material(0x18292e, { roughness: .65, metalness: .5 });
    const concrete = material(0x9ea8a2, { map: wornTexture('station-concrete', '#71807d'), roughness: .96, metalness: .05 });
    const chipped = material(0xbfc9bd, { map: wornTexture('chipped-ivory', '#bfc3aa'), roughness: .88 });
    const basalt = material(0x33464a, { map: wornTexture('basalt', '#6e7c78', 'floor'), roughness: .94, flatShading: true, metalness: .1 });
    const distantRock = material(0x1f3d47, { roughness: 1, flatShading: true, metalness: 0 });
    const cable = material(0x142024, { roughness: .95 });
    const yellow = hazardMaterial();
    const amber = material(0xffc572, { emissive: 0xff9b32, emissiveIntensity: 1.6, roughness: .3, metalness: .1 });
    const green = material(0x98cbb5, { emissive: 0x70b99c, emissiveIntensity: .6, roughness: .45 });
    const blue = material(0x7ab5bc, { emissive: 0x467e89, emissiveIntensity: .45, roughness: .3 });
    const floorMap = wornTexture('seabed-floor', '#647373', 'floor').clone(); floorMap.needsUpdate = true;
    floorMap.wrapS = floorMap.wrapT = T.RepeatWrapping; floorMap.repeat.set(15, 15);
    const floorMat = material(0x889da3, { map: floorMap, roughness: .92, metalness: .1 });
    const deckMap = wornTexture('old-deck', '#7b8175').clone(); deckMap.needsUpdate = true;
    deckMap.wrapS = deckMap.wrapT = T.RepeatWrapping; deckMap.repeat.set(4, 16);
    const deckMat = material(0x91a3a4, { map: deckMap, roughness: .75, metalness: .45 });

    box(structure, 112, .6, 110, floorMat, 0, -.32, -5);
    // A worn concourse and drainage seams replace the old neon grid.
    box(structure, 10.4, .035, 46, deckMat, 0, -.005, -5);
    for (let z = -27; z <= 17; z += 3.4) {
      box(structure, 10.2, .025, .035, dark, 0, .022, z);
      box(structure, .06, .025, 3.25, steel, -4.9, .023, z + 1.6);
      box(structure, .06, .025, 3.25, steel, 4.9, .023, z + 1.6);
    }
    for (const x of [-6, 6]) {
      box(structure, .65, .04, 44, dark, x, .01, -4.5);
      for (let z = -26; z < 17; z += .48) box(structure, .64, .025, .055, steel, x, .038, z);
    }
    for (const x of [-4.5, 4.5]) {
      for (let z = -22; z < 18; z += 4) box(structure, .13, .025, 1.1, chipped, x, .027, z);
    }

    function collider(x, z, w, d) { colliders.push({ x, z, w, d }); }
    function practical(x, y, z, facing = 0, point = false) {
      const light = group(structure, x, y, z); light.rotation.y = facing;
      plate(light, .68, .24, .22, dark);
      box(light, .52, .12, .06, amber, 0, 0, -.14);
      rod(light, [-.23, -.08, -.18], [-.23, .08, -.18], .015, steel);
      rod(light, [.23, -.08, -.18], [.23, .08, -.18], .015, steel);
      if (point) {
        const l = new T.PointLight(0xffba72, 1.5, 15, 2);
        l.position.set(x, y - .15, z); details.add(l); lamps.push({ light: l, base: 1.5, phase: x + z });
      }
    }
    // Research station retaining walls, with exposed structure and staggered corrosion.
    for (const side of [-1, 1]) {
      for (let n = 0; n < 4; n++) {
        const x = side * 28, z = -25 + n * 13;
        box(structure, 2.5, 8.5 + n % 2, 12.5, concrete, x, 4.1, z);
        collider(x, z, 2.7, 12.6);
        for (const edge of [-5.9, 5.9]) {
          box(structure, 3.4, 9.1, .6, rust, x, 4.45, z + edge);
          box(structure, .25, 7, .38, steel, x - side * 1.85, 3.8, z + edge);
        }
        box(structure, .25, .4, 11.8, rust, x - side * 1.4, 1.1, z);
        box(structure, .25, .3, 11.8, rust, x - side * 1.4, 6.7, z);
        const sign = label(structure, n % 2 ? 'R-7' : 'HADAL', 4.8, 2.0, x - side * 1.28, 5, z);
        sign.rotation.y = -side * PI / 2;
        practical(x - side * 1.8, 3.2, z, side * PI / 2, n === 1);
        // Utility pipes run along walls; both ends are capped and bracketed.
        for (let p = 0; p < 3; p++) {
          const px = x - side * (1.75 + .25 * p), py = .65 + .37 * p;
          rod(structure, [px, py, z - 6.1], [px, py, z + 6.1], .13 - .025 * p, p === 0 ? rust : steel, undefined, 9);
          for (const dz of [-5, 0, 5]) box(structure, .9, .13, .12, dark, x - side * 1.8, py, z + dz);
        }
      }
      // Walkway is overhead scenery, never an inaccessible gameplay surface.
      box(structure, 4.8, .35, 38, rust, side * 23.8, 6.5, -8);
      for (let z = -26; z <= 10; z += 4) {
        rod(structure, [side * 21.4, 6.6, z], [side * 21.4, 7.65, z], .045, steel);
        rod(structure, [side * 26, 1, z], [side * 21.4, 6.2, z], .15, rust);
      }
      rod(structure, [side * 21.4, 7.65, -27], [side * 21.4, 7.65, 11], .045, steel);
      rod(structure, [side * 21.4, 7.18, -27], [side * 21.4, 7.18, 11], .035, rust);
    }

    // The R-7 pressure lock is the primary landmark behind the power relay.
    box(structure, 13.6, 10, .7, dark, 0, 4.9, -33.3);
    for (const side of [-1, 1]) {
      box(structure, 13, 12.5, 5, concrete, side * 17.6, 6.15, -31.7);
      collider(side * 17.6, -31.7, 13, 5);
      box(structure, 2.5, 7.6, 3.5, concrete, side * 8.1, 3.65, -29.8);
      collider(side * 8.1, -29.8, 2.6, 3.6);
      box(structure, .22, 6, .38, rust, side * 6.75, 3.0, -27.95);
      rod(structure, [side * 8, 6.4, -29.6], [side * 5.1, 9.4, -29.6], .8, concrete, .8, 4);
      rod(structure, [side * 6.6, 5.3, -27.9], [side * 4.6, 7.5, -27.9], .10, amber, .10, 4);
      practical(side * 6.65, 3.3, -27.85, 0);
      box(structure, 2.6, .65, .18, yellow, side * 8.1, .4, -27.97);
      box(structure, 2.6, .65, .18, yellow, side * 8.1, 6.6, -27.97);
      for (let y = 1; y < 6.5; y += 1.4) {
        cylinder(structure, .13, .13, .15, rust, side * 8.95, y, -27.95).rotation.x = PI / 2;
      }
    }
    box(structure, 11.8, 2.2, 4, concrete, 0, 9.8, -30.1);
    box(structure, 8.8, .16, .22, amber, 0, 7.65, -27.85);
    label(structure, 'R-7', 4.9, 1.7, 0, 9.8, -27.96);
    label(structure, 'PRESSURE LOCK', 5.6, .65, 0, 8.55, -27.96, '#d2ab70');
    for (let x = -21; x <= 21; x += 3.5) {
      rod(structure, [x, 11.3, -28.5], [x, 12.4, -28.5], .06, rust);
    }
    rod(structure, [-23, 12.4, -28.5], [23, 12.4, -28.5], .06, rust);
    // Geodesic research dome, damaged mast and sagging service lines.
    const domeBase = cylinder(structure, 4.4, 4.8, 1.2, dark, -15, 12.8, -32, 14);
    const dome = mesh(structure, new T.SphereGeometry(4.4, 16, 10, 0, TAU, 0, PI / 2), chipped, -15, 13.35, -32);
    const domeFrame = new T.LineSegments(new T.EdgesGeometry(dome.geometry), new T.LineBasicMaterial({ color: 0x344e55 }));
    domeFrame.position.copy(dome.position); world.add(domeFrame);
    rod(structure, [14, 12.4, -32], [14.8, 20, -32.2], .11, steel);
    rod(structure, [12, 18, -32.15], [17.3, 18, -32.15], .075, rust);
    tube(structure, [[-28, 9, -8], [-19, 8.0, -12], [-9, 12, -29]], .055, cable, 26);
    tube(structure, [[28, 9, -4], [22, 6, -12], [11, 12, -30]], .065, cable, 26);

    // Interior cover consists of collapsed masonry and fixed pump foundations.
    const cover = [ [-15, -7, 5.2, 2.3, 4.6], [17, -14, 5.2, 2.6, 4.4], [-19, 8, 5.4, 2, 4.2], [18, 4, 4.8, 2.7, 4.6], [-15, -23, 4.2, 2.4, 3.8], [16, -24, 4.4, 2, 4.0] ];
    cover.forEach(([x, z, w, h, d], i) => {
      const rubble = rock(structure, x, z, w, h, d, basalt, 300 + i);
      rubble.updateWorldMatrix(true, false);
      const bounds = new T.Box3().setFromObject(rubble);
      collider((bounds.min.x + bounds.max.x) / 2, (bounds.min.z + bounds.max.z) / 2, bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z);
      const slab = box(structure, w * .65, .32, d * .65, concrete, x + .2, h * .8, z);
      slab.rotation.set(.12 * (i % 2 ? 1 : -1), i * .2, .1);
      rod(structure, [x - 1, h * .65, z], [x + .8, h + .75, z - .2], .035, rust);
      rod(structure, [x - .5, h * .6, z + .45], [x + .4, h + .55, z + .2], .035, rust);
    });
    // Far rock walls frame the station without entering the navigation corridor.
    const rand = random(7119);
    for (let i = 0; i < 42; i++) {
      const side = i % 2 ? -1 : 1;
      const x = side * (35 + rand() * 8), z = -43 + Math.floor(i / 2) * 4.5;
      rock(structure, x, z, 10 + rand() * 6, 13 + rand() * 18, 8 + rand() * 6, distantRock, i * 43 + 1);
    }
    for (let i = 0; i < 10; i++) rock(structure, -45 + i * 10, -45 - rand() * 6, 12, 20 + rand() * 20, 9, distantRock, 912 + i);
    // Small rubble is nonblocking and stays outside the clean central route.
    for (let i = 0; i < 65; i++) {
      const x = (i % 2 ? -1 : 1) * (8 + rand() * 17), z = -26 + rand() * 45;
      rock(structure, x, z, .3 + rand() * .8, .1 + rand() * .3, .3 + rand() * .8, basalt, 500 + i);
    }

    const extraction = { x: 0, z: 14, r: 4 };
    const extractionGroup = group(structure, extraction.x, 0, extraction.z);
    cylinder(extractionGroup, 4.5, 4.5, .055, dark, 0, .01, 0, 48);
    cylinder(extractionGroup, 3.95, 3.95, .06, deckMat, 0, .015, 0, 48);
    const extractionRingMaterial = green.clone();
    extractionRingMaterial.transparent = true; extractionRingMaterial.depthWrite = false;
    const extractionRing = mesh(details, new T.RingGeometry(3.73, 3.85, 64), extractionRingMaterial, 0, .065, 14);
    extractionRing.rotation.x = -PI / 2; extractionRing.castShadow = false;
    const extractLabel = label(extractionGroup, 'EXTRACT', 4.7, 1.0, 0, .065, .7, '#c9d3be'); extractLabel.rotation.x = -PI / 2;
    const dockNumber = label(extractionGroup, '07', 1.5, 1.8, 0, .066, -1.2, '#95b7b3'); dockNumber.rotation.x = -PI / 2;
    for (let a = 0; a < 8; a++) {
      const angle = a * PI / 4, x = Math.sin(angle) * 4.15, z = Math.cos(angle) * 4.15;
      const mark = box(extractionGroup, .5, .025, .24, yellow, x, .065, z); mark.rotation.y = angle;
    }
    for (const side of [-1, 1]) {
      const x = side * 4.9;
      cylinder(extractionGroup, .28, .45, 1.45, dark, x, .73, 0);
      cylinder(extractionGroup, .26, .26, .26, green, x, 1.38, 0);
      ring(extractionGroup, .32, .045, steel, x, 1.52, 0).rotation.x = PI / 2;
      collider(x, 14, .9, .9);
    }

    const relay = { x: 0, z: -18, r: 3 };
    const relayGroup = group(structure, relay.x, 0, relay.z);
    cylinder(relayGroup, 3.5, 3.5, .05, dark, 0, .01, 0, 32);
    cylinder(relayGroup, 1.1, 1.3, .22, rust, 0, .12, 0, 12);
    cylinder(relayGroup, .65, .88, .82, steel, 0, .55, 0, 10);
    ring(relayGroup, .76, .08, dark, 0, .96, 0).rotation.x = PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      rod(relayGroup, [Math.sin(a) * .78, .25, Math.cos(a) * .78], [Math.sin(a) * .45, 1.25, Math.cos(a) * .45], .07, rust);
      box(relayGroup, .12, .02, .7, chipped, Math.sin(a) * 2.6, .05, Math.cos(a) * 2.6).rotation.y = a;
    }
    collider(0, -18, 2.6, 2.6);
    const relayText = label(relayGroup, 'POWER RELAY', 4.0, .65, 0, .055, 2.3, '#cbb280'); relayText.rotation.x = -PI / 2;
    const powerCell = group(details, 0, 1.35, -18); powerCell.name = 'Recoverable pressure cell';
    cylinder(powerCell, .25, .25, .68, amber, 0, 0, 0, 12);
    for (const y of [-.42, .42]) {
      cylinder(powerCell, .36, .36, .18, steel, 0, y, 0, 10);
      cylinder(powerCell, .23, .23, .12, rust, 0, y + Math.sign(y) * .1, 0, 10);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      rod(powerCell, [Math.sin(a) * .29, -.38, Math.cos(a) * .29], [Math.sin(a) * .29, .38, Math.cos(a) * .29], .035, dark);
    }
    bake(powerCell);
    glowSprite(powerCell, 0xffc278, 1.2, 0, 0, 0);

    practical(-5.5, 3.0, -22, 0, true);
    practical(5.5, 3.0, -22, 0, true);
    for (const x of [-5.5, 5.5]) rod(structure, [x, 0, -22], [x, 3.15, -22], .075, steel);

    // Soft silt gives the water depth without covering the actors in bloom.
    const particles = new Float32Array(450 * 3);
    for (let i = 0; i < 450; i++) { particles[i * 3] = (rand() - .5) * 66; particles[i * 3 + 1] = .4 + rand() * 15; particles[i * 3 + 2] = -33 + rand() * 60; }
    const particleGeo = new T.BufferGeometry(); particleGeo.setAttribute('position', new T.BufferAttribute(particles, 3));
    const silt = new T.Points(particleGeo, new T.PointsMaterial({ color: 0x9bbfc3, size: .045, transparent: true, opacity: .38, depthWrite: false }));
    details.add(silt);
    const hemi = new T.HemisphereLight(0x9fc3d0, 0x172833, .5); world.add(hemi);
    const key = new T.DirectionalLight(0xc1d2dc, 1.35); key.position.set(-16, 34, 16); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -35; key.shadow.camera.right = 35;
    key.shadow.camera.top = 35; key.shadow.camera.bottom = -35; key.shadow.camera.near = 1; key.shadow.camera.far = 90;
    key.shadow.normalBias = .04; key.shadow.bias = -.00025; world.add(key);
    const rim = new T.DirectionalLight(0x568f9f, .65); rim.position.set(6, 17, -32); world.add(rim);
    bake(structure);

    return {
      group: world, colliders, extraction, relay, powerCell, extractionRing, extractionGroup, relayGroup, lamps,
      ambientUpdate(time) {
        const t = Number.isFinite(time) ? time : 0;
        silt.position.y = Math.sin(t * .12) * .18;
        silt.position.x = Math.sin(t * .05) * .3;
        if (powerCell.parent === details) powerCell.rotation.y = t * .32;
        for (const entry of lamps) entry.light.intensity = entry.base * (.97 + Math.sin(t * 3.2 + entry.phase) * .025 + Math.sin(t * 13.5 + entry.phase) * .005);
      },
      // Texture atlas is shared and intentionally excluded; per-world clones are owned here.
      dispose() {
        const geometries = new Set(), materials = new Set();
        world.traverse(object => {
          if (object.geometry) geometries.add(object.geometry);
          if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => materials.add(m));
        });
        geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
        floorMap.dispose(); deckMap.dispose(); world.removeFromParent ? world.removeFromParent() : world.parent?.remove(world);
      }
    };
  }

  function createHunter(index = 0) {
    const scout = Number(index) % 2 === 1;
    const hunter = new T.Group(); hunter.name = scout ? 'Teal scout / hunter 02' : 'Ivory deep diver / hunter 01';
    const ivory = material(scout ? 0xb2b9a9 : 0xe2d7b9, { map: wornTexture(scout ? 'scout-armor' : 'hunter-ivory', scout ? '#b3b7a3' : '#ddd7bd'), roughness: .79, metalness: .32 });
    const copper = material(0xac7750, { roughness: .45, metalness: .75 });
    const rubber = material(0x192c32, { roughness: .9, metalness: .12 });
    const fabric = material(scout ? 0x257b80 : 0x3b4f50, { roughness: 1, metalness: 0 });
    const silver = material(0x859293, { roughness: .42, metalness: .8 });
    const glass = material(0xffc36a, { emissive: 0xffa138, emissiveIntensity: .8, roughness: .24, metalness: .3 });
    const blue = material(0x68a9af, { emissive: 0x368b94, emissiveIntensity: .35, roughness: .3 });
    const torso = group(hunter, 0, 1.42, 0);
    const width = scout ? .5 : .7;
    plate(torso, width, .58, scout ? .35 : .45, rubber, 0, 0, 0);
    plate(torso, width * .92, .46, .12, scout ? fabric : ivory, 0, .05, -.235);
    plate(torso, width * .72, .17, .14, ivory, 0, -.24, -.18);
    for (const side of [-1, 1]) {
      box(torso, .055, .58, .06, copper, side * width * .34, -.02, -.31).rotation.z = side * .1;
      cylinder(torso, .06, .06, .28, silver, side * width * .42, -.07, -.28);
    }
    const rebreather = cylinder(torso, scout ? .11 : .14, scout ? .11 : .14, .11, rubber, 0, -.04, -.33, 12); rebreather.rotation.x = PI / 2;
    for (let i = -2; i <= 2; i++) box(torso, .12, .012, .014, copper, 0, -.04 + i * .035, -.397);
    const badge = label(torso, scout ? '02' : '01', .15, .12, -.18, .16, -.305, '#1c393d'); badge.rotation.y = PI;
    ring(torso, scout ? .21 : .26, .06, copper, 0, .34, 0).rotation.x = PI / 2;
    // Functional-looking oxygen package, guarded gauges, valves and braided hoses.
    plate(torso, scout ? .35 : .51, .65, .2, rubber, 0, .02, .3);
    for (const side of scout ? [0] : [-1, 1]) {
      const x = side * .14;
      cylinder(torso, .12, .12, .61, ivory, x, .02, .43, 12);
      for (const y of [-.19, .2]) ring(torso, .125, .022, copper, x, y, .43).rotation.x = PI / 2;
      cylinder(torso, .045, .045, .12, copper, x, .39, .43);
      rod(torso, [x - .07, .44, .43], [x + .07, .44, .43], .025, copper);
    }
    tube(torso, [[-.25, .25, .31], [-.42, .2, .25], [-.43, -.03, -.16], [-.2, -.13, -.28]], .038, rubber);
    tube(torso, [[.25, .27, .31], [.42, .15, .2], [.4, -.18, -.2], [.2, -.15, -.28]], .032, copper);
    if (scout) {
      const scarf = plate(torso, .34, .38, .1, fabric, 0, .23, .03); scarf.rotation.z = -.12;
      const tail = plate(torso, .23, .57, .045, fabric, -.16, -.33, .39); tail.rotation.x = -.22; tail.rotation.z = -.16;
      rod(torso, [.19, .2, .35], [.22, 1.1, .4], .018, silver);
      sphere(torso, .07, copper, .22, 1.1, .4, 1, .4, 1);
    }
    const lamp = group(torso, -.26, .49, .33);
    cylinder(lamp, .08, .09, .24, glass);
    for (const y of [-.14, .14]) cylinder(lamp, .11, .11, .05, copper, 0, y, 0);
    for (const x of [-.08, .08]) rod(lamp, [x, -.13, -.07], [x, .13, -.07], .012, silver);
    bake(torso);

    const pelvis = group(hunter, 0, 1.04, 0);
    plate(pelvis, scout ? .43 : .56, .25, .33, rubber);
    box(pelvis, scout ? .46 : .61, .1, .36, copper, 0, .03, 0);
    plate(pelvis, .15, .15, .08, silver, 0, .02, -.23);
    for (const side of [-1, 1]) {
      plate(pelvis, .16, .24, .14, scout ? fabric : ivory, side * (scout ? .27 : .34), -.03, -.04);
      ring(pelvis, .055, .014, silver, side * .21, -.16, -.19);
    }
    bake(pelvis);

    const limbs = {};
    for (const side of [-1, 1]) {
      const key = side < 0 ? 'left' : 'right';
      const arm = group(hunter, side * (scout ? .34 : .47), 1.64, 0);
      sphere(arm, scout ? .13 : .17, rubber);
      const shoulder = plate(arm, scout ? .23 : .34, .19, scout ? .3 : .41, ivory, side * .035, .02, -.015); shoulder.rotation.z = side * -.15;
      cylinder(arm, scout ? .075 : .10, scout ? .08 : .11, .31, fabric, 0, -.2, 0);
      plate(arm, scout ? .14 : .21, .27, .12, scout ? fabric : ivory, side * .04, -.2, -.07);
      const elbow = group(arm, 0, -.39, 0);
      sphere(elbow, scout ? .09 : .12, rubber);
      cylinder(elbow, scout ? .08 : .11, scout ? .08 : .13, .28, ivory, 0, -.17, 0);
      plate(elbow, scout ? .16 : .23, .25, .12, copper, 0, -.16, -.065);
      sphere(elbow, scout ? .09 : .12, rubber, 0, -.38, -.015, 1, 1.15, 1);
      for (let f = -1; f <= 1; f++) box(elbow, .035, .105, .065, rubber, f * .05, -.43, -.055);
      bake(elbow);
      // Bake only the arm's rigid meshes, keeping the articulated elbow pivot.
      arm.remove(elbow); bake(arm); arm.add(elbow);
      arm.rotation.x = side > 0 ? .72 : .12; elbow.rotation.x = side > 0 ? -.52 : -.1;
      limbs[key + 'Arm'] = arm; limbs[key + 'Elbow'] = elbow;

      const leg = group(hunter, side * (scout ? .17 : .225), 1.0, 0);
      sphere(leg, scout ? .12 : .15, rubber);
      cylinder(leg, scout ? .105 : .14, scout ? .09 : .13, .34, fabric, 0, -.2, 0);
      plate(leg, scout ? .18 : .27, .32, .15, ivory, 0, -.2, -.075);
      const knee = group(leg, 0, -.41, 0);
      sphere(knee, scout ? .10 : .13, rubber);
      plate(knee, scout ? .16 : .23, .15, .13, copper, 0, -.01, -.11);
      cylinder(knee, scout ? .085 : .125, scout ? .095 : .145, .34, rubber, 0, -.2, 0);
      plate(knee, scout ? .17 : .26, .30, .15, ivory, 0, -.22, -.09);
      plate(knee, scout ? .21 : .30, .18, .39, rubber, 0, -.47, -.07);
      plate(knee, scout ? .22 : .31, .09, .22, ivory, 0, -.42, -.17);
      box(knee, scout ? .22 : .32, .055, .4, darkSole(), 0, -.55, -.07);
      bake(knee); leg.remove(knee); bake(leg); leg.add(knee);
      limbs[key + 'Leg'] = leg; limbs[key + 'Knee'] = knee;
    }
    function darkSole() { return rubber; }

    const helmet = group(hunter, 0, scout ? 1.94 : 1.97, -.015);
    sphere(helmet, scout ? .24 : .285, ivory, 0, 0, 0, 1, scout ? .92 : 1, 1);
    sphere(helmet, scout ? .205 : .235, glass, 0, -.015, scout ? -.125 : -.16, 1, scout ? .56 : .88, .65);
    const visorRim = ring(helmet, scout ? .21 : .235, scout ? .025 : .035, copper, 0, -.01, scout ? -.19 : -.215);
    visorRim.scale.y = scout ? .6 : .94;
    if (!scout) {
      rod(helmet, [-.20, 0, -.29], [.20, 0, -.29], .015, copper);
      rod(helmet, [0, -.205, -.28], [0, .205, -.28], .015, copper);
      rod(helmet, [-.12, -.17, -.275], [-.12, .17, -.275], .012, copper);
      rod(helmet, [.12, -.17, -.275], [.12, .17, -.275], .012, copper);
    } else {
      plate(helmet, .39, .065, .15, rubber, 0, .1, -.16);
      sphere(helmet, .13, rubber, .13, .06, .16, .9, .8, 1.5);
      tube(helmet, [[.12, .08, .19], [.2, .12, .35], [.1, -.12, .45]], .055, rubber, 8);
    }
    for (const side of [-1, 1]) {
      const ear = cylinder(helmet, .07, .07, .08, copper, side * (scout ? .22 : .28), -.025, 0); ear.rotation.z = PI / 2;
      const bolt = cylinder(helmet, .035, .035, .09, silver, side * (scout ? .25 : .31), -.025, 0, 6); bolt.rotation.z = PI / 2;
    }
    bake(helmet);

    const weapon = group(hunter, scout ? .31 : .43, 1.12, -.52);
    plate(weapon, .16, .18, .36, rubber, 0, 0, .04);
    rod(weapon, [0, 0, .14], [0, 0, -.65], scout ? .045 : .06, copper, undefined, 10);
    cylinder(weapon, .065, .065, .3, glass, 0, 0, -.26).rotation.x = PI / 2;
    for (const z of [-.43, -.1, .14]) { const collar = ring(weapon, .082, .022, silver, 0, 0, z); collar.rotation.y = 0; }
    rod(weapon, [0, -.05, .12], [0, -.23, .2], .045, rubber);
    for (const x of [-.08, .08]) rod(weapon, [x, -.04, -.05], [x, -.04, -.53], .018, darkSole());
    mesh(weapon, new T.ConeGeometry(.055, .24, 5), silver, 0, 0, -.78).rotation.x = -PI / 2;
    if (scout) for (const side of [-1, 1]) tube(weapon, [[side * .04, 0, -.28], [side * .16, 0, -.46], [side * .13, 0, -.7]], .023, silver, 7);
    box(weapon, .07, .055, .2, blue, 0, .12, -.08);
    bake(weapon);
    const muzzle = group(weapon, 0, 0, -.92); muzzle.name = 'Harpoon muzzle';
    const flash = mesh(muzzle, new T.ConeGeometry(.12, .33, 5), new T.MeshBasicMaterial({ color: 0xffca79, transparent: true, opacity: .85 }), 0, 0, -.10); flash.rotation.x = -PI / 2; flash.visible = false;
    const blade = group(hunter, -.28, .87, .04);
    plate(blade, .065, .37, .06, silver, 0, -.12, -.05); plate(blade, .1, .14, .1, rubber, 0, .12, -.05); blade.rotation.z = -.2; bake(blade);
    hunter.userData = { limbs, torso, pelvis, helmet, weapon, muzzle, flash, blade, scout, art: 'Abyssal Hunters / procedural', ownsMaterials: true };
    return hunter;
  }

  function animateHunter(hunter, state = {}) {
    const u = hunter.userData; if (!u || !u.limbs) return;
    const t = Number.isFinite(state.time) ? state.time : 0;
    const move = typeof state.moving === 'number' ? Math.min(1, Math.abs(state.moving)) : state.moving ? 1 : 0;
    const brace = state.brace ? 1 : 0, dash = state.dash ? 1 : 0;
    const melee = typeof state.melee === 'number' ? Math.max(0, Math.min(1, state.melee)) : state.melee ? 1 : 0;
    const fire = typeof state.fire === 'number' ? Math.max(0, Math.min(1, state.fire)) : state.fire ? 1 : 0;
    const wave = Math.sin(t * (dash ? 15 : 8.8)), step = wave * move * (brace ? .12 : .4);
    u.limbs.leftLeg.rotation.x = step; u.limbs.rightLeg.rotation.x = -step;
    u.limbs.leftKnee.rotation.x = Math.max(0, -wave) * move * .45 + brace * .13;
    u.limbs.rightKnee.rotation.x = Math.max(0, wave) * move * .45 + brace * .13;
    u.limbs.leftArm.rotation.x = .12 - step * .45 + brace * 1.0 + melee * 1.3;
    u.limbs.leftArm.rotation.z = -.05 - brace * .18 - melee * .25;
    u.limbs.rightArm.rotation.x = .72 + step * .12 + fire * .1;
    u.limbs.rightArm.rotation.z = .03 + melee * .12;
    u.limbs.leftElbow.rotation.x = -.1 - brace * .8;
    u.limbs.rightElbow.rotation.x = -.52;
    u.torso.position.y = 1.42 + Math.sin(t * 2) * .008 + Math.abs(wave) * move * .025 - brace * .03;
    u.torso.rotation.x = dash * .12 + brace * .06; u.torso.rotation.z = wave * move * .018;
    u.helmet.rotation.y = Math.sin(t * .63) * .025 * (1 - move); u.helmet.rotation.x = brace * -.06;
    u.weapon.position.z = -.52 + fire * .09;
    u.weapon.rotation.x = fire * -.07;
    u.flash.visible = fire > .15;
    u.flash.scale.setScalar(.8 + Math.sin(t * 50) * .18);
  }

  function membrane(parent, vertices, mat) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3)); geo.computeVertexNormals();
    return mesh(parent, geo, mat);
  }
  function createStalker(index = 0) {
    const stalker = new T.Group(); stalker.name = 'Echo Stalker / ' + index;
    const shell = material(index % 2 ? 0x384d61 : 0x314a59, { roughness: .58, metalness: .24 });
    const plates = material(0x3b5565, { roughness: .65, metalness: .25 });
    const soft = material(0x1d343e, { roughness: .85 });
    const bone = material(0xb7c8bd, { roughness: .5, metalness: .1 });
    const eye = material(0xffbb68, { emissive: 0xff982e, emissiveIntensity: 1.3, roughness: .2 });
    const lureMat = material(0xc7f2ec, { emissive: 0x80e2e4, emissiveIntensity: 1.5, roughness: .15 });
    const fin = material(0x406d87, { transparent: true, opacity: .66, side: T.DoubleSide, roughness: .7, metalness: .1, emissive: 0x254b66, emissiveIntensity: .25, depthWrite: false });
    const body = group(stalker, 0, .94, .04);
    sphere(body, .58, shell, 0, 0, 0, .78, .7, 1.6);
    for (let i = 0; i < 5; i++) {
      const p = sphere(body, .38 - i * .035, plates, 0, .22, -.5 + i * .29, 1, .33, .68); p.rotation.x = -.15;
      for (const side of [-1, 1]) rod(body, [side * .19, .27, -.55 + i * .3], [side * (.5 - i * .05), .34, -.32 + i * .3], .035, bone, .008);
    }
    const dorsal = [];
    for (let i = 0; i < 6; i++) {
      const z = -.7 + i * .27, height = .45 + Math.sin((i + 1) / 7 * PI) * .55;
      rod(body, [0, .2, z], [0, height, z + .14], .025, plates, .007);
      if (i < 5) {
        const zn = z + .27, hn = .45 + Math.sin((i + 2) / 7 * PI) * .55;
        dorsal.push(0, .22, z, 0, height, z + .14, 0, hn, zn + .14, 0, .22, z, 0, hn, zn + .14, 0, .22, zn);
      }
    }
    membrane(body, dorsal, fin);
    for (const side of [-1, 1]) {
      membrane(body, [side * .2, .08, .2, side * 1.02, .55, .8, side * .36, .14, .9], fin);
      rod(body, [side * .2, .08, .2], [side * 1.02, .55, .8], .025, plates, .006);
      rod(body, [side * 1.02, .55, .8], [side * .36, .14, .9], .015, plates, .005);
    }
    tube(body, [[0, -.05, .75], [0, -.1, 1.12], [.12, .03, 1.5]], .07, shell, 10);
    bake(body);

    const head = group(stalker, 0, 1.00, -.75);
    sphere(head, .4, shell, 0, .03, -.14, .88, .58, 1.5);
    plate(head, .45, .16, .6, plates, 0, .17, -.2, .04);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) sphere(head, .035 + i * .003, eye, side * (.29 - i * .045), .04, -.17 - i * .15, 1, .7, 1);
      rod(head, [side * .23, -.04, -.4], [side * .29, -.22, -.57], .045, bone, .006);
      for (let i = 0; i < 4; i++) mesh(head, new T.ConeGeometry(.026, .12, 4), bone, side * (.08 + i * .045), -.095, -.61 + i * .07).rotation.x = PI;
    }
    bake(head);
    const jaw = group(head, 0, -.1, -.2);
    plate(jaw, .32, .08, .52, soft, 0, -.04, -.12, .035);
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) mesh(jaw, new T.ConeGeometry(.023, .11, 4), bone, side * (.05 + i * .036), .035, -.38 + i * .065);
    bake(jaw);
    const lure = group(head, 0, .23, -.05);
    tube(lure, [[0, 0, 0], [0, .64, -.15], [0, .7, -.61], [0, .22, -.93]], .021, plates, 15);
    sphere(lure, .075, lureMat, 0, .20, -.93, .8, 1.5, .8);
    bake(lure); glowSprite(lure, 0x96e4eb, .5, 0, .2, -.93);

    const legs = [];
    for (const front of [-1, 1]) for (const side of [-1, 1]) {
      const leg = group(stalker, side * .33, .90, front * .48);
      sphere(leg, .13, soft);
      rod(leg, [0, 0, 0], [side * .46, -.17, front * .12], .09, shell, .065);
      sphere(leg, .095, plates, side * .46, -.17, front * .12);
      rod(leg, [side * .46, -.17, front * .12], [side * .66, -.85, front * .33], .065, plates, .018);
      rod(leg, [side * .66, -.85, front * .33], [side * .65, -.87, front * .33 - .22], .025, bone, .004);
      rod(leg, [side * .08, .035, front * .015], [side * .35, .18, front * .1], .035, bone, .004);
      bake(leg); legs.push(leg);
    }
    stalker.userData = { body, head, jaw, lure, legs, shell, eye, fin, phase: index * 1.7, art: 'Echo Stalker / procedural', ownsMaterials: true };
    return stalker;
  }

  function animateStalker(stalker, state = {}) {
    const u = stalker.userData; if (!u || !u.legs) return;
    const t = (Number.isFinite(state.time) ? state.time : 0) + u.phase;
    const move = typeof state.moving === 'number' ? Math.min(1, Math.abs(state.moving)) : state.moving ? 1 : 0;
    const attack = state.mode === 'attack' || state.mode === 'chase' || state.mode === 'hunt' || state.mode === 'charge' || state.mode === 'telegraph' || state.mode === 'windup';
    const phase = t * (attack ? 12 : 7);
    for (let i = 0; i < u.legs.length; i++) {
      const wave = Math.sin(phase + (i === 0 || i === 3 ? 0 : PI));
      u.legs[i].rotation.x = wave * move * .28;
      u.legs[i].rotation.z = Math.max(0, wave) * move * (i % 2 ? -.08 : .08);
    }
    u.body.position.y = .94 + Math.sin(t * 2.3) * .018 + Math.abs(Math.sin(phase)) * move * .04;
    u.head.rotation.x = Math.sin(t * 1.6) * .04 - (attack ? .06 : 0);
    u.jaw.rotation.x = (attack ? .19 : .035) + Math.sin(t * 3) * .025;
    u.lure.rotation.z = Math.sin(t * 2.2) * .06;
    u.shell.emissive.setHex(state.exposed ? 0x326479 : 0x000000);
    u.shell.emissiveIntensity = state.exposed ? .6 : 0;
    u.eye.emissiveIntensity = attack ? 2 : 1.3;
  }

  function createEchoBeacon() {
    const beacon = new T.Group(); beacon.name = 'Deployable acoustic echo beacon';
    const steel = material(0x7f9392, { roughness: .55, metalness: .7 });
    const dark = material(0x1b343b, { roughness: .7 });
    const copper = material(0xad8158, { roughness: .5, metalness: .7 });
    const light = material(0xa1e0d6, { emissive: 0x51b8b4, emissiveIntensity: .8, roughness: .3 });
    cylinder(beacon, .18, .27, .34, dark, 0, .24, 0, 8);
    cylinder(beacon, .19, .19, .09, copper, 0, .43, 0, 10);
    sphere(beacon, .14, light, 0, .51, 0, 1, .6, 1);
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3;
      rod(beacon, [Math.sin(a) * .12, .25, Math.cos(a) * .12], [Math.sin(a) * .36, .045, Math.cos(a) * .36], .035, steel);
      box(beacon, .13, .045, .13, copper, Math.sin(a) * .36, .025, Math.cos(a) * .36);
    }
    rod(beacon, [0, .5, 0], [0, .85, 0], .015, steel);
    sphere(beacon, .035, light, 0, .86, 0);
    for (let i = 0; i < 3; i++) ring(beacon, .205, .018, steel, 0, .20 + i * .07, 0).rotation.x = PI / 2;
    bake(beacon); beacon.userData.ownsMaterials = true; return beacon;
  }

  function createGuard() {
    const guard = new T.Group(); guard.name = 'Directional pressure brace';
    const metal = material(0xc3935e, { roughness: .45, metalness: .65, emissive: 0x6d3d13, emissiveIntensity: .3 });
    const glass = material(0xe4af68, { transparent: true, opacity: .16, side: T.DoubleSide, roughness: .25, metalness: .15, emissive: 0xa16728, emissiveIntensity: .45, depthWrite: false });
    mesh(guard, new T.CylinderGeometry(1.18, 1.18, 1.65, 18, 1, true, PI - .72, 1.44), glass, 0, 1.08, 0);
    for (const y of [.25, 1.9]) {
      const points = [];
      for (let i = 0; i <= 16; i++) { const a = PI - .72 + i / 16 * 1.44; points.push([Math.sin(a) * 1.18, y, Math.cos(a) * 1.18]); }
      tube(guard, points, .022, metal, 16);
    }
    for (let i = 0; i < 5; i++) {
      const a = PI - .72 + i / 4 * 1.44, x = Math.sin(a) * 1.18, z = Math.cos(a) * 1.18;
      rod(guard, [x, .25, z], [x, 1.9, z], .015, metal);
    }
    bake(guard); guard.userData.ownsMaterials = true; return guard;
  }

  root.DeadRingerWorld = Object.freeze({ build, createHunter, animateHunter, createStalker, animateStalker, createEchoBeacon, createGuard });
})(typeof window !== 'undefined' ? window : globalThis);
