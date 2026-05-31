import { notion, DATABASE_ID } from './notion'
import { Bean } from './types/bean'
import { PageObjectResponse } from '@notionhq/client/build/src/api-endpoints'

function extractText(prop: any): string {
  if (!prop) return ''
  if (prop.type === 'title') return prop.title?.[0]?.plain_text ?? ''
  if (prop.type === 'rich_text') return prop.rich_text?.[0]?.plain_text ?? ''
  if (prop.type === 'select') return prop.select?.name ?? ''
  if (prop.type === 'url') return prop.url ?? ''
  if (prop.type === 'checkbox') return prop.checkbox
  return ''
}

function extractImageUrl(prop: any): string {
  if (!prop || prop.type !== 'files') return ''
  const fileObj = prop.files?.[0]
  if (!fileObj) return ''
  if (fileObj.type === 'file') return fileObj.file?.url ?? ''
  if (fileObj.type === 'external') return fileObj.external?.url ?? ''
  return ''
}

export async function getBeans(): Promise<Bean[]> {
  try {
    const response = await notion.databases.query({
      database_id: DATABASE_ID,
      filter: {
        property: 'Published',
        checkbox: { equals: true },
      },
      sorts: [{ property: 'Name', direction: 'ascending' }],
    })

    return response.results
      .filter((page): page is PageObjectResponse => 'properties' in page)
      .map((page) => {
        const p = page.properties
        return {
          id: page.id,
          name: extractText(p['Name']),
          roaster: extractText(p['Roaster']),
          region: extractText(p['Region']),
          producer: extractText(p['Producer']),
          altitude: extractText(p['Altitude']),
          variety: extractText(p['Variety']),
          process: extractText(p['Process']),
          roastFor: extractText(p['Roast For']),
          tastingNotes: extractText(p['Tasting Notes'] || p['Tasting Notes ']),
          roasterLink: extractText(p['Roaster Link']),
          published: p['Published']?.type === 'checkbox' ? p['Published'].checkbox : false,
          imageUrl: extractImageUrl(p['Files & media']),
        }
      })
  } catch (error) {
    console.error('Error fetching beans from Notion:', error)
    return []
  }
}
