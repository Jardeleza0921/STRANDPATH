import React from 'react';
import { CareerDirectory } from '../../components/careers/CareerDirectory';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/Primitives';
import { DIRECTORY_COUNTS } from '../../../shared/careers/directory.js';

export function CareerExplorer() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore my future"
        title="Career and education directory"
        description={
          <>
            {DIRECTORY_COUNTS.careers} career records across {DIRECTORY_COUNTS.categories} categories, each linked to SHS clusters, college
            programmes and TESDA qualifications. Search any career, even one outside your current recommendation.
          </>
        }
        actions={<Button to="/app/guidance" variant="secondary">Ask the guide</Button>}
      />
      <CareerDirectory />
    </div>
  );
}
