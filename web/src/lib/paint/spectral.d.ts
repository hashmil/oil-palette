// spectral.js 3.0.0 (MIT, Ronald van Wijnen; licence in spectral-LICENSE.txt)
// ships no types. Only what the app uses.
declare module "spectral.js" {
  export class Color {
    constructor(hex: string);
    tintingStrength: number;
    readonly OKLab: [number, number, number];
    toString(): string;
  }
  export function mix(...colours: [Color, number][]): Color;
}
