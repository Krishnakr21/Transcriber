import type { Metadata } from 'next';
import SharedTranscript from '../../../../components/SharedTranscript';

// People share these with a link. They are private, so search engines must not list them.
export const metadata: Metadata = { title: 'Transcript', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <SharedTranscript id={(await params).id} />
    </div>
  );
}
