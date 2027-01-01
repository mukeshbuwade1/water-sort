import fs from 'fs';
import path from 'path';

import { NOTIFICATIONS_PLUGIN_OPTIONS } from '../app.config';

describe('the reminders status bar icon', () => {
  const png = fs.readFileSync(path.join(__dirname, '..', NOTIFICATIONS_PLUGIN_OPTIONS.icon));

  it('is a 96 x 96 PNG with transparency', () => {
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
    // The IHDR chunk: width and height as big-endian 32-bit numbers, then bit depth and colour type.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([96, 96]);
    // Colour type 6 is RGBA.
    expect(png[25]).toBe(6);
  });
});
