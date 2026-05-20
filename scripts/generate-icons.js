const fs = require('fs');

const sizes = [192, 512];

sizes.forEach(s => {
  const rx = Math.round(s * 0.2);
  const textY = Math.round(s * 0.65);
  const fontSize = Math.round(s * 0.5);
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">`,
    `  <rect width="${s}" height="${s}" rx="${rx}" fill="#16a34a"/>`,
    `  <text x="${s/2}" y="${textY}" font-size="${fontSize}" text-anchor="middle" font-family="Arial" fill="white" font-weight="bold">F</text>`,
    `</svg>`
  ].join('\n');
  
  fs.writeFileSync(`public/icons/icon-${s}x${s}.svg`, svg);
  console.log(`Created icon-${s}x${s}.svg`);
});
