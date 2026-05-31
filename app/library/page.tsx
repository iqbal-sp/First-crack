import { getBeans } from '@/lib/getBeans'
import { Bean } from '@/lib/types/bean'
import styles from './library.module.css'

export const revalidate = 60 // ISR: regenerate setiap 60 detik

export default async function LibraryPage() {
  const beans = await getBeans()

  return (
    <main>
      <section id="library" className={styles.librarySection}>
        {/* Wrapper utama yang membungkus seluruh content */}
        <div className={styles.contentWrapper}>
          
          {/* Div untuk membungkus content heading dan label */}
          <div className={styles.headingWrapper}>
            <span className={styles.libraryLabel}>/ THE LIBRARY</span>
            <h1 className={styles.libraryHeading}>
              A growing list of beans from across the archipelago.
            </h1>
          </div>

          {/* Div untuk membungkus library (cms) */}
          <div className={styles.cmsWrapper}>
            <ul className={styles.beanList}>
              {beans.length === 0 ? (
                <li className={styles.noBeans}>No beans found in the database.</li>
              ) : (
                beans.map((bean: Bean) => (
                  <li key={bean.id} className={styles.beanCard}>
                    <strong className={styles.beanName}>{bean.name}</strong>
                    <div className={styles.beanMeta}>
                      <span className={styles.beanDetails}>{bean.region} · {bean.process}</span>
                      <span className={styles.beanRoaster}>By {bean.roaster}</span>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>

        </div>
      </section>
    </main>
  )
}
