"use client";

import { useState, useRef } from "react";
import { Activity, Usb, AlertTriangle, Radio } from "lucide-react";

// Tema Death Stranding / ECHO
const CHIRAL_GOLD = "#F0C808";
const BRIDGES_NAVY = "#0B131F";

export default function EchoDashboard() {
  const [isConnected, setIsConnected] = useState(false);
  const [sensorData, setSensorData] = useState({ E: 30, F: 30, D: 30 });
  const [logs, setLogs] = useState<string[]>([]);

  const keepReadingRef = useRef(true);

  // Função para conectar na porta USB (Web Serial API)
  const connectSerial = async () => {
    try {
      // @ts-ignore
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      setIsConnected(true);
      addLog("Conexão estabelecida. ECHO online.");

      // @ts-ignore
      const textDecoder = new TextDecoderStream();
      const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
      const reader = textDecoder.readable.getReader();

      let buffer = "";

      while (keepReadingRef.current) {
        const { value, done } = await reader.read();
        if (done) break;
        
        buffer += value;
        const lines = buffer.split("\n");
        
        if (lines.length > 1) {
          try {
            const jsonStr = lines[lines.length - 2].trim();
            const data = JSON.parse(jsonStr);
            if (data.E !== undefined) {
              setSensorData(data);
            }
          } catch (e) {}
          buffer = lines[lines.length - 1]; 
        }
      }
    } catch (error) {
      console.error(error);
      addLog("FALHA CRÍTICA: Conexão com ECHO recusada.");
    }
  };

  const addLog = (message: string) => {
    setLogs((prev) => [...prev.slice(-4), message]);
  };

  const isDanger = sensorData.E <= 5 || sensorData.F <= 5 || sensorData.D <= 5;

  // =====================================================================
  // FUNÇÕES DO GRÁFICO TIPO "WI-FI / RADAR DE NAVIO"
  // =====================================================================
  const cx = 300; // Centro X do SVG
  const cy = 260; // Centro Y do SVG (Base)
  const maxRadius = 220; // Tamanho máximo do anel (Longe)

  // Mapeia a distância (0 a 30) para o raio do SVG (30 a maxRadius)
  const getRadius = (dist: number) => {
    // Se estiver a 30cm (longe), o arco vai para o final do radar.
    // Se estiver a 5cm (perto), o arco vem para o centro.
    return Math.max(30, (dist / 30) * maxRadius);
  };

  // Função matemática para desenhar as curvas (Arcos) em SVG
  const createArc = (r: number, startAngle: number, endAngle: number) => {
    const startX = cx + r * Math.cos((startAngle * Math.PI) / 180);
    const startY = cy - r * Math.sin((startAngle * Math.PI) / 180);
    const endX = cx + r * Math.cos((endAngle * Math.PI) / 180);
    const endY = cy - r * Math.sin((endAngle * Math.PI) / 180);
    return `M ${startX} ${startY} A ${r} ${r} 0 0 1 ${endX} ${endY}`;
  };

  // Determina a cor com base no perigo
  const getColor = (dist: number) => (dist <= 5 ? "#ef4444" : CHIRAL_GOLD);
  // Deixa o traço meio transparente se não houver nada (30cm)
  const getOpacity = (dist: number) => (dist >= 30 ? 0.15 : 1);

  return (
    <div className="min-h-screen font-mono p-8 text-zinc-300" style={{ backgroundColor: BRIDGES_NAVY }}>
      
      {/* HEADER */}
      <header className="flex justify-between items-center border-b border-zinc-800 pb-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-widest text-zinc-100 uppercase">
             <span style={{ color: CHIRAL_GOLD }}>ECHO VIEW</span>
          </h1>
          <p className="text-xs text-zinc-500 tracking-widest mt-1">SISTEMA SENSOR SONAR // UNIDADE ECHO V1.0</p>
        </div>
        
        {!isConnected ? (
          <button 
            onClick={connectSerial}
            className="flex items-center gap-2 border border-[#F0C808] px-6 py-2 text-sm font-bold tracking-widest uppercase hover:bg-[#F0C808] hover:text-black transition-colors"
            style={{ color: CHIRAL_GOLD }}
          >
            <Usb size={18} /> Conectar ECHO
          </button>
        ) : (
          <div className="flex items-center gap-2 text-green-500 border border-green-900 bg-green-900/20 px-6 py-2 text-sm font-bold tracking-widest">
            <Radio size={18} className="animate-pulse" /> Sincronizado
          </div>
        )}
      </header>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* ESQUERDA - STATUS */}
        <div className="flex flex-col gap-6">
          <div className="border border-zinc-800 bg-zinc-900/50 p-6 relative">
            <div className="absolute top-0 left-0 w-2 h-2 bg-zinc-500"></div>
            <h2 className="text-xs tracking-widest text-zinc-500 mb-4">STATUS DE PROXIMIDADE</h2>
            
            {isDanger ? (
              <div className="flex items-center gap-3 text-red-500 animate-pulse border border-red-900/50 p-4 bg-red-900/20 shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                <AlertTriangle size={24} />
                <span className="font-bold tracking-widest">COLISÃO IMINENTE</span>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-zinc-400 p-4">
                <Activity size={24} style={{ color: CHIRAL_GOLD }} />
                <span className="tracking-widest">PERÍMETRO SEGURO</span>
              </div>
            )}
          </div>

          <div className="border border-zinc-800 bg-zinc-900/50 p-6 h-full">
            <h2 className="text-xs tracking-widest text-zinc-500 mb-4">ECHO LOGS</h2>
            <div className="flex flex-col gap-2 text-xs">
              {logs.map((log, i) => (
                <div key={i} className="text-zinc-400">
                  <span style={{ color: CHIRAL_GOLD }}>{">"}</span> {log}
                </div>
              ))}
              {isConnected && (
                <div className="text-zinc-600 animate-pulse mt-2">Mapeando terreno em tempo real...</div>
              )}
            </div>
          </div>
        </div>

        {/* CENTRO - RADAR WI-FI / SONAR NAVIO */}
        <div className="col-span-1 md:col-span-2 border border-zinc-800 bg-zinc-900/20 p-6 relative flex flex-col items-center justify-center min-h-[450px] overflow-hidden">
          
          {/* Efeitos Decorativos de Interface */}
          <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2" style={{ borderColor: CHIRAL_GOLD }}></div>
          <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2" style={{ borderColor: CHIRAL_GOLD }}></div>
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2" style={{ borderColor: CHIRAL_GOLD }}></div>
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2" style={{ borderColor: CHIRAL_GOLD }}></div>

          <div className="w-full h-full flex justify-center items-end pb-8 relative">
            
            {/* SVG DO RADAR */}
            <svg viewBox="0 0 600 300" className="w-full max-w-2xl drop-shadow-2xl">
              
              {/* Anéis de Distância (Estilo Sonar/Wi-fi Background) */}
              {[50, 100, 150, 220].map((r, i) => (
                <path
                  key={r}
                  d={createArc(r, 180, 0)}
                  fill="none"
                  stroke="#27272a" 
                  strokeWidth="2"
                  strokeDasharray="8 8"
                />
              ))}

              {/* Linhas Divisórias (Mostram o Campo de Visão de cada Sensor) */}
              <line x1={cx} y1={cy} x2={cx + 250 * Math.cos(120*Math.PI/180)} y2={cy - 250 * Math.sin(120*Math.PI/180)} stroke="#27272a" strokeWidth="2" />
              <line x1={cx} y1={cy} x2={cx + 250 * Math.cos(60*Math.PI/180)} y2={cy - 250 * Math.sin(60*Math.PI/180)} stroke="#27272a" strokeWidth="2" />
              <line x1={cx - 280} y1={cy} x2={cx + 280} y2={cy} stroke="#27272a" strokeWidth="2" />

              {/* Textos de Marcação de Distância */}
              <text x={cx + 5} y={cy - 55} fill="#52525b" fontSize="10" fontFamily="monospace">10cm</text>
              <text x={cx + 5} y={cy - 105} fill="#52525b" fontSize="10" fontFamily="monospace">20cm</text>
              <text x={cx + 5} y={cy - 225} fill="#52525b" fontSize="10" fontFamily="monospace">30cm MAX</text>

              {/* ARCOS DE DETECÇÃO EM TEMPO REAL (O Símbolo de Wi-Fi) */}
              <g className="transition-all duration-300 ease-out">
                {/* Esquerda: 180° a 120° */}
                <path 
                  d={createArc(getRadius(sensorData.E), 180, 120)} 
                  fill="none" 
                  stroke={getColor(sensorData.E)} 
                  strokeWidth="25" 
                  strokeLinecap="round" 
                  opacity={getOpacity(sensorData.E)} 
                  style={{ transition: 'all 0.4s ease-out' }}
                />
                
                {/* Frente: 120° a 60° */}
                <path 
                  d={createArc(getRadius(sensorData.F), 120, 60)} 
                  fill="none" 
                  stroke={getColor(sensorData.F)} 
                  strokeWidth="25" 
                  strokeLinecap="round" 
                  opacity={getOpacity(sensorData.F)}
                  style={{ transition: 'all 0.4s ease-out' }} 
                />
                
                {/* Direita: 60° a 0° */}
                <path 
                  d={createArc(getRadius(sensorData.D), 60, 0)} 
                  fill="none" 
                  stroke={getColor(sensorData.D)} 
                  strokeWidth="25" 
                  strokeLinecap="round" 
                  opacity={getOpacity(sensorData.D)} 
                  style={{ transition: 'all 0.4s ease-out' }}
                />
              </g>

              {/* Ponto Central (O Robô) */}
              <circle cx={cx} cy={cy} r="6" fill={CHIRAL_GOLD} />
              <circle cx={cx} cy={cy} r="20" fill="none" stroke={CHIRAL_GOLD} strokeWidth="1" className="animate-ping" opacity="0.3"/>
            </svg>
          </div>

          {/* DADOS NÚMERICOS */}
          <div className="absolute bottom-6 flex gap-12 text-center bg-[#0B131F]/90 px-8 py-3 border border-zinc-800 backdrop-blur-md rounded-full shadow-lg">
            <div>
              <div className="text-[10px] text-zinc-500 mb-1">SENSOR ESQ</div>
              <div className="font-bold text-xl" style={{ color: sensorData.E <= 5 ? '#ef4444' : CHIRAL_GOLD }}>{sensorData.E} <span className="text-xs">cm</span></div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 mb-1">SENSOR FRENTE</div>
              <div className="font-bold text-xl" style={{ color: sensorData.F <= 5 ? '#ef4444' : CHIRAL_GOLD }}>{sensorData.F} <span className="text-xs">cm</span></div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 mb-1">SENSOR DIR</div>
              <div className="font-bold text-xl" style={{ color: sensorData.D <= 5 ? '#ef4444' : CHIRAL_GOLD }}>{sensorData.D} <span className="text-xs">cm</span></div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}