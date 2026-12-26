/** Beschreibt ein Upgrade in den Datendateien der Objekte. */
export interface UpgradeData<Branch extends string = string> {
  /** Zweig im Skilltree. „Mehr Geld“ gehört zum Stamm. */
  branch: Branch | 'trunk';
  /** Platz im Zweig: Spalte (0 bis 1) und Zeile. */
  slot: readonly [number, number];
  /** Preis je Stufe. */
  costs: readonly number[];
  /** Davon muss jeweils mindestens eine Stufe gekauft sein. */
  requires: readonly string[];
  /** 0.2 heißt: 20 % mehr Geld pro Klick. Mehrere Upgrades multiplizieren sich. */
  clickBonus?: number;
  /** 0.1 heißt: 10 % kürzere Abklingzeit. */
  cooldownCut?: number;
}

export interface Upgrade<Id extends string = string, Branch extends string = string>
  extends UpgradeData<Branch> {
  id: Id;
  requires: readonly Id[];
}
