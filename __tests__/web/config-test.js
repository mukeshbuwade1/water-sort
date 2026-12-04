import fs from 'fs';
import path from 'path';

import {
  BUG_CATEGORIES,
  FEEDBACK_CATEGORIES,
  LAUNCH_DETAIL_KEYS,
  LIMITS,
} from '../../web/assets/js/config.js';
import { LINK_DETAIL_KEYS, MAX_DETAIL_LENGTH } from '../../src/website/links';

const rules = fs.readFileSync(path.join(__dirname, '../../firestore.rules'), 'utf8');

/** The "  2000   = messageMax" table in the website section of firestore.rules. */
function rulesLimits() {
  const table = {};
  for (const match of rules.matchAll(/^\s*\/\/\s+(\d+)\s+=\s+(\w+)\s*$/gm)) {
    table[match[2]] = Number(match[1]);
  }
  return table;
}

describe('firestore.rules matches web/assets/js/config.js', () => {
  it('lists every limit with the same value', () => {
    const table = rulesLimits();
    for (const [name, value] of Object.entries(LIMITS)) {
      expect([name, table[name]]).toEqual([name, value]);
    }
  });

  it.each([
    ['messageMax', 'isText(d.message, 10, 2000)'],
    ['screenshotMaxChars', 'isText(d.data, 1, 700000)'],
    ['sendIntervalSeconds', "duration.value(60, 's')"],
    ['playerIdMax', "matches('^[A-Za-z0-9]{10,128}$')"],
  ])('uses %s in the rule itself', (_name, snippet) => {
    expect(rules).toContain(snippet);
  });

  it('allows the same categories', () => {
    expect(rules).toContain(`category in [${FEEDBACK_CATEGORIES.map((c) => `'${c}'`).join(', ')}]`);
    expect(rules).toContain(`category in [${BUG_CATEGORIES.map((c) => `'${c}'`).join(', ')}]`);
  });

  it('allows the same launch details', () => {
    expect(rules).toContain(`hasOnly([${LAUNCH_DETAIL_KEYS.map((k) => `'${k}'`).join(', ')}])`);
  });

  it('reads the details the game sends, cut to the same length (src/website/links.ts)', () => {
    expect([...LINK_DETAIL_KEYS]).toEqual([...LAUNCH_DETAIL_KEYS]);
    expect(MAX_DETAIL_LENGTH).toBe(LIMITS.detailMax);
  });
});
