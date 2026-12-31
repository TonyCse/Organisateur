"use client";

export default function ErrorPage() {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 px-5 text-center">
      <h1 className="text-5xl font-extralight">Un problème est survenu</h1>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="pressable mx-auto h-12 rounded-control bg-ink px-5 font-semibold text-night"
      >
        Recharger la page
      </button>
    </main>
  );
}
