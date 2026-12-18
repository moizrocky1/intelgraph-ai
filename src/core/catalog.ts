import type { Source } from './types.ts'
const survey = 'https://survey.stackoverflow.co/'
const census = 'https://www2.census.gov/retail/releases/historical/ecomm/'
export const catalog: Source[] = [
  {
    id: 'adoption',
    title: 'Developer Survey 2025',
    origin: 'Stack Overflow',
    date: '2025',
    url: survey + '2025/ai',
    locator: 'Section 3.1 · Sentiment and usage',
    note: 'In the 2025 survey, 84% of respondents used or planned to use AI tools for development. Among professional developers surveyed, 51% reported daily use. These are different measures.',
  },
  {
    id: 'methods',
    title: 'Survey methodology',
    origin: 'Stack Overflow',
    date: '2025',
    url: survey + '2025/methodology',
    locator: 'Section 6.1 · Recruitment',
    note: 'Stack Overflow recruited mainly through its own channels, favoring highly engaged users. The survey included 49,009 responses across 177 countries. Fieldwork ran May 29 to June 23, 2025.',
  },
  {
    id: 'prior',
    title: 'Developer Survey 2024',
    origin: 'Stack Overflow',
    date: '2024',
    url: survey + '2024/ai',
    locator: 'Section 3.1 · AI tools',
    note: 'In the 2024 developer survey, 76% used or planned to use AI tools in development. Actual usage was 62%.',
  },
  {
    id: 'restated',
    title: 'Quarterly retail e-commerce sales · Q1',
    origin: 'US Census Bureau',
    date: 'May 19, 2025',
    url: census + '25q1.pdf#page=2',
    locator: 'Table 1 · Q4 2024 and Q1 2025',
    note: 'The May release restated Q4 2024 US retail e-commerce sales to $300.357 billion seasonally adjusted, 16.2% of retail sales. The unadjusted share was 17.8%. Adjusted sales for Q1 2025 were $300.226 billion. The agency described the quarter-to-quarter result as virtually unchanged.',
  },
  {
    id: 'initial',
    title: 'Quarterly retail e-commerce sales · Q4',
    origin: 'US Census Bureau',
    date: 'February 19, 2025',
    url: census + '24q4.pdf#page=3',
    locator: 'Table 1 · Q4 2024, preliminary',
    note: 'The initial estimate for US online retail sales in Q4 2024 was $308.910 billion seasonally adjusted. The Census Bureau published a revision notice in April.',
  },
  {
    id: 'energy',
    title: 'Renewable capacity statistics 2025',
    origin: 'IRENA',
    date: 'March 2025',
    url: 'https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2025/Mar/IRENA_DAT_RE_Capacity_Statistics_2025.pdf#page=3',
    locator: 'Foreword · 2024 additions',
    note: 'In 2024, global renewable power capacity increased by 585 GW, a 15.1% expansion. Renewables made up 92.5% of new power capacity and 46% of total installed power capacity at year end.',
  },
  {
    id: 'cars',
    title: 'Global EV Outlook 2025',
    origin: 'IEA',
    date: '2025',
    url: 'https://www.iea.org/reports/global-ev-outlook-2025/trends-in-electric-car-markets-2',
    locator: 'Trends in electric car markets · Electric car sales',
    note: 'Global electric car sales exceeded 17 million in 2024, up more than 25% year over year. Electric cars accounted for over 20% of new cars sold worldwide. Sales in China grew almost 40%.',
  },
]
export function referenceNotes(text: string) {
  const tags = new Set<string>()
  if (/(programmer|developer|coding|stack overflow|software team|AI (?:development )?tool)/i.test(text))
    ['adoption', 'methods', 'prior'].forEach((id) => tags.add(id))
  if (/(e-?commerce|online retail|retail sales)/i.test(text))
    ['restated', 'initial'].forEach((id) => tags.add(id))
  if (/renewable|power capacity/i.test(text)) tags.add('energy')
  if (/electric (car|vehicle)|\bev(s)?\b/i.test(text)) tags.add('cars')
  return catalog.filter((s) => tags.has(s.id))
}
