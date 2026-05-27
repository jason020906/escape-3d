import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

const canvas = document.getElementById("game");
const keyStatusEl = document.getElementById("keyStatus");
const codeStatusEl = document.getElementById("codeStatus");
const timerEl = document.getElementById("timer");
const codeInput = document.getElementById("codeInput");
const validateCodeBtn = document.getElementById("validateCodeBtn");
const messageEl = document.getElementById("message");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111827);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const ambient = new THREE.AmbientLight(0xffffff, 0.55);
scene.add(ambient);

const ceilingLight = new THREE.PointLight(0xfff1c7, 3.5, 35);
ceilingLight.position.set(0, 7, 0);
scene.add(ceilingLight);

const keys = {};
const interactables = [];
let player = new THREE.Vector3(0, 1.6, 8);
let yaw = Math.PI;
let running = false;
let escaped = false;
let hasKey = false;
let codeValid = false;
let startTime = 0;

let door;
let keyMesh;
let safe;
let painting;
let terminal;

createRoom();
resetGame();
animate();

function createRoom() {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88 });
  const backWall = makeWall(18, 6, 0.25, 0, 3, -9, wallMat);
  const leftWall = makeWall(0.25, 6, 18, -9, 3, 0, wallMat);
  const rightWall = makeWall(0.25, 6, 18, 9, 3, 0, wallMat);
  const frontWallLeft = makeWall(6, 6, 0.25, -6, 3, 9, wallMat);
  const frontWallRight = makeWall(6, 6, 0.25, 6, 3, 9, wallMat);
  scene.add(backWall, leftWall, rightWall, frontWallLeft, frontWallRight);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 6;
  scene.add(ceiling);

  door = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 4.6, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 })
  );
  door.position.set(0, 2.3, 8.86);
  door.userData = { type: "door" };
  scene.add(door);
  interactables.push(door);

  const table = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.35, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x78350f })
  );
  table.position.set(-4.5, 1.15, -4.2);
  scene.add(table);

  const tableLegGeo = new THREE.BoxGeometry(0.25, 1.2, 0.25);
  [-5.9, -3.1].forEach(x => {
    [-5, -3.4].forEach(z => {
      const leg = new THREE.Mesh(tableLegGeo, new THREE.MeshStandardMaterial({ color: 0x451a03 }));
      leg.position.set(x, 0.55, z);
      scene.add(leg);
    });
  });

  safe = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.1, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 })
  );
  safe.position.set(-4.5, 1.9, -4.2);
  safe.userData = { type: "safe" };
  scene.add(safe);
  interactables.push(safe);

  const safeButton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.08, 20),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x713f12, emissiveIntensity: 0.4 })
  );
  safeButton.rotation.x = Math.PI / 2;
  safeButton.position.set(-4.5, 1.95, -3.63);
  scene.add(safeButton);

  keyMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.055, 12, 28),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.8 })
  );
  keyMesh.position.set(-4.5, 2.3, -4.2);
  keyMesh.visible = false;
  keyMesh.userData = { type: "key" };
  scene.add(keyMesh);
  interactables.push(keyMesh);

  painting = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.2, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 })
  );
  painting.position.set(4.7, 3.1, -8.85);
  painting.userData = { type: "painting" };
  scene.add(painting);
  interactables.push(painting);

  const paintingFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.6, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x92400e })
  );
  paintingFrame.position.set(4.7, 3.1, -8.93);
  scene.add(paintingFrame);

  const clueText = createLabel("CODE 428", 4.7, 3.1, -8.74, 0.75);
  clueText.visible = false;
  clueText.name = "clueText";
  scene.add(clueText);

  terminal = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.2, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x030712, emissive: 0x0f766e, emissiveIntensity: 0.5 })
  );
  terminal.position.set(6.7, 1.8, 2.5);
  terminal.rotation.y = -Math.PI / 2;
  terminal.userData = { type: "terminal" };
  scene.add(terminal);
  interactables.push(terminal);

  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.7, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d })
  );
  bed.position.set(4.8, 0.45, -3.2);
  scene.add(bed);

  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.85 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.03, 0);
  scene.add(carpet);
}

function makeWall(w, h, d, x, y, z, mat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  return mesh;
}

function createLabel(text, x, y, z, scale = 1) {
  const canvasLabel = document.createElement("canvas");
  canvasLabel.width = 512;
  canvasLabel.height = 180;
  const context = canvasLabel.getContext("2d");
  context.fillStyle = "rgba(255,255,255,0.95)";
  context.fillRect(0, 0, canvasLabel.width, canvasLabel.height);
  context.fillStyle = "#111827";
  context.font = "bold 64px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvasLabel.width / 2, canvasLabel.height / 2);

  const texture = new THREE.CanvasTexture(canvasLabel);
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(3 * scale, 1 * scale), material);
  plane.position.set(x, y, z);
  return plane;
}

function resetGame() {
  player.set(0, 1.6, 7.2);
  yaw = Math.PI;
  running = false;
  escaped = false;
  hasKey = false;
  codeValid = false;
  startTime = 0;

  door.rotation.y = 0;
  keyMesh.visible = false;
  scene.getObjectByName("clueText").visible = false;

  codeInput.value = "";
  messageEl.textContent = "Clique sur Démarrer.";
  updateHud();
  updateCamera();
}

function startGame() {
  running = true;
  escaped = false;
  startTime = performance.now();
  messageEl.textContent = "Explore la pièce et clique sur les objets.";
}

function animate() {
  requestAnimationFrame(animate);

  if (running && !escaped) {
    updateMovement();
    const elapsed = (performance.now() - startTime) / 1000;
    timerEl.textContent = `${elapsed.toFixed(1)}s`;
  }

  renderer.render(scene, camera);
}

function updateMovement() {
  const speed = 0.07;
  let dx = 0;
  let dz = 0;

  if (keys["arrowleft"] || keys["a"] || keys["q"]) dx -= speed;
  if (keys["arrowright"] || keys["d"]) dx += speed;
  if (keys["arrowup"] || keys["w"] || keys["z"]) dz -= speed;
  if (keys["arrowdown"] || keys["s"]) dz += speed;

  const nextX = THREE.MathUtils.clamp(player.x + dx, -7.6, 7.6);
  const nextZ = THREE.MathUtils.clamp(player.z + dz, -7.6, 7.6);

  player.x = nextX;
  player.z = nextZ;

  updateCamera();
}

function updateCamera() {
  camera.position.set(player.x, player.y, player.z);
  camera.lookAt(player.x, 1.6, player.z - 5);
}

function handleClick(event) {
  if (!running || escaped) return;

  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  const hits = raycaster.intersectObjects(interactables.filter(obj => obj.visible !== false));
  if (hits.length === 0) return;

  const object = hits[0].object;
  const type = object.userData.type;

  if (type === "painting") {
    scene.getObjectByName("clueText").visible = true;
    messageEl.textContent = "Derrière le tableau, tu découvres un indice : CODE 428.";
  }

  if (type === "terminal") {
    messageEl.textContent = "Le terminal demande un code à 3 chiffres.";
    codeInput.focus();
  }

  if (type === "safe") {
    if (!codeValid) {
      messageEl.textContent = "Le coffre est verrouillé. Il faut d'abord valider le code.";
    } else {
      keyMesh.visible = true;
      messageEl.textContent = "Le coffre s'ouvre. Une clé apparaît sur la table.";
    }
  }

  if (type === "key") {
    hasKey = true;
    keyMesh.visible = false;
    messageEl.textContent = "Tu récupères la clé.";
    updateHud();
  }

  if (type === "door") {
    if (!hasKey || !codeValid) {
      messageEl.textContent = "La porte est fermée. Il faut la clé et le bon code.";
    } else {
      escapeRoom();
    }
  }
}

function validateCode() {
  if (codeInput.value.trim() === "428") {
    codeValid = true;
    messageEl.textContent = "Code correct. Va cliquer sur le coffre.";
  } else {
    codeValid = false;
    messageEl.textContent = "Code incorrect. Cherche un indice dans la pièce.";
  }
  updateHud();
}

function escapeRoom() {
  escaped = true;
  running = false;
  door.rotation.y = -Math.PI / 2.4;
  const elapsed = (performance.now() - startTime) / 1000;
  messageEl.textContent = `Victoire ! Tu t'es échappé en ${elapsed.toFixed(1)} secondes.`;
}

function updateHud() {
  keyStatusEl.textContent = hasKey ? "oui" : "non";
  codeStatusEl.textContent = codeValid ? "validé" : "non validé";
  if (!running) timerEl.textContent = "0.0s";
}

window.addEventListener("click", handleClick);

window.addEventListener("keydown", (event) => {
  keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

validateCodeBtn.addEventListener("click", validateCode);
codeInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") validateCode();
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", () => {
  resetGame();
  startGame();
});
