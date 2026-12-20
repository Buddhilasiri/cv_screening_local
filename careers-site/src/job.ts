// Content mirrors test-data/job_posting.md, the posting the agents score against.

export const job = {
  company: 'Nordwerk Logistics GmbH',
  // Non-breaking space keeps the dash on the first line instead of starting the second.
  title: 'Data Analyst\u00a0– Transport Planning',
  titleSuffix: '(m/f/d)',
  lede:
    'Nordwerk runs road freight and contract warehousing for retail customers across Northern Germany: 38 depots, around 600 trucks, and a planning team of 14 people. We want our routes, loads and depot capacity to be planned with data rather than gut feeling.',
  facts: [
    { term: 'Location', detail: 'Hamburg, hybrid with 2 days a week on site' },
    { term: 'Contract', detail: 'Full-time, permanent' },
    { term: 'Salary', detail: '€62,000–75,000 a year, depending on experience' },
    { term: 'Team', detail: 'Transport planning, 14 people' },
  ],
  tasks: [
    'Analyse route, load and delivery-time data to find where we lose time and money: empty kilometres, low truck utilisation, late deliveries.',
    'Build and maintain dashboards that dispatchers and depot managers actually use every day.',
    'Work with the planning team to test changes to routes and delivery windows, and measure the effect.',
    'Write clean SQL and Python that others can read and rerun.',
    'Explain findings to non-technical colleagues, in German and English.',
  ],
  mustHave: [
    '3+ years in a data or analytics role',
    'Strong SQL: window functions, CTEs, query performance',
    'Python for data work: pandas or polars, notebooks, basic scripting',
    'Experience with a BI tool such as Power BI, Tableau or Looker',
    'Good communication with non-technical stakeholders',
    'English at C1 level or above',
  ],
  niceToHave: [
    'Logistics, transport or supply-chain experience',
    'Route optimisation or operations research: OR-Tools, VRP solvers, linear programming',
    'Experience with a transport management system (TMS) or telematics data',
    'German at B2 level or above',
    'dbt, Airflow or another data-pipeline tool',
  ],
  offer: [
    '30 days of holiday',
    'Public transport ticket',
    '€1,000 a year to spend on learning',
    'A team that ships: most analyses turn into a change on the road within a month',
  ],
  process: [
    { title: 'You apply', text: 'Send your CV and cover letter as PDFs. You get a reference straight away.' },
    {
      title: 'We read your application',
      text: 'Software extracts the text, hides your name and contact details, and summarises strengths and gaps for the hiring team.',
    },
    { title: 'A person decides', text: 'Someone from the hiring team reviews every application and makes the decision. Software never does.' },
    { title: 'We get back to you', text: 'By email, within two weeks.' },
  ],
}
