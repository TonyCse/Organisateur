"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import type { CSSProperties } from "react";
import { useLocalNow } from "@/components/clock";
import { layers } from "@/components/landscape";
import { sceneAt, scenePhotos, type SceneId } from "@/config/scenes";
import type { Background } from "@/lib/background";
import { sceneFade } from "@/lib/motion";
import type { SceneSetting } from "@/lib/settings-schema";

const forced: Record<Exclude<SceneSetting, "AUTO">, SceneId> = {
  DAWN: "dawn",
  DAY: "day",
  DUSK: "dusk",
  NIGHT: "night",
};

type Props = {
  setting: SceneSetting;
  /** Image choisie par l'utilisateur, à la place du paysage. */
  background: Background | null;
};

/** Paysage plein écran, brume et voile. Purement décoratif. */
export function Scene({ setting, background }: Props) {
  const { minutes } = useLocalNow();
  const active = setting === "AUTO" ? sceneAt(minutes) : forced[setting];

  return (
    <div aria-hidden data-scene={active} className="fixed inset-0 -z-10 overflow-hidden bg-night">
      {/* La nouvelle ambiance se fond par-dessus l'ancienne, retirée ensuite. */}
      {background ? (
        <Custom {...background} />
      ) : (
        <AnimatePresence initial={false}>
          <motion.div
            key={active}
            data-scene={active}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { delay: sceneFade.duration, duration: 0 } }}
            transition={sceneFade}
            className="absolute inset-0"
          >
            <Backdrop id={active} />
          </motion.div>
        </AnimatePresence>
      )}
      <div className="absolute inset-0 bg-(image:--scene-veil)" />
    </div>
  );
}

function Custom({ url, veil }: Background) {
  return (
    <>
      {/* Déjà réduite, et privée : l'optimiseur d'images n'y a pas accès. */}
      <Image src={url} alt="" fill preload unoptimized className="object-cover" />
      <div className="absolute inset-0 photo-veil" style={{ "--veil": veil } as CSSProperties} />
    </>
  );
}

function Backdrop({ id }: { id: SceneId }) {
  const photo = scenePhotos[id];
  if (!photo) return <Landscape id={id} />;
  return (
    <>
      <Image src={photo} alt="" fill preload sizes="100vw" className="object-cover" />
      <Mist />
    </>
  );
}

function Mist() {
  return (
    <>
      <div className="absolute -inset-x-1/4 bottom-[22%] h-2/5 animate-mist-far bg-[radial-gradient(closest-side,var(--mist),transparent)]" />
      <div className="absolute -inset-x-1/3 bottom-[4%] h-2/5 animate-mist-near bg-[radial-gradient(closest-side,var(--mist),transparent)]" />
    </>
  );
}

/** Paysage dessiné, en attendant les photos : montagnes, brume, puis sapins. */
function Landscape({ id }: { id: SceneId }) {
  return (
    <div className="absolute inset-0 bg-(image:--sky)">
      <Layers id={id} names={["far", "mid"]} />
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-(image:--fog)" />
      <Mist />
      <Layers id={id} names={["firs-far", "firs-near"]} />
    </div>
  );
}

function Layers({ id, names }: { id: SceneId; names: readonly string[] }) {
  return (
    <svg
      viewBox="0 0 1600 600"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-0 h-3/4 w-full"
    >
      {layers
        .filter((layer) => names.includes(layer.id))
        .map((layer) => (
          <g key={layer.id}>
            {/* Repère fixe : la brume monte à la même hauteur pour tous les arbres. */}
            <linearGradient
              id={`${id}-${layer.id}`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={layer.fade[0]}
              y2={layer.fade[1]}
            >
              <stop offset="0" stopColor={`var(--${layer.id})`} />
              <stop offset="1" stopColor={`var(--${layer.id}-foot)`} />
            </linearGradient>
            <path fill={`url(#${id}-${layer.id})`} d={layer.path} />
          </g>
        ))}
    </svg>
  );
}
