import { useEffect, useRef } from "react";

const colors = ["#f49ac2", "#c8b6ff", "#a0d2eb", "#ff6fae", "#8f63d2", "#fffafd"];
const heart = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  color: string;
  isHeart: boolean;
};

export function Confetti({ delayMs }: { delayMs: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.scale(ratio, ratio);

    const pieces: Piece[] = [];
    const reach = Math.sqrt(height / 800);

    function burst(x: number, y: number, count: number, direction: number, spread: number) {
      for (let index = 0; index < count; index += 1) {
        const angle = direction + (Math.random() - 0.5) * spread;
        const speed = (520 + Math.random() * 760) * reach;
        pieces.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 7 + Math.random() * 8,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 9,
          color: colors[Math.floor(Math.random() * colors.length)],
          isHeart: Math.random() < 0.35,
        });
      }
    }

    function drawPiece(target: CanvasRenderingContext2D, piece: Piece) {
      target.save();
      target.translate(piece.x, piece.y);
      target.fillStyle = piece.color;
      if (piece.isHeart) {
        target.rotate(Math.sin(piece.angle) * 0.4);
        const pixel = piece.size / 4;
        heart.forEach((row, y) => {
          for (let x = 0; x < row.length; x += 1) {
            if (row[x] === "1") target.fillRect((x - 3.5) * pixel, (y - 3) * pixel, pixel + 0.4, pixel + 0.4);
          }
        });
      } else {
        target.rotate(piece.angle);
        target.scale(1, Math.cos(piece.angle * 2));
        target.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * 0.66);
      }
      target.restore();
    }

    const up = -Math.PI / 2;
    const timers = [
      window.setTimeout(() => burst(width / 2, height * 0.55, 90, up, Math.PI * 0.9), delayMs),
      window.setTimeout(() => burst(0, height, 55, up + 0.45, 0.6), delayMs + 600),
      window.setTimeout(() => burst(width, height, 55, up - 0.45, 0.6), delayMs + 600),
      window.setTimeout(() => burst(0, height, 45, up + 0.45, 0.6), delayMs + 1700),
      window.setTimeout(() => burst(width, height, 45, up - 0.45, 0.6), delayMs + 1700),
    ];

    const start = performance.now();
    let previous = start;

    const draw = (now: number) => {
      const seconds = Math.min(Math.max(now - previous, 0) / 1000, 0.05);
      previous = now;
      context.clearRect(0, 0, width, height);

      for (let index = pieces.length - 1; index >= 0; index -= 1) {
        const piece = pieces[index];
        piece.vx *= 1 - 1.1 * seconds;
        piece.vy = Math.min(piece.vy + 620 * seconds, 240);
        piece.x += piece.vx * seconds;
        piece.y += piece.vy * seconds;
        piece.angle += piece.spin * seconds;
        if (piece.y > height + 30) {
          pieces.splice(index, 1);
        } else {
          drawPiece(context, piece);
        }
      }

      if (pieces.length > 0 || now - start < delayMs + 2200) frameId = requestAnimationFrame(draw);
    };
    let frameId = requestAnimationFrame(draw);

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      cancelAnimationFrame(frameId);
    };
  }, [delayMs]);

  return <canvas ref={canvasRef} className="birthday-confetti" aria-hidden="true" />;
}
