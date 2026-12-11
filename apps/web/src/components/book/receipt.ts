/** Draws a booking receipt as a PNG (easy to keep in a phone's gallery or share) and downloads it. */

export type ReceiptData = {
  restaurant: string;
  title: string;
  confirmed: string;
  code: string;
  rows: [label: string, value: string][];
  address: string;
  phone: string;
  policy: string;
  footer: string;
  filename: string;
};

const WIDTH = 600;
const HEIGHT = 860;
const SCALE = 2;
const PAD = 56;
const COLOR = {
  laminate: "#eef2f0",
  card: "#ffffff",
  ink: "#16232d",
  pencil: "#55626c",
  rule: "#d3dbd7",
  bottle: "#1d5a48",
};

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function draw(ctx: CanvasRenderingContext2D, r: ReceiptData, body: string, heading: string): void {
  ctx.fillStyle = COLOR.laminate;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // The ticket: a card with a green header band and a perforation between code and details.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(24, 24, WIDTH - 48, HEIGHT - 48, 18);
  ctx.clip();
  ctx.fillStyle = COLOR.card;
  ctx.fillRect(24, 24, WIDTH - 48, HEIGHT - 48);
  ctx.fillStyle = COLOR.bottle;
  ctx.fillRect(24, 24, WIDTH - 48, 116);
  ctx.restore();
  ctx.strokeStyle = COLOR.rule;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(24.5, 24.5, WIDTH - 49, HEIGHT - 49, 18);
  ctx.stroke();

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 34px ${heading}`;
  ctx.fillText(r.restaurant, PAD, 86);
  ctx.font = `500 16px ${body}`;
  ctx.fillText(r.title, PAD, 116);

  ctx.fillStyle = COLOR.pencil;
  ctx.font = `500 17px ${body}`;
  ctx.fillText(r.confirmed, PAD, 190);
  ctx.fillStyle = COLOR.bottle;
  ctx.font = `700 60px ${heading}`;
  ctx.fillText(r.code, PAD, 256);

  const perforation = 300;
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = COLOR.rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, perforation);
  ctx.lineTo(WIDTH - 48, perforation);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COLOR.laminate;
  for (const x of [24, WIDTH - 24]) {
    ctx.beginPath();
    ctx.arc(x, perforation, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  let y = 352;
  for (const [label, value] of r.rows) {
    ctx.fillStyle = COLOR.pencil;
    ctx.font = `400 17px ${body}`;
    ctx.fillText(label, PAD, y);
    ctx.fillStyle = COLOR.ink;
    ctx.font = `600 20px ${body}`;
    ctx.fillText(value, 200, y);
    y += 46;
  }

  y += 14;
  ctx.strokeStyle = COLOR.rule;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD, y);
  ctx.lineTo(WIDTH - PAD, y);
  ctx.stroke();
  y += 40;

  ctx.fillStyle = COLOR.ink;
  ctx.font = `400 16px ${body}`;
  ctx.fillText(r.address, PAD, y);
  ctx.fillText(r.phone, PAD, y + 26);
  y += 66;
  ctx.fillStyle = COLOR.pencil;
  ctx.font = `400 15px ${body}`;
  for (const line of wrap(ctx, r.policy, WIDTH - PAD * 2)) {
    ctx.fillText(line, PAD, y);
    y += 22;
  }
  ctx.fillStyle = COLOR.bottle;
  ctx.font = `600 17px ${body}`;
  ctx.fillText(r.footer, PAD, HEIGHT - 64);
}

export async function downloadReceipt(receipt: ReceiptData): Promise<void> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.scale(SCALE, SCALE);

  const style = getComputedStyle(document.body);
  const body = style.fontFamily;
  const devanagari = style.getPropertyValue("--font-devanagari").trim();
  const bricolage = style.getPropertyValue("--font-bricolage").trim();
  const heading = [bricolage, devanagari, "sans-serif"].filter(Boolean).join(", ");
  draw(ctx, receipt, body, heading);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not encode the receipt");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = receipt.filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
