import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

export function InteractiveMatrix({ reducedMotion, onExit }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "q" || e.key === "Escape" || (e.ctrlKey && e.key.toLowerCase() === "c")) {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 560;
      canvas.height = canvas.parentElement?.clientHeight || 280;
    };
    resize();
    window.addEventListener("resize", resize);

    const fontSize = 14;
    const cols = Math.max(10, Math.floor(canvas.width / fontSize));
    const drops = new Array(cols).fill(1);
    const chars = "01アイウエオカキクケコサシスセソSOURAVDEV";

    const draw = () => {
      ctx.fillStyle = "rgba(5, 10, 6, 0.14)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#00FF66";
      ctx.font = `${fontSize}px monospace`;
      for (let i = 0; i < drops.length; i += 1) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 1;
      }
    };

    draw();
    const interval = reducedMotion ? null : setInterval(draw, 55);
    return () => {
      if (interval) clearInterval(interval);
      window.removeEventListener("resize", resize);
    };
  }, [reducedMotion]);

  return (
    <div className="relative h-full min-h-[260px] bg-[#050a06] overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <button
        type="button"
        onClick={onExit}
        className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-black/70 border border-emerald-500/40 text-emerald-400 text-[11px] flex items-center gap-1 hover:bg-emerald-950/60"
      >
        <X className="w-3 h-3" />
        <span>Exit (q / Ctrl+C)</span>
      </button>
    </div>
  );
}

const TRAIN = [
  "      ====        ________                ___________ ",
  "  _D _|  |_______/        \\__I_I_____===__|_________| ",
  "   |(_)---  |   H\\________/ |   |        =|___ ___|   ",
  "   /     |  |   H  |  |     |   |         ||_| |_||   ",
  "  |      |  |   H  |__--------------------| [___] |   ",
  "  | ________|___H__/__|_____/[][]~\\_______|       |   ",
  "  |/ |   |-----------I_____I [][] []  D   |=======|__ ",
  "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
  " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ",
  "  \\_/      \\O=====O=====O=====O_/      \\_/            ",
];

export function InteractiveSl({ onExit }) {
  const [offset, setOffset] = useState(56);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "q" || (e.ctrlKey && e.key.toLowerCase() === "c")) {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener("keydown", onKey);
    const id = setInterval(() => {
      setOffset((prev) => {
        if (prev <= -54) {
          clearInterval(id);
          setTimeout(onExit, 120);
          return prev;
        }
        return prev - 2;
      });
    }, 65);
    return () => {
      clearInterval(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [onExit]);

  return (
    <div className="h-full min-h-[240px] p-4 flex flex-col justify-center overflow-hidden">
      <div className="text-[11px] opacity-60 mb-3 flex justify-between">
        <span>Steam Locomotive (sl) — Choo choo!</span>
        <button type="button" onClick={onExit} className="underline">
          Skip (q)
        </button>
      </div>
      <pre className="text-[11.5px] leading-[1.2] text-emerald-400 whitespace-pre overflow-hidden">
        {TRAIN.map((row, idx) => {
          const pad = offset >= 0 ? " ".repeat(offset) : "";
          const sliced = offset < 0 ? row.slice(Math.abs(offset)) : row;
          return <div key={idx}>{pad + sliced}</div>;
        })}
      </pre>
    </div>
  );
}

export function InteractivePager({ app, palette, onExit }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "q" || e.key === "Escape" || (e.ctrlKey && e.key.toLowerCase() === "c")) {
        e.preventDefault();
        onExit();
      } else if (e.key === "j" || e.key === "ArrowDown") {
        containerRef.current?.scrollBy({ top: 36 });
      } else if (e.key === "k" || e.key === "ArrowUp") {
        containerRef.current?.scrollBy({ top: -36 });
      } else if (e.key === " ") {
        e.preventDefault();
        containerRef.current?.scrollBy({ top: 180 });
      } else if (e.key === "b") {
        containerRef.current?.scrollBy({ top: -180 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  return (
    <div className="flex flex-col h-full min-h-[250px]" style={{ color: palette.foreground }}>
      <div className="px-3 py-1.5 border-b border-white/10 bg-white/[0.04] flex items-center justify-between text-[11.5px]">
        <span className="font-semibold truncate">{app.title}</span>
        <button
          type="button"
          onClick={onExit}
          className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px]"
        >
          Quit (q)
        </button>
      </div>
      <pre
        ref={containerRef}
        className="flex-1 p-3 overflow-auto os-scroll whitespace-pre-wrap break-words leading-[1.55]"
      >
        {app.content || "(empty file)"}
      </pre>
      <div className="px-3 py-1 border-t border-white/10 text-[11px]" style={{ color: palette.muted }}>
        : (j/k scroll, Space/b page, q quit)
      </div>
    </div>
  );
}
