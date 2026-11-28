"use client";

import { useState } from "react";
import { Foto } from "./Foto";

export function Galeria({ fotos, alt }: { fotos: string[]; alt: string }) {
  const [actual, setActual] = useState(0);

  return (
    <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-3">
      <Foto
        src={fotos[actual]}
        alt={alt}
        className="aspect-[4/5]"
        prioridad
        sizes="(max-width: 900px) 100vw, 55vw"
      />
      {fotos.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {fotos.map((f, i) => (
            <button
              key={f}
              onClick={() => setActual(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === actual}
              className={`border ${i === actual ? "border-tinta" : "border-transparent"}`}
            >
              <Foto src={f} alt="" className="aspect-square" sizes="100px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
