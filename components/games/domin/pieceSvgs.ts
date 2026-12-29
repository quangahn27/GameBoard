// Tự sinh từ assets/pieces/do-min/*.svg (tự vẽ cho GameBoard, xem assets/pieces/CREDITS.md) bằng scripts/gen-piece-svgs.mjs.
// Không sửa tay: sửa file SVG rồi chạy lại script.

export const DOMIN_SVGS: Record<string, string> = {
  "flag": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path d=\"M26 84h38a4 4 0 0 1 4 4v2H22v-2a4 4 0 0 1 4-4z\" fill=\"#2A1B0E\"/><rect x=\"38\" y=\"12\" width=\"7\" height=\"74\" rx=\"3.5\" fill=\"#2A1B0E\"/><path d=\"M45 14 80 33 45 53z\" fill=\"#D9332A\" stroke=\"#7E1712\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M49 21 66 31 49 32z\" fill=\"#FF8A78\" fill-opacity=\"0.7\"/></svg>",
  "mine": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path d=\"M50 10v80M10 50h80M22 22l56 56M78 22 22 78\" stroke=\"#B9AFA2\" stroke-width=\"8\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"50\" cy=\"50\" r=\"27\" fill=\"#D8CFC2\" stroke=\"#8D8377\" stroke-width=\"3\"/><circle cx=\"50\" cy=\"50\" r=\"10\" fill=\"#5A5048\"/><circle cx=\"41\" cy=\"39\" r=\"6\" fill=\"#FFFFFF\"/></svg>",
};
