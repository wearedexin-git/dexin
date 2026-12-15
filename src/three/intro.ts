// Ingresso degli oggetti sul mobile, come in pradiplabs.dev:
// dopo una breve pausa ogni oggetto arriva a turno (da sinistra a destra), scende dall'alto rallentando
// e "sboccia" dalla sua base con un leggero rimbalzo; la sua ombra sul piano compare mentre atterra.
// Tempi e curve sono gli stessi della reference: attesa 0,3 s, un oggetto ogni 0,11 s, 0,7 s ciascuno.

import * as THREE from 'three';

const TIMING = { lead: 0.3, gap: 0.11, each: 0.7, lift: 0.9 };

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number, k = 1.6) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
const smoothstep = (t: number, a: number, b: number) => {
  const x = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

interface Item {
  obj: THREE.Object3D;
  order: number;
  y: number;
  /** quota della base dell'oggetto (il punto più basso): l'oggetto cresce da lì, che stia sulla scrivania, sulla mensola o sulla parete */
  base: number;
  scale: THREE.Vector3;
  shadow?: { mat: THREE.Material & { opacity: number }; opacity: number };
}

export function createIntro(objects: THREE.Object3D[], opts: { reduced: boolean; onDone: () => void }) {
  // ordine da sinistra a destra, in base alla posizione nel mondo
  const sorted = objects
    .map((obj) => ({ obj, x: obj.getWorldPosition(new THREE.Vector3()).x }))
    .sort((a, b) => a.x - b.x);
  const items: Item[] = sorted.map(({ obj }, order) => {
    const blob = obj.userData.blob as THREE.Mesh | undefined;
    const shadow = blob ? { mat: blob.material as THREE.Material & { opacity: number }, opacity: (blob.material as THREE.MeshBasicMaterial).opacity } : undefined;
    // 15/12: la base si misura sull'oggetto a grandezza piena, poi si porta nelle coordinate del genitore
    // (le palline stanno in un gruppo: senza questo passaggio partirebbero dal punto sbagliato)
    const low = new THREE.Box3().setFromObject(obj).min;
    const base = obj.parent ? obj.parent.worldToLocal(new THREE.Vector3(obj.getWorldPosition(new THREE.Vector3()).x, low.y, obj.getWorldPosition(new THREE.Vector3()).z)).y : low.y;
    return { obj, order, y: obj.position.y, base: Number.isFinite(base) ? base : 0, scale: obj.scale.clone(), shadow };
  });

  let t = 0;
  let done = opts.reduced;
  const apply = (it: Item, u: number) => {
    const s = Math.max(0.001, easeOutBack(u));
    it.obj.scale.copy(it.scale).multiplyScalar(s);
    // cresce dalla base (che resta ferma al suo posto), più la discesa dall'alto
    it.obj.position.y = it.base + (it.y - it.base) * s + TIMING.lift * (1 - easeOutCubic(Math.min(1, u / 0.75)));
    // 15/12: un oggetto che contiene una luce (la lampada) non si nasconde mai: se il numero di luci cambia, il browser
    // deve ripreparare tutta la grafica e la scena scatta. A grandezza quasi zero non si vede comunque.
    if (!it.obj.userData.introKeepVisible) it.obj.visible = u > 0;
    if (it.shadow) it.shadow.mat.opacity = it.shadow.opacity * smoothstep(u, 0.25, 0.8);
  };
  items.forEach((it) => apply(it, done ? 1 : 0));
  if (done) queueMicrotask(opts.onDone);

  return {
    get done() { return done; },
    /** salta alla fine (un clic o un tasto durante l'ingresso) */
    skip() { t = 99; },
    /** riparte da capo (usato nei test in sviluppo) */
    restart() { t = 0; done = false; items.forEach((it) => apply(it, 0)); },
    /** avanza l'animazione; true finché c'è ancora qualcosa in movimento */
    update(dt: number) {
      if (done) return false;
      t += dt;
      let all = true;
      for (const it of items) {
        const u = THREE.MathUtils.clamp((t - TIMING.lead - it.order * TIMING.gap) / TIMING.each, 0, 1);
        apply(it, u);
        if (u < 1) all = false;
      }
      if (all) {
        items.forEach((it) => { it.obj.scale.copy(it.scale); it.obj.position.y = it.y; });
        done = true;
        opts.onDone();
      }
      return true;
    },
  };
}
