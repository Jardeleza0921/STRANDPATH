import React from 'react';
import { CurriculumView } from '../components/curriculum/CurriculumView';
import { Button } from '../components/ui/Button';
import { listClusters } from '../../shared/curriculum/philippines.js';

export function Curriculum() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-content px-6 py-16 sm:py-20">
          <p className="text-[13px] font-medium text-brand">Philippine curriculum reference</p>
          <h1 className="mt-3 max-w-3xl text-[38px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[44px]">
            The current senior high school structure, with its official sources.
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">
            The Strengthened SHS curriculum has two tracks and {listClusters().length} elective clusters. The seven familiar strands are kept as
            exploration categories, clearly labelled as legacy.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/register">Start exploring</Button>
            <Button to="/careers" variant="secondary">Career directory</Button>
          </div>
        </div>
      </section>

      <section className="bg-surface">
        <div className="mx-auto max-w-content px-6 py-12">
          <CurriculumView />
        </div>
      </section>
    </>
  );
}
