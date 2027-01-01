function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      if (c & 1) {
        c = (c >>> 1) ^ 0xEDB88320;
      } else {
        c = c >>> 1;
      }
    }
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = data.length;
  const crcData = Buffer.concat([typeBuf, data]);
  const crc = crc32(crcData);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc, 0);
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(len, 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function createSolidPNG(width, height, hexColor, outputPath) {
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bitDepth
  ihdrData[9] = 6; // colorType RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdr = makeChunk('IHDR', ihdrData);

  // Raw pixel data: filter byte (0) + RGBA pixels per row
  const rowSize = width * 4 + 1;
  const rawData = Buffer.alloc(height * rowSize);
  for (let y = 0; y < height; y++) {
    rawData[y * rowSize] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      rawData[y * rowSize + 1 + x * 4] = r;
      rawData[y * rowSize + 1 + x * 4 + 1] = g;
      rawData[y * rowSize + 1 + x * 4 + 2] = b;
      rawData[y * rowSize + 1 + x * 4 + 3] = 255;
    }
  }

  // Compress with zlib
  const zlib = require('zlib');
  const compressed = zlib.deflateSync(rawData);
  const idat = makeChunk('IDAT', compressed);

  // IEND chunk
  const iend = makeChunk('IEND', Buffer.alloc(0));

  // PNG signature
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const buf = Buffer.concat([pngSig, ihdr, idat, iend]);

  require('fs').writeFileSync(outputPath, buf);
  console.log(`Created ${outputPath} (${width}x${height}, ${hexColor}), size: ${buf.length}`);
}

// Create the three icons
createSolidPNG(192, 192, '#f8f8f5', 'public/icon-192.png');
createSolidPNG(512, 512, '#315d42', 'public/icon-512.png');
createSolidPNG(512, 512, '#f8f8f5', 'public/icon-512-maskable.png');

console.log('All PNG files generated!');