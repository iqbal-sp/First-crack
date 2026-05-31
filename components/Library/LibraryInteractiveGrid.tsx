'use client'

import { useState } from 'react'
import { Bean } from '@/lib/types/bean'
import styles from './library.module.css'
import BeanDetailDrawer from './BeanDetailDrawer'

type LibraryInteractiveGridProps = {
  beans: Bean[]
}

export default function LibraryInteractiveGrid({ beans }: LibraryInteractiveGridProps) {
  const [selectedBean, setSelectedBean] = useState<Bean | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  // Pembagian per row, maksimal 5 item per row
  const chunkedBeans: Bean[][] = []
  for (let i = 0; i < beans.length; i += 5) {
    chunkedBeans.push(beans.slice(i, i + 5))
  }

  const handleCardClick = (bean: Bean) => {
    setSelectedBean(bean)
    setIsDrawerOpen(true)
  }

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false)
  }

  return (
    <>
      {/* Div untuk membungkus library (cms) */}
      <div className={styles.cmsWrapper}>
        {chunkedBeans.length === 0 ? (
          <div className={styles.noBeans}>No beans found in the database.</div>
        ) : (
          chunkedBeans.map((rowBeans: Bean[], rowIndex: number) => (
            <div key={rowIndex} className={styles.beanRow}>
              {/* Baris item dengan gap 52px */}
              <div className={styles.beanRowItems}>
                {rowBeans.map((bean: Bean) => (
                  <button 
                    key={bean.id} 
                    className={styles.beanCard}
                    onClick={() => handleCardClick(bean)}
                    aria-label={`View details for ${bean.name}`}
                  >
                    {bean.imageUrl ? (
                      <img 
                        src={`/api/proxy-image?url=${encodeURIComponent(bean.imageUrl)}`} 
                        alt={bean.name} 
                        className={styles.beanImage} 
                      />
                    ) : (
                      <div className={styles.imagePlaceholder}>
                        <span className={styles.placeholderText}>{bean.name}</span>
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* SVG Pembatas Baris di bagian bawah setiap row */}
              <div className={styles.rowSeparator}>
                <svg 
                  width="100%" 
                  height="35" 
                  viewBox="0 0 1200 35" 
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                  preserveAspectRatio="none"
                  className={styles.shelfSvg}
                >
                  <g filter={`url(#filter0_ii_225_87_${rowIndex})`}>
                    <rect width="100%" height="35" rx="9" fill="#64574E"/>
                  </g>
                  <defs>
                    <filter 
                      id={`filter0_ii_225_87_${rowIndex}`} 
                      x="0" 
                      y="-2" 
                      width="100%" 
                      height="41" 
                      filterUnits="userSpaceOnUse" 
                      colorInterpolationFilters="sRGB"
                    >
                      <feFlood floodOpacity="0" result="BackgroundImageFix"/>
                      <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>
                      <feColorMatrix 
                        in="SourceAlpha" 
                        type="matrix" 
                        values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" 
                        result="hardAlpha"
                      />
                      <feOffset dy="6"/>
                      <feGaussianBlur stdDeviation="2"/>
                      <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1"/>
                      <feColorMatrix 
                        type="matrix" 
                        values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.15 0"
                      />
                      <feBlend mode="normal" in2="shape" result="effect1_innerShadow_225_87"/>
                      <feColorMatrix 
                        in="SourceAlpha" 
                        type="matrix" 
                        values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" 
                        result="hardAlpha"
                      />
                      <feOffset dx="1.5" dy="-2"/>
                      <feGaussianBlur stdDeviation="1.5"/>
                      <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1"/>
                      <feColorMatrix 
                        type="matrix" 
                        values="0 0 0 0 0.272418 0 0 0 0 0.213587 0 0 0 0 0.172857 0 0 0 0.7 0"
                      />
                      <feBlend mode="normal" in2="effect1_innerShadow_225_87" result="effect2_innerShadow_225_87"/>
                    </filter>
                  </defs>
                </svg>
                
                {/* Kustom SVG Shadow */}
                <div className={styles.shadowWrapper}>
                  <svg 
                    width="100%" 
                    height="172" 
                    viewBox="0 0 1073 172" 
                    fill="none" 
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                  >
                    <path 
                      d="M0 0H1073L981.525 172H91.4748L0 0Z" 
                      fill={`url(#paint0_linear_263_68_${rowIndex})`}
                    />
                    <defs>
                      <linearGradient 
                        id={`paint0_linear_263_68_${rowIndex}`} 
                        x1="490.763" 
                        y1="0" 
                        x2="490.763" 
                        y2="172" 
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop stopColor="#262321"/>
                        <stop offset="1" stopColor="#262321" stopOpacity="0"/>
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Side details drawer */}
      <BeanDetailDrawer 
        bean={selectedBean} 
        isOpen={isDrawerOpen} 
        onClose={handleCloseDrawer} 
      />
    </>
  )
}
