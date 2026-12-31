import { isJpeg, MAX_BACKGROUND_BYTES, veilSchema } from "@/lib/background";
import { readBackground, saveBackground } from "@/server/dal/background";
import { getCurrentUser } from "@/server/dal/session";

export async function GET() {
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });
  const data = await readBackground();
  if (!data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}

/** Une route plutôt qu'une Server Action, dont le corps est limité à 1 Mo. */
export async function PUT(request: Request) {
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });

  const veil = veilSchema.safeParse(new URL(request.url).searchParams.get("voile"));
  // Refusé d'après l'en-tête avant lecture, puis d'après la taille réelle.
  const announced = Number(request.headers.get("content-length"));
  if (!veil.success || announced > MAX_BACKGROUND_BYTES) return new Response(null, { status: 400 });
  const data = new Uint8Array(await request.arrayBuffer());
  if (data.length > MAX_BACKGROUND_BYTES || !isJpeg(data)) {
    return new Response(null, { status: 400 });
  }

  try {
    await saveBackground(data, veil.data);
  } catch (error) {
    console.error("Image de fond", error);
    return new Response(null, { status: 500 });
  }
  return new Response(null, { status: 204 });
}
