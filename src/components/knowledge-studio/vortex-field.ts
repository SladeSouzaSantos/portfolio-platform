/** Mapa vetorial de deslocamento, não uma textura cromática da interface.
 * RGB codifica vetores R/G para o filtro SVG; a paleta visível continua no DS.
 * Orçamento fixo de 192² amostras, independente do número de registros/células. */
export function createVortexField(width: number, height: number, centerY = height / 2) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const pixels = context.createImageData(canvas.width, canvas.height);
  const radius = Math.hypot(width / 2, Math.max(centerY, height - centerY));
  const displacement = Math.max(width, height);
  for (let row = 0; row < canvas.height; row++) {
    for (let column = 0; column < canvas.width; column++) {
      const x = ((column + 0.5) / canvas.width - 0.5) * width;
      const y = (row + 0.5) / canvas.height * height - centerY;
      // A rotação varia com o raio: centro gira mais; bordas desaceleram.
      // Diferente de girar um retângulo, linhas retas descrevem arcos contínuos.
      const angle = 1.15 * Math.pow(Math.max(0, 1 - Math.hypot(x, y) / radius), 1.4);
      const dx = x * Math.cos(angle) - y * Math.sin(angle) - x;
      const dy = x * Math.sin(angle) + y * Math.cos(angle) - y;
      const index = (row * canvas.width + column) * 4;
      pixels.data[index] = Math.round(255 * (0.5 + dx / displacement));
      pixels.data[index + 1] = Math.round(255 * (0.5 + dy / displacement));
      pixels.data[index + 2] = 128;
      pixels.data[index + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return { href: canvas.toDataURL(), displacement };
}
