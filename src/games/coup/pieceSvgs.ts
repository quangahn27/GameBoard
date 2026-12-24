// Tự sinh từ assets/pieces/co-up/*.svg (tự vẽ cho GameBoard, xem assets/pieces/CREDITS.md) bằng scripts/gen-piece-svgs.mjs.
// Không sửa tay: sửa file SVG rồi chạy lại script.

export const UP_SVGS: Record<string, string> = {
  "bBack": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><circle r=\"48.5\" cx=\"50\" cy=\"50\" stroke-width=\"3\" stroke=\"#000\" fill=\"#C98B4F\"/><circle r=\"43.5\" cx=\"50\" cy=\"50\" stroke-width=\"3\" stroke=\"#000\" fill=\"#B5773C\"/><g fill=\"none\" stroke=\"#8A5626\" stroke-width=\"2.5\" opacity=\"0.8\"><path d=\"M50 22 L78 50 L50 78 L22 50 Z\"/><path d=\"M50 34 L66 50 L50 66 L34 50 Z\"/></g><circle r=\"4\" cx=\"50\" cy=\"50\" fill=\"#000\"/></svg>",
  "rBack": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><circle r=\"48.5\" cx=\"50\" cy=\"50\" stroke-width=\"3\" stroke=\"#000\" fill=\"#C98B4F\"/><circle r=\"43.5\" cx=\"50\" cy=\"50\" stroke-width=\"3\" stroke=\"#c00\" fill=\"#B5773C\"/><g fill=\"none\" stroke=\"#8A5626\" stroke-width=\"2.5\" opacity=\"0.8\"><path d=\"M50 22 L78 50 L50 78 L22 50 Z\"/><path d=\"M50 34 L66 50 L50 66 L34 50 Z\"/></g><circle r=\"4\" cx=\"50\" cy=\"50\" fill=\"#c00\"/></svg>",
};
