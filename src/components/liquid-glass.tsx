"use client";

import { useEffect, useRef } from "react";
import { lensMap, MAX_SHIFT } from "@/lib/lens";

const SVG = "http://www.w3.org/2000/svg";
/** Une demi-définition suffit : la déviation varie lentement. */
const MAP_SCALE = 0.5;
/** Le rouge dévie moins que le bleu : un liseré irisé très fin sur l'arête. */
const CHANNELS = [
  { name: "r", bend: 0.94, matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "g", bend: 1, matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "b", bend: 1.06, matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
] as const;

/**
 * Seuls les navigateurs Chromium appliquent un filtre SVG à ce qui se trouve
 * derrière un élément. Ailleurs, la plaque garde flou, reflets et ombre.
 */
const canRefract = () =>
  "userAgentData" in navigator && CSS.supports("backdrop-filter", "url(#a)");

const idle = () =>
  new Promise<void>((done) => requestIdleCallback(() => done(), { timeout: 500 }));

function node(name: string, attributes: Record<string, string | number>, parent: Element) {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  parent.append(element);
  return element;
}

function mapUrl(width: number, height: number, radius: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * MAP_SCALE));
  canvas.height = Math.max(1, Math.round(height * MAP_SCALE));
  const data = lensMap(canvas.width, canvas.height, radius, MAP_SCALE);
  canvas.getContext("2d")?.putImageData(new ImageData(data, canvas.width, canvas.height), 0, 0);
  return canvas.toDataURL();
}

function buildFilter(defs: Element, id: string, url: string, width: number, height: number) {
  const box = { x: 0, y: 0, width, height };
  const filter = node(
    "filter",
    { id, ...box, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" },
    defs,
  );
  node("feImage", { href: url, ...box, preserveAspectRatio: "none", result: "map" }, filter);
  for (const { name, bend, matrix } of CHANNELS) {
    node(
      "feDisplacementMap",
      {
        in: "SourceGraphic",
        in2: "map",
        scale: MAX_SHIFT * 2 * bend,
        xChannelSelector: "R",
        yChannelSelector: "G",
      },
      filter,
    );
    node("feColorMatrix", { values: matrix, result: name }, filter);
  }
  node("feBlend", { in: "r", in2: "g", mode: "screen", result: "rg" }, filter);
  node("feBlend", { in: "rg", in2: "b", mode: "screen" }, filter);
  return filter;
}

/** Donne à chaque plaque `.glass` une lentille à ses dimensions. */
export function LiquidGlass() {
  const defs = useRef<SVGDefsElement>(null);

  useEffect(() => {
    const root = defs.current;
    if (!root || !canRefract()) return;

    const lenses = new Map<HTMLElement, { size: string; filter?: Element }>();
    let count = 0;
    let frame = 0;
    let queue = Promise.resolve();

    const fit = async (plate: HTMLElement) => {
      const lens = lenses.get(plate);
      const { offsetWidth: width, offsetHeight: height } = plate;
      const size = `${width}x${height}`;
      if (!lens || !width || !height || lens.size === size) return;
      lens.size = size;

      // Une plaque à la fois, quand le navigateur est libre : le démarrage reste fluide.
      queue = queue.then(idle);
      await queue;
      if (lens.size !== size || !lenses.has(plate)) return;
      const url = mapUrl(width, height, parseFloat(getComputedStyle(plate).borderTopLeftRadius));
      // Décodée d'avance : le filtre ne s'affiche jamais avec une carte vide.
      const image = new Image();
      image.src = url;
      await image.decode().catch(() => {});
      if (lens.size !== size || !lenses.has(plate)) return;

      const id = `lentille-${count++}`;
      const previous = lens.filter;
      lens.filter = buildFilter(root, id, url, width, height);
      plate.style.setProperty("--refraction", `url(#${id})`);
      previous?.remove();
    };

    const resize = new ResizeObserver((entries) => {
      for (const { target } of entries) void fit(target as HTMLElement);
    });
    const scan = () => {
      frame = 0;
      for (const [plate, lens] of lenses) {
        if (plate.isConnected) continue;
        resize.unobserve(plate);
        lens.filter?.remove();
        lenses.delete(plate);
      }
      for (const plate of document.querySelectorAll<HTMLElement>(".glass")) {
        if (lenses.has(plate)) continue;
        lenses.set(plate, { size: "" });
        resize.observe(plate);
      }
    };
    const mutations = new MutationObserver(() => {
      frame ||= requestAnimationFrame(scan);
    });

    scan();
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      resize.disconnect();
      for (const [plate, lens] of lenses) {
        plate.style.removeProperty("--refraction");
        lens.filter?.remove();
      }
    };
  }, []);

  return (
    <svg aria-hidden className="pointer-events-none absolute size-0">
      <defs ref={defs} />
    </svg>
  );
}
