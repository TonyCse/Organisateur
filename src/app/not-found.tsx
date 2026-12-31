import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 px-5 text-center">
      <h1 className="text-5xl font-extralight">Page introuvable</h1>
      <Link href="/" className="font-medium text-ice underline underline-offset-4">
        Revenir à aujourd&apos;hui
      </Link>
    </main>
  );
}
