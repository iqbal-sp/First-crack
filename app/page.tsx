import dynamic from 'next/dynamic';
import Hero from '@/components/Hero/Hero';
import LibrarySection from '@/components/Library/LibrarySection';

export const revalidate = 60; // ISR: regenerate page every 60 seconds to refresh Notion S3 image links

const DiscoverySection = dynamic(
  () => import('@/components/Discovery/DiscoverySection'),
  { ssr: false }
);

export default function Home() {
  return (
    <main>
      <Hero />
      {/* Shared stacking context: the story scrolls up off the sticky Library
          beneath it, and the transparent liquid wipe clip-masks the reveal
          (mirrors the hero → story reveal). */}
      <div className="story-reveal-stack" style={{ position: 'relative' }}>
        <DiscoverySection />
        <LibrarySection />
      </div>
    </main>
  );
}
