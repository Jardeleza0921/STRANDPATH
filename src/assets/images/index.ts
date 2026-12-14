import heroPhoto from './hero.jpg';
import learningPhoto from './learning.jpg';
import stemPhoto from './stem.jpg';
import abmPhoto from './abm.jpg';
import humssPhoto from './humss.jpg';
import gasPhoto from './gas.jpg';
import ictPhoto from './ict.jpg';
import artsPhoto from './arts.jpg';
import sportsPhoto from './sports.jpg';

/**
 * Locally stored photographs (Unsplash licence: free to use, no attribution
 * required). Files live in `src/assets/images` and are bundled by Vite, so no
 * page depends on an external image host. See `docs/image-credits.md`.
 */

export const heroImage = { src: heroPhoto, alt: 'Students in a classroom listening to their teacher during a lesson' };

export const learningImage = {
  src: learningPhoto,
  alt: 'A stack of school books, an apple and coloured pencils on a wooden desk'
};

export interface StrandVisual {
  src: string;
  alt: string;
}

export const strandVisuals: Record<string, StrandVisual> = {
  stem: {
    src: stemPhoto,
    alt: 'Glass beakers and a flask on a laboratory bench during a science experiment'
  },
  abm: {
    src: abmPhoto,
    alt: 'Two people planning a business on paper beside open laptops'
  },
  humss: {
    src: humssPhoto,
    alt: 'A student with a backpack walking between tall library shelves of books'
  },
  gas: {
    src: gasPhoto,
    alt: 'Open reference books, a notebook and a pen on a desk for general study'
  },
  ict: {
    src: ictPhoto,
    alt: 'Close view of program code on a computer screen'
  },
  'arts-design': {
    src: artsPhoto,
    alt: 'Paint brushes and bright paint on paper in an art studio'
  },
  sports: {
    src: sportsPhoto,
    alt: 'A runner in starting blocks holding a relay baton on a running track'
  }
};

/** Falls back to the general study photo for a strand without its own image. */
export function strandVisual(slug: string): StrandVisual {
  return strandVisuals[slug] ?? learningImage;
}
