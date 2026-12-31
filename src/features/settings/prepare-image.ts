import { MAX_BACKGROUND_BYTES, veilFor } from "@/lib/background";

const MAX_SIDE = 2560;
/** Du plus fin au plus léger : la première qualité qui tient dans la limite. */
const QUALITIES = [0.84, 0.7, 0.5, 0.3];
const SAMPLE = 48;

function draw(image: ImageBitmap, width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: width === SAMPLE });
  if (!context) throw new Error("Canvas indisponible");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  return context;
}

function colorsOf(context: CanvasRenderingContext2D) {
  const { data } = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
  return Array.from(
    { length: data.length / 4 },
    (_, i) => [data[i * 4] ?? 0, data[i * 4 + 1] ?? 0, data[i * 4 + 2] ?? 0] as const,
  );
}

/** La couleur du voile vient des tokens, convertie en RVB par le navigateur. */
function nightColor() {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) throw new Error("Canvas indisponible");
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--color-night");
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b] as const;
}

/**
 * Réduit l'image dans le navigateur, ce qui efface aussi ses métadonnées comme
 * le lieu de prise de vue, et calcule le voile qui garde les textes lisibles.
 */
export async function prepareImage(file: File): Promise<{ blob: Blob; veil: number }> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const { canvas } = draw(
    image,
    Math.max(1, Math.round(image.width * scale)),
    Math.max(1, Math.round(image.height * scale)),
  );
  const veil = veilFor(colorsOf(draw(image, SAMPLE, SAMPLE)), nightColor());
  image.close();

  for (const quality of QUALITIES) {
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/jpeg", quality),
    );
    if (blob && blob.size <= MAX_BACKGROUND_BYTES) return { blob, veil };
  }
  throw new Error("Image trop lourde");
}
