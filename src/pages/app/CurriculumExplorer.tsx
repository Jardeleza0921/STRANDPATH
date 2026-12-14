import React from 'react';
import { CurriculumView } from '../../components/curriculum/CurriculumView';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/Primitives';
import { listClusters } from '../../../shared/curriculum/philippines.js';

export function CurriculumExplorer() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Philippine curriculum"
        title="Strengthened SHS and MATATAG reference"
        description={
          <>
            Two tracks, {listClusters().length} elective clusters and the official transition rules for SY 2026–2027. The seven STRANDPATH
            strands appear as legacy exploration categories, clearly separated from the current structure.
          </>
        }
        actions={<Button to="/app/guidance" variant="secondary">Ask the guide</Button>}
      />
      <CurriculumView />
    </div>
  );
}
