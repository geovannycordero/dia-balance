export type ChartImage = { dataUrl: string; aspectRatio: number };

/**
 * Rasterizes a Recharts chart, which works because Recharts writes hex colors as SVG attributes.
 * html2canvas can't be used here: it throws on the lab() and oklch() colors Tailwind 4 produces.
 */
export async function svgToPng(svg: SVGSVGElement, scale = 2): Promise<ChartImage> {
  const { width, height } = svg.getBoundingClientRect();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.style.fontFamily = 'Helvetica, Arial, sans-serif';

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  return { dataUrl: canvas.toDataURL('image/png'), aspectRatio: width / height };
}
