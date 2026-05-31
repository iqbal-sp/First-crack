import { getBeans } from '@/lib/getBeans'
import styles from './library.module.css'
import dynamic from 'next/dynamic'
import LibraryInteractiveGrid from './LibraryInteractiveGrid'

const BgIllustrationCanvas = dynamic(() => import('./BgIllustrationCanvas'), {
  ssr: false
})

export default async function LibrarySection() {
  const beans = await getBeans()

  return (
    <section id="library" className={styles.librarySection}>
      {/* Wrapper utama yang membungkus seluruh content */}
      <div className={styles.contentWrapper}>
        {/* Latar belakang ilustrasi WebGL Canvas */}
        <div className={styles.bgIllustration}>
          <div className={styles.bgIllustrationCanvas}>
            <BgIllustrationCanvas />
          </div>
        </div>

        {/* Div untuk membungkus content heading dan label */}
        <div className={styles.headingWrapper}>
          <span className={styles.libraryLabel}>/ THE LIBRARY</span>
          <h1 className={styles.libraryHeading}>
            A growing list of beans from across the archipelago.
          </h1>
        </div>

        {/* Interactive card grid & popup detail drawer */}
        <LibraryInteractiveGrid beans={beans} />
      </div>
    </section>
  )
}

