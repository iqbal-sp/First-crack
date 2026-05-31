'use client'

import { useEffect, useRef } from 'react'
import { Bean } from '@/lib/types/bean'
import styles from './library.module.css'

type BeanDetailDrawerProps = {
  bean: Bean | null
  isOpen: boolean
  onClose: () => void
}

// Helper to convert strings to Title Case
function toTitleCase(str: string | undefined): string {
  if (!str) return ''
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export default function BeanDetailDrawer({ bean, isOpen, onClose }: BeanDetailDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)

  // Cache the active bean in a ref so details don't pop/disappear during slide-out animations
  const activeBeanRef = useRef<Bean | null>(null)
  if (bean) {
    activeBeanRef.current = bean
  }
  const activeBean = activeBeanRef.current

  // Listen for Escape key press to close the drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Prevent background scrolling & lock/unlock Lenis smooth scroll while open
  useEffect(() => {
    const lenis = (window as any).lenis
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      if (lenis) lenis.stop()
    } else {
      document.body.style.overflow = ''
      if (lenis) lenis.start()
    }
    return () => {
      document.body.style.overflow = ''
      if (lenis) lenis.start()
    }
  }, [isOpen])

  // If no bean has ever been loaded/selected, keep it completely unmounted
  if (!activeBean) return null

  return (
    <>
      {/* Backdrop overlay with premium backdrop blur */}
      <div 
        className={`${styles.drawerBackdrop} ${isOpen ? styles.backdropActive : ''}`} 
        onClick={onClose} 
      />

      {/* Slide-in Drawer Container */}
      <div 
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Coffee details for ${activeBean.name}`}
        className={`${styles.drawerContainer} ${isOpen ? styles.drawerActive : ''}`}
      >
        {/* Header Block */}
        <div className={styles.drawerHeader}>
          <span className={styles.drawerLabel}>/ Bean Archive</span>
          <button 
            onClick={onClose}
            className={styles.drawerCloseButton}
            aria-label="Close details panel"
          >
            ✕ Close <span className={styles.escTip}>[Esc]</span>
          </button>
        </div>

        {/* Content Body */}
        <div className={styles.drawerContent} data-lenis-prevent>
          {/* Coffee Core Title */}
          <div className={styles.coffeeTitleBlock}>
            <span className={styles.roasterSubtitle}>{toTitleCase(activeBean.roaster)}</span>
            <h2 className={styles.coffeeName}>{activeBean.name}</h2>
          </div>

          {/* Real CMS Image */}
          {activeBean.imageUrl && (
            <div className={styles.drawerImageWrapper}>
              <img 
                key={activeBean.id}
                src={`/api/proxy-image?url=${encodeURIComponent(activeBean.imageUrl)}`} 
                alt={activeBean.name} 
                className={styles.drawerImage}
              />
            </div>
          )}

          {/* Luxury Minimal Technical Data Grid */}
          <div className={styles.technicalGrid}>
            <div className={styles.gridCell}>
              <span className={styles.cellLabel}>Origin</span>
              <span className={styles.cellValue}>{activeBean.region || 'Unknown'}</span>
            </div>
            <div className={styles.gridCell}>
              <span className={styles.cellLabel}>Producer</span>
              <span className={styles.cellValue}>{activeBean.producer || 'Various'}</span>
            </div>
            <div className={styles.gridCell}>
              <span className={styles.cellLabel}>Altitude</span>
              <span className={styles.cellValue}>{activeBean.altitude || 'Various'}</span>
            </div>
            <div className={styles.gridCell}>
              <span className={styles.cellLabel}>Variety</span>
              <span className={styles.cellValue}>{activeBean.variety || 'Various'}</span>
            </div>
            <div className={styles.gridCell}>
              <span className={styles.cellLabel}>Process</span>
              <span className={styles.cellValue}>{activeBean.process || 'Unknown'}</span>
            </div>
            <div className={styles.gridCell}>
              <span className={styles.cellLabel}>Roast Type</span>
              <span className={styles.cellValue}>{activeBean.roastFor || 'Filter / Espresso'}</span>
            </div>
          </div>

          {/* Tasting Notes Section */}
          {activeBean.tastingNotes && (
            <div className={styles.tastingNotesSection}>
              <span className={styles.tastingLabel}>Tasting Notes</span>
              <p className={styles.tastingValues}>
                &ldquo;{activeBean.tastingNotes}&rdquo;
              </p>
            </div>
          )}

          {/* Wide Buy CTA Button */}
          {activeBean.roasterLink && (
            <a 
              href={activeBean.roasterLink}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.roasterCtaLink}
            >
              Acquire From {toTitleCase(activeBean.roaster)} ↗
            </a>
          )}
        </div>
      </div>
    </>
  )
}
