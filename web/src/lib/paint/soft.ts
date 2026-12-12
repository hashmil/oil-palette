// Soft (blurred) drawing without ctx.filter, which iOS Safari may not support.
// The shape is drawn far off to the side and its shadow is thrown back into place.
// sigma is in canvas device pixels.
export function soft(
  ctx: CanvasRenderingContext2D,
  sigma: number,
  colour: string,
  draw: () => void,
) {
  if (sigma < 0.3) {
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = colour;
    draw();
    ctx.restore();
    return;
  }
  const m = ctx.getTransform();
  const OFF = 30000;
  ctx.save();
  ctx.shadowColor = colour;
  ctx.shadowBlur = sigma * 2;
  ctx.shadowOffsetX = OFF;
  ctx.shadowOffsetY = 0;
  ctx.translate(-OFF / m.a, 0);
  ctx.fillStyle = ctx.strokeStyle = "#000";
  draw();
  ctx.restore();
}
