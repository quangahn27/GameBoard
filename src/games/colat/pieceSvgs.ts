// Tự sinh từ assets/pieces/co-lat/*.svg (tự vẽ cho GameBoard, xem assets/pieces/CREDITS.md) bằng scripts/gen-piece-svgs.mjs.
// Không sửa tay: sửa file SVG rồi chạy lại script.

export const LAT_SVGS: Record<string, string> = {
  "black": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><defs><radialGradient id=\"g\" cx=\"0.38\" cy=\"0.32\" r=\"0.8\"><stop offset=\"0\" stop-color=\"#5A5A5A\"/><stop offset=\"0.6\" stop-color=\"#1C1C1C\"/><stop offset=\"1\" stop-color=\"#000000\"/></radialGradient></defs><circle cx=\"50\" cy=\"50\" r=\"45\" fill=\"url(#g)\" stroke=\"#000000\" stroke-width=\"3\"/></svg>",
  "white": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><defs><radialGradient id=\"g\" cx=\"0.38\" cy=\"0.32\" r=\"0.8\"><stop offset=\"0\" stop-color=\"#FFFFFF\"/><stop offset=\"0.6\" stop-color=\"#ECECEC\"/><stop offset=\"1\" stop-color=\"#BDBDBD\"/></radialGradient></defs><circle cx=\"50\" cy=\"50\" r=\"45\" fill=\"url(#g)\" stroke=\"#6B6B6B\" stroke-width=\"3\"/></svg>",
};
