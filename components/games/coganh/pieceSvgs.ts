// Tự sinh từ assets/pieces/co-ganh/*.svg (tự vẽ cho GameBoard, xem assets/pieces/CREDITS.md) bằng scripts/gen-piece-svgs.mjs.
// Không sửa tay: sửa file SVG rồi chạy lại script.

export const GANH_SVGS: Record<string, string> = {
  "a": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><defs><radialGradient id=\"g\" cx=\"0.38\" cy=\"0.32\" r=\"0.75\"><stop offset=\"0\" stop-color=\"#FF8A8A\"/><stop offset=\"0.6\" stop-color=\"#D7263D\"/><stop offset=\"1\" stop-color=\"#8E1022\"/></radialGradient></defs><circle cx=\"50\" cy=\"50\" r=\"45\" fill=\"url(#g)\" stroke=\"#5E0A16\" stroke-width=\"4\"/><circle cx=\"50\" cy=\"50\" r=\"33\" fill=\"none\" stroke=\"#5E0A16\" stroke-width=\"2.5\" opacity=\"0.45\"/></svg>",
  "b": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><defs><radialGradient id=\"g\" cx=\"0.38\" cy=\"0.32\" r=\"0.75\"><stop offset=\"0\" stop-color=\"#8FB4FF\"/><stop offset=\"0.6\" stop-color=\"#1E5BD8\"/><stop offset=\"1\" stop-color=\"#0F3389\"/></radialGradient></defs><circle cx=\"50\" cy=\"50\" r=\"45\" fill=\"url(#g)\" stroke=\"#0A2160\" stroke-width=\"4\"/><circle cx=\"50\" cy=\"50\" r=\"33\" fill=\"none\" stroke=\"#0A2160\" stroke-width=\"2.5\" opacity=\"0.45\"/></svg>",
};
