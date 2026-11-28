import Link from "next/link";

export default function NoEncontrado() {
  return (
    <div className="mx-auto flex max-w-[600px] flex-col items-center gap-5 px-6 py-24 text-center">
      <h1 className="font-serif text-5xl font-medium">No encontramos esta página</h1>
      <p className="text-tinta-suave">Puede que el producto ya no esté disponible.</p>
      <Link href="/" className="boton boton-lleno">Volver al inicio</Link>
    </div>
  );
}
