import React, { useEffect, useRef } from 'react';
import { Cpu, AlertTriangle, Monitor, Combine } from 'lucide-react';

export default function App() {
  const tesseractRef = useRef<HTMLCanvasElement>(null);
  const sigmaRef = useRef<HTMLCanvasElement>(null);
  const omegaRef = useRef<HTMLCanvasElement>(null);
  const reqRef = useRef<number>(0);

  // --- ZETA MATH: 4D HYPERCUBE ---
  const generate4DCube = () => {
    let points = [];
    for(let x=-1; x<=1; x+=2)
      for(let y=-1; y<=1; y+=2)
        for(let z=-1; z<=1; z+=2)
          for(let w=-1; w<=1; w+=2)
            points.push({x, y, z, w});
    return points;
  };
  const tesseractVertices = generate4DCube();

  // --- SIGMA MATH: CYCLIC CELLULAR AUTOMATON ---
  const CA_COLS = 50;
  const CA_ROWS = 50;
  const CA_STATES = 12;
  const sigmaGrid = useRef(new Uint8Array(CA_COLS * CA_ROWS).map(() => Math.floor(Math.random() * CA_STATES)));

  // --- TIME STATE ---
  const timeRef = useRef(0);

  // --- MAIN RENDER LOOP ---
  const renderLoop = () => {
    timeRef.current += 0.01;
    const t = timeRef.current;

    renderZeta(t);
    if (Math.random() < 0.3) renderSigma(); // Throttle CA updates for organic growth rate
    renderOmega(t);

    reqRef.current = requestAnimationFrame(renderLoop);
  };

  // 1. ZETA ENGINE (Tesseract Render)
  const renderZeta = (t: number) => {
    const canvas = tesseractRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'; // Motion blur trail
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    // Rotation angles
    const angleXY = t * 0.5;
    const angleZW = t * 0.8;
    const angleXZ = t * 0.3;

    const projected2D: {x:number, y:number}[] = [];

    // Math: Rotate in 4D space
    tesseractVertices.forEach(v => {
      // Rotate XY
      let x = v.x * Math.cos(angleXY) - v.y * Math.sin(angleXY);
      let y = v.x * Math.sin(angleXY) + v.y * Math.cos(angleXY);
      let z = v.z;
      let w = v.w;

      // Rotate XZ
      let nx = x * Math.cos(angleXZ) - z * Math.sin(angleXZ);
      let nz = x * Math.sin(angleXZ) + z * Math.cos(angleXZ);
      x = nx; z = nz;

      // Rotate ZW (This causes the 4D inside-out optical illusion)
      let nz2 = z * Math.cos(angleZW) - w * Math.sin(angleZW);
      let nw = z * Math.sin(angleZW) + w * Math.cos(angleZW);
      z = nz2; w = nw;

      // Stereographic Projection 4D -> 3D
      const wDistance = 2.5; 
      const wProj = 1 / (wDistance - w);
      
      const x3 = x * wProj;
      const y3 = y * wProj;
      const z3 = z * wProj;

      // Orthographic/Perspective Projection 3D -> 2D
      const zDistance = 2;
      const zProj = 1 / (zDistance - z3);
      
      const scale = 300;
      projected2D.push({
        x: cx + (x3 * zProj * scale),
        y: cy + (y3 * zProj * scale)
      });
    });

    // Draw Edges
    ctx.strokeStyle = `rgba(0, 255, 255, 0.8)`; // Cyan
    ctx.lineWidth = 1.5;

    // A hypercube has edges where vertices differ by exactly 1 coordinate
    // Since we generated them sequentially, we can track bitwise differences
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 16; j++) {
        let diffs = 0;
        if (tesseractVertices[i].x !== tesseractVertices[j].x) diffs++;
        if (tesseractVertices[i].y !== tesseractVertices[j].y) diffs++;
        if (tesseractVertices[i].z !== tesseractVertices[j].z) diffs++;
        if (tesseractVertices[i].w !== tesseractVertices[j].w) diffs++;

        // Draw line if exactly one coordinate differs
        if (diffs === 1 && i < j) {
          ctx.beginPath();
          ctx.moveTo(projected2D[i].x, projected2D[i].y);
          ctx.lineTo(projected2D[j].x, projected2D[j].y);
          ctx.stroke();
        }
      }
      // Vertices
      ctx.fillStyle = '#fff';
      ctx.fillRect(projected2D[i].x - 2, projected2D[i].y - 2, 4, 4);
    }
  };

  // 2. SIGMA ENGINE (Cyclic Cellular Automaton)
  const renderSigma = () => {
    const canvas = sigmaRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const current = sigmaGrid.current;
    const next = new Uint8Array(current.length);
    const cellW = canvas.width / CA_COLS;
    const cellH = canvas.height / CA_ROWS;

    // Compute next generation
    for (let y = 0; y < CA_ROWS; y++) {
      for (let x = 0; x < CA_COLS; x++) {
        const idx = y * CA_COLS + x;
        const state = current[idx];
        const nextState = (state + 1) % CA_STATES;
        
        let consumed = false;
        // Check Moore neighborhood
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = (x + dx + CA_COLS) % CA_COLS; // Toroidal wrap
            const ny = (y + dy + CA_ROWS) % CA_ROWS;
            if (current[ny * CA_COLS + nx] === nextState) {
              consumed = true;
              break;
            }
          }
          if (consumed) break;
        }
        next[idx] = consumed ? nextState : state;

        // Render immediately
        const intensity = (next[idx] / CA_STATES) * 255;
        // Malignant tumor-like pinks/purples
        ctx.fillStyle = `rgb(${intensity}, ${intensity * 0.2}, ${intensity * 0.8})`;
        ctx.fillRect(x * cellW, y * cellH, cellW + 0.5, cellH + 0.5);
      }
    }
    sigmaGrid.current = next;
  };

  // 3. OMEGA ENGINE (Hyperbolic Void / Poincaré Disk)
  const renderOmega = (t: number) => {
    const canvas = omegaRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const R = Math.min(cx, cy) - 10; // Poincare boundary

    // Draw boundary void
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Pulse hyperbolic nodes
    ctx.fillStyle = '#ff3300';
    const numLayers = 5;
    const nodesPerLayer = 8;
    
    // Simulate non-euclidean infinite zoom
    const zoomPhase = (t * 2) % 1; 

    for (let layer = 1; layer <= numLayers; layer++) {
      const floatLayer = layer - zoomPhase;
      // Hyperbolic distance mapping: closer to edge, distance shrinks infinitely
      const distFromCenter = R * Math.tanh(floatLayer * 0.5); 
      // Circle sizes shrink exponentially closer to the edge
      const nodeR = R * 0.1 * (1 - Math.pow(distFromCenter / R, 2));

      for(let i=0; i<nodesPerLayer * layer; i++) {
        const theta = (Math.PI * 2 / (nodesPerLayer * layer)) * i + (t * (layer%2===0?0.5:-0.5));
        const px = cx + Math.cos(theta) * distFromCenter;
        const py = cy + Math.sin(theta) * distFromCenter;

        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.5, nodeR), 0, Math.PI*2);
        ctx.fill();

        // Connect to center conceptually if inner layer
        if (layer === 1) {
           ctx.beginPath();
           ctx.moveTo(cx, cy);
           ctx.lineTo(px, py);
           ctx.strokeStyle = `rgba(255, 50, 0, ${1 - zoomPhase})`;
           ctx.stroke();
        }
      }
    }
  };

  useEffect(() => {
    // Canvas sizing setup
    const sizeCanvas = (ref: React.RefObject<HTMLCanvasElement | null>) => {
      if (ref.current && ref.current.parentElement) {
        ref.current.width = ref.current.parentElement.clientWidth;
        ref.current.height = ref.current.parentElement.clientHeight;
      }
    };

    const handleResize = () => {
      sizeCanvas(tesseractRef);
      sizeCanvas(sigmaRef);
      sizeCanvas(omegaRef);
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    reqRef.current = requestAnimationFrame(renderLoop);
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(reqRef.current);
    }
  }, []);

  return (
    <div className="h-screen w-screen bg-[#050505] text-red-500 font-mono flex flex-col overflow-hidden select-none">
      {/* HUD HEADER */}
      <div className="h-14 border-b border-white/10 flex items-center px-6 gap-6 relative z-10 bg-black/50 backdrop-blur">
        <div className="flex items-center gap-3">
          <Combine className="text-white" />
          <h1 className="text-lg font-bold text-white tracking-[0.2em] uppercase">Omega Matrix</h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-red-500 bg-red-500/10 px-3 py-1 rounded border border-red-500/20">
          <AlertTriangle size={14} />
          <span>CAUTION: NON-EUCLIDEAN RENDERING ACTIVE. GPU THREAD SPLIT.</span>
        </div>
      </div>

      {/* DASHBOARD GRID */}
      <div className="flex-1 grid grid-cols-3 grid-rows-2 gap-px bg-white/10 p-4 relative">
        
        {/* MAIN PANEL: ZETA 4D (Spans 2 columns, 2 rows) */}
        <div className="col-span-2 row-span-2 bg-[#0a0a0a] relative group border border-white/5 rounded-l-xl overflow-hidden shadow-2xl shadow-cyan-900/20">
          <div className="absolute top-4 left-4 z-10 opacity-70">
            <h2 className="text-cyan-400 font-bold tracking-widest flex items-center gap-2 shadow-black drop-shadow-md">
               <Cpu size={18} /> ZETA // 4D TESSERACT OVERDRIVE
            </h2>
            <p className="text-[10px] text-cyan-700 font-bold">W-AXIS DEPTH ROTATION: ACTIVE</p>
          </div>
          <canvas ref={tesseractRef} className="absolute inset-0 w-full h-full" />
          
          {/* Cyberpunk Scanline overlay */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjMDAwIi8+CjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjEiIGZpbGw9IiNmZmYiIG9wYWNpdHk9IjAuNSIvPgo8L3N2Zz4=')]"></div>
        </div>

        {/* TOP RIGHT: SIGMA Automaton */}
        <div className="bg-[#111] relative border border-white/5 rounded-tr-xl overflow-hidden flex flex-col">
          <div className="absolute top-2 left-2 z-10 bg-black/60 px-2 py-1 rounded">
             <h2 className="text-fuchsia-400 font-bold text-xs">SIGMA // FRACTAL TOPOLOGY</h2>
             <p className="text-[8px] text-fuchsia-600">CYCLIC CELLULAR AUTOMATON</p>
          </div>
          <div className="flex-1 relative">
            <canvas ref={sigmaRef} className="absolute inset-0 w-full h-full" />
          </div>
        </div>

        {/* BOTTOM RIGHT: OMEGA Poincare */}
        <div className="bg-black relative border border-white/5 rounded-br-xl overflow-hidden flex flex-col">
          <div className="absolute bottom-2 right-2 z-10 text-right bg-black/60 px-2 py-1 rounded">
             <h2 className="text-orange-500 font-bold text-xs">OMEGA // NON-EUCLIDEAN</h2>
             <p className="text-[8px] text-orange-700">POINCARÉ DISK PROJECTION</p>
          </div>
          <div className="flex-1 relative">
            <canvas ref={omegaRef} className="absolute inset-0 w-full h-full" />
          </div>
        </div>

      </div>
    </div>
  );
}
