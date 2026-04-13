const startButton = document.getElementById("startExperience");
const fullscreenButton = document.getElementById("toggleFullscreen");
const statusText = document.getElementById("statusText");
const volumeControl = document.getElementById("volumeControl");
const glowControl = document.getElementById("glowControl");
const canvas = document.getElementById("aurora");
const ctx = canvas.getContext("2d");

let animationFrameId = 0;
let time = 0;
let playerFrame;
let playerLoaded = false;
let playerStarted = false;

const YOUTUBE_VIDEO_ID = "N6DW31S_oyI";

const orbs = [
  { x: 0.15, y: 0.22, radius: 220, color: "255,107,87", drift: 0.0009 },
  { x: 0.82, y: 0.18, radius: 260, color: "247,198,106", drift: 0.0007 },
  { x: 0.58, y: 0.76, radius: 290, color: "105,210,176", drift: 0.0006 },
  { x: 0.28, y: 0.68, radius: 180, color: "143,181,255", drift: 0.0011 }
];

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function renderAurora() {
  animationFrameId = requestAnimationFrame(renderAurora);
  time += 0.8;

  const width = window.innerWidth;
  const height = window.innerHeight;
  const glow = Number(glowControl.value) / 100;

  ctx.clearRect(0, 0, width, height);

  const baseGradient = ctx.createLinearGradient(0, 0, width, height);
  baseGradient.addColorStop(0, "rgba(8,9,13,0.95)");
  baseGradient.addColorStop(0.55, "rgba(18,20,28,0.88)");
  baseGradient.addColorStop(1, "rgba(7,8,10,1)");

  ctx.fillStyle = baseGradient;
  ctx.fillRect(0, 0, width, height);

  orbs.forEach((orb, index) => {
    const cx = width * orb.x + Math.sin(time * orb.drift + index) * 90;
    const cy = height * orb.y + Math.cos(time * (orb.drift * 1.4) + index) * 70;
    const radius = orb.radius + Math.sin(time * 0.01 + index) * 30;

    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * (1 + glow * 0.45));
    gradient.addColorStop(0, `rgba(${orb.color}, ${0.28 + glow * 0.16})`);
    gradient.addColorStop(0.45, `rgba(${orb.color}, ${0.12 + glow * 0.12})`);
    gradient.addColorStop(1, `rgba(${orb.color}, 0)`);

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1 + glow * 0.3), 0, Math.PI * 2);
    ctx.fill();
  });

  for (let i = 0; i < 24; i += 1) {
    const px = (width / 24) * i + Math.sin(time * 0.004 + i) * 20;
    const py = height * 0.5 + Math.cos(time * 0.003 + i * 0.9) * height * 0.26;
    ctx.fillStyle = `rgba(255,255,255,${0.02 + glow * 0.02})`;
    ctx.fillRect(px, py, 2, 2);
  }
}

function setStatus(message) {
  statusText.textContent = message;
}

function sendPlayerCommand(func, args = []) {
  if (!playerFrame || !playerFrame.contentWindow) {
    return;
  }

  playerFrame.contentWindow.postMessage(
    JSON.stringify({
      event: "command",
      func,
      args
    }),
    "https://www.youtube.com"
  );
}

function updatePlayerVolume() {
  if (!playerFrame) {
    return;
  }

  sendPlayerCommand("setVolume", [Number(volumeControl.value)]);
}

function createPlayerFrame() {
  if (playerFrame) {
    return playerFrame;
  }

  playerFrame = document.createElement("iframe");
  playerFrame.id = "youtubeFrame";
  playerFrame.title = "K_O_S_H_A background player";
  playerFrame.setAttribute("frameborder", "0");
  playerFrame.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture");
  playerFrame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

  const origin = encodeURIComponent(window.location.origin);
  playerFrame.src =
    `https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&controls=0&disablekb=1&enablejsapi=1&fs=0&loop=1&modestbranding=1&playsinline=1&rel=0&playlist=${YOUTUBE_VIDEO_ID}&origin=${origin}`;

  playerFrame.addEventListener("load", () => {
    playerLoaded = true;
    playerStarted = true;
    document.body.classList.add("video-active");
    startButton.textContent = "Фон играет";
    setStatus("YouTube-фон загружен. Если звук не пошёл сразу, кликни по кнопке ещё раз.");

    window.setTimeout(() => {
      sendPlayerCommand("playVideo");
      updatePlayerVolume();
    }, 900);
  });

  document.getElementById("youtubePlayer").appendChild(playerFrame);
  return playerFrame;
}

function playBackgroundVideo() {
  if (!playerFrame) {
    createPlayerFrame();
    setStatus("Загружаю YouTube-фон...");
    return;
  }

  document.body.classList.add("video-active");
  sendPlayerCommand("playVideo");
  updatePlayerVolume();
  playerStarted = true;
  startButton.textContent = "Фон играет";
  setStatus("YouTube-фон запущен. Можно оставить страницу на телевизоре и включить полноэкранный режим.");
}

function startExperience() {
  playBackgroundVideo();
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
    fullscreenButton.textContent = "Выйти из full screen";
  } else {
    await document.exitFullscreen();
    fullscreenButton.textContent = "На весь экран";
  }
}

volumeControl.addEventListener("input", () => {
  updatePlayerVolume();
});

glowControl.addEventListener("input", () => {
  document.documentElement.style.setProperty("--glow-strength", Number(glowControl.value) / 100);
});

document.addEventListener("fullscreenchange", () => {
  fullscreenButton.textContent = document.fullscreenElement ? "Выйти из full screen" : "На весь экран";
});

startButton.addEventListener("click", startExperience);
fullscreenButton.addEventListener("click", toggleFullscreen);
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
renderAurora();

window.addEventListener("beforeunload", () => {
  cancelAnimationFrame(animationFrameId);
  if (playerFrame) {
    playerFrame.remove();
  }
});
