import confetti from "canvas-confetti";

export const burstConfetti = () => {
  const colors = ["#f8c8d8", "#c9a0dc", "#a8c0a0", "#fde4a3", "#7dd3fc"];
  confetti({
    particleCount: 80,
    spread: 70,
    origin: { y: 0.6 },
    colors,
    scalar: 0.9,
  });
};

export const sideCannons = () => {
  const end = Date.now() + 800;
  const colors = ["#f8c8d8", "#c9a0dc", "#a8c0a0", "#fde4a3"];
  (function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 55, origin: { x: 0 }, colors });
    confetti({ particleCount: 4, angle: 120, spread: 55, origin: { x: 1 }, colors });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
};

export const heartBurst = () => {
  confetti({
    particleCount: 30,
    spread: 100,
    origin: { y: 0.7 },
    shapes: ["circle"],
    colors: ["#ff6b9d", "#ff97b7", "#ffc1d4"],
    scalar: 1.2,
    gravity: 0.6,
  });
};