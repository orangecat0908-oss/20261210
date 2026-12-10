// ============================================================================ //
// scene.js - 高雄知名景點 × 布丁狗主題 3D 場景 (含 6 集章考題與多人連線同步)  //
// ============================================================================ //

/* global THREE, MP, SERVER_URL, keyIsDown, LEFT_ARROW, RIGHT_ARROW, UP_ARROW, DOWN_ARROW */
/* eslint-disable no-undef */

let waterMesh;
let ferrisWheelGroup;
let lightRailGroup;
let lightRailProgress = 0;
let performerGroup;
let heroDog = null;
let sceneRef = null;
const audienceList = [];
const agents = [];
const obstacles = [];

const remotePlayers = {};
let myPlayerName = '教科布丁狗';
const myCharType = 'pompom';
let myOutfit = 'classic';
let myAccessory = 'beret';
let isSetupModalOpen = true;
let hasInitializedMultiplayer = false;
let lastMoveSyncTime = 0;
let lastSyncedPos = { x: 0, y: 0.8, z: 9, ry: 0 };

const OUTFIT_PALETTE = {
  classic: { body: 0xffe066, trim: 0x5c3317, scarf: 0xff8fab },
  strawberry: { body: 0xffb3c6, trim: 0xd84315, scarf: 0xffe066 },
  mint: { body: 0x95d5b2, trim: 0x2d6a4f, scarf: 0xffb703 },
  sky: { body: 0x90e0ef, trim: 0x0077b6, scarf: 0xff758f }
};

const PLATFORM_CENTERS = [
  { x: -16, z: 9 },
  { x: 0, z: 9 },
  { x: 16, z: 9 },
  { x: -16, z: -9 },
  { x: 0, z: -9 },
  { x: 16, z: -9 }
];

const BRIDGE_CENTERS = [
  { x: -8, z: 9 },
  { x: 8, z: 9 },
  { x: -8, z: -9 },
  { x: 8, z: -9 },
  { x: -16, z: 0 },
  { x: 0, z: 0 },
  { x: 16, z: 0 }
];

const STAMP_STATIONS = [
  {
    id: 0,
    platformName: '平台 1（左前方市集區）',
    x: -14.2,
    z: 9.0,
    question: '台灣珍珠奶茶中常見的「波霸 / 粉圓」，最主要是用哪一種澱粉製成的？',
    options: ['A. 樹薯粉（地瓜粉/木薯粉）', 'B. 糯米粉', 'C. 高筋麵粉', 'D. 綠豆粉'],
    answerIndex: 0,
    solved: false,
    hollowMesh: null,
    solidMesh: null
  },
  {
    id: 1,
    platformName: '平台 2（正前方中央廣場）',
    x: 0.0,
    z: 12.2,
    question: '高雄著名的古早味飲品「木瓜牛奶」，最早是從高雄哪一個知名夜市發跡並聞名全台？',
    options: ['A. 逢甲夜市', 'B. 六合夜市', 'C. 士林夜市', 'D. 羅東夜市'],
    answerIndex: 1,
    solved: false,
    hollowMesh: null,
    solidMesh: null
  },
  {
    id: 2,
    platformName: '平台 3（右前方布丁咖啡區）',
    x: 14.5,
    z: 9.2,
    question: '吃台灣傳統小吃「臭豆腐」時，最經典、最常見的靈魂配菜是什麼？',
    options: ['A. 韓式辣白菜', 'B. 泰式青木瓜絲', 'C. 台式酸甜泡菜', 'D. 日式醃蘿蔔'],
    answerIndex: 2,
    solved: false,
    hollowMesh: null,
    solidMesh: null
  },
  {
    id: 3,
    platformName: '平台 4（左後方童話木屋區）',
    x: -14.5,
    z: -8.5,
    question: '台灣知名伴手禮「鳳梨酥」的傳統內餡，早期為了讓口感更香甜不膩，常會加入哪種瓜類一起熬煮？',
    options: ['A. 苦瓜', 'B. 西瓜', 'C. 南瓜', 'D. 冬瓜'],
    answerIndex: 3,
    solved: false,
    hollowMesh: null,
    solidMesh: null
  },
  {
    id: 4,
    platformName: '平台 5（正後方雙子屋廣場）',
    x: 1.5,
    z: -9.0,
    question: '台灣端午節「南部粽」與「北部粽」最大的料理方式差異為何？',
    options: ['A. 南部粽是生米水煮，北部粽是熟米蒸煮', 'B. 南部粽用油炸，北部粽用炭烤', 'C. 南部粽不包餡，北部粽只包紅豆', 'D. 南部粽用荷葉包，北部粽用香蕉葉包'],
    answerIndex: 0,
    solved: false,
    hollowMesh: null,
    solidMesh: null
  },
  {
    id: 5,
    platformName: '平台 6（右後方摩天輪廣場）',
    x: 14.5,
    z: -9.0,
    question: '台灣經典小吃「蚵仔煎」為了讓外皮呈現透明Ｑ彈的口感，淋上的粉漿主要會加入哪種粉？',
    options: ['A. 玉米粉與蘇打粉', 'B. 太白粉與地瓜粉', 'C. 在來米粉與黃豆粉', 'D. 葛鬱金粉與可可粉'],
    answerIndex: 1,
    solved: false,
    hollowMesh: null,
    solidMesh: null
  }
];

let activeQuizStation = null;
let isQuizModalOpen = false;
let lastTriggeredStationId = -1;
let hasShownAllComplete = false;

function initCharacterSetupUI() {
  const outfitContainer = document.getElementById('outfitOptions');
  if (outfitContainer) {
    outfitContainer.querySelectorAll('.setup-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        outfitContainer.querySelectorAll('.setup-chip').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        const val = btn.getAttribute('data-outfit');
        if (val) myOutfit = val;
        refreshHeroVisual();
      });
    });
  }

  const accContainer = document.getElementById('accessoryOptions');
  if (accContainer) {
    accContainer.querySelectorAll('.setup-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        accContainer.querySelectorAll('.setup-chip').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        const val = btn.getAttribute('data-accessory');
        if (val) myAccessory = val;
        refreshHeroVisual();
      });
    });
  }
}

function refreshHeroVisual() {
  if (!heroDog || !heroDog.mesh) return;
  const currentPos = heroDog.mesh.position.clone();
  const currentRotY = heroDog.mesh.rotation.y;

  if (sceneRef) {
    sceneRef.remove(heroDog.mesh);
  }

  const heroGroup = new THREE.Group();
  const dogMesh = createSanrioCharacter(myCharType, myOutfit, myAccessory);
  const heroScale = 1.42;
  dogMesh.scale.set(heroScale, heroScale, heroScale);
  heroGroup.add(dogMesh);

  const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd000, side: THREE.DoubleSide, transparent: true, opacity: 0.75 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.04;
  heroGroup.add(ring);

  heroGroup.position.copy(currentPos);
  heroGroup.rotation.y = currentRotY;
  if (sceneRef) {
    sceneRef.add(heroGroup);
  }

  heroDog.mesh = heroGroup;
  heroDog.scale = heroScale;

  const mainTag = document.getElementById('nameTag');
  if (mainTag) mainTag.textContent = myPlayerName;
}

function confirmCharacterSetup() {
  const nameInput = document.getElementById('playerNameInput');
  if (nameInput && nameInput instanceof HTMLInputElement) {
    const typed = nameInput.value.trim();
    if (typed) {
      myPlayerName = typed;
    } else {
      const suffix = Math.floor(100 + Math.random() * 900);
      myPlayerName = `教科布丁狗#${suffix}`;
    }
  }

  refreshHeroVisual();

  const modal = document.getElementById('charSetupModal');
  if (modal) {
    modal.style.display = 'none';
  }
  isSetupModalOpen = false;

  if (sceneRef && !hasInitializedMultiplayer) {
    hasInitializedMultiplayer = true;
    initMultiplayer(sceneRef);
  } else {
    try {
      const mp = /** @type {any} */ (globalThis).MP;
      if (mp && typeof mp.move === 'function' && heroDog) {
        mp.move({
          x: Number(heroDog.mesh.position.x.toFixed(3)),
          y: Number(heroDog.mesh.position.y.toFixed(3)),
          z: Number(heroDog.mesh.position.z.toFixed(3)),
          ry: Number(heroDog.mesh.rotation.y.toFixed(3)),
          name: myPlayerName,
          outfit: myOutfit,
          accessory: myAccessory
        });
      }
    } catch (err) {
      // 忽略單次同步例外
    }
  }
}

function appendChatLine(sender, text, isSystem = false) {
  const box = document.getElementById('chatMessages');
  if (!box) return;
  const line = document.createElement('div');
  line.className = 'chat-line' + (isSystem ? ' chat-sys' : '');
  line.textContent = isSystem ? `📢 ${text}` : `${sender}：${text}`;
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}

function sendChatMessage(event) {
  if (event) event.preventDefault();
  const input = document.getElementById('chatInput');
  if (!input || !(input instanceof HTMLInputElement)) return;
  const msg = input.value.trim();
  if (!msg) return;

  try {
    const mp = /** @type {any} */ (globalThis).MP;
    if (mp && typeof mp.chat === 'function') {
      mp.chat(msg);
    }
  } catch (err) {
    console.warn('發送聊天訊息失敗:', err);
  }
  appendChatLine(myPlayerName, msg, false);
  input.value = '';
  input.blur();
}

function buildRemotePlayerGroup(p) {
  const group = new THREE.Group();
  const charMesh = createSanrioCharacter(
    p.charType || 'pompom',
    p.outfit || 'classic',
    p.accessory || 'beret'
  );
  charMesh.scale.set(1.3, 1.3, 1.3);
  group.add(charMesh);

  const ringGeo = new THREE.RingGeometry(0.5, 0.66, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x4cc9f0,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.04;
  group.add(ring);
  return group;
}

function initMultiplayer(targetScene) {
  try {
    const mp = /** @type {any} */ (globalThis).MP;
    const serverUrl = typeof SERVER_URL !== 'undefined' ? SERVER_URL : 'https://cfchen58.synology.me:3443';

    const mainTag = document.getElementById('nameTag');
    if (mainTag) mainTag.textContent = myPlayerName;

    if (!mp || typeof mp.connect !== 'function') {
      console.warn('找不到 MP 模組，請確認 mp.js 是否正常載入');
      const statusEl = document.getElementById('mpStatus');
      if (statusEl) statusEl.textContent = '離線單機模式';
      return;
    }

    mp.connect(serverUrl, {
      name: myPlayerName,
      charType: myCharType,
      outfit: myOutfit,
      accessory: myAccessory,
      x: 0,
      y: 0.8,
      z: 9,
      ry: 0,
      progress: 0
    });

    const statusEl = document.getElementById('mpStatus');
    if (statusEl) statusEl.textContent = '已連線 (1人)';
    appendChatLine('', `已連線至全班共用伺服器！你是「${myPlayerName}」`, true);

    if (typeof mp.on === 'function') {
      mp.on('players', (playersData) => {
        const list = Array.isArray(playersData) ? playersData : Object.values(playersData || {});
        const activeIds = new Set();

        if (statusEl) {
          statusEl.textContent = `已連線 (${Math.max(1, list.length)}人)`;
        }

        list.forEach((p) => {
          if (!p) return;
          const pid = p.id || p.socketId || p.name;
          if (!pid) return;
          if ((mp.id && pid === mp.id) || p.name === myPlayerName) return;

          activeIds.add(pid);

          const nextOutfit = p.outfit || 'classic';
          const nextAccessory = p.accessory || 'beret';

          if (!remotePlayers[pid]) {
            const group = buildRemotePlayerGroup(p);
            const initX = typeof p.x === 'number' ? p.x : 0;
            const initY = typeof p.y === 'number' ? p.y : 0.8;
            const initZ = typeof p.z === 'number' ? p.z : 9;
            group.position.set(initX, initY, initZ);
            targetScene.add(group);

            const tagEl = document.createElement('div');
            tagEl.className = 'remote-name-tag';
            const container = document.getElementById('remoteTagsContainer');
            if (container) container.appendChild(tagEl);

            remotePlayers[pid] = {
              id: pid,
              name: p.name || '樂園旅人',
              outfit: nextOutfit,
              accessory: nextAccessory,
              mesh: group,
              targetPos: new THREE.Vector3(initX, initY, initZ),
              targetRy: typeof p.ry === 'number' ? p.ry : 0,
              progress: p.progress || 0,
              tagEl: tagEl
            };
          }

          const rp = remotePlayers[pid];
          if (p.name) rp.name = p.name;
          if (rp.outfit !== nextOutfit || rp.accessory !== nextAccessory) {
            rp.outfit = nextOutfit;
            rp.accessory = nextAccessory;
            const oldPos = rp.mesh.position.clone();
            const oldRotY = rp.mesh.rotation.y;
            targetScene.remove(rp.mesh);
            rp.mesh = buildRemotePlayerGroup(p);
            rp.mesh.position.copy(oldPos);
            rp.mesh.rotation.y = oldRotY;
            targetScene.add(rp.mesh);
          }

          if (typeof p.x === 'number') rp.targetPos.x = p.x;
          if (typeof p.y === 'number') rp.targetPos.y = p.y;
          if (typeof p.z === 'number') rp.targetPos.z = p.z;
          if (typeof p.ry === 'number') rp.targetRy = p.ry;
          if (typeof p.progress === 'number') rp.progress = p.progress;
          if (rp.tagEl) {
            rp.tagEl.textContent = `${rp.name} ⭐${rp.progress}/6`;
          }
        });

        Object.keys(remotePlayers).forEach((pid) => {
          if (!activeIds.has(pid)) {
            const rp = remotePlayers[pid];
            if (rp.mesh) targetScene.remove(rp.mesh);
            if (rp.tagEl && rp.tagEl.parentNode) rp.tagEl.parentNode.removeChild(rp.tagEl);
            delete remotePlayers[pid];
          }
        });
      });

      mp.on('chat', (data) => {
        if (!data) return;
        const sender = data.name || data.sender || '同學';
        const msg = typeof data === 'string' ? data : (data.message || data.text || data.msg || '');
        if (msg && sender !== myPlayerName) {
          appendChatLine(sender, msg, false);
        }
      });
    }

    if (typeof mp.onMessage === 'function') {
      mp.onMessage((data) => {
        if (!data) return;
        if (data.type === 'chat' && data.name !== myPlayerName) {
          appendChatLine(data.name || '同學', data.text || '', false);
        } else if (data.type === 'stamp_complete') {
          appendChatLine('', `${data.name || '有同學'} 已集滿 6 個台灣美食印章！🎉`, true);
        } else if (data.type === 'stamp_solved') {
          appendChatLine('', `${data.name || '有同學'} 完成了「${data.platformName}」集章 (${data.progress}/6)！`, true);
        }
      });
    }
  } catch (err) {
    console.warn('多人連線初始化發生例外:', err);
  }
}

function updateRemotePlayers(camera) {
  const keys = Object.keys(remotePlayers);
  for (const pid of keys) {
    const rp = remotePlayers[pid];
    if (!rp || !rp.mesh) continue;

    rp.mesh.position.lerp(rp.targetPos, 0.22);
    rp.mesh.rotation.y += (rp.targetRy - rp.mesh.rotation.y) * 0.22;

    if (rp.tagEl && camera) {
      const headTopWorld = new THREE.Vector3(
        rp.mesh.position.x,
        rp.mesh.position.y + 2.15 * 1.3,
        rp.mesh.position.z
      );
      headTopWorld.project(camera);

      if (headTopWorld.z > 1) {
        rp.tagEl.style.display = 'none';
      } else {
        const screenX = (headTopWorld.x * 0.5 + 0.5) * window.innerWidth;
        const screenY = (-headTopWorld.y * 0.5 + 0.5) * window.innerHeight;
        rp.tagEl.style.display = 'block';
        rp.tagEl.style.left = `${screenX}px`;
        rp.tagEl.style.top = `${screenY}px`;
      }
    }
  }
}

function createStampCheckpoints(scene) {
  const hollowGeo = new THREE.RingGeometry(0.75, 1.05, 32);
  hollowGeo.rotateX(-Math.PI / 2);
  const hollowMat = new THREE.MeshBasicMaterial({
    color: 0xff7b00,
    side: THREE.DoubleSide
  });

  const solidGeo = new THREE.CircleGeometry(1.05, 32);
  solidGeo.rotateX(-Math.PI / 2);
  const solidMat = new THREE.MeshBasicMaterial({
    color: 0xff6d00,
    side: THREE.DoubleSide
  });

  for (const station of STAMP_STATIONS) {
    const hollowMesh = new THREE.Mesh(hollowGeo, hollowMat);
    hollowMesh.position.set(station.x, 0.83, station.z);
    hollowMesh.visible = true;
    scene.add(hollowMesh);

    const solidMesh = new THREE.Mesh(solidGeo, solidMat);
    solidMesh.position.set(station.x, 0.835, station.z);
    solidMesh.visible = false;
    scene.add(solidMesh);

    station.hollowMesh = hollowMesh;
    station.solidMesh = solidMesh;
  }
}

function openQuizModal(station) {
  activeQuizStation = station;
  isQuizModalOpen = true;

  const modal = document.getElementById('quizModal');
  const stationTag = document.getElementById('quizStationTag');
  const questionEl = document.getElementById('quizQuestion');
  const optionsEl = document.getElementById('quizOptions');
  const wrongCrossEl = document.getElementById('wrongCross');

  if (stationTag) stationTag.textContent = `集章點 ${station.id + 1} / 6・${station.platformName}`;
  if (questionEl) questionEl.textContent = station.question;
  if (wrongCrossEl) wrongCrossEl.style.display = 'none';
  if (optionsEl) optionsEl.innerHTML = '';

  station.options.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = optText;
    btn.onclick = () => handleQuizAnswer(idx);
    if (optionsEl) optionsEl.appendChild(btn);
  });

  if (modal) modal.style.display = 'flex';
}

function closeQuizModal() {
  const modal = document.getElementById('quizModal');
  if (modal) modal.style.display = 'none';
  if (activeQuizStation) {
    lastTriggeredStationId = activeQuizStation.id;
  }
  activeQuizStation = null;
  isQuizModalOpen = false;
}

function closeCompleteModal() {
  const modal = document.getElementById('completeModal');
  if (modal) modal.style.display = 'none';
}

function handleQuizAnswer(selectedIndex) {
  if (!activeQuizStation) return;

  const wrongCrossEl = document.getElementById('wrongCross');

  if (selectedIndex === activeQuizStation.answerIndex) {
    const solvedStation = activeQuizStation;
    solvedStation.solved = true;
    if (wrongCrossEl) wrongCrossEl.style.display = 'none';

    if (solvedStation.hollowMesh) solvedStation.hollowMesh.visible = false;
    if (solvedStation.solidMesh) solvedStation.solidMesh.visible = true;

    const badgeEl = document.getElementById(`badge-${solvedStation.id}`);
    if (badgeEl) {
      badgeEl.classList.add('done');
      badgeEl.textContent = `平台${solvedStation.id + 1} ✔`;
    }

    const solvedCount = STAMP_STATIONS.filter((s) => s.solved).length;
    const countEl = document.getElementById('progressCount');
    if (countEl) countEl.textContent = `${solvedCount} / 6`;

    try {
      const mp = /** @type {any} */ (globalThis).MP;
      if (mp) {
        if (typeof mp.progress === 'function') {
          mp.progress(solvedCount);
        }
        if (typeof mp.send === 'function') {
          mp.send({
            type: 'stamp_solved',
            name: myPlayerName,
            platformName: solvedStation.platformName,
            progress: solvedCount
          });
        }
      }
    } catch (err) {
      console.warn('同步集章進度失敗:', err);
    }

    closeQuizModal();

    if (solvedCount === STAMP_STATIONS.length && !hasShownAllComplete) {
      hasShownAllComplete = true;
      const completeModal = document.getElementById('completeModal');
      if (completeModal) completeModal.style.display = 'flex';

      appendChatLine('', '恭喜你集滿全部 6 個台灣美食印章！🎉', true);
      try {
        const mp = /** @type {any} */ (globalThis).MP;
        if (mp && typeof mp.send === 'function') {
          mp.send({
            type: 'stamp_complete',
            name: myPlayerName
          });
        }
      } catch (err) {
        console.warn('廣播全對完成失敗:', err);
      }
    }
  } else {
    if (wrongCrossEl) wrongCrossEl.style.display = 'flex';
  }
}

function checkHeroStampTrigger() {
  if (!heroDog || isQuizModalOpen || isSetupModalOpen) return;

  let insideAnyStation = false;

  for (const station of STAMP_STATIONS) {
    const dist = Math.hypot(heroDog.mesh.position.x - station.x, heroDog.mesh.position.z - station.z);
    if (dist <= 1.25) {
      insideAnyStation = true;
      if (!station.solved && lastTriggeredStationId !== station.id) {
        openQuizModal(station);
      }
    }
  }

  if (!insideAnyStation) {
    lastTriggeredStationId = -1;
  }
}

function isOnWalkableSurface(x, z, margin = 0.6) {
  for (const p of PLATFORM_CENTERS) {
    const half = 6 - margin;
    if (Math.abs(x - p.x) <= half && Math.abs(z - p.z) <= half) {
      return true;
    }
  }

  for (const b of BRIDGE_CENTERS) {
    const isHorizontal = Math.abs(b.z) === 9;
    if (isHorizontal) {
      if (Math.abs(x - b.x) <= 3.6 && Math.abs(z - b.z) <= 1.35 - margin * 0.4) {
        return true;
      }
    } else {
      if (Math.abs(x - b.x) <= 1.35 - margin * 0.4 && Math.abs(z - b.z) <= 3.6) {
        return true;
      }
    }
  }

  return false;
}

function applyAvoidanceAndBounds(pos, radius, dirX, dirZ, selfIndex = -1, pushScale = 1.0) {
  let avoidX = 0;
  let avoidZ = 0;

  for (let j = 0; j < agents.length; j++) {
    if (j === selfIndex) continue;
    const other = agents[j];
    const sepX = pos.x - other.mesh.position.x;
    const sepZ = pos.z - other.mesh.position.z;
    const sepDist = Math.hypot(sepX, sepZ);
    const minSafeDist = radius + other.radius + 0.28;

    if (sepDist < minSafeDist && sepDist > 0.001) {
      const strength = ((minSafeDist - sepDist) / minSafeDist) * 0.095 * pushScale;
      const rightX = -dirZ;
      const rightZ = dirX;
      avoidX += (sepX / sepDist) * strength + rightX * strength * 0.6;
      avoidZ += (sepZ / sepDist) * strength + rightZ * strength * 0.6;
    }
  }

  for (const obs of obstacles) {
    const obsX = pos.x - obs.x;
    const obsZ = pos.z - obs.z;
    const obsDist = Math.hypot(obsX, obsZ);
    const safeObsDist = obs.r + radius + 0.18;

    if (obsDist < safeObsDist && obsDist > 0.001) {
      const wallPush = ((safeObsDist - obsDist) / safeObsDist) * 0.14 * pushScale;
      avoidX += (obsX / obsDist) * wallPush;
      avoidZ += (obsZ / obsDist) * wallPush;
    }
  }

  return { x: avoidX, z: avoidZ };
}

function createHazardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#FFD700';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#3B2818';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 112, 128);
    ctx.lineTo(i - 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 1);
  return texture;
}

function createSunsetSky(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#2b3266');
    grad.addColorStop(0.35, '#8a4f7d');
    grad.addColorStop(0.65, '#ff7b54');
    grad.addColorStop(0.85, '#ffd56b');
    grad.addColorStop(1.0, '#ffe89e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 512);
  }
  const skyTex = new THREE.CanvasTexture(canvas);
  const skyGeo = new THREE.SphereGeometry(220, 32, 32);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  const sunGeo = new THREE.SphereGeometry(14, 24, 24);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffdd55 });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.set(-90, 38, -90);
  scene.add(sunMesh);
}

function createWater(scene) {
  const waterGeo = new THREE.PlaneGeometry(400, 400, 48, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x7ec8e3,
    roughness: 0.25,
    metalness: 0.1,
    flatShading: true
  });
  waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.6;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);
}

function createPlatform(scene, x, z, size) {
  const height = 1.6;
  const hazardTex = createHazardTexture();
  const topMat = new THREE.MeshStandardMaterial({ color: 0xfff5d6, roughness: 0.8 });
  const sideMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.6 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21 });
  const materials = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
  const geo = new THREE.BoxGeometry(size, height, size);
  const mesh = new THREE.Mesh(geo, materials);
  mesh.position.set(x, 0, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function createBridge(scene, x1, z1, x2, z2, width) {
  const bridgeGroup = new THREE.Group();
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);

  const deckGeo = new THREE.BoxGeometry(width, 0.4, length);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.7 });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  bridgeGroup.add(deck);

  const railMat = new THREE.MeshStandardMaterial({ color: 0xffd000, roughness: 0.4 });
  const postCount = Math.floor(length / 1.5);
  for (const side of [-1, 1]) {
    const railX = side * (width / 2 - 0.15);
    const topBarGeo = new THREE.BoxGeometry(0.15, 0.15, length);
    const topBar = new THREE.Mesh(topBarGeo, railMat);
    topBar.position.set(railX, 0.9, 0);
    topBar.castShadow = true;
    bridgeGroup.add(topBar);

    for (let i = 0; i <= postCount; i++) {
      const postZ = -length / 2 + (length / postCount) * i;
      const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8);
      const post = new THREE.Mesh(postGeo, railMat);
      post.position.set(railX, 0.45, postZ);
      post.castShadow = true;
      bridgeGroup.add(post);
    }
  }

  bridgeGroup.position.set((x1 + x2) / 2, 0.65, (z1 + z2) / 2);
  bridgeGroup.rotation.y = angle;
  scene.add(bridgeGroup);
}

function createPompomFaceBadge(scale = 1.0) {
  const badge = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.5 });
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.4 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.5 });

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), yellowMat);
  face.scale.set(1.2, 0.95, 0.35);
  badge.add(face);

  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 16), brownMat);
  hat.position.set(0, 0.44, 0.05);
  badge.add(hat);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), yellowMat);
    ear.scale.set(0.65, 1.8, 0.35);
    ear.position.set(side * 0.54, 0.05, 0.02);
    ear.rotation.z = side * 0.35;
    badge.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), brownMat);
    eye.position.set(side * 0.18, 0.05, 0.16);
    badge.add(eye);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), pinkMat);
    cheek.scale.set(1.2, 0.7, 0.3);
    cheek.position.set(side * 0.28, -0.05, 0.15);
    badge.add(cheek);
  }

  badge.scale.set(scale, scale, scale);
  return badge;
}

function createPompomHouse(scene, x, z, rotationY, styleType = 'cake', scale = 1.0) {
  const houseGroup = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.5 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, roughness: 0.6 });
  const caramelMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.45 });
  const lightBrownMat = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.6 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff758f, roughness: 0.5 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffb703, emissiveIntensity: 0.75 });

  let collisionRadius = 2.3;

  if (styleType === 'cake') {
    const baseLayer = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, 1.5, 24), yellowMat);
    baseLayer.position.y = 0.75;
    baseLayer.castShadow = true;
    baseLayer.receiveShadow = true;
    houseGroup.add(baseLayer);

    const creamTrim = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.14, 10, 28), creamMat);
    creamTrim.rotation.x = Math.PI / 2;
    creamTrim.position.y = 1.5;
    houseGroup.add(creamTrim);

    const topLayer = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.15, 24), creamMat);
    topLayer.position.y = 2.08;
    topLayer.castShadow = true;
    houseGroup.add(topLayer);

    const beretRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.55, 0.42, 24), caramelMat);
    beretRoof.position.y = 2.82;
    beretRoof.castShadow = true;
    houseGroup.add(beretRoof);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.4, 10), caramelMat);
    stem.position.y = 3.15;
    houseGroup.add(stem);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 14), yellowMat);
      ear.scale.set(0.65, 2.1, 0.55);
      ear.position.set(side * 1.55, 1.95, 0.1);
      ear.rotation.z = side * 0.28;
      ear.castShadow = true;
      houseGroup.add(ear);
    }

    const badge = createPompomFaceBadge(0.95);
    badge.position.set(0, 2.05, 1.45);
    houseGroup.add(badge);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.2, 0.2), pinkMat);
    door.position.set(0, 0.6, 1.92);
    houseGroup.add(door);

    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), winMat);
      win.rotation.x = Math.PI / 2;
      win.position.set(side * 1.15, 0.85, 1.55);
      win.rotation.y = side * 0.6;
      houseGroup.add(win);
    }

    const greeter = createSanrioCharacter('pompom');
    greeter.position.set(1.15, 0, 2.25);
    greeter.rotation.y = -0.35;
    houseGroup.add(greeter);
    collisionRadius = 2.6;
  } else if (styleType === 'pudding') {
    const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.35, 2.1, 24), yellowMat);
    cupBody.position.y = 1.05;
    cupBody.castShadow = true;
    cupBody.receiveShadow = true;
    houseGroup.add(cupBody);

    const caramelTop = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.68, 0.45, 24), caramelMat);
    caramelTop.position.y = 2.25;
    caramelTop.castShadow = true;
    houseGroup.add(caramelTop);

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), caramelMat);
      drip.scale.set(0.8, 1.5, 0.8);
      drip.position.set(Math.cos(angle) * 1.68, 1.98, Math.sin(angle) * 1.68);
      houseGroup.add(drip);
    }

    const creamDollop = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.75, 16), creamMat);
    creamDollop.position.y = 2.8;
    creamDollop.castShadow = true;
    houseGroup.add(creamDollop);

    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), pinkMat);
    cherry.position.y = 3.22;
    houseGroup.add(cherry);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.95), pinkMat);
    awning.position.set(0, 1.45, 1.65);
    awning.rotation.x = 0.25;
    houseGroup.add(awning);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.18), lightBrownMat);
    door.position.set(-0.35, 0.58, 1.42);
    houseGroup.add(door);

    const cafeWin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.18), winMat);
    cafeWin.position.set(0.48, 0.82, 1.42);
    houseGroup.add(cafeWin);

    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 14), creamMat);
    table.position.set(1.55, 0.55, 1.65);
    houseGroup.add(table);
    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), caramelMat);
    tableLeg.position.set(1.55, 0.27, 1.65);
    houseGroup.add(tableLeg);
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.45, 14), yellowMat);
    umbrella.position.set(1.55, 1.65, 1.65);
    houseGroup.add(umbrella);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 8), caramelMat);
    pole.position.set(1.55, 0.82, 1.65);
    houseGroup.add(pole);

    const guest = createSanrioCharacter('cinnamoroll');
    guest.position.set(1.05, 0, 1.85);
    guest.rotation.y = 1.2;
    houseGroup.add(guest);
    collisionRadius = 2.55;
  } else if (styleType === 'cottage') {
    const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.85, 2.4), creamMat);
    cabinBody.position.y = 0.925;
    cabinBody.castShadow = true;
    cabinBody.receiveShadow = true;
    houseGroup.add(cabinBody);

    const roofGeo = new THREE.ConeGeometry(2.35, 1.35, 4);
    const roof = new THREE.Mesh(roofGeo, caramelMat);
    roof.position.y = 2.52;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.15, 1.0, 1.0);
    roof.castShadow = true;
    houseGroup.add(roof);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), yellowMat);
      ear.scale.set(0.6, 2.0, 0.55);
      ear.position.set(side * 1.62, 1.75, 0.15);
      ear.rotation.z = side * 0.25;
      ear.castShadow = true;
      houseGroup.add(ear);
    }

    const badge = createPompomFaceBadge(0.75);
    badge.position.set(0, 2.18, 1.28);
    houseGroup.add(badge);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.42), pinkMat);
    chimney.position.set(0.85, 2.75, -0.45);
    chimney.castShadow = true;
    houseGroup.add(chimney);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.18, 0.16), lightBrownMat);
    door.position.set(0, 0.59, 1.22);
    houseGroup.add(door);

    for (const side of [-1, 1]) {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.45), lightBrownMat);
      planter.position.set(side * 0.95, 0.14, 1.45);
      houseGroup.add(planter);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), side === -1 ? pinkMat : yellowMat);
      flower.position.set(side * 0.95, 0.35, 1.45);
      houseGroup.add(flower);
    }

    const gardener = createSanrioCharacter('melody');
    gardener.position.set(-1.35, 0, 1.65);
    gardener.rotation.y = 0.6;
    houseGroup.add(gardener);
    collisionRadius = 2.45;
  } else if (styleType === 'dome') {
    const lowerTower = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 1.8, 20), yellowMat);
    lowerTower.position.y = 0.9;
    lowerTower.castShadow = true;
    lowerTower.receiveShadow = true;
    houseGroup.add(lowerTower);

    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.75, 0.22, 24), creamMat);
    balcony.position.y = 1.85;
    balcony.castShadow = true;
    houseGroup.add(balcony);

    const upperTower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 1.35, 20), creamMat);
    upperTower.position.y = 2.55;
    upperTower.castShadow = true;
    houseGroup.add(upperTower);

    const domeRoof = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2), caramelMat);
    domeRoof.position.y = 3.2;
    domeRoof.castShadow = true;
    houseGroup.add(domeRoof);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 10), yellowMat);
    spire.position.y = 4.65;
    houseGroup.add(spire);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), yellowMat);
      ear.scale.set(0.65, 2.0, 0.55);
      ear.position.set(side * 1.32, 3.1, 0);
      ear.rotation.z = side * 0.3;
      houseGroup.add(ear);
    }

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.18), caramelMat);
    door.position.set(0, 0.58, 1.55);
    houseGroup.add(door);

    const watcher = createSanrioCharacter('kitty');
    watcher.position.set(0, 1.96, 1.48);
    watcher.scale.set(0.85, 0.85, 0.85);
    houseGroup.add(watcher);
    collisionRadius = 2.3;
  } else {
    const leftHouse = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 1.85, 18), yellowMat);
    leftHouse.position.set(-0.95, 0.925, 0);
    leftHouse.castShadow = true;
    leftHouse.receiveShadow = true;
    houseGroup.add(leftHouse);

    const leftRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.38, 0.38, 18), caramelMat);
    leftRoof.position.set(-0.95, 2.02, 0);
    leftRoof.castShadow = true;
    houseGroup.add(leftRoof);

    const leftStem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.28, 8), caramelMat);
    leftStem.position.set(-0.95, 2.3, 0);
    houseGroup.add(leftStem);

    const rightHouse = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 1.45, 18), creamMat);
    rightHouse.position.set(1.05, 0.725, 0.15);
    rightHouse.castShadow = true;
    rightHouse.receiveShadow = true;
    houseGroup.add(rightHouse);

    const rightRoof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.85, 18), pinkMat);
    rightRoof.position.set(1.05, 1.85, 0.15);
    rightRoof.castShadow = true;
    houseGroup.add(rightRoof);

    const bridgeHall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 1.1), pinkMat);
    bridgeHall.position.set(0.05, 0.58, 0.05);
    bridgeHall.castShadow = true;
    houseGroup.add(bridgeHall);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.95, 0.16), caramelMat);
    door.position.set(0.05, 0.48, 0.62);
    houseGroup.add(door);

    const badge = createPompomFaceBadge(0.7);
    badge.position.set(-0.95, 1.15, 1.32);
    houseGroup.add(badge);
    collisionRadius = 2.55;
  }

  houseGroup.scale.set(scale, scale, scale);
  houseGroup.position.set(x, 0.8, z);
  houseGroup.rotation.y = rotationY;
  scene.add(houseGroup);
  obstacles.push({ x, z, r: collisionRadius * scale });
}

function createPolygonTree(scene, x, z, isGolden) {
  const treeGroup = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 1.8, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.9 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.9;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeGroup.add(trunk);

  const colors = isGolden ? [0xffd700, 0xffb700, 0xffe45e] : [0x4caf50, 0x66bb6a, 0x2e7d32];
  const leafMats = colors.map((c) => new THREE.MeshStandardMaterial({
    color: c,
    roughness: isGolden ? 0.3 : 0.7,
    metalness: isGolden ? 0.4 : 0.0,
    flatShading: true
  }));

  const sphere1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), leafMats[0]);
  sphere1.position.set(0, 2.2, 0);
  sphere1.castShadow = true;
  sphere1.receiveShadow = true;
  treeGroup.add(sphere1);

  const sphere2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), leafMats[1]);
  sphere2.position.set(0.65, 2.6, 0.35);
  sphere2.castShadow = true;
  sphere2.receiveShadow = true;
  treeGroup.add(sphere2);

  const sphere3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 0), leafMats[2]);
  sphere3.position.set(-0.55, 2.85, -0.3);
  sphere3.castShadow = true;
  sphere3.receiveShadow = true;
  treeGroup.add(sphere3);

  treeGroup.position.set(x, 0.8, z);
  scene.add(treeGroup);
  obstacles.push({ x, z, r: 0.75 });
}

function createBench(scene, x, z, rotationY, sitterType = null) {
  const benchGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xe69d45, roughness: 0.7 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.5 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.65), woodMat);
  seat.position.y = 0.45;
  seat.castShadow = true;
  seat.receiveShadow = true;
  benchGroup.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.1), woodMat);
  back.position.set(0, 0.75, -0.28);
  back.rotation.x = -0.15;
  back.castShadow = true;
  benchGroup.add(back);

  for (const lx of [-0.7, 0.7]) {
    for (const lz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), legMat);
      leg.position.set(lx, 0.225, lz);
      leg.castShadow = true;
      benchGroup.add(leg);
    }
  }

  if (sitterType) {
    const sitter = createSanrioCharacter(sitterType);
    sitter.position.set(0.25, 0.36, 0.05);
    sitter.scale.set(0.9, 0.9, 0.9);
    benchGroup.add(sitter);
  }

  benchGroup.position.set(x, 0.8, z);
  benchGroup.rotation.y = rotationY;
  scene.add(benchGroup);
  obstacles.push({ x, z, r: 1.0 });
}

function createStreetLamp(scene, x, z) {
  const lampGroup = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.5 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffb703, emissiveIntensity: 0.8 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.3, 12), poleMat);
  base.position.y = 0.15;
  base.castShadow = true;
  lampGroup.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 12), poleMat);
  pole.position.y = 1.5;
  pole.castShadow = true;
  lampGroup.add(pole);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), bulbMat);
  bulb.position.y = 3.0;
  lampGroup.add(bulb);

  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 16), poleMat);
  hat.position.y = 3.3;
  lampGroup.add(hat);

  lampGroup.position.set(x, 0.8, z);
  scene.add(lampGroup);
  obstacles.push({ x, z, r: 0.5 });
}

function createSanrioCharacter(type, outfit = 'classic', accessory = 'beret') {
  const charGroup = new THREE.Group();
  const palette = OUTFIT_PALETTE[outfit] || OUTFIT_PALETTE.classic;

  let bodyColor = palette.body;
  if (type === 'cinnamoroll' || type === 'kitty' || type === 'kuromi') {
    bodyColor = (type === 'pompom' || outfit !== 'classic') ? palette.body : 0xffffff;
  }
  if (type === 'melody' && outfit === 'classic') bodyColor = 0xffb3c6;
  if (type === 'keroppi' && outfit === 'classic') bodyColor = 0x7ae582;
  if (type === 'badtz' && outfit === 'classic') bodyColor = 0x2b2d42;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.45 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: palette.scarf, roughness: 0.5 });
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.5 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff6b8b, roughness: 0.5 });
  const purpleMat = new THREE.MeshStandardMaterial({ color: 0x3c1642, roughness: 0.5 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffbe0b, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), bodyMat);
  body.scale.set(1, 1.05, 0.95);
  body.position.y = 0.45;
  body.castShadow = true;
  charGroup.add(body);

  // 衣服領巾/裝飾帶
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 20), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.72;
  charGroup.add(collar);

  const headMat = (type === 'kuromi') ? purpleMat : bodyMat;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), headMat);
  head.scale.set(1.12, 0.95, 1.0);
  head.position.y = 0.98;
  head.castShadow = true;
  charGroup.add(head);

  if (type === 'keroppi') {
    for (const side of [-1, 1]) {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), whiteMat);
      eyeWhite.position.set(side * 0.15, 1.28, 0.18);
      charGroup.add(eyeWhite);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), brownMat);
      pupil.position.set(side * 0.15, 1.28, 0.27);
      charGroup.add(pupil);
    }
  } else {
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), brownMat);
      eye.position.set(side * 0.13, 1.0, 0.34);
      charGroup.add(eye);
    }
  }

  if (type === 'pompom') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), bodyMat);
      ear.scale.set(0.7, 1.7, 0.6);
      ear.position.set(side * 0.38, 0.95, 0);
      ear.rotation.z = side * 0.35;
      ear.castShadow = true;
      charGroup.add(ear);
    }
  } else if (type === 'cinnamoroll') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), bodyMat);
      ear.scale.set(1.8, 0.65, 0.5);
      ear.position.set(side * 0.55, 0.98, -0.05);
      ear.rotation.z = side * -0.2;
      ear.castShadow = true;
      charGroup.add(ear);
    }
  } else if (type === 'melody') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 12), bodyMat);
      ear.position.set(side * 0.16, 1.45, 0);
      ear.castShadow = true;
      charGroup.add(ear);
    }
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), pinkMat);
    bow.position.set(0.22, 1.25, 0.2);
    charGroup.add(bow);
  } else if (type === 'kuromi') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 8), purpleMat);
      ear.position.set(side * 0.24, 1.42, 0);
      ear.rotation.z = side * -0.25;
      ear.castShadow = true;
      charGroup.add(ear);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), pinkMat);
      pom.position.set(side * 0.3, 1.63, 0);
      charGroup.add(pom);
    }
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), pinkMat);
    skull.position.set(0, 1.18, 0.32);
    charGroup.add(skull);
  } else if (type === 'badtz') {
    for (const spike of [-0.15, 0, 0.15]) {
      const hair = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 6), bodyMat);
      hair.position.set(spike, 1.38, 0);
      hair.rotation.z = -spike * 1.5;
      charGroup.add(hair);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 8), yellowMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.94, 0.38);
    charGroup.add(beak);
  } else if (type === 'kitty') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 4), bodyMat);
      ear.position.set(side * 0.24, 1.32, 0);
      ear.rotation.z = side * -0.25;
      ear.castShadow = true;
      charGroup.add(ear);
    }
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), pinkMat);
    bow.position.set(0.25, 1.25, 0.22);
    charGroup.add(bow);
  }

  // 頭頂配件：beret / bow / crown / none
  if (accessory === 'beret') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 16), trimMat);
    beret.position.set(0, 1.33, 0);
    beret.castShadow = true;
    charGroup.add(beret);
    const beretStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), trimMat);
    beretStem.position.set(0, 1.39, 0);
    charGroup.add(beretStem);
  } else if (accessory === 'bow') {
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), pinkMat);
      wing.position.set(side * 0.11, 1.34, 0.06);
      wing.rotation.z = side * -1.1;
      charGroup.add(wing);
    }
    const centerKnot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), yellowMat);
    centerKnot.position.set(0, 1.34, 0.08);
    charGroup.add(centerKnot);
  } else if (accessory === 'crown') {
    const baseCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 12), yellowMat);
    baseCrown.position.set(0, 1.34, 0.02);
    charGroup.add(baseCrown);
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 6), scarfMat);
      spike.position.set(Math.cos(ang) * 0.14, 1.44, Math.sin(ang) * 0.14 + 0.02);
      charGroup.add(spike);
    }
  }

  for (const side of [-1, 1]) {
    const footColor = (type === 'badtz') ? yellowMat : bodyMat;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), footColor);
    foot.position.set(side * 0.16, 0.12, 0.08);
    charGroup.add(foot);
  }

  return charGroup;
}

function createGreatHarborBridge(scene, x, z) {
  const bridgeGroup = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd000, roughness: 0.4 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 16), whiteMat);
  deck.position.y = 1.4;
  deck.castShadow = true;
  deck.receiveShadow = true;
  bridgeGroup.add(deck);

  const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.65, 7.5, 12), whiteMat);
  pylon.position.set(0, 4.5, 0);
  pylon.rotation.x = 0.28;
  pylon.castShadow = true;
  bridgeGroup.add(pylon);

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 16), goldMat);
  topCap.position.set(0, 8.1, 1.05);
  bridgeGroup.add(topCap);

  for (const zOffset of [-6, -4, -2, 2, 4, 6]) {
    const cableLen = Math.hypot(6.5, zOffset - 1.0);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, cableLen, 6), goldMat);
    cable.position.set(0, 4.7, (zOffset + 1.0) / 2);
    cable.rotation.x = Math.atan2(zOffset - 1.0, 6.5);
    bridgeGroup.add(cable);
  }

  bridgeGroup.position.set(x, 0, z);
  scene.add(bridgeGroup);
}

function createFerrisWheel(scene, x, z) {
  const baseGroup = new THREE.Group();
  const supportMat = new THREE.MeshStandardMaterial({ color: 0xfff0b3, roughness: 0.4 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.3 });
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.5 });

  for (const side of [-1, 1]) {
    for (const tilt of [-0.35, 0.35]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 9.5, 10), supportMat);
      leg.position.set(tilt * 2.5, 4.5, side * 1.4);
      leg.rotation.z = -tilt;
      leg.castShadow = true;
      baseGroup.add(leg);
    }
  }

  ferrisWheelGroup = new THREE.Group();
  ferrisWheelGroup.position.set(0, 8.8, 0);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.22, 12, 36), wheelMat);
  rim.castShadow = true;
  ferrisWheelGroup.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.6, 20), wheelMat);
  hub.rotation.x = Math.PI / 2;
  ferrisWheelGroup.add(hub);
  const hubHat = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.25, 16), brownMat);
  hubHat.position.set(0, 1.35, 0);
  ferrisWheelGroup.add(hubHat);

  const cabinCount = 12;
  for (let i = 0; i < cabinCount; i++) {
    const theta = (i / cabinCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 10.4, 6), supportMat);
    spoke.rotation.z = theta;
    ferrisWheelGroup.add(spoke);

    const cabin = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.65, 12), supportMat);
    const caramel = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.55, 0.2, 12), brownMat);
    caramel.position.y = 0.35;
    cabin.add(cup, caramel);
    cabin.position.set(Math.cos(theta) * 5.2, Math.sin(theta) * 5.2, 0);
    cabin.name = 'cabin';
    ferrisWheelGroup.add(cabin);
  }

  const staff = createSanrioCharacter('pompom');
  staff.position.set(-1.2, 0, 1.8);
  staff.rotation.y = -0.5;
  baseGroup.add(staff);

  const visitor1 = createSanrioCharacter('keroppi');
  visitor1.position.set(-2.1, 0, 2.3);
  visitor1.rotation.y = 2.4;
  baseGroup.add(visitor1);

  const visitor2 = createSanrioCharacter('kuromi');
  visitor2.position.set(-2.8, 0, 2.8);
  visitor2.rotation.y = 2.4;
  baseGroup.add(visitor2);

  baseGroup.add(ferrisWheelGroup);
  baseGroup.position.set(x, 0.8, z);
  scene.add(baseGroup);
  obstacles.push({ x, z, r: 3.1 });
}

function createLightRail(scene) {
  const railMat = new THREE.MeshStandardMaterial({ color: 0x90be6d, roughness: 0.6 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8edeb, roughness: 0.7 });

  const track = new THREE.Mesh(new THREE.BoxGeometry(56, 0.35, 1.8), railMat);
  track.position.set(0, 2.6, -18.5);
  track.receiveShadow = true;
  scene.add(track);

  for (let px = -24; px <= 24; px += 8) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.6, 10), pillarMat);
    pillar.position.set(px, 1.3, -18.5);
    pillar.castShadow = true;
    scene.add(pillar);
  }

  lightRailGroup = new THREE.Group();
  const trainYellow = new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.3 });
  const trainBrown = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.4 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x3a86ff, roughness: 0.1 });

  for (let c = -1; c <= 1; c++) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.25), trainYellow);
    body.position.y = 0.65;
    body.castShadow = true;
    car.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.22, 1.28), trainBrown);
    roof.position.y = 1.28;
    car.add(roof);

    const win = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 1.28), windowMat);
    win.position.y = 0.78;
    car.add(win);

    car.position.x = c * 3.45;
    lightRailGroup.add(car);
  }

  lightRailGroup.position.set(-24, 2.8, -18.5);
  scene.add(lightRailGroup);
}

function createFoodStall(scene, x, z, rotationY, stallColor, vendorType = 'pompom', customerTypes = []) {
  const stallGroup = new THREE.Group();
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xfff3b0, roughness: 0.6 });
  const awningMat = new THREE.MeshStandardMaterial({ color: stallColor, roughness: 0.5 });
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.5 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 1.3), counterMat);
  counter.position.y = 0.5;
  counter.castShadow = true;
  counter.receiveShadow = true;
  stallGroup.add(counter);

  for (const px of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), brownMat);
    post.position.set(px, 1.1, -0.5);
    post.castShadow = true;
    stallGroup.add(post);
  }

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.15, 1.6), awningMat);
  awning.position.set(0, 2.2, 0.05);
  awning.rotation.x = 0.2;
  awning.castShadow = true;
  stallGroup.add(awning);

  const signHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffe066 }));
  signHead.scale.set(1.2, 0.9, 0.5);
  signHead.position.set(0, 2.55, 0.2);
  stallGroup.add(signHead);
  const signHat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 12), brownMat);
  signHat.position.set(0, 2.83, 0.2);
  stallGroup.add(signHat);

  const vendor = createSanrioCharacter(vendorType);
  vendor.position.set(0, 0, -0.95);
  stallGroup.add(vendor);

  customerTypes.forEach((custType, idx) => {
    const customer = createSanrioCharacter(custType);
    customer.position.set((idx - 0.5) * 0.85, 0, 1.15);
    customer.rotation.y = Math.PI;
    stallGroup.add(customer);
  });

  stallGroup.position.set(x, 0.8, z);
  stallGroup.rotation.y = rotationY;
  scene.add(stallGroup);
  obstacles.push({ x, z, r: 1.8 });
}

function createStreetPerformance(scene, x, z) {
  const stageGroup = new THREE.Group();
  const rugMat = new THREE.MeshStandardMaterial({ color: 0xffcad4, roughness: 0.8 });
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.06, 24), rugMat);
  rug.position.y = 0.03;
  rug.receiveShadow = true;
  stageGroup.add(rug);

  performerGroup = createSanrioCharacter('pompom');
  performerGroup.position.set(0, 0.06, 0);
  const guitarBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshStandardMaterial({ color: 0xe76f51 }));
  guitarBody.scale.set(1.2, 0.9, 0.4);
  guitarBody.position.set(0.05, 0.48, 0.36);
  guitarBody.rotation.z = 0.3;
  performerGroup.add(guitarBody);
  stageGroup.add(performerGroup);

  const audienceTypes = ['cinnamoroll', 'melody', 'kitty', 'kuromi', 'keroppi', 'badtz', 'pompom', 'cinnamoroll'];
  for (let i = 0; i < audienceTypes.length; i++) {
    const angle = -Math.PI * 0.25 + (i / (audienceTypes.length - 1)) * Math.PI * 1.5;
    const radius = 1.85;
    const viewer = createSanrioCharacter(audienceTypes[i]);
    viewer.position.set(Math.cos(angle) * radius, 0.06, Math.sin(angle) * radius);
    viewer.lookAt(0, 0.06, 0);
    viewer.userData.phase = i * 0.9;
    stageGroup.add(viewer);
    audienceList.push(viewer);
  }

  stageGroup.position.set(x, 0.8, z);
  scene.add(stageGroup);
  obstacles.push({ x, z, r: 2.4 });
}

function createBicycle(frameColor = 0xffbe0b) {
  const bikeGroup = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.4 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x3d2c2e, roughness: 0.7 });

  for (const wz of [-0.42, 0.42]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 16), wheelMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(0, 0.24, wz);
    wheel.castShadow = true;
    bikeGroup.add(wheel);
  }

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.85), frameMat);
  frame.position.set(0, 0.36, 0);
  bikeGroup.add(frame);

  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), frameMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.62, 0.35);
  bikeGroup.add(handleBar);

  return bikeGroup;
}

function createHeroPompomDog(scene) {
  const heroGroup = new THREE.Group();
  const dogMesh = createSanrioCharacter(myCharType, myOutfit, myAccessory);
  const heroScale = 1.42;
  dogMesh.scale.set(heroScale, heroScale, heroScale);
  heroGroup.add(dogMesh);

  const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd000, side: THREE.DoubleSide, transparent: true, opacity: 0.75 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.04;
  heroGroup.add(ring);

  heroGroup.position.set(0, 0.8, 9);
  scene.add(heroGroup);

  heroDog = {
    mesh: heroGroup,
    scale: heroScale,
    radius: 0.72,
    speed: 0.11,
    bobPhase: 0
  };
}

function pickRandomRoamTarget(currentX, currentZ) {
  for (let attempt = 0; attempt < 25; attempt++) {
    const p = PLATFORM_CENTERS[Math.floor(Math.random() * PLATFORM_CENTERS.length)];
    const tx = p.x + (Math.random() * 2 - 1) * 4.5;
    const tz = p.z + (Math.random() * 2 - 1) * 4.5;

    if (!isOnWalkableSurface(tx, tz, 0.8)) continue;

    let blocked = false;
    for (const obs of obstacles) {
      if (Math.hypot(tx - obs.x, tz - obs.z) < obs.r + 1.1) {
        blocked = true;
        break;
      }
    }

    if (!blocked && Math.hypot(tx - currentX, tz - currentZ) > 2.0) {
      return { x: tx, z: tz };
    }
  }

  const fallback = PLATFORM_CENTERS[Math.floor(Math.random() * PLATFORM_CENTERS.length)];
  return { x: fallback.x, z: fallback.z };
}

function spawnRoamingMover(scene, charType, isCyclist, startX = null, startZ = null, bikeColor = 0xffbe0b) {
  const moverGroup = new THREE.Group();
  const character = createSanrioCharacter(charType);

  if (isCyclist) {
    const bike = createBicycle(bikeColor);
    moverGroup.add(bike);
    character.position.set(0, 0.28, -0.05);
    character.scale.set(0.85, 0.85, 0.85);
  }

  moverGroup.add(character);

  let initX = startX;
  let initZ = startZ;
  if (initX === null || initZ === null) {
    const p = PLATFORM_CENTERS[Math.floor(Math.random() * PLATFORM_CENTERS.length)];
    initX = p.x + (Math.random() * 2 - 1) * 3.5;
    initZ = p.z + (Math.random() * 2 - 1) * 3.5;
  }

  moverGroup.position.set(initX, 0.8, initZ);
  scene.add(moverGroup);

  const firstTarget = pickRandomRoamTarget(initX, initZ);

  agents.push({
    mesh: moverGroup,
    target: firstTarget,
    speed: isCyclist ? (0.052 + Math.random() * 0.015) : (0.028 + Math.random() * 0.012),
    isCyclist,
    radius: isCyclist ? 0.68 : 0.52,
    bobPhase: Math.random() * Math.PI * 2,
    idleTimer: 0
  });
}

function buildScene(scene) {
  sceneRef = scene;
  initCharacterSetupUI();

  createSunsetSky(scene);
  createWater(scene);

  const platforms = [
    { x: -16, z: 9, size: 12 },
    { x: 0, z: 9, size: 12 },
    { x: 16, z: 9, size: 12 },
    { x: -16, z: -9, size: 12 },
    { x: 0, z: -9, size: 12 },
    { x: 16, z: -9, size: 12 }
  ];
  platforms.forEach((p) => createPlatform(scene, p.x, p.z, p.size));

  createBridge(scene, -10, 9, -6, 9, 3.4);
  createBridge(scene, 6, 9, 10, 9, 3.4);
  createBridge(scene, -10, -9, -6, -9, 3.4);
  createBridge(scene, 6, -9, 10, -9, 3.4);
  createBridge(scene, -16, 3, -16, -3, 3.4);
  createBridge(scene, 0, 3, 0, -3, 3.4);
  createBridge(scene, 16, 3, 16, -3, 3.4);

  createGreatHarborBridge(scene, 0, -23);
  createFerrisWheel(scene, 18.2, -11.2);
  createLightRail(scene);

  createPompomHouse(scene, -12.6, 5.5, -0.45, 'cake', 0.92);
  createPompomHouse(scene, 18.2, 5.6, -0.65, 'pudding', 0.98);
  createPompomHouse(scene, -18.5, -11.4, 0.55, 'cottage', 0.96);
  createPompomHouse(scene, 12.6, -5.6, 2.35, 'dome', 0.92);
  createPompomHouse(scene, -3.5, -11.8, 0.2, 'twin', 0.95);

  createFoodStall(scene, -3.5, 5.8, 0.25, 0xff758f, 'pompom', ['melody', 'kitty']);
  createFoodStall(scene, 3.5, 5.8, -0.25, 0x4cc9f0, 'cinnamoroll', ['pompom']);
  createFoodStall(scene, -3.5, 12.2, 2.85, 0xffbe0b, 'badtz', ['kuromi', 'keroppi']);

  createStreetPerformance(scene, -18.0, 11.2);

  createPolygonTree(scene, -20.5, 5.2, false);
  createPolygonTree(scene, -12.2, 13.0, true);
  createPolygonTree(scene, 3.8, 12.2, false);
  createPolygonTree(scene, 12.2, 5.5, true);
  createPolygonTree(scene, 19.8, 12.5, true);
  createPolygonTree(scene, -20.2, -5.5, true);
  createPolygonTree(scene, -12.2, -12.8, false);
  createPolygonTree(scene, -3.8, -5.8, false);
  createPolygonTree(scene, 4.0, -12.2, true);

  createBench(scene, 15.2, 12.2, Math.PI, 'cinnamoroll');
  createBench(scene, 19.2, 9.5, -Math.PI / 2, null);
  createBench(scene, 3.5, -6.2, Math.PI, 'pompom');

  createStreetLamp(scene, -11.2, 7.0);
  createStreetLamp(scene, -4.8, 7.0);
  createStreetLamp(scene, 4.8, 11.0);
  createStreetLamp(scene, 11.2, 11.0);
  createStreetLamp(scene, -14.0, -3.8);
  createStreetLamp(scene, 2.0, -3.8);
  createStreetLamp(scene, 14.0, -11.5);

  createStampCheckpoints(scene);
  createHeroPompomDog(scene);

  spawnRoamingMover(scene, 'pompom', true, -14, 9, 0xffbe0b);
  spawnRoamingMover(scene, 'kuromi', true, 14, 9, 0x9b5de5);
  spawnRoamingMover(scene, 'cinnamoroll', true, 14, -9, 0x00bbf9);
  spawnRoamingMover(scene, 'melody', true, -14, -9, 0xff758f);
  spawnRoamingMover(scene, 'kitty', false, 0, 11, 0xffbe0b);
  spawnRoamingMover(scene, 'keroppi', false, 0, -11, 0xffbe0b);
  spawnRoamingMover(scene, 'badtz', false, 16, 7, 0xffbe0b);
  spawnRoamingMover(scene, 'pompom', false, 16, -7, 0xffbe0b);
  spawnRoamingMover(scene, 'cinnamoroll', false, -16, 7, 0xffbe0b);
  spawnRoamingMover(scene, 'melody', false, -16, -7, 0xffbe0b);
  spawnRoamingMover(scene, 'kuromi', false, -2, 9, 0xffbe0b);
  spawnRoamingMover(scene, 'kitty', false, 2, -9, 0xffbe0b);
}

function updateHeroFromKeyboard(time) {
  if (!heroDog) return;

  const activeTag = document.activeElement ? document.activeElement.tagName : '';
  if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || isQuizModalOpen || isSetupModalOpen) {
    heroDog.mesh.position.y = 0.8 + Math.sin(time * 3.0) * 0.02;
    return;
  }

  let inputX = 0;
  let inputZ = 0;

  if (typeof keyIsDown === 'function') {
    if (keyIsDown(LEFT_ARROW)) inputX -= 1;
    if (keyIsDown(RIGHT_ARROW)) inputX += 1;
    if (keyIsDown(UP_ARROW)) inputZ -= 1;
    if (keyIsDown(DOWN_ARROW)) inputZ += 1;
  }

  const inputLen = Math.hypot(inputX, inputZ);
  let dirX = 0;
  let dirZ = 0;
  let moveX = 0;
  let moveZ = 0;

  if (inputLen > 0) {
    dirX = inputX / inputLen;
    dirZ = inputZ / inputLen;
    moveX = dirX * heroDog.speed;
    moveZ = dirZ * heroDog.speed;
    heroDog.mesh.rotation.y = Math.atan2(dirX, dirZ);
  }

  const avoid = applyAvoidanceAndBounds(heroDog.mesh.position, heroDog.radius, dirX, dirZ, -1, 1.15);
  const nextX = heroDog.mesh.position.x + moveX + avoid.x;
  const nextZ = heroDog.mesh.position.z + moveZ + avoid.z;

  if (isOnWalkableSurface(nextX, heroDog.mesh.position.z, 0.55)) {
    heroDog.mesh.position.x = nextX;
  } else if (isOnWalkableSurface(heroDog.mesh.position.x + avoid.x, heroDog.mesh.position.z, 0.55)) {
    heroDog.mesh.position.x += avoid.x;
  }

  if (isOnWalkableSurface(heroDog.mesh.position.x, nextZ, 0.55)) {
    heroDog.mesh.position.z = nextZ;
  } else if (isOnWalkableSurface(heroDog.mesh.position.x, heroDog.mesh.position.z + avoid.z, 0.55)) {
    heroDog.mesh.position.z += avoid.z;
  }

  if (inputLen > 0) {
    heroDog.mesh.position.y = 0.8 + Math.abs(Math.sin(time * 9.0)) * 0.11;
  } else {
    heroDog.mesh.position.y = 0.8 + Math.sin(time * 3.0) * 0.02;
  }

  const now = performance.now();
  const movedDist = Math.hypot(
    heroDog.mesh.position.x - lastSyncedPos.x,
    heroDog.mesh.position.z - lastSyncedPos.z
  );
  const rotatedDiff = Math.abs(heroDog.mesh.rotation.y - lastSyncedPos.ry);

  try {
    const mp = /** @type {any} */ (globalThis).MP;
    if (mp && typeof mp.move === 'function') {
      if ((movedDist > 0.02 || rotatedDiff > 0.05) && now - lastMoveSyncTime > 50) {
        lastMoveSyncTime = now;
        lastSyncedPos = {
          x: heroDog.mesh.position.x,
          y: heroDog.mesh.position.y,
          z: heroDog.mesh.position.z,
          ry: heroDog.mesh.rotation.y
        };
        mp.move({
          x: Number(heroDog.mesh.position.x.toFixed(3)),
          y: Number(heroDog.mesh.position.y.toFixed(3)),
          z: Number(heroDog.mesh.position.z.toFixed(3)),
          ry: Number(heroDog.mesh.rotation.y.toFixed(3)),
          name: myPlayerName,
          outfit: myOutfit,
          accessory: myAccessory
        });
      }
    }
  } catch (err) {
    // 忽略單次同步例外，避免中斷主迴圈
  }

  checkHeroStampTrigger();
}

function updateHeroNameTag(camera) {
  const tagEl = document.getElementById('nameTag');
  if (!tagEl || !heroDog) return;

  const headTopWorld = new THREE.Vector3(
    heroDog.mesh.position.x,
    heroDog.mesh.position.y + 2.25 * heroDog.scale,
    heroDog.mesh.position.z
  );

  headTopWorld.project(camera);

  if (headTopWorld.z > 1) {
    tagEl.style.display = 'none';
    return;
  }

  const screenX = (headTopWorld.x * 0.5 + 0.5) * window.innerWidth;
  const screenY = (-headTopWorld.y * 0.5 + 0.5) * window.innerHeight;

  tagEl.style.display = 'block';
  tagEl.style.left = `${screenX}px`;
  tagEl.style.top = `${screenY}px`;
}

function updateScene(time, camera) {
  if (waterMesh) {
    const posAttr = waterMesh.geometry.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const waveY = Math.sin(vx * 0.15 + time * 2.0) * 0.08 + Math.cos(vz * 0.15 + time * 1.6) * 0.08;
      posAttr.setY(i, waveY);
    }
    posAttr.needsUpdate = true;
  }

  if (ferrisWheelGroup) {
    ferrisWheelGroup.rotation.z = time * 0.25;
    ferrisWheelGroup.children.forEach((child) => {
      if (child.name === 'cabin') {
        child.rotation.z = -ferrisWheelGroup.rotation.z;
      }
    });
  }

  if (lightRailGroup) {
    lightRailProgress = (Math.sin(time * 0.25) + 1) / 2;
    lightRailGroup.position.x = -21 + lightRailProgress * 42;
  }

  if (performerGroup) {
    performerGroup.position.y = 0.06 + Math.abs(Math.sin(time * 5.0)) * 0.08;
    performerGroup.rotation.y = Math.sin(time * 2.5) * 0.35;
  }
  for (const viewer of audienceList) {
    viewer.position.y = 0.06 + Math.abs(Math.sin(time * 4.5 + viewer.userData.phase)) * 0.07;
  }

  for (const station of STAMP_STATIONS) {
    if (!station.solved && station.hollowMesh) {
      const pulse = 1.0 + Math.sin(time * 4.0 + station.id) * 0.08;
      station.hollowMesh.scale.set(pulse, pulse, 1);
    }
  }

  updateHeroFromKeyboard(time);
  if (camera) {
    updateHeroNameTag(camera);
    updateRemotePlayers(camera);
  }

  for (let i = 0; i < agents.length; i++) {
    const agent = agents[i];

    if (agent.idleTimer > 0) {
      agent.idleTimer -= 1;
      agent.mesh.position.y = 0.8 + Math.sin(time * 3.0 + agent.bobPhase) * 0.02;
      continue;
    }

    let aimX = agent.target.x;
    let aimZ = agent.target.z;

    const curPlatformIdx = PLATFORM_CENTERS.findIndex((p) => Math.abs(agent.mesh.position.x - p.x) <= 6 && Math.abs(agent.mesh.position.z - p.z) <= 6);
    const tgtPlatformIdx = PLATFORM_CENTERS.findIndex((p) => Math.abs(agent.target.x - p.x) <= 6 && Math.abs(agent.target.z - p.z) <= 6);

    if (curPlatformIdx !== -1 && tgtPlatformIdx !== -1 && curPlatformIdx !== tgtPlatformIdx) {
      let bestBridge = BRIDGE_CENTERS[0];
      let bestScore = Infinity;
      for (const b of BRIDGE_CENTERS) {
        const score = Math.hypot(b.x - agent.mesh.position.x, b.z - agent.mesh.position.z) + Math.hypot(agent.target.x - b.x, agent.target.z - b.z);
        if (score < bestScore) {
          bestScore = score;
          bestBridge = b;
        }
      }
      aimX = bestBridge.x;
      aimZ = bestBridge.z;
    }

    const dx = aimX - agent.mesh.position.x;
    const dz = aimZ - agent.mesh.position.z;
    const distToAim = Math.hypot(dx, dz);
    const distToFinalTarget = Math.hypot(agent.target.x - agent.mesh.position.x, agent.target.z - agent.mesh.position.z);

    if (distToFinalTarget < 0.65) {
      agent.target = pickRandomRoamTarget(agent.mesh.position.x, agent.mesh.position.z);
      agent.idleTimer = 25 + Math.floor(Math.random() * 35);
      continue;
    }

    const dirX = distToAim > 0.001 ? dx / distToAim : 0;
    const dirZ = distToAim > 0.001 ? dz / distToAim : 0;
    const moveX = dirX * agent.speed;
    const moveZ = dirZ * agent.speed;

    const avoid = applyAvoidanceAndBounds(agent.mesh.position, agent.radius, dirX, dirZ, i, 1.0);

    if (heroDog) {
      const hDx = agent.mesh.position.x - heroDog.mesh.position.x;
      const hDz = agent.mesh.position.z - heroDog.mesh.position.z;
      const hDist = Math.hypot(hDx, hDz);
      const hSafe = agent.radius + heroDog.radius + 0.35;
      if (hDist < hSafe && hDist > 0.001) {
        const hPush = ((hSafe - hDist) / hSafe) * 0.11;
        avoid.x += (hDx / hDist) * hPush;
        avoid.z += (hDz / hDist) * hPush;
      }
    }

    const finalVx = moveX + avoid.x;
    const finalVz = moveZ + avoid.z;
    const candX = agent.mesh.position.x + finalVx;
    const candZ = agent.mesh.position.z + finalVz;

    if (isOnWalkableSurface(candX, agent.mesh.position.z, 0.45)) {
      agent.mesh.position.x = candX;
    } else {
      agent.target = pickRandomRoamTarget(agent.mesh.position.x, agent.mesh.position.z);
    }

    if (isOnWalkableSurface(agent.mesh.position.x, candZ, 0.45)) {
      agent.mesh.position.z = candZ;
    } else {
      agent.target = pickRandomRoamTarget(agent.mesh.position.x, agent.mesh.position.z);
    }

    if (Math.hypot(finalVx, finalVz) > 0.005) {
      agent.mesh.rotation.y = Math.atan2(finalVx, finalVz);
    }

    if (!agent.isCyclist) {
      agent.mesh.position.y = 0.8 + Math.abs(Math.sin(time * 8.0 + agent.bobPhase)) * 0.09;
    } else {
      agent.mesh.position.y = 0.8 + Math.sin(time * 12.0) * 0.015;
    }
  }
}