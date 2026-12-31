"use client";

import Image from "next/image";
import { useLocalNow } from "@/components/clock";
import { sceneAt, sceneIds, scenePhotos, type SceneId } from "@/config/scenes";
import type { SceneSetting } from "@/lib/settings-schema";

const forced: Record<Exclude<SceneSetting, "AUTO">, SceneId> = {
  DAWN: "dawn",
  DAY: "day",
  DUSK: "dusk",
  NIGHT: "night",
};

/** Paysage plein écran, brume et voile. Purement décoratif. */
export function Scene({ setting }: { setting: SceneSetting }) {
  const { minutes } = useLocalNow();
  const active = setting === "AUTO" ? sceneAt(minutes) : forced[setting];

  return (
    <div aria-hidden data-scene={active} className="fixed inset-0 -z-10 overflow-hidden bg-night">
      {sceneIds.map((id) => (
        <div
          key={id}
          data-scene={id}
          className="absolute inset-0 transition-opacity duration-(--duration-scene)"
          style={{ opacity: id === active ? 1 : 0 }}
        >
          <Backdrop id={id} active={id === active} />
        </div>
      ))}
      <div className="absolute -inset-x-1/4 bottom-[8%] h-2/5 animate-mist-far bg-[radial-gradient(closest-side,var(--mist),transparent)]" />
      <div className="absolute -inset-x-1/3 -bottom-[8%] h-2/5 animate-mist-near bg-[radial-gradient(closest-side,var(--mist),transparent)]" />
      <div className="absolute inset-0 bg-(image:--scene-veil)" />
    </div>
  );
}

function Backdrop({ id, active }: { id: SceneId; active: boolean }) {
  const photo = scenePhotos[id];
  if (!photo) return <Ridges id={id} />;
  // Seule la photo visible est chargée.
  return active ? (
    <Image src={photo} alt="" fill preload sizes="100vw" className="object-cover" />
  ) : null;
}

const ridges = [
  { id: "far", path: "M0 300L8 296L22 286L30 274L34 264L45 258L53 255L65 253L74 253L84 240L104 239L113 244L130 247L152 250L181 242L194 230L210 215L223 218L230 221L244 214L254 213L262 213L268 213L279 208L294 208L311 215L327 219L337 222L346 228L361 239L376 249L385 261L400 270L423 263L439 256L452 248L465 245L494 236L516 232L527 210L546 186L553 175L562 168L571 158L579 142L593 129L610 124L628 126L640 120L648 123L654 128L665 137L680 150L689 156L701 154L709 161L716 168L721 174L728 180L735 187L742 191L750 200L764 205L779 207L790 220L805 206L815 192L837 174L857 171L867 162L873 147L889 132L898 121L907 117L920 115L930 109L941 95L956 93L967 91L984 77L1010 60L1030 82L1048 90L1057 95L1068 107L1077 124L1086 135L1095 148L1101 166L1127 175L1150 176L1169 176L1181 176L1192 186L1206 202L1221 220L1230 235L1238 231L1249 225L1258 225L1268 223L1279 213L1286 209L1292 203L1297 194L1321 189L1338 175L1347 171L1362 173L1371 178L1377 179L1386 176L1400 170L1414 181L1423 194L1432 210L1442 226L1458 225L1480 237L1493 250L1505 256L1529 263L1542 269L1557 279L1565 282L1573 285L1583 282L1591 287L1600 290V600H0z" },
  { id: "mid", path: "M0 390L19 387L37 377L54 367L73 358L95 360L112 357L132 361L145 375L155 366L168 351L183 343L203 341L211 337L225 327L238 317L260 300L273 305L288 312L301 323L311 341L327 350L337 360L346 370L362 383L381 381L398 389L416 380L430 375L446 387L464 395L498 400L520 400L534 397L551 388L563 378L570 364L577 357L588 353L594 350L605 351L615 354L632 365L650 365L661 361L692 354L715 354L739 335L760 330L786 337L800 351L819 370L833 383L855 395L871 400L892 392L915 390L928 395L936 397L943 398L954 401L968 402L977 411L988 418L1000 420L1037 417L1063 396L1090 387L1113 387L1132 385L1146 392L1163 390L1183 383L1194 373L1203 357L1217 344L1236 333L1248 329L1265 316L1276 306L1290 290L1306 293L1315 304L1329 303L1338 309L1352 304L1365 300L1378 293L1399 293L1438 294L1467 293L1486 309L1506 321L1528 344L1543 360L1579 375L1600 400V600H0z" },
  { id: "near", path: "M0 450L24 450L47 455L65 460L85 464L99 465L117 467L144 467L171 469L193 472L225 483L243 491L257 506L277 512L298 518L311 521L330 520L347 519L371 514L386 508L401 504L413 506L426 509L433 510L441 509L460 498L494 493L515 491L536 482L563 485L592 486L621 480L640 470L666 476L692 477L712 484L724 489L746 495L780 499L825 504L852 518L862 518L877 514L889 517L910 522L924 532L936 540L962 541L980 545L999 544L1013 540L1029 532L1042 528L1059 516L1082 511L1095 501L1106 491L1127 485L1141 480L1170 478L1197 480L1216 484L1244 484L1268 480L1300 480L1323 484L1341 480L1373 468L1392 467L1408 471L1426 473L1450 478L1464 481L1478 485L1500 494L1518 495L1547 498L1567 500L1581 498L1590 499L1600 500V600H0z" },
] as const;

/** Paysage dessiné, en attendant les photos. Chaque crête se fond dans la brume. */
function Ridges({ id }: { id: SceneId }) {
  return (
    <div className="absolute inset-0 bg-(image:--sky)">
      <svg
        viewBox="0 0 1600 600"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-3/4 w-full"
      >
        {ridges.map((ridge) => (
          <g key={ridge.id}>
            <linearGradient id={`${id}-${ridge.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={`var(--ridge-${ridge.id})`} />
              <stop offset="1" stopColor={`var(--ridge-${ridge.id}-foot)`} />
            </linearGradient>
            <path fill={`url(#${id}-${ridge.id})`} d={ridge.path} />
          </g>
        ))}
      </svg>
    </div>
  );
}
