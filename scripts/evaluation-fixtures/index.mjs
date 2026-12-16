import stem from './stem.mjs';
import abm from './abm.mjs';
import humss from './humss.mjs';
import gas from './gas.mjs';
import ict from './ict.mjs';
import artsDesign from './arts-design.mjs';
import sports from './sports.mjs';

export const EVALUATION_FIXTURES = {
  ...stem,
  ...abm,
  ...humss,
  ...gas,
  ...ict,
  ...artsDesign,
  ...sports
};

export function sampleAnswer(slug) {
  return EVALUATION_FIXTURES[slug]?.correctAlt ?? '';
}
