// A bar along the top of a short-lived ledge that shrinks as it runs out, so
// the player can see how long Midge has.
export function drawCountdownBar(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, left: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y - 0.035, width * left, 0.035)
}
