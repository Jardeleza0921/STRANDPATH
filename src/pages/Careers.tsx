import React from 'react';
import { CareerDirectory } from '../components/careers/CareerDirectory';
import { Button } from '../components/ui/Button';
import { DIRECTORY_COUNTS } from '../../shared/careers/directory.js';

export function Careers() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-content px-6 py-16 sm:py-20">
          <p className="text-[13px] font-medium text-brand">Careers and education pathways</p>
          <h1 className="mt-3 max-w-3xl text-[38px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[44px]">
            {DIRECTORY_COUNTS.careers} careers, each linked to study and training routes.
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">
            Search any career in the directory, whatever your current strand or recommendation. Every record shows the related SHS clusters,
            college programmes, TESDA qualifications and licences, with the official agency source.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/register">Start the assessment</Button>
            <Button to="/curriculum" variant="secondary">See the SHS structure</Button>
          </div>
        </div>
      </section>

      <section className="bg-surface">
        <div className="mx-auto max-w-content px-6 py-12">
          <CareerDirectory />
        </div>
      </section>
    </>
  );
}
